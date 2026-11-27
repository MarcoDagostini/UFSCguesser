import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronUp,
  Compass,
  Footprints,
  ImageOff,
  Lock,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { LocationNeighbor, MoveRule, UfscLocation } from '../types/game';

export interface StreetViewerProps {
  /** Currently displayed location (starts as the round target, may change in Move mode) */
  currentLocation: UfscLocation;
  /** Full catalog of locations (used to validate neighbor navigation targets and preload images) */
  allLocations: UfscLocation[];
  /** Active movement/interaction rule */
  moveRule: MoveRule;
  /** Called when the player clicks a Street View arrow in Move mode */
  onMoveToLocation: (targetLocationId: string) => void;
  /** Called when the player resets view or returns to the round's starting location */
  onReturnToStart: () => void;
  /** Controlled zoom factor (1.0 - 3.2) */
  zoom: number;
  /** Called whenever zoom changes via mouse wheel, pinch, or keyboard */
  onZoomChange: (nextZoom: number) => void;
  /** Controlled camera heading/yaw in degrees (0 - 359) */
  yaw: number;
  /** Called continuously as the player pans/rotates the view */
  onYawChange: (nextYaw: number) => void;
  /** Number of navigation steps taken in Move mode */
  stepsCount: number;
  /** True when currentLocation is the original starting location of the round */
  isAtStart: boolean;
  /** Optional counter incremented by parent to force pan/yaw reset without changing location */
  resetSignal?: number;
  /** Minimum zoom level (default 1.0) */
  minZoom?: number;
  /** Maximum zoom level (default 3.2) */
  maxZoom?: number;
  /** Optional extra CSS classes */
  className?: string;
}

const DEFAULT_MIN_ZOOM = 1.0;
const DEFAULT_MAX_ZOOM = 3.2;

