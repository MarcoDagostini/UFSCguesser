import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Compass,
  Eye,
  EyeOff,
  Info,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { CampusBounds, LatLng, MoveRule, UfscLocation } from '../types/game';

export interface GoogleStreetViewerProps {
  /** Target UFSC location for the current round */
  location: UfscLocation;
  /** Campus Trindade bounding box used for Pro-mode geofencing */
  campusBounds: CampusBounds;
  /** Active Street View engine ('streetview-free' iframe embed or 'streetview-pro' JS API) */
  engine: 'streetview-free' | 'streetview-pro';
  /** Optional Google Maps JS API key (required when engine === 'streetview-pro') */
  apiKey?: string | null;
  /** Active GeoGuessr movement/interaction rule */
  moveRule: MoveRule;
  /** Incremented by parent whenever the player clicks "Voltar ao início" */
  resetSignal: number;
  /** Optional controlled zoom level (1.0 - 3.2), synced in Pro mode */
  zoom?: number;
  /** Live heading/yaw callback (0-359) in Pro mode to drive CompassBar */
  onYawChange?: (yaw: number) => void;
  /** Live step counter callback in Pro mode */
  onStepChange?: (steps: number) => void;
  /** Called once per initial Pro spawn with the exact Google panorama GPS coordinate */
  onExactSpawnPosition?: (coords: LatLng) => void;
  /** Called if Pro API key is invalid, unauthorized, or fails to load */
  onFallbackToFree?: (reason: string) => void;
  /** Optional shortcut to switch to curated Photos mode in case of network issues */
  onSwitchToPhotos?: () => void;
  /** Optional extra CSS classes */
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Minimal local Google Maps JS API types (zero external @types dependency)   */
/* -------------------------------------------------------------------------- */

interface GMLatLng {
  lat(): number;
  lng(): number;
}

interface GMLatLngLiteral {
  lat: number;
  lng: number;
}

interface GMPov {
  heading: number;
  pitch: number;
}

interface GMListenerHandle {
  remove(): void;
}

interface GMStreetViewPanoramaData {
  location?: {
    pano?: string;
    latLng?: GMLatLng;
  };
}

interface GMStreetViewPanoramaOptions {
  pano?: string;
  position?: GMLatLngLiteral;
  pov?: GMPov;
  zoom?: number;
  showRoadLabels?: boolean;
  addressControl?: boolean;
  disableDefaultUI?: boolean;
  enableCloseButton?: boolean;
  motionTracking?: boolean;
  motionTrackingControl?: boolean;
  fullscreenControl?: boolean;
  panControl?: boolean;
  zoomControl?: boolean;
  linksControl?: boolean;
  clickToGo?: boolean;
  scrollwheel?: boolean;
  disableDoubleClickZoom?: boolean;
}

interface GMStreetViewPanorama {
  setPano(pano: string): void;
  getPano(): string;
  setPov(pov: GMPov): void;
  getPov(): GMPov;
  setZoom(zoom: number): void;
  getZoom(): number;
  getPosition(): GMLatLng | null;
  setOptions(options: Partial<GMStreetViewPanoramaOptions>): void;
  addListener(eventName: string, handler: () => void): GMListenerHandle;
}

interface GMStreetViewService {
  getPanorama(
    request: {
      location: GMLatLngLiteral;
      radius?: number;
      source?: string;
    },
    callback?: (
      data: GMStreetViewPanoramaData | null,
      status: string
    ) => void
  ): Promise<{ data: GMStreetViewPanoramaData }> | void;
}

interface GoogleMapsNamespace {
  StreetViewPanorama: new (
    container: HTMLElement,
    opts?: GMStreetViewPanoramaOptions
  ) => GMStreetViewPanorama;
  StreetViewService: new () => GMStreetViewService;
  StreetViewSource?: {
    OUTDOOR: string;
    DEFAULT: string;
  };
  StreetViewStatus?: {
    OK: string;
  };
}

interface GoogleMapsWindow extends Window {
  google?: {
    maps?: GoogleMapsNamespace;
  };
  gm_authFailure?: () => void;
}

/* -------------------------------------------------------------------------- */
/* Singleton Google Maps JS API loader with gm_authFailure interception       */
/* -------------------------------------------------------------------------- */

const SCRIPT_ELEMENT_ID = 'ufscguessr-gmaps-sdk';
const authFailureListeners = new Set<() => void>();
let loadedApiKey: string | null = null;
let loaderPromise: Promise<GoogleMapsNamespace> | null = null;

function installAuthFailureHook(): void {
  const win = window as unknown as GoogleMapsWindow;
  win.gm_authFailure = () => {
    loaderPromise = null;
    loadedApiKey = null;
    authFailureListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignore individual listener failures
      }
    });
  };
}

