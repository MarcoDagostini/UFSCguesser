import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Clock,
  Compass,
  Crosshair,
  Crown,
  Footprints,
  Lightbulb,
  Loader2,
  Map as MapIcon,
  Satellite,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  CampusBounds,
  Difficulty,
  MapLayerType,
  MultiplayerPlayer,
  MultiplayerRoundGuess,
  RoundResult,
} from '../types/game';
import { getDifficultyMeta } from '../utils/scoring';

export interface RoundResultViewProps {
  result: RoundResult;
  roundNumber: number;
  totalRounds: number;
  campusBounds: CampusBounds;
  isLastRound?: boolean;
  onNextRound: () => void;
  /** Optional controlled map layer ('osm' | 'satellite') */
  mapLayer?: MapLayerType;
  onMapLayerChange?: (layer: MapLayerType) => void;
  /** Optional multiplayer round guesses to plot all players on the same map */
  multiplayerGuesses?: MultiplayerRoundGuess[];
  /** Optional multiplayer roster for overall leaderboard standings */
  multiplayerPlayers?: MultiplayerPlayer[];
  /** Current local player ID in multiplayer mode */
  currentPlayerId?: string;
  /** Whether the local player is the room host in multiplayer mode */
  isHost?: boolean;
}

const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

const ESRI_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTRIBUTION = 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function formatDistancePtBr(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
}

function formatScorePtBr(score: number): string {
  return Math.round(score).toLocaleString('pt-BR');
}

function formatTimeMmSs(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getScoreTierColor(score: number, maxScore: number): string {
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.9) return '#6cd42a';
  if (ratio >= 0.65) return '#feca57';
  if (ratio >= 0.35) return '#fb923c';
  return '#ff5252';
}

function getDifficultyBadgeStyle(difficulty: Difficulty): { label: string; emoji: string; className: string } {
  const meta = getDifficultyMeta(difficulty);
  if (difficulty === 'impossible') {
    return {
      label: meta.label,
      emoji: meta.emoji,
      className:
        'border-fuchsia-400/60 bg-gradient-to-r from-purple-600/35 to-rose-600/35 text-rose-100 shadow-[0_0_12px_rgba(232,121,249,0.35)]',
    };
  }
  return {
    label: meta.label,
    emoji: meta.emoji,
    className: meta.badgeClass,
  };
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

function createGuessPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'ufsc-marker-guess',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div class="ufsc-pin-badge ufsc-pin-badge--guess" style="width:30px;height:30px;margin:2px;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
    `,
  });
}

function createMultiplayerPlayerIcon(
  playerName: string,
  color: string,
  isCurrentUser: boolean,
): L.DivIcon {
  const initials = escapeHtml(getInitials(playerName));
  const safeColor = escapeHtml(color || '#7c5cff');
  const size = isCurrentUser ? 36 : 30;
  const borderColor = isCurrentUser ? '#feca57' : '#ffffff';
  const glow = isCurrentUser
    ? 'box-shadow:0 0 0 3px rgba(254,202,87,0.45),0 6px 18px rgba(0,0,0,0.65);'
    : 'box-shadow:0 6px 16px rgba(0,0,0,0.55);';

  return L.divIcon({
    className: 'ufsc-marker-guess',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div class="ufsc-pin-badge" style="
        width:${size}px;
        height:${size}px;
        background:${safeColor};
        border:2.5px solid ${borderColor};
        color:#ffffff;
        font-family:'Montserrat',sans-serif;
        font-size:${isCurrentUser ? 12 : 11}px;
        font-weight:800;
        letter-spacing:-0.02em;
        text-shadow:0 1px 2px rgba(0,0,0,0.55);
        ${glow}
      ">${initials}</div>
    `,
  });
}