function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Shortest signed angle difference from `fromDeg` to `toDeg` in [-180, 180) */
function relativeAngleDeg(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

function getCardinalShort(bearing: number): string {
  const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  const idx = Math.round(normalizeAngle(bearing) / 45) % 8;
  return dirs[idx];
}

/**
 * Generates a spoiler-free directional phrase relative to the player's current camera yaw.
 * Intentionally avoids exposing destination building/location names.
 */
function getSpoilerFreeDirectionLabel(relDeg: number): string {
  const abs = Math.abs(relDeg);
  if (abs <= 25) return 'Seguir adiante';
  if (abs <= 68) return relDeg > 0 ? 'Seguir à direita' : 'Seguir à esquerda';
  if (abs <= 125) return relDeg > 0 ? 'Virar à direita' : 'Virar à esquerda';
  return 'Seguir atrás';
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export const StreetViewer: React.FC<StreetViewerProps> = ({
  currentLocation,
  allLocations,
  moveRule,
  onMoveToLocation,
  onReturnToStart,
  zoom,
  onZoomChange,
  yaw,
  onYawChange,
  stepsCount,
  isAtStart,
  resetSignal = 0,
  minZoom = DEFAULT_MIN_ZOOM,
  maxZoom = DEFAULT_MAX_ZOOM,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [viewport, setViewport] = useState({ width: 1280, height: 720 });
  const [naturalSize, setNaturalSize] = useState({ width: 1600, height: 900 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [smoothMotion, setSmoothMotion] = useState(false);
  const [isStepping, setIsStepping] = useState(false);

  // Image loading & fallback resilience state
  const [activeSrc, setActiveSrc] = useState<string>(currentLocation.imageUrl);
  const [triedFallback, setTriedFallback] = useState(false);
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [retryTick, setRetryTick] = useState(0);

  // Pointer & pinch tracking refs
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const pinchOriginRef = useRef<{
    distance: number;
    startZoom: number;
  } | null>(null);
  const smoothTimerRef = useRef<number | null>(null);
  const stepTimerRef = useRef<number | null>(null);

  const isNmpz = moveRule === 'nmpz';
  const effectiveZoom = isNmpz ? 1.0 : Math.max(minZoom, Math.min(maxZoom, zoom));

  // Observe viewport dimensions cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Compute rendered image dimensions guaranteeing ZERO black edges & generous pan room
  const layout = useMemo(() => {
    const vw = Math.max(1, viewport.width);
    const vh = Math.max(1, viewport.height);
    const nw = Math.max(1, naturalSize.width);
    const nh = Math.max(1, naturalSize.height);

    const coverScale = Math.max(vw / nw, vh / nh);
    const baseW = nw * coverScale;
    const baseH = nh * coverScale;

    // Overscan >= 1.15 in interactive modes so even at 1.0x zoom there is smooth Street View panning
    let overscan = 1.02;
    if (!isNmpz) {
      if (currentLocation.is360) {
        overscan = 1.18;
      } else {
        const minHorizontalOverscan = (vw * 1.38) / baseW;
        overscan = Math.min(1.55, Math.max(1.22, minHorizontalOverscan));
      }
    }

    const renderedW = baseW * overscan * effectiveZoom;
    const renderedH = baseH * overscan * effectiveZoom;

    const maxPanX = currentLocation.is360
      ? renderedW
      : Math.max(0, (renderedW - vw) / 2);
    const maxPanY = Math.max(0, (renderedH - vh) / 2);

    // Total horizontal angular sweep for non-360° images (~65° to 115° depending on image width)
    const fovSpanDeg = currentLocation.is360
      ? 360
      : Math.min(115, Math.max(68, (renderedW / vw) * 54));

    return {
      renderedW,
      renderedH,
      maxPanX,
      maxPanY,
      fovSpanDeg,
    };
  }, [viewport, naturalSize, effectiveZoom, isNmpz, currentLocation.is360]);

  const clampPan = useCallback(
    (nextX: number, nextY: number) => {
      const clampedY = Math.max(-layout.maxPanY, Math.min(layout.maxPanY, nextY));
      if (currentLocation.is360 && layout.renderedW > 0) {
        // Wrap smoothly in [-renderedW/2, renderedW/2) for seamless 360° tiling
        const half = layout.renderedW / 2;
        const wrappedX = ((((nextX + half) % layout.renderedW) + layout.renderedW) % layout.renderedW) - half;
        return { x: wrappedX, y: clampedY };
      }
      const clampedX = Math.max(-layout.maxPanX, Math.min(layout.maxPanX, nextX));
      return { x: clampedX, y: clampedY };
    },
    [layout.maxPanX, layout.maxPanY, layout.renderedW, currentLocation.is360]
  );

  const computeYawFromPanX = useCallback(
    (panX: number): number => {
      if (isNmpz) return normalizeAngle(currentLocation.heading);
      if (currentLocation.is360 && layout.renderedW > 0) {
        const deltaYaw = -(panX / layout.renderedW) * 360;
        return normalizeAngle(currentLocation.heading + deltaYaw);
      }
      if (layout.maxPanX <= 0.5) {
        return normalizeAngle(currentLocation.heading);
      }
      const normX = panX / layout.maxPanX; // -1 (panned right/clockwise) .. +1 (panned left/counter-clockwise)
      return normalizeAngle(currentLocation.heading - normX * (layout.fovSpanDeg / 2));
    },
    [
      isNmpz,
      currentLocation.heading,
      currentLocation.is360,
      layout.renderedW,
      layout.maxPanX,
      layout.fovSpanDeg,
    ]
  );

  // Stable callback refs so inline parent handlers never retrigger location/pan effects
  const onYawChangeRef = useRef(onYawChange);
  const onZoomChangeRef = useRef(onZoomChange);
  const onReturnToStartRef = useRef(onReturnToStart);
  const lastEmittedYawRef = useRef<number | null>(null);

  useEffect(() => {
    onYawChangeRef.current = onYawChange;
    onZoomChangeRef.current = onZoomChange;
    onReturnToStartRef.current = onReturnToStart;
  });

  const emitYaw = useCallback((nextYaw: number) => {
    const rounded = Math.round(nextYaw * 10) / 10;
    if (lastEmittedYawRef.current !== rounded) {
      lastEmittedYawRef.current = rounded;
      onYawChangeRef.current(normalizeAngle(rounded));
    }
  }, []);

  // Trigger brief smooth CSS transform for keyboard/button adjustments
  const triggerSmoothMotion = useCallback(() => {
    setSmoothMotion(true);
    if (smoothTimerRef.current !== null) {
      window.clearTimeout(smoothTimerRef.current);
    }
    smoothTimerRef.current = window.setTimeout(() => {
      setSmoothMotion(false);
      smoothTimerRef.current = null;
    }, 200);
  }, []);

  // Reset source, pan, and heading when navigating to a new location
  useEffect(() => {
    setActiveSrc(currentLocation.imageUrl);
    setTriedFallback(false);
    setImageStatus('loading');
    setPan({ x: 0, y: 0 });
    lastEmittedYawRef.current = null;
    emitYaw(normalizeAngle(currentLocation.heading));
  }, [currentLocation.id, currentLocation.imageUrl, currentLocation.heading, retryTick, emitYaw]);

  // Reset camera when parent bumps resetSignal (e.g. LeftControls Reset button)
  useEffect(() => {
    if (resetSignal === 0) return;
    triggerSmoothMotion();
    setPan({ x: 0, y: 0 });
    emitYaw(normalizeAngle(currentLocation.heading));
  }, [resetSignal, currentLocation.heading, emitYaw, triggerSmoothMotion]);

  // Keep pan strictly inside bounds whenever zoom or viewport changes (never expose black edges!)
  useEffect(() => {
    setPan((prev) => {
      const clamped = clampPan(prev.x, prev.y);
      if (Math.abs(clamped.x - prev.x) < 0.01 && Math.abs(clamped.y - prev.y) < 0.01) {
        return prev;
      }
      return clamped;
    });
  }, [clampPan]);

  // Sync yaw to parent whenever pan changes (covers clamped zoom-outs and keyboard pans)
  useEffect(() => {
    const nextYaw = computeYawFromPanX(pan.x);
    emitYaw(nextYaw);
  }, [pan.x, computeYawFromPanX, emitYaw]);

  // Preload neighbor images in Move mode for instant step transitions
  const validNeighbors = useMemo(() => {
    if (moveRule !== 'move' || !currentLocation.neighbors?.length) return [];
    const lookup = new Map(allLocations.map((loc) => [loc.id, loc]));
    return currentLocation.neighbors.filter(
      (n) => n.targetId !== currentLocation.id && lookup.has(n.targetId)
    );
  }, [moveRule, currentLocation.id, currentLocation.neighbors, allLocations]);

  useEffect(() => {
    if (moveRule !== 'move' || validNeighbors.length === 0) return;
    const lookup = new Map(allLocations.map((loc) => [loc.id, loc]));
    validNeighbors.forEach((neighbor) => {
      const loc = lookup.get(neighbor.targetId);
      if (loc?.imageUrl) {
        const img = new Image();
        img.src = loc.imageUrl;
      }
    });
  }, [moveRule, validNeighbors, allLocations]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (smoothTimerRef.current !== null) window.clearTimeout(smoothTimerRef.current);
      if (stepTimerRef.current !== null) window.clearTimeout(stepTimerRef.current);
    };
  }, []);

  // Mouse wheel smooth zoom (non-passive so preventDefault works without console warnings)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (isNmpz) return;
      e.preventDefault();
      const delta = -Math.sign(e.deltaY) * 0.22;
      const nextZoom = Number(
        Math.max(minZoom, Math.min(maxZoom, effectiveZoom + delta)).toFixed(2)
      );
      if (nextZoom !== effectiveZoom) {
        triggerSmoothMotion();
        onZoomChangeRef.current(nextZoom);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [isNmpz, effectiveZoom, minZoom, maxZoom, triggerSmoothMotion]);

  // Keyboard shortcuts: Left/Right pan, Up/Down tilt, +/- zoom, R reset
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(document.activeElement)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isNmpz) return;

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSmoothMotion();
        const stepPx = Math.max(52, viewport.width * 0.085);
        // ArrowRight turns camera right (clockwise) => negative panX shift
        const dx = e.key === 'ArrowRight' ? -stepPx : stepPx;
        setPan((prev) => clampPan(prev.x + dx, prev.y));
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (layout.maxPanY > 4) {
          e.preventDefault();
          triggerSmoothMotion();
          const stepY = Math.max(36, viewport.height * 0.07);
          const dy = e.key === 'ArrowUp' ? stepY : -stepY;
          setPan((prev) => clampPan(prev.x, prev.y + dy));
        }
        return;
      }

      if (e.key === '+' || e.key === '=' || e.key === 'Add') {
        e.preventDefault();
        triggerSmoothMotion();
        const nextZoom = Number(Math.min(maxZoom, effectiveZoom + 0.35).toFixed(2));
        onZoomChangeRef.current(nextZoom);
        return;
      }

      if (e.key === '-' || e.key === '_' || e.key === 'Subtract') {
        e.preventDefault();
        triggerSmoothMotion();
        const nextZoom = Number(Math.max(minZoom, effectiveZoom - 0.35).toFixed(2));
        onZoomChangeRef.current(nextZoom);
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        triggerSmoothMotion();
        setPan({ x: 0, y: 0 });
        onZoomChangeRef.current(minZoom);
        emitYaw(normalizeAngle(currentLocation.heading));
        onReturnToStartRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isNmpz,
    viewport.width,
    viewport.height,
    layout.maxPanY,
    clampPan,
    effectiveZoom,
    minZoom,
    maxZoom,
    emitYaw,
    currentLocation.heading,
    triggerSmoothMotion,
  ]);

  // Pointer drag & two-finger pinch-to-zoom handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isNmpz) return;
    // Ignore clicks originating from overlaid navigation buttons
    if ((e.target as HTMLElement).closest('button')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchOriginRef.current = { distance: Math.max(1, dist), startZoom: effectiveZoom };
      dragOriginRef.current = null;
      setIsDragging(false);
      return;
    }

    if (activePointersRef.current.size === 1) {
      setSmoothMotion(false);
      setIsDragging(true);
      dragOriginRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isNmpz) return;
    if (!activePointersRef.current.has(e.pointerId)) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Handle pinch-to-zoom on touch screens
    if (activePointersRef.current.size === 2 && pinchOriginRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scaleRatio = dist / pinchOriginRef.current.distance;
      const nextZoom = Number(
        Math.max(minZoom, Math.min(maxZoom, pinchOriginRef.current.startZoom * scaleRatio)).toFixed(2)
      );
      onZoomChange(nextZoom);
      return;
    }

    // Handle single-pointer drag panning
    const origin = dragOriginRef.current;
    if (origin && origin.pointerId === e.pointerId) {
      const dx = e.clientX - origin.startX;
      const dy = e.clientY - origin.startY;
      setPan(clampPan(origin.startPanX + dx, origin.startPanY + dy));
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.delete(e.pointerId);
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
    if (activePointersRef.current.size < 2) {
      pinchOriginRef.current = null;
    }
    if (dragOriginRef.current?.pointerId === e.pointerId) {
      dragOriginRef.current = null;
      setIsDragging(false);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isNmpz) return;
    if ((e.target as HTMLElement).closest('button')) return;
    triggerSmoothMotion();
    const nextZoom =
      effectiveZoom >= maxZoom - 0.25
        ? minZoom
        : Number(Math.min(maxZoom, effectiveZoom + 0.55).toFixed(2));
    onZoomChange(nextZoom);
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    }
    setImageStatus('loaded');
  };

  const handleImageError = () => {
    if (
      !triedFallback &&
      currentLocation.fallbackImageUrl &&
      currentLocation.fallbackImageUrl !== activeSrc
    ) {
      setTriedFallback(true);
      setActiveSrc(currentLocation.fallbackImageUrl);
      setImageStatus('loading');
      return;
    }
    setImageStatus('error');
  };

  const handleStepToNeighbor = (neighbor: LocationNeighbor) => {
    if (moveRule !== 'move' || isStepping) return;
    setIsStepping(true);
    if (stepTimerRef.current !== null) window.clearTimeout(stepTimerRef.current);
    stepTimerRef.current = window.setTimeout(() => {
      onMoveToLocation(neighbor.targetId);
      setIsStepping(false);
      stepTimerRef.current = null;
    }, 180);
  };

  const handleQuickReturnToStart = () => {
    triggerSmoothMotion();
    setPan({ x: 0, y: 0 });
    onZoomChange(minZoom);
    onReturnToStart();
  };

  // Sort neighbors visually left-to-right by relative angle for clean Street View arc
  const sortedNeighbors = useMemo(() => {
    return validNeighbors
      .map((neighbor) => {
        const rel = relativeAngleDeg(yaw, neighbor.bearing);
        return {
          neighbor,
          relAngle: rel,
          directionLabel: getSpoilerFreeDirectionLabel(rel),
          cardinal: getCardinalShort(neighbor.bearing),
        };
      })
      .sort((a, b) => a.relAngle - b.relAngle);
  }, [validNeighbors, yaw]);

  const stageTransform = `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${isStepping ? 1.07 : 1})`;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onDoubleClick={handleDoubleClick}
      className={`relative w-screen h-screen overflow-hidden bg-[#0d0c1d] select-none touch-none ${
        isNmpz ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
      role="region"
      aria-label="Visualizador interativo do Campus Trindade da UFSC"
    >
      {/* Interactive Photo / Panorama Stage */}
      {imageStatus !== 'error' && (
        <div
          className="absolute inset-0 flex items-center justify-center will-change-transform"
          style={{
            transform: stageTransform,
            transition: isStepping
              ? 'transform 180ms ease-in, opacity 180ms ease-in'
              : smoothMotion
                ? 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)'
                : 'none',
            opacity: isStepping ? 0.65 : imageStatus === 'loaded' ? 1 : 0,
          }}
        >
          {currentLocation.is360 ? (
            /* Seamless 3-tile horizontal wrap for 360° panoramas */
            <div
              className="relative flex items-center justify-center shrink-0"
              style={{
                width: `${layout.renderedW}px`,
                height: `${layout.renderedH}px`,
              }}
            >
              {[-1, 0, 1].map((tileOffset) => (
                <img
                  key={`${currentLocation.id}-${retryTick}-${tileOffset}`}
                  src={activeSrc}
                  alt="Cena do Campus Trindade da UFSC"
                  draggable={false}
                  onLoad={tileOffset === 0 ? handleImageLoad : undefined}
                  onError={tileOffset === 0 ? handleImageError : undefined}
                  className="absolute top-0 left-0 max-w-none select-none pointer-events-none"
                  style={{
                    width: `${layout.renderedW}px`,
                    height: `${layout.renderedH}px`,
                    transform: `translate3d(${tileOffset * layout.renderedW}px, 0, 0)`,
                    objectFit: 'cover',
                  }}
                />
              ))}
            </div>
          ) : (
            <img
              key={`${currentLocation.id}-${retryTick}`}
              src={activeSrc}
              alt="Cena do Campus Trindade da UFSC"
              draggable={false}
              onLoad={handleImageLoad}
              onError={handleImageError}
              className="max-w-none shrink-0 select-none pointer-events-none"
              style={{
                width: `${layout.renderedW}px`,
                height: `${layout.renderedH}px`,
                objectFit: 'cover',
              }}
            />
          )}
        </div>
      )}

      {/* Subtle cinematic vignette for HUD legibility without obscuring scene clues */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse 85% 80% at 50% 50%, transparent 58%, rgba(7, 6, 18, 0.42) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Loading Skeleton Shimmer */}
      {imageStatus === 'loading' && (
        <div
          className="absolute inset-0 z-15 flex flex-col items-center justify-center bg-[#0d0c1d] overflow-hidden"
          role="status"
          aria-live="polite"
        >
          <div className="absolute inset-0 bg-cosmic-mesh opacity-90" />
          <div
            className="absolute inset-0 animate-pulse"
            style={{
              background:
                'linear-gradient(110deg, rgba(22,20,44,0.2) 25%, rgba(124,92,255,0.14) 50%, rgba(22,20,44,0.2) 75%)',
            }}
          />
          <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
            <div className="w-16 h-16 rounded-full hud-glass flex items-center justify-center border border-[#7c5cff]/40 shadow-[0_0_32px_rgba(124,92,255,0.3)]">
              <Compass className="w-8 h-8 text-[#967bff] animate-spin" style={{ animationDuration: '3.2s' }} />
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-white/90">
                Carregando cena do campus
              </p>
              <p className="text-xs text-white/55">
                Preparando visualização panorâmica da UFSC Trindade...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Elegant Fallback when remote image fails (never displays broken image icon) */}
      {imageStatus === 'error' && (
        <div className="absolute inset-0 z-15 flex flex-col items-center justify-center bg-cosmic-mesh px-6 text-center">
          <div className="max-w-md w-full rounded-2xl hud-pill p-6 sm:p-7 flex flex-col items-center gap-4 border border-white/15">
            <div className="w-16 h-16 rounded-2xl bg-[#7c5cff]/15 border border-[#7c5cff]/35 flex items-center justify-center text-[#b7a3ff]">
              <ImageOff className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-base font-extrabold text-white">
                Foto indisponível no momento
              </h2>
              <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
                A imagem remota deste ponto oscilou ou não respondeu. Você pode tentar recarregar ou usar o botão de dica no canto esquerdo.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7c5cff] hover:bg-[#967bff] text-white font-display text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Tentar novamente
              </button>
              {moveRule === 'move' && !isAtStart && (
                <button
                  type="button"
                  onClick={handleQuickReturnToStart}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Voltar ao início
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* NMPZ discrete locked badge */}
      {isNmpz && (
        <div className="pointer-events-none fixed bottom-5 left-20 right-20 sm:right-[340px] md:right-[516px] z-20 flex justify-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full hud-glass border border-[#ff5252]/40 text-xs font-display font-extrabold uppercase tracking-wider text-[#ff9b9b] shadow-lg">
            <Lock className="w-3.5 h-3.5 text-[#ff5252]" />
            <span>NMPZ — Visão Travada</span>
          </div>
        </div>
      )}

      {/* Street View Directional Navigation Chevrons (Move mode only — zero destination spoilers) */}
      {moveRule === 'move' && (
        <div className="pointer-events-none fixed bottom-5 left-20 right-20 sm:right-[340px] md:right-[516px] z-20 flex flex-col items-center gap-2.5">
          {/* Displaced from start banner */}
          {!isAtStart && (
            <div className="pointer-events-auto inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#0d0c1d]/82 border border-[#6cd42a]/35 backdrop-blur-md shadow-lg text-[11px] text-white/85">
              <Footprints className="w-3.5 h-3.5 text-[#6cd42a]" />
              <span className="font-medium">
                {stepsCount} {stepsCount === 1 ? 'passo' : 'passos'} do ponto inicial
              </span>
              <button
                type="button"
                onClick={handleQuickReturnToStart}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#56b949]/25 hover:bg-[#56b949]/40 border border-[#6cd42a]/45 text-[#a7f37c] font-display text-[10px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Voltar ao início
              </button>
            </div>
          )}

          {/* Directional Street View chevron buttons */}
          {sortedNeighbors.length > 0 && (
            <div
              className="pointer-events-auto w-fit max-w-full flex flex-wrap items-center justify-center gap-2.5"
              role="group"
              aria-label="Navegação direcional pelo campus"
            >
              {sortedNeighbors.map(({ neighbor, relAngle, directionLabel, cardinal }) => (
                <button
                  key={neighbor.targetId}
                  type="button"
                  onClick={() => handleStepToNeighbor(neighbor)}
                  className="group flex items-center gap-2.5 pl-2.5 pr-3.5 py-2 rounded-full bg-[#0d0c1d]/76 hover:bg-[#1f1c3a]/92 border border-white/20 hover:border-[#6cd42a]/70 backdrop-blur-md shadow-[0_10px_26px_rgba(5,4,15,0.55)] hover:shadow-[0_0_24px_rgba(108,212,42,0.32)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                  aria-label={`${directionLabel} (direção ${cardinal})`}
                >
                  {/* Perspective rotated Street View chevron */}
                  <span
                    className="w-8 h-8 rounded-full bg-white/10 group-hover:bg-[#56b949]/25 border border-white/20 group-hover:border-[#6cd42a]/60 flex items-center justify-center transition-colors shrink-0"
                    style={{
                      transform: 'perspective(180px) rotateX(24deg)',
                    }}
                  >
                    <ChevronUp
                      className="w-5 h-5 text-white group-hover:text-[#9bf06b] transition-transform duration-150"
                      style={{
                        transform: `rotate(${Math.round(relAngle)}deg)`,
                      }}
                    />
                  </span>

                  <span className="flex flex-col items-start text-left leading-tight">
                    <span className="font-display text-[11px] font-extrabold tracking-wide text-white group-hover:text-[#d7ffbe] whitespace-nowrap">
                      {directionLabel}
                    </span>
                    <span className="font-mono-num text-[10px] font-semibold text-white/55">
                      Rumo {cardinal}
                      {typeof neighbor.distanceMeters === 'number' && neighbor.distanceMeters > 0
                        ? ` • ~${Math.round(neighbor.distanceMeters)} m`
                        : ''}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StreetViewer;
