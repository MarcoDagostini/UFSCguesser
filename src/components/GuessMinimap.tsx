import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Map as MapIcon,
  MapPin,
  Pin,
  PinOff,
  Satellite,
  X,
} from 'lucide-react';
import type { CampusBounds, LatLng, MapLayerType } from '../types/game';

export type MinimapSizePreset = 'sm' | 'md' | 'lg';

export interface GuessMinimapProps {
  campusBounds: CampusBounds;
  selectedGuess: LatLng | null;
  onSelectGuess: (coords: LatLng) => void;
  onSubmitGuess: () => void;
  disabled?: boolean;
  /** Optional controlled map layer ('osm' | 'satellite') */
  mapLayer?: MapLayerType;
  onMapLayerChange?: (layer: MapLayerType) => void;
  /** Optional key that recenters the minimap whenever a new round starts */
  roundKey?: string | number;
}

const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OSM</a>';

const ESRI_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTRIBUTION = 'Tiles &copy; Esri';

const COMPACT_SIZE = { width: 280, height: 200 };

const EXPANDED_SIZES: Record<MinimapSizePreset, { width: number; height: number; label: string }> = {
  sm: { width: 360, height: 260, label: 'P' },
  md: { width: 480, height: 340, label: 'M' },
  lg: { width: 640, height: 460, label: 'G' },
};

const SIZE_ORDER: MinimapSizePreset[] = ['sm', 'md', 'lg'];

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

function createGuessDivIcon(): L.DivIcon {
  return L.divIcon({
    className: 'ufsc-marker-guess',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `
      <div style="position:relative;width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
        <span style="
          position:absolute;
          inset:0;
          border-radius:9999px;
          background:rgba(124,92,255,0.35);
          animation:ufsc-pulse-glow 1.8s ease-in-out infinite;
        "></span>
        <span class="ufsc-pin-badge ufsc-pin-badge--guess" style="
          position:relative;
          width:22px;
          height:22px;
        ">
          <span style="
            width:7px;
            height:7px;
            border-radius:9999px;
            background:#ffffff;
            box-shadow:0 0 6px rgba(255,255,255,0.9);
          "></span>
        </span>
      </div>
    `,
  });
}