function loadGoogleMapsApi(
  apiKey: string,
  timeoutMs = 10_000
): Promise<GoogleMapsNamespace> {
  const win = window as unknown as GoogleMapsWindow;
  installAuthFailureHook();

  if (win.google?.maps?.StreetViewPanorama && loadedApiKey === apiKey) {
    return Promise.resolve(win.google.maps);
  }

  if (loaderPromise && loadedApiKey === apiKey) {
    return loaderPromise;
  }

  // Remove stale script if user switched API key
  const existing = document.getElementById(SCRIPT_ELEMENT_ID);
  if (existing && loadedApiKey !== apiKey) {
    existing.remove();
  }

  loadedApiKey = apiKey;
  loaderPromise = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    let settled = false;

    const cleanup = (timerId: number, authCb: () => void) => {
      window.clearTimeout(timerId);
      authFailureListeners.delete(authCb);
    };

    const onAuthFailure = () => {
      if (settled) return;
      settled = true;
      cleanup(timerId, onAuthFailure);
      reject(
        new Error(
          'Chave Google Maps API rejeitada (verifique faturamento ou restrições de domínio).'
        )
      );
    };

    authFailureListeners.add(onAuthFailure);

    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup(timerId, onAuthFailure);
      loaderPromise = null;
      reject(new Error('Tempo limite ao carregar a Google Maps JS API.'));
    }, timeoutMs);

    const script = document.createElement('script');
    script.id = SCRIPT_ELEMENT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;

    script.onload = () => {
      if (settled) return;
      if (win.google?.maps?.StreetViewPanorama) {
        settled = true;
        cleanup(timerId, onAuthFailure);
        resolve(win.google.maps);
      } else {
        settled = true;
        cleanup(timerId, onAuthFailure);
        loaderPromise = null;
        reject(new Error('Google Maps JS API carregou sem StreetViewPanorama.'));
      }
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup(timerId, onAuthFailure);
      loaderPromise = null;
      reject(new Error('Falha de rede ao carregar a Google Maps JS API.'));
    };

    document.head.appendChild(script);
  });

  return loaderPromise;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function isWithinBounds(
  lat: number,
  lng: number,
  bounds: CampusBounds
): boolean {
  return (
    lat >= bounds.southWest.lat &&
    lat <= bounds.northEast.lat &&
    lng >= bounds.southWest.lng &&
    lng <= bounds.northEast.lng
  );
}

function buildFreeEmbedUrl(lat: number, lng: number, heading: number): string {
  const safeHeading = Math.round(normalizeAngle(heading));
  return `https://maps.google.com/maps?q=&layer=c&cbll=${lat},${lng}&cbp=11,${safeHeading},0,0,0&output=svembed`;
}