function createActualFlagIcon(): L.DivIcon {
  return L.divIcon({
    className: 'ufsc-marker-actual',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    html: `
      <div class="ufsc-pin-badge ufsc-pin-badge--gold" style="width:34px;height:34px;margin:2px;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 3V21" stroke="#0d0c1d" stroke-width="2.4" stroke-linecap="round"/>
          <rect x="6" y="4" width="13" height="10" rx="1.5" fill="#ffffff" stroke="#0d0c1d" stroke-width="1.6"/>
          <rect x="6.5" y="4.5" width="4" height="4.5" fill="#0d0c1d"/>
          <rect x="14.5" y="4.5" width="4" height="4.5" fill="#0d0c1d"/>
          <rect x="10.5" y="9" width="4" height="4.5" fill="#0d0c1d"/>
        </svg>
      </div>
    `,
  });
}

function createDistanceLabelIcon(distanceText: string): L.DivIcon {
  return L.divIcon({
    className: 'ufsc-marker-actual',
    iconSize: [96, 26],
    iconAnchor: [48, 13],
    html: `
      <div style="
        display:inline-flex;
        align-items:center;
        justify-content:center;
        min-width:64px;
        height:24px;
        padding:0 10px;
        border-radius:9999px;
        background:rgba(13,12,29,0.92);
        border:1.5px solid rgba(254,202,87,0.75);
        color:#feca57;
        font-family:'JetBrains Mono',monospace;
        font-size:12px;
        font-weight:700;
        white-space:nowrap;
        box-shadow:0 6px 18px rgba(0,0,0,0.55);
      ">${distanceText}</div>
    `,
  });
}