export default function GuessMinimap({
  campusBounds,
  selectedGuess,
  onSelectGuess,
  onSubmitGuess,
  disabled = false,
  mapLayer: controlledLayer,
  onMapLayerChange,
  roundKey,
}: GuessMinimapProps) {
  const [internalLayer, setInternalLayer] = useState<MapLayerType>('osm');
  const [sizePreset, setSizePreset] = useState<MinimapSizePreset>('md');
  const [isPinned, setIsPinned] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const activeLayer = controlledLayer ?? internalLayer;
  const isExpanded = isPinned || isHovered;

  const mapWrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const appliedLayerRef = useRef<MapLayerType | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const hoverTimeoutRef = useRef<number | null>(null);

  const onSelectGuessRef = useRef(onSelectGuess);
  onSelectGuessRef.current = onSelectGuess;

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const setMapLayer = useCallback(
    (next: MapLayerType) => {
      if (controlledLayer === undefined) {
        setInternalLayer(next);
      }
      onMapLayerChange?.(next);
    },
    [controlledLayer, onMapLayerChange],
  );

  const toggleMapLayer = useCallback(() => {
    setMapLayer(activeLayer === 'osm' ? 'satellite' : 'osm');
  }, [activeLayer, setMapLayer]);

  const clearHoverTimeout = useCallback(() => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  }, []);

  const handleMouseEnter = useCallback(() => {
    clearHoverTimeout();
    setIsHovered(true);
  }, [clearHoverTimeout]);

  const handleMouseLeave = useCallback(() => {
    clearHoverTimeout();
    hoverTimeoutRef.current = window.setTimeout(() => {
      setIsHovered(false);
    }, 280);
  }, [clearHoverTimeout]);

  useEffect(() => {
    return () => {
      clearHoverTimeout();
    };
  }, [clearHoverTimeout]);

  const recenterMap = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(
      [campusBounds.center.lat, campusBounds.center.lng],
      campusBounds.defaultZoom ?? 16,
      { animate: true },
    );
  }, [campusBounds]);

  // Initialize Leaflet map strictly locked to UFSC Campus Trindade
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const bounds = L.latLngBounds(
      [campusBounds.southWest.lat, campusBounds.southWest.lng],
      [campusBounds.northEast.lat, campusBounds.northEast.lng],
    );

    const map = L.map(container, {
      center: [campusBounds.center.lat, campusBounds.center.lng],
      zoom: campusBounds.defaultZoom ?? 16,
      minZoom: campusBounds.minZoom ?? 15,
      maxZoom: campusBounds.maxZoom ?? 19,
      maxBounds: bounds,
      maxBoundsViscosity: 1.0,
      zoomSnap: 0.5,
      zoomControl: true,
      attributionControl: true,
    });

    map.attributionControl.setPrefix(false);

    const initialUrl = activeLayer === 'satellite' ? ESRI_TILE_URL : OSM_TILE_URL;
    const initialAttr = activeLayer === 'satellite' ? ESRI_ATTRIBUTION : OSM_ATTRIBUTION;

    const tiles = L.tileLayer(initialUrl, {
      attribution: initialAttr,
      maxZoom: 19,
      minZoom: campusBounds.minZoom ?? 15,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (disabledRef.current) return;
      const clampedLat = Math.max(
        campusBounds.southWest.lat,
        Math.min(campusBounds.northEast.lat, event.latlng.lat),
      );
      const clampedLng = Math.max(
        campusBounds.southWest.lng,
        Math.min(campusBounds.northEast.lng, event.latlng.lng),
      );
      onSelectGuessRef.current({ lat: clampedLat, lng: clampedLng });
    });

    mapRef.current = map;
    tileLayerRef.current = tiles;
    appliedLayerRef.current = activeLayer;

    // ResizeObserver guarantees Leaflet recalculates tiles smoothly during hover/preset/mobile transitions
    let rafId: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        map.invalidateSize({ animate: false });
      });
    });
    resizeObserver.observe(container);

    // Initial safety invalidate after first paint
    const initTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 120);

    return () => {
      window.clearTimeout(initTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      markerRef.current?.remove();
      markerRef.current = null;
      tileLayerRef.current = null;
      appliedLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // Intentionally initialize once per campusBounds identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    campusBounds.southWest.lat,
    campusBounds.southWest.lng,
    campusBounds.northEast.lat,
    campusBounds.northEast.lng,
    campusBounds.center.lat,
    campusBounds.center.lng,
    campusBounds.defaultZoom,
    campusBounds.minZoom,
    campusBounds.maxZoom,
  ]);

  // Swap tile layer between OpenStreetMap and Esri World Imagery
  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedLayerRef.current === activeLayer) return;

    tileLayerRef.current?.remove();
    const url = activeLayer === 'satellite' ? ESRI_TILE_URL : OSM_TILE_URL;
    const attribution = activeLayer === 'satellite' ? ESRI_ATTRIBUTION : OSM_ATTRIBUTION;

    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxZoom: 19,
      minZoom: campusBounds.minZoom ?? 15,
    }).addTo(map);
    appliedLayerRef.current = activeLayer;
  }, [activeLayer, campusBounds.minZoom]);

  // Sync player's guess marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedGuess) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    if (markerRef.current) {
      markerRef.current.setLatLng([selectedGuess.lat, selectedGuess.lng]);
    } else {
      markerRef.current = L.marker([selectedGuess.lat, selectedGuess.lng], {
        icon: createGuessDivIcon(),
        interactive: false,
      }).addTo(map);
    }
  }, [selectedGuess]);

  // Recenter smoothly when a new round starts
  useEffect(() => {
    if (roundKey === undefined) return;
    const map = mapRef.current;
    if (!map) return;
    map.setView(
      [campusBounds.center.lat, campusBounds.center.lng],
      campusBounds.defaultZoom ?? 16,
      { animate: false },
    );
  }, [roundKey, campusBounds]);

  // Ensure invalidateSize fires after CSS transitions complete
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [isExpanded, sizePreset, isMobileOpen]);

  // Keyboard shortcuts: Space (submit guess), M (pin), S (toggle layer)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) {
        return;
      }

      if (event.code === 'Space') {
        if (!disabled && selectedGuess) {
          event.preventDefault();
          onSubmitGuess();
        }
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'm') {
        event.preventDefault();
        setIsPinned((prev) => !prev);
      } else if (key === 's') {
        event.preventDefault();
        toggleMapLayer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, selectedGuess, onSubmitGuess, toggleMapLayer]);

  const currentDimensions = isExpanded ? EXPANDED_SIZES[sizePreset] : COMPACT_SIZE;
  const canSubmit = Boolean(selectedGuess) && !disabled;

  return (
    <>
      {/* Mobile trigger button when drawer is closed */}
      {!isMobileOpen && (
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="hud-pill flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-white shadow-xl active:scale-95"
          >
            <MapPin className="h-4 w-4 text-[#6cd42a]" />
            <span>{selectedGuess ? 'Editar Pin / Chutar' : 'Abrir Mapa'}</span>
          </button>
        </div>
      )}

      {/* Main Minimap Container (Desktop floating corner / Mobile bottom sheet) */}
      <div
        ref={mapWrapperRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onTransitionEnd={() => {
          mapRef.current?.invalidateSize({ animate: false });
        }}
        style={{
          ['--mm-w' as string]: `${currentDimensions.width}px`,
          ['--mm-h' as string]: `${currentDimensions.height}px`,
        }}
        className={[
          'fixed bottom-4 right-4 z-30 flex flex-col gap-2 select-none',
          'transition-[opacity,transform] duration-200 ease-out',
          isMobileOpen
            ? 'left-4 sm:left-auto flex'
            : 'hidden sm:flex',
          isExpanded || isMobileOpen
            ? 'opacity-100'
            : 'opacity-85 hover:opacity-100',
        ].join(' ')}
      >
        {/* Map frame */}
        <div
          className={[
            'relative overflow-hidden rounded-2xl border border-white/15 bg-[#16142c] shadow-[0_18px_48px_-10px_rgba(5,4,15,0.85)]',
            'transition-[width,height] duration-200 ease-out',
            'w-full h-[54vh] sm:w-[var(--mm-w)] sm:h-[var(--mm-h)]',
            'max-w-[calc(100vw-2rem)] max-h-[calc(100vh-11rem)]',
          ].join(' ')}
        >
          {/* Floating controls header (top-right inside map so it never collides with Leaflet zoom on top-left) */}
          <div className="pointer-events-none absolute top-2.5 right-2.5 left-12 z-[500] flex items-center justify-end gap-1.5">
            {/* 3 size presets (sm / md / lg) — desktop only */}
            <div className="pointer-events-auto hidden items-center rounded-lg border border-white/15 bg-[#0d0c1d]/85 p-0.5 backdrop-blur-md shadow-md sm:flex">
              {SIZE_ORDER.map((preset) => {
                const active = sizePreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSizePreset(preset);
                      setIsHovered(true);
                    }}
                    title={`Tamanho ${EXPANDED_SIZES[preset].label} (${EXPANDED_SIZES[preset].width}×${EXPANDED_SIZES[preset].height})`}
                    className={[
                      'h-6 w-6 rounded-md text-[11px] font-bold transition-colors',
                      active
                        ? 'bg-[#7c5cff] text-white shadow-sm'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white',
                    ].join(' ')}
                  >
                    {EXPANDED_SIZES[preset].label}
                  </button>
                );
              })}
            </div>

            {/* Layer toggle OSM / Satellite */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMapLayer();
              }}
              title="Alternar Mapa / Satélite (S)"
              className={[
                'pointer-events-auto flex h-7 items-center gap-1.5 rounded-lg border px-2 text-xs font-semibold backdrop-blur-md transition-colors shadow-md',
                activeLayer === 'satellite'
                  ? 'border-[#6cd42a]/60 bg-[#56b949]/25 text-[#a7f37a]'
                  : 'border-white/15 bg-[#0d0c1d]/85 text-slate-200 hover:bg-[#1f1c3a]',
              ].join(' ')}
            >
              {activeLayer === 'satellite' ? (
                <>
                  <MapIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mapa</span>
                </>
              ) : (
                <>
                  <Satellite className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Satélite</span>
                </>
              )}
            </button>

            {/* Recenter button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                recenterMap();
              }}
              title="Centralizar no Campus Trindade"
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#0d0c1d]/85 text-slate-200 backdrop-blur-md transition-colors hover:bg-[#1f1c3a] hover:text-white shadow-md"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>

            {/* Pin button — desktop */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPinned((prev) => !prev);
              }}
              title={isPinned ? 'Desafixar minimapa (M)' : 'Fixar minimapa aberto (M)'}
              aria-pressed={isPinned}
              className={[
                'pointer-events-auto hidden h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-md transition-colors shadow-md sm:flex',
                isPinned
                  ? 'border-[#7c5cff] bg-[#7c5cff] text-white'
                  : 'border-white/15 bg-[#0d0c1d]/85 text-slate-200 hover:bg-[#1f1c3a] hover:text-white',
              ].join(' ')}
            >
              {isPinned ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5" />}
            </button>

            {/* Close button — mobile */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMobileOpen(false);
              }}
              title="Fechar mapa"
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#0d0c1d]/90 text-slate-200 backdrop-blur-md sm:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Subtle UFSC Trindade tag on bottom-left */}
          <div className="pointer-events-none absolute bottom-2 left-2 z-[450] rounded-md border border-white/10 bg-[#0d0c1d]/75 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-slate-300 uppercase backdrop-blur-sm">
            UFSC Trindade
          </div>

          {/* Leaflet mount point */}
          <div
            ref={mapContainerRef}
            className={[
              'h-full w-full',
              disabled ? '' : 'ufsc-map-crosshair',
            ].join(' ')}
          />
        </div>

        {/* Full-width GeoGuessr Guess Action Button */}
        <button
          type="button"
          disabled={!canSubmit}
          onClick={onSubmitGuess}
          className={[
            'btn-guess flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm',
            !canSubmit ? 'border border-white/10' : 'cursor-pointer',
          ].join(' ')}
        >
          {selectedGuess ? (
            <>
              <span>CHUTAR</span>
              <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono-num text-[11px] font-bold tracking-normal text-white/95">
                ESPAÇO
              </span>
            </>
          ) : (
            <span>CLIQUE NO MAPA PARA MARCAR</span>
          )}
        </button>
      </div>
    </>
  );
}