function findOutdoorPanorama(
  service: GMStreetViewService,
  maps: GoogleMapsNamespace,
  lat: number,
  lng: number
): Promise<GMStreetViewPanoramaData | null> {
  const query = (
    radius: number,
    outdoorOnly: boolean
  ): Promise<GMStreetViewPanoramaData | null> =>
    new Promise((resolve) => {
      const request: {
        location: GMLatLngLiteral;
        radius: number;
        source?: string;
      } = {
        location: { lat, lng },
        radius,
      };
      if (outdoorOnly && maps.StreetViewSource?.OUTDOOR) {
        request.source = maps.StreetViewSource.OUTDOOR;
      }

      const okStatus = maps.StreetViewStatus?.OK ?? 'OK';
      try {
        service.getPanorama(request, (data, status) => {
          if (status === okStatus && data?.location?.pano) {
            resolve(data);
          } else {
            resolve(null);
          }
        });
      } catch {
        resolve(null);
      }
    });

  return query(80, true).then((first) => {
    if (first) return first;
    return query(160, false);
  });
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export const GoogleStreetViewer: React.FC<GoogleStreetViewerProps> = ({
  location,
  campusBounds,
  engine,
  apiKey = null,
  moveRule,
  resetSignal,
  zoom = 1.0,
  onYawChange,
  onStepChange,
  onExactSpawnPosition,
  onFallbackToFree,
  onSwitchToPhotos,
  className = '',
}) => {
  const svLat = location.svLat ?? location.lat;
  const svLng = location.svLng ?? location.lng;
  const svHeading = normalizeAngle(location.svHeading ?? location.heading);

  const isNmpz = moveRule === 'nmpz';
  const isPro = engine === 'streetview-pro';

  // Free embed state
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [slowLoad, setSlowLoad] = useState(false);
  const [hideAddress, setHideAddress] = useState(true);

  // Pro StreetViewPanorama state & refs
  const proContainerRef = useRef<HTMLDivElement | null>(null);
  const panoramaRef = useRef<GMStreetViewPanorama | null>(null);
  const initialPanoIdRef = useRef<string | null>(null);
  const lastValidPanoRef = useRef<string | null>(null);
  const stepsRef = useRef(0);
  const isProgrammaticMoveRef = useRef(false);
  const geofenceTimerRef = useRef<number | null>(null);

  const [proStatus, setProStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [geofenceToast, setGeofenceToast] = useState(false);

  // Stable callback refs so inline parent handlers never recreate panorama/listeners
  const onYawChangeRef = useRef(onYawChange);
  const onStepChangeRef = useRef(onStepChange);
  const onExactSpawnPositionRef = useRef(onExactSpawnPosition);
  const onFallbackToFreeRef = useRef(onFallbackToFree);
  const campusBoundsRef = useRef(campusBounds);
  const moveRuleRef = useRef(moveRule);

  useEffect(() => {
    onYawChangeRef.current = onYawChange;
    onStepChangeRef.current = onStepChange;
    onExactSpawnPositionRef.current = onExactSpawnPosition;
    onFallbackToFreeRef.current = onFallbackToFree;
    campusBoundsRef.current = campusBounds;
    moveRuleRef.current = moveRule;
  });

  const triggerGeofenceToast = useCallback(() => {
    setGeofenceToast(true);
    if (geofenceTimerRef.current !== null) {
      window.clearTimeout(geofenceTimerRef.current);
    }
    geofenceTimerRef.current = window.setTimeout(() => {
      setGeofenceToast(false);
      geofenceTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (geofenceTimerRef.current !== null) {
        window.clearTimeout(geofenceTimerRef.current);
      }
    };
  }, []);

  /* -------------------- Free Mode: loading & slow-load hint ------------------- */
  useEffect(() => {
    if (isPro) return;
    setIframeLoaded(false);
    setSlowLoad(false);
    onYawChangeRef.current?.(svHeading);

    const timer = window.setTimeout(() => {
      setSlowLoad(true);
    }, 5500);

    return () => window.clearTimeout(timer);
  }, [isPro, location.id, resetSignal, svHeading]);

  /* -------------------- Pro Mode: SDK + StreetViewPanorama -------------------- */
  useEffect(() => {
    if (!isPro) {
      panoramaRef.current = null;
      return;
    }

    const trimmedKey = apiKey?.trim() ?? '';
    if (!trimmedKey) {
      setProStatus('error');
      onFallbackToFreeRef.current?.(
        'API Key do Google Maps não informada — alternando para Street View gratuito.'
      );
      return;
    }

    let cancelled = false;
    const handles: GMListenerHandle[] = [];

    setProStatus('loading');
    stepsRef.current = 0;
    initialPanoIdRef.current = null;
    lastValidPanoRef.current = null;

    const handleRuntimeAuthFailure = () => {
      if (cancelled) return;
      setProStatus('error');
      onFallbackToFreeRef.current?.(
        'Falha de autenticação da Google Maps API Key — alternando para Street View gratuito.'
      );
    };
    authFailureListeners.add(handleRuntimeAuthFailure);

    loadGoogleMapsApi(trimmedKey)
      .then(async (maps) => {
        if (cancelled) return;
        const container = proContainerRef.current;
        if (!container) return;

        const service = new maps.StreetViewService();
        const panoData = await findOutdoorPanorama(service, maps, svLat, svLng);
        if (cancelled) return;

        const panoId = panoData?.location?.pano;
        if (!panoId) {
          setProStatus('error');
          onFallbackToFreeRef.current?.(
            'Nenhum Street View externo encontrado próximo a este ponto — alternando para Street View gratuito.'
          );
          return;
        }

        initialPanoIdRef.current = panoId;
        lastValidPanoRef.current = panoId;
        isProgrammaticMoveRef.current = true;

        const currentRule = moveRuleRef.current;
        const panorama = new maps.StreetViewPanorama(container, {
          pano: panoId,
          pov: { heading: svHeading, pitch: 0 },
          zoom: currentRule === 'nmpz' ? 0 : Math.max(0, zoom - 1),
          showRoadLabels: false,
          addressControl: false,
          disableDefaultUI: true,
          enableCloseButton: false,
          motionTracking: false,
          motionTrackingControl: false,
          fullscreenControl: false,
          panControl: false,
          zoomControl: false,
          linksControl: currentRule === 'move',
          clickToGo: currentRule === 'move',
          scrollwheel: currentRule !== 'nmpz',
          disableDoubleClickZoom: currentRule === 'nmpz',
        });

        panoramaRef.current = panorama;
        onYawChangeRef.current?.(svHeading);
        onStepChangeRef.current?.(0);

        // Emit exact initial panorama GPS coordinate once per round spawn (never on subsequent steps)
        const exactSpawnLatLng = panoData?.location?.latLng ?? panorama.getPosition();
        if (exactSpawnLatLng) {
          const exactLat = exactSpawnLatLng.lat();
          const exactLng = exactSpawnLatLng.lng();
          if (Number.isFinite(exactLat) && Number.isFinite(exactLng)) {
            onExactSpawnPositionRef.current?.({ lat: exactLat, lng: exactLng });
          }
        }

        // Release programmatic lock after initial position settles
        window.setTimeout(() => {
          isProgrammaticMoveRef.current = false;
        }, 350);

        handles.push(
          panorama.addListener('pov_changed', () => {
            if (cancelled) return;
            const pov = panorama.getPov();
            if (typeof pov?.heading === 'number' && Number.isFinite(pov.heading)) {
              onYawChangeRef.current?.(normalizeAngle(pov.heading));
            }
          })
        );

        handles.push(
          panorama.addListener('position_changed', () => {
            if (cancelled || isProgrammaticMoveRef.current) return;
            const currentPano = panorama.getPano();
            const pos = panorama.getPosition();

            if (!currentPano || currentPano === lastValidPanoRef.current) {
              return;
            }

            if (pos) {
              const lat = pos.lat();
              const lng = pos.lng();
              if (!isWithinBounds(lat, lng, campusBoundsRef.current)) {
                // Geofence UFSC Trindade: smoothly snap back to last valid campus panorama
                if (lastValidPanoRef.current) {
                  isProgrammaticMoveRef.current = true;
                  panorama.setPano(lastValidPanoRef.current);
                  window.setTimeout(() => {
                    isProgrammaticMoveRef.current = false;
                  }, 250);
                }
                triggerGeofenceToast();
                return;
              }
            }

            lastValidPanoRef.current = currentPano;
            stepsRef.current += 1;
            onStepChangeRef.current?.(stepsRef.current);
          })
        );

        setProStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setProStatus('error');
        const message =
          err instanceof Error
            ? err.message
            : 'Erro ao inicializar Street View Pro.';
        onFallbackToFreeRef.current?.(message);
      });

    return () => {
      cancelled = true;
      authFailureListeners.delete(handleRuntimeAuthFailure);
      handles.forEach((h) => {
        try {
          h.remove();
        } catch {
          // Ignore cleanup errors
        }
      });
      panoramaRef.current = null;
    };
    // Intentionally excludes `zoom` and `moveRule` which are synced smoothly in separate effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPro, apiKey, location.id, svLat, svLng, svHeading, triggerGeofenceToast]);

  // Pro mode: enforce moveRule changes dynamically without recreating panorama
  useEffect(() => {
    if (!isPro || !panoramaRef.current) return;
    panoramaRef.current.setOptions({
      linksControl: moveRule === 'move',
      clickToGo: moveRule === 'move',
      scrollwheel: moveRule !== 'nmpz',
      disableDoubleClickZoom: moveRule === 'nmpz',
    });
  }, [isPro, moveRule]);

  // Pro mode: sync external zoom button changes smoothly
  useEffect(() => {
    if (!isPro || !panoramaRef.current || isNmpz) return;
    const svZoom = Math.max(0, Math.min(3, zoom - 1));
    if (Math.abs((panoramaRef.current.getZoom?.() ?? 0) - svZoom) > 0.05) {
      panoramaRef.current.setZoom(svZoom);
    }
  }, [isPro, zoom, isNmpz]);

  // Pro mode: instant return to start when resetSignal increments
  useEffect(() => {
    if (!isPro || resetSignal === 0) return;
    const panorama = panoramaRef.current;
    const initialPano = initialPanoIdRef.current;
    if (!panorama || !initialPano) return;

    isProgrammaticMoveRef.current = true;
    panorama.setPano(initialPano);
    panorama.setPov({ heading: svHeading, pitch: 0 });
    panorama.setZoom(0);
    lastValidPanoRef.current = initialPano;
    stepsRef.current = 0;
    onStepChangeRef.current?.(0);
    onYawChangeRef.current?.(svHeading);

    const releaseTimer = window.setTimeout(() => {
      isProgrammaticMoveRef.current = false;
    }, 300);
    return () => window.clearTimeout(releaseTimer);
  }, [isPro, resetSignal, svHeading]);

  const freeEmbedUrl = buildFreeEmbedUrl(svLat, svLng, svHeading);
  const showLoadingSkeleton = isPro ? proStatus === 'loading' : !iframeLoaded;

  return (
    <div
      className={`fixed inset-0 z-0 w-screen h-screen overflow-hidden bg-[#0d0c1d] select-none ${className}`}
      role="region"
      aria-label="Google Street View 360° — Campus Trindade UFSC"
    >
      {/* ===================== FREE MODE: IFRAME EMBED ===================== */}
      {!isPro && (
        <iframe
          key={`${location.id}-${resetSignal}`}
          src={freeEmbedUrl}
          title="Google Street View 360° — UFSC Campus Trindade"
          className="w-full h-full border-0 transition-opacity duration-300"
          style={{ opacity: iframeLoaded ? 1 : 0 }}
          allowFullScreen
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={() => setIframeLoaded(true)}
        />
      )}

      {/* ===================== PRO MODE: JS API PANORAMA =================== */}
      {isPro && (
        <div
          ref={proContainerRef}
          className="w-full h-full transition-opacity duration-300"
          style={{ opacity: proStatus === 'ready' ? 1 : 0 }}
        />
      )}

      {/* ===================== LOADING SKELETON OVERLAY ==================== */}
      {showLoadingSkeleton && (
        <div
          className="fixed inset-0 z-10 flex flex-col items-center justify-center bg-[#0d0c1d] overflow-hidden"
          role="status"
          aria-live="polite"
        >
          <div className="absolute inset-0 bg-cosmic-mesh opacity-95" />
          <div
            className="absolute inset-0 animate-pulse"
            style={{
              background:
                'linear-gradient(110deg, rgba(22,20,44,0.22) 25%, rgba(124,92,255,0.16) 50%, rgba(22,20,44,0.22) 75%)',
            }}
          />
          <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center max-w-md">
            <div className="w-16 h-16 rounded-full hud-glass flex items-center justify-center border border-[#7c5cff]/45 shadow-[0_0_32px_rgba(124,92,255,0.34)]">
              <Compass
                className="w-8 h-8 text-[#967bff] animate-spin"
                style={{ animationDuration: '3.2s' }}
              />
            </div>
            <div className="space-y-1.5">
              <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-white/95">
                {isPro
                  ? 'Carregando Street View Pro 360°'
                  : 'Carregando Street View 360°'}
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                Posicionando você nas ruas do Campus Trindade da UFSC...
              </p>
            </div>

            {slowLoad && onSwitchToPhotos && (
              <button
                type="button"
                onClick={onSwitchToPhotos}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/20 text-white font-display text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 text-[#feca57]" />
                Alternar para Modo Fotos
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================ FREE MODE: ANTI-SPOILER ADDRESS COVER ============ */}
      {/* Covers Google's top-left address box (~200-320x64px) without ever touching bottom-right copyright */}
      {!isPro && (
        <>
          {hideAddress ? (
            <div
              className="fixed top-3 left-3 z-20 w-[348px] max-w-[calc(100vw-24px)] h-[86px] rounded-2xl bg-[#0d0c1d]/96 backdrop-blur-xl border border-white/15 shadow-[0_14px_34px_rgba(5,4,15,0.72)] px-4 flex items-center justify-between gap-3 pointer-events-auto"
              aria-label="Painel anti-spoiler do Street View"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7c5cff]/35 to-[#56b949]/30 border border-white/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#9bf06b]" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xs font-black uppercase tracking-wider text-white truncate">
                    UFSCGUESSR · Street View 360°
                  </div>
                  <div className="text-[11px] text-white/55 truncate mt-0.5">
                    Endereço oculto · Ande pelas setas no chão
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setHideAddress(false)}
                className="shrink-0 w-9 h-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer"
                title="Mostrar endereço do Street View"
                aria-label="Mostrar endereço do Street View"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setHideAddress(true)}
              className="fixed top-[94px] left-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full hud-glass border border-white/15 hover:border-white/30 text-[11px] font-display font-bold text-white/85 hover:text-white transition-colors cursor-pointer pointer-events-auto"
              title="Ocultar card de endereço (anti-spoiler)"
            >
              <EyeOff className="w-3.5 h-3.5 text-[#feca57]" />
              Ocultar endereço
            </button>
          )}
        </>
      )}

      {/* ================ FREE MODE: NO-MOVE DISCRETE NOTICE =============== */}
      {!isPro && moveRule === 'no-move' && (
        <div className="pointer-events-none fixed top-3.5 left-1/2 -translate-x-1/2 z-20 hidden xl:flex justify-center max-w-[440px]">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full hud-glass border border-[#967bff]/40 text-[11px] text-white/85 shadow-lg text-center leading-snug">
            <Info className="w-3.5 h-3.5 text-[#c7b8ff] shrink-0" />
            <span>
              Modo No Move livre no iframe — evite clicar nas setas (ou ative API Key Pro / Modo Fotos para trava estrita)
            </span>
          </div>
        </div>
      )}

      {/* ================ NMPZ FULL-SCREEN INTERACTION BLOCKER ============= */}
      {isNmpz && (
        <>
          <div
            className="fixed inset-0 z-10 pointer-events-auto cursor-not-allowed bg-transparent"
            aria-label="Visão bloqueada no modo NMPZ"
          />
          <div className="pointer-events-none fixed bottom-5 left-20 right-20 sm:right-[340px] md:right-[516px] z-20 flex justify-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full hud-glass border border-[#ff5252]/40 text-xs font-display font-extrabold uppercase tracking-wider text-[#ff9b9b] shadow-lg">
              <Lock className="w-3.5 h-3.5 text-[#ff5252]" />
              <span>NMPZ — Visão Travada</span>
            </div>
          </div>
        </>
      )}

      {/* ================ PRO MODE: GEOFENCE BOUNDARY TOAST ================ */}
      {isPro && geofenceToast && (
        <div
          className="pointer-events-none fixed bottom-6 left-20 right-20 sm:right-[340px] md:right-[516px] z-20 flex justify-center"
          role="status"
          aria-live="polite"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full hud-pill border border-amber-400/50 text-xs font-display font-bold text-amber-200 shadow-xl animate-[ufsc-slide-up_0.2s_ease-out_forwards]">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Limite do Campus Trindade atingido!</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default GoogleStreetViewer;