export default function RoundResultView({
  result,
  roundNumber,
  totalRounds,
  campusBounds,
  isLastRound: isLastRoundProp,
  onNextRound,
  mapLayer: controlledLayer,
  onMapLayerChange,
  multiplayerGuesses,
  multiplayerPlayers,
  currentPlayerId,
  isHost,
}: RoundResultViewProps) {
  const isLastRound = isLastRoundProp ?? roundNumber >= totalRounds;
  const isMultiplayer = multiplayerGuesses !== undefined;
  const canAdvance = !isMultiplayer || isHost !== false;

  const maxScore = result.maxScore || 5000;
  const targetScore = Math.max(0, Math.min(maxScore, result.score));
  const difficultyBadge = getDifficultyBadgeStyle(result.location.difficulty);

  const [internalLayer, setInternalLayer] = useState<MapLayerType>('osm');
  const [animatedScore, setAnimatedScore] = useState(0);
  const [barWidthPct, setBarWidthPct] = useState(0);

  const activeLayer = controlledLayer ?? internalLayer;

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const appliedLayerRef = useRef<MapLayerType | null>(null);

  // Build sorted multiplayer scoreboard merging round guesses + overall roster
  const multiplayerLeaderboard = useMemo(() => {
    if (!multiplayerGuesses) return [];

    const playerById = new Map<string, MultiplayerPlayer>();
    for (const p of multiplayerPlayers ?? []) {
      playerById.set(p.id, p);
    }

    const rows = multiplayerGuesses.map((g) => {
      const rosterPlayer = playerById.get(g.playerId);
      return {
        playerId: g.playerId,
        playerName: g.playerName,
        playerColor: g.playerColor,
        roundScore: g.score,
        distanceMeters: g.distanceMeters,
        timedOut: g.timedOut,
        totalScore: rosterPlayer?.totalScore ?? g.score,
        isHost: rosterPlayer?.isHost ?? false,
        connected: rosterPlayer?.connected ?? true,
      };
    });

    // Include any connected players from roster who did not submit a guess record yet
    for (const p of multiplayerPlayers ?? []) {
      if (!rows.some((r) => r.playerId === p.id)) {
        rows.push({
          playerId: p.id,
          playerName: p.name,
          playerColor: p.color,
          roundScore: 0,
          distanceMeters: null,
          timedOut: true,
          totalScore: p.totalScore,
          isHost: p.isHost,
          connected: p.connected,
        });
      }
    }

    return rows.sort((a, b) => {
      if (b.roundScore !== a.roundScore) return b.roundScore - a.roundScore;
      const distA = a.distanceMeters ?? Number.POSITIVE_INFINITY;
      const distB = b.distanceMeters ?? Number.POSITIVE_INFINITY;
      if (distA !== distB) return distA - distB;
      return b.totalScore - a.totalScore;
    });
  }, [multiplayerGuesses, multiplayerPlayers]);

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

  const fitResultBounds = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const actualLatLng: L.LatLngTuple = [result.location.lat, result.location.lng];

    if (multiplayerGuesses && multiplayerGuesses.length > 0) {
      const points: L.LatLngTuple[] = [actualLatLng];
      for (const g of multiplayerGuesses) {
        if (g.guess) {
          points.push([g.guess.lat, g.guess.lng]);
        }
      }
      if (points.length >= 2) {
        map.fitBounds(L.latLngBounds(points), {
          padding: [72, 72],
          maxZoom: 18,
          animate: true,
        });
      } else {
        map.setView(actualLatLng, 17, { animate: true });
      }
      return;
    }

    if (result.guess) {
      const guessLatLng: L.LatLngTuple = [result.guess.lat, result.guess.lng];
      const pairBounds = L.latLngBounds([guessLatLng, actualLatLng]);
      map.fitBounds(pairBounds, {
        padding: [72, 72],
        maxZoom: 18,
        animate: true,
      });
    } else {
      map.setView(actualLatLng, 17, { animate: true });
    }
  }, [result, multiplayerGuesses]);

  // Animate score counter from 0 to result.score over ~700ms
  useEffect(() => {
    setAnimatedScore(0);
    setBarWidthPct(0);

    const targetPct = maxScore > 0 ? (targetScore / maxScore) * 100 : 0;
    const durationMs = 700;
    let startTime: number | null = null;
    let rafId = 0;

    const barTimer = window.setTimeout(() => {
      setBarWidthPct(targetPct);
    }, 40);

    const step = (timestamp: number) => {
      if (startTime === null) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(targetScore * eased));

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.clearTimeout(barTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [targetScore, maxScore, result.roundIndex]);

  // Celebrate near-perfect / 5K score with canvas-confetti
  useEffect(() => {
    if (targetScore < 4900) return;

    const timer = window.setTimeout(() => {
      confetti({
        particleCount: targetScore >= 5000 ? 110 : 75,
        spread: 78,
        origin: { y: 0.62 },
        colors: ['#6cd42a', '#feca57', '#7c5cff', '#ffffff'],
      });
    }, 260);

    return () => window.clearTimeout(timer);
  }, [targetScore, result.roundIndex]);

  // Initialize Leaflet result map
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

    tileLayerRef.current = L.tileLayer(initialUrl, {
      attribution: initialAttr,
      maxZoom: 19,
      minZoom: campusBounds.minZoom ?? 15,
    }).addTo(map);
    appliedLayerRef.current = activeLayer;

    const actualLatLng: L.LatLngTuple = [result.location.lat, result.location.lng];

    // Actual location checkered-flag marker
    const actualMarker = L.marker(actualLatLng, {
      icon: createActualFlagIcon(),
      zIndexOffset: 400,
    }).addTo(map);

    actualMarker.bindTooltip(`Local real: ${result.location.name}`, {
      direction: 'top',
      offset: [0, -18],
    });

    if (multiplayerGuesses && multiplayerGuesses.length > 0) {
      const allPoints: L.LatLngTuple[] = [actualLatLng];

      multiplayerGuesses.forEach((playerGuess, idx) => {
        if (!playerGuess.guess) return;

        const guessLatLng: L.LatLngTuple = [playerGuess.guess.lat, playerGuess.guess.lng];
        allPoints.push(guessLatLng);

        const isMe = Boolean(currentPlayerId && playerGuess.playerId === currentPlayerId);
        const lineColor = playerGuess.playerColor || '#7c5cff';

        // Dark outline + colored dashed line to actual location
        L.polyline([guessLatLng, actualLatLng], {
          color: '#0d0c1d',
          weight: isMe ? 6.5 : 5,
          opacity: isMe ? 0.65 : 0.45,
          dashArray: '8, 8',
        }).addTo(map);

        L.polyline([guessLatLng, actualLatLng], {
          color: lineColor,
          weight: isMe ? 3.6 : 2.6,
          opacity: isMe ? 0.98 : 0.85,
          dashArray: '8, 8',
        }).addTo(map);

        const playerMarker = L.marker(guessLatLng, {
          icon: createMultiplayerPlayerIcon(playerGuess.playerName, lineColor, isMe),
          zIndexOffset: isMe ? 320 : 180 + idx,
        }).addTo(map);

        const distLabel =
          playerGuess.distanceMeters !== null
            ? formatDistancePtBr(playerGuess.distanceMeters)
            : 'Tempo esgotado';

        playerMarker.bindTooltip(
          `${playerGuess.playerName}${isMe ? ' (Você)' : ''} — ${formatScorePtBr(playerGuess.score)} pts (${distLabel})`,
          {
            direction: 'top',
            offset: [0, -16],
          },
        );
      });

      if (allPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(allPoints), {
          padding: [72, 72],
          maxZoom: 18,
          animate: false,
        });
      } else {
        map.setView(actualLatLng, 17, { animate: false });
      }
    } else if (result.guess) {
      const guessLatLng: L.LatLngTuple = [result.guess.lat, result.guess.lng];
      const lineColor = getScoreTierColor(targetScore, maxScore);

      // Dashed polyline connecting guess and actual location
      L.polyline([guessLatLng, actualLatLng], {
        color: '#0d0c1d',
        weight: 6,
        opacity: 0.55,
        dashArray: '8, 8',
      }).addTo(map);

      L.polyline([guessLatLng, actualLatLng], {
        color: lineColor,
        weight: 3.2,
        opacity: 0.96,
        dashArray: '8, 8',
      }).addTo(map);

      // Player guess marker
      const guessMarker = L.marker(guessLatLng, {
        icon: createGuessPinIcon(),
        zIndexOffset: 150,
      }).addTo(map);

      guessMarker.bindTooltip('Seu palpite', {
        direction: 'top',
        offset: [0, -16],
      });

      // Midpoint distance pill if pins aren't directly stacked
      if (result.distanceMeters !== null && result.distanceMeters >= 18) {
        const midLat = (guessLatLng[0] + actualLatLng[0]) / 2;
        const midLng = (guessLatLng[1] + actualLatLng[1]) / 2;
        L.marker([midLat, midLng], {
          icon: createDistanceLabelIcon(formatDistancePtBr(result.distanceMeters)),
          interactive: false,
          zIndexOffset: 250,
        }).addTo(map);
      }

      const pairBounds = L.latLngBounds([guessLatLng, actualLatLng]);
      map.fitBounds(pairBounds, {
        padding: [72, 72],
        maxZoom: 18,
        animate: false,
      });
    } else {
      map.setView(actualLatLng, 17, { animate: false });
    }

    mapRef.current = map;

    let rafId: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        map.invalidateSize({ animate: false });
      });
    });
    resizeObserver.observe(container);

    const initTimer = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 120);

    return () => {
      window.clearTimeout(initTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      tileLayerRef.current = null;
      appliedLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // Rebuild map cleanly when round result, multiplayer guesses, or campus bounds change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    result,
    multiplayerGuesses,
    currentPlayerId,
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

  // Swap tile layer dynamically without resetting zoom/pins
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

  // Keyboard shortcuts: Space / Enter -> next round (when allowed), S -> toggle OSM/Satellite
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) {
        return;
      }

      if (event.code === 'Space' || event.key === 'Enter') {
        if (!canAdvance) return;
        event.preventDefault();
        onNextRound();
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        toggleMapLayer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canAdvance, onNextRound, toggleMapLayer]);

  const isPerfect = targetScore >= maxScore;
  const isNearPerfect = targetScore >= 4900;

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#0d0c1d] text-white">
      {/* Top Interactive Result Map */}
      <div className="relative h-[52vh] min-h-[300px] w-full sm:h-[58vh]">
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Top-left round status pill */}
        <div className="pointer-events-none absolute top-4 left-14 z-[450] flex flex-wrap items-center gap-2">
          <div className="hud-pill flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-bold tracking-wider uppercase">
            <Compass className="h-4 w-4 text-[#7c5cff]" />
            <span className="text-slate-300">Rodada</span>
            <span className="font-mono-num text-white">
              {roundNumber} / {totalRounds}
            </span>
          </div>
          {isMultiplayer && (
            <div className="hud-pill flex items-center gap-1.5 rounded-full border-[#7c5cff]/45 px-3 py-1.5 text-xs font-bold text-[#c4b5fd]">
              <Users className="h-3.5 w-3.5 text-[#7c5cff]" />
              <span>{multiplayerLeaderboard.length} na sala</span>
            </div>
          )}
          {isNearPerfect && (
            <div className="flex items-center gap-1.5 rounded-full border border-[#feca57]/60 bg-[#feca57]/20 px-3 py-1.5 text-xs font-extrabold tracking-wide text-[#feca57] uppercase backdrop-blur-md shadow-lg">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isPerfect ? '5K Perfeito!' : 'Quase Perfeito!'}</span>
            </div>
          )}
        </div>

        {/* Top-right map controls: OSM / Satellite + Recenter */}
        <div className="absolute top-4 right-4 z-[450] flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMapLayer}
            title="Alternar Mapa / Satélite (S)"
            className={[
              'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold backdrop-blur-md transition-colors shadow-lg cursor-pointer',
              activeLayer === 'satellite'
                ? 'border-[#6cd42a]/60 bg-[#56b949]/25 text-[#a7f37a]'
                : 'border-white/15 bg-[#0d0c1d]/85 text-slate-100 hover:bg-[#1f1c3a]',
            ].join(' ')}
          >
            {activeLayer === 'satellite' ? (
              <>
                <MapIcon className="h-4 w-4" />
                <span>Mapa OSM</span>
              </>
            ) : (
              <>
                <Satellite className="h-4 w-4" />
                <span>Satélite</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={fitResultBounds}
            title={
              isMultiplayer
                ? 'Enquadrar todos os palpites e local real'
                : 'Enquadrar palpite e local real'
            }
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0d0c1d]/85 text-slate-200 backdrop-blur-md transition-colors hover:bg-[#1f1c3a] hover:text-white shadow-lg cursor-pointer"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom-left legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[450] hidden max-w-[75vw] flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0d0c1d]/82 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md sm:flex">
          {isMultiplayer ? (
            <>
              {multiplayerLeaderboard.slice(0, 5).map((p) => (
                <span key={p.playerId} className="flex items-center gap-1.5">
                  <span
                    style={{ backgroundColor: p.playerColor }}
                    className="h-2.5 w-2.5 rounded-full ring-2 ring-white/80"
                  />
                  <span className="max-w-[90px] truncate">
                    {p.playerName}
                    {p.playerId === currentPlayerId ? ' (Você)' : ''}
                  </span>
                </span>
              ))}
              {multiplayerLeaderboard.length > 5 && (
                <span className="text-slate-400">
                  +{multiplayerLeaderboard.length - 5}
                </span>
              )}
            </>
          ) : (
            result.guess && (
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7c5cff] ring-2 ring-white/80" />
                Seu palpite
              </span>
            )
          )}
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#feca57] ring-2 ring-white/80" />
            Local real
          </span>
        </div>
      </div>

      {/* Bottom Dark-Cosmic Score & Discovery Panel */}
      <div className="bg-cosmic-mesh relative flex flex-1 flex-col justify-between border-t border-white/10 px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
          {/* Score Hero + Distance */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-4xl font-black tracking-tight text-[#feca57] sm:text-5xl font-mono-num">
                {formatScorePtBr(animatedScore)}
              </span>
              <span className="text-sm font-bold tracking-wider text-slate-400 uppercase sm:text-base">
                / {formatScorePtBr(maxScore)} pts
              </span>
            </div>

            {/* Score Progress Bar */}
            <div className="mt-3 h-3.5 w-full max-w-lg overflow-hidden rounded-full border border-white/10 bg-[#16142c] p-0.5 shadow-inner">
              <div
                style={{ width: `${barWidthPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#feca57] via-[#8ee03e] to-[#56b949] transition-[width] duration-700 ease-out shadow-[0_0_16px_rgba(108,212,42,0.5)]"
              />
            </div>

            {/* Clear Distance Message */}
            <div className="mt-3 text-sm text-slate-200 sm:text-base">
              {result.guess && result.distanceMeters !== null ? (
                <p>
                  Seu palpite ficou a{' '}
                  <strong className="font-mono-num font-bold text-white">
                    {formatDistancePtBr(result.distanceMeters)}
                  </strong>{' '}
                  do local real
                  {result.timedOut && (
                    <span className="ml-2 inline-flex items-center rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
                      Tempo esgotado — pin enviado automaticamente
                    </span>
                  )}
                </p>
              ) : (
                <p className="inline-flex items-center gap-2 font-semibold text-[#ff6b6b]">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Tempo esgotado! Nenhum palpite foi marcado no mapa.</span>
                </p>
              )}
            </div>
          </div>

          {/* Multiplayer Compact Round & Overall Leaderboard */}
          {isMultiplayer && multiplayerLeaderboard.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#16142c]/92 shadow-lg">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 sm:px-5">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#7c5cff]" />
                  <h3 className="font-display text-xs font-extrabold tracking-wider text-white uppercase sm:text-sm">
                    Placar da Rodada &amp; Geral
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  Rodada {roundNumber} / {totalRounds}
                </span>
              </div>

              <div className="divide-y divide-white/8">
                {multiplayerLeaderboard.map((entry, idx) => {
                  const isMe = Boolean(currentPlayerId && entry.playerId === currentPlayerId);
                  const isLeader = idx === 0 && entry.roundScore > 0;
                  const scoreColor = getScoreTierColor(entry.roundScore, maxScore);

                  return (
                    <div
                      key={entry.playerId}
                      className={[
                        'flex items-center justify-between gap-3 px-4 py-2.5 text-sm sm:px-5',
                        isMe
                          ? 'bg-[#7c5cff]/18 ring-1 ring-inset ring-[#7c5cff]/45'
                          : isLeader
                            ? 'bg-[#feca57]/[0.06]'
                            : '',
                      ].join(' ')}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="w-6 text-center font-mono-num text-xs font-extrabold text-slate-400">
                          {isLeader ? (
                            <Crown className="mx-auto h-4 w-4 text-[#feca57]" />
                          ) : (
                            `#${idx + 1}`
                          )}
                        </span>

                        <span
                          style={{ backgroundColor: entry.playerColor }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-white/85 font-display text-[11px] font-extrabold text-white shadow"
                        >
                          {getInitials(entry.playerName)}
                        </span>

                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate font-semibold text-white">
                            {entry.playerName}
                          </span>
                          {isMe && (
                            <span className="shrink-0 rounded-full bg-[#7c5cff]/35 px-2 py-0.5 text-[10px] font-bold text-[#ddd6fe] uppercase">
                              Você
                            </span>
                          )}
                          {entry.isHost && (
                            <span className="hidden shrink-0 rounded-full bg-[#feca57]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#feca57] uppercase sm:inline">
                              Host
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-right">
                        <span
                          className={[
                            'hidden font-mono-num text-xs font-semibold sm:inline',
                            entry.distanceMeters === null ? 'text-[#ff6b6b]' : 'text-slate-300',
                          ].join(' ')}
                        >
                          {entry.distanceMeters !== null
                            ? formatDistancePtBr(entry.distanceMeters)
                            : 'Sem chute'}
                        </span>

                        <div className="w-20">
                          <span
                            style={{ color: scoreColor }}
                            className="font-mono-num text-sm font-extrabold"
                          >
                            +{formatScorePtBr(entry.roundScore)}
                          </span>
                          <span className="block font-mono-num text-[10px] text-slate-400 sm:hidden">
                            {entry.distanceMeters !== null
                              ? formatDistancePtBr(entry.distanceMeters)
                              : 'Sem chute'}
                          </span>
                        </div>

                        <div className="w-24 border-l border-white/10 pl-3">
                          <span className="block font-mono-num text-xs font-bold text-[#feca57]">
                            {formatScorePtBr(entry.totalScore)}
                          </span>
                          <span className="block text-[10px] text-slate-400">total</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* UFSC Location Discovery Card + Primary CTA */}
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
            {/* Location Details */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#16142c]/90 p-4 sm:p-5 lg:col-span-8 shadow-lg">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#7c5cff]/45 bg-[#7c5cff]/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#c4b5fd] uppercase">
                    {result.location.category}
                  </span>

                  {/* Difficulty Badge */}
                  <span
                    className={[
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider uppercase',
                      difficultyBadge.className,
                    ].join(' ')}
                  >
                    <span aria-hidden="true">{difficultyBadge.emoji}</span>
                    <span>{difficultyBadge.label}</span>
                  </span>

                  <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 font-mono-num">
                    <Clock className="h-3 w-3 text-slate-400" />
                    {formatTimeMmSs(result.timeSpentSeconds)}
                  </span>
                  {result.movesCount > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                      <Footprints className="h-3 w-3 text-slate-400" />
                      {result.movesCount} {result.movesCount === 1 ? 'passo' : 'passos'}
                    </span>
                  )}
                  {result.hintsUsed > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                      <Lightbulb className="h-3 w-3" />
                      {result.hintsUsed} {result.hintsUsed === 1 ? 'dica' : 'dicas'}
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {result.location.name}
                </h2>

                {result.location.funFact && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    <span className="font-semibold text-[#feca57]">Curiosidade UFSC: </span>
                    {result.location.funFact}
                  </p>
                )}
              </div>

              {result.location.credit && (
                <div className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-xs text-slate-400">
                  <Camera className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <span className="truncate">Crédito da foto: {result.location.credit}</span>
                </div>
              )}
            </div>

            {/* Action Column */}
            <div className="flex flex-col justify-center gap-3 lg:col-span-4">
              {canAdvance ? (
                <>
                  <button
                    type="button"
                    onClick={onNextRound}
                    className="btn-guess flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm sm:text-base"
                  >
                    {isLastRound ? (
                      <>
                        <Trophy className="h-5 w-5 shrink-0" />
                        <span>{isMultiplayer ? 'VER PÓDIO FINAL' : 'VER RESULTADO FINAL'}</span>
                        <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono-num text-[11px] font-bold tracking-normal text-white/95">
                          ESPAÇO
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {isMultiplayer ? 'PRÓXIMA RODADA PARA TODOS' : 'PRÓXIMA RODADA'}
                        </span>
                        <span className="rounded-md bg-black/25 px-1.5 py-0.5 font-mono-num text-[11px] font-bold tracking-normal text-white/95">
                          ESPAÇO
                        </span>
                        <ArrowRight className="h-5 w-5 shrink-0" />
                      </>
                    )}
                  </button>
                  <p className="text-center text-xs text-slate-400">
                    Pressione{' '}
                    <kbd className="rounded border border-white/15 bg-white/10 px-1.5 py-0.5 font-mono-num text-[11px] text-slate-200">
                      ESPAÇO
                    </kbd>{' '}
                    para continuar
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#7c5cff]/40 bg-[#16142c]/95 px-5 py-5 text-center shadow-lg">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#ddd6fe]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#7c5cff]" />
                    <span>Aguardando o Host avançar...</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    A próxima tela abrirá automaticamente para todos da sala.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
