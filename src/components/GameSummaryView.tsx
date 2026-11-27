import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import confetti from 'canvas-confetti';
import {
  Award,
  Check,
  Clock,
  Copy,
  Crosshair,
  Crown,
  Home,
  Loader2,
  LogOut,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Satellite,
  Share2,
  Sparkles,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import type {
  CampusBounds,
  Difficulty,
  GameMode,
  GameSession,
  MapLayerType,
  MoveRule,
  MultiplayerPlayer,
  RoundResult,
} from '../types/game';
import { getDifficultyMeta } from '../utils/scoring';

export interface UfscRankBadge {
  title: string;
  tier?: string;
  emoji?: string;
}

export interface GameSummaryViewProps {
  session: GameSession;
  campusBounds: CampusBounds;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  /** Optional rank badge; calculated automatically from score ratio if omitted */
  rank?: UfscRankBadge;
  /** Optional custom shareable text for "COPIAR RESULTADO" */
  shareText?: string;
  /** Optional custom challenge URL for "DESAFIAR AMIGO" */
  challengeUrl?: string;
  /** Optional highlight badge when player achieved a new personal best */
  isNewHighScore?: boolean;
  /** Optional controlled map layer ('osm' | 'satellite') */
  mapLayer?: MapLayerType;
  onMapLayerChange?: (layer: MapLayerType) => void;
  /** Optional multiplayer final players list for podium & room ranking */
  multiplayerPlayers?: MultiplayerPlayer[];
  /** Current local player ID in multiplayer mode */
  currentPlayerId?: string;
  /** Whether the local player is the room host in multiplayer mode */
  isHost?: boolean;
  /** Callback for the room host to launch a rematch with the whole room */
  onRematch?: () => void;
}

const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

const ESRI_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_ATTRIBUTION = 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics';

const ROUND_EMOJI_NUMBERS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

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

function getMoveRuleLabel(rule: MoveRule): string {
  switch (rule) {
    case 'move':
      return 'Move';
    case 'no-move':
      return 'No Move';
    case 'nmpz':
      return 'NMPZ';
  }
}

function getGameModeLabel(mode: GameMode): string {
  switch (mode) {
    case 'classic':
      return 'Clássico';
    case 'daily':
      return 'Desafio Diário';
    case 'challenge':
      return 'Desafio Seed';
    case 'multiplayer':
      return 'Multiplayer Online';
  }
}

function getScoreColor(score: number, maxScore: number): string {
  const ratio = maxScore > 0 ? score / maxScore : 0;
  if (ratio >= 0.9) return '#6cd42a';
  if (ratio >= 0.6) return '#feca57';
  if (ratio >= 0.3) return '#fb923c';
  return '#ff5252';
}

function getScoreEmoji(score: number): string {
  if (score >= 4500) return '🟩';
  if (score >= 3000) return '🟨';
  if (score >= 1500) return '🟧';
  return '🟥';
}

function getDifficultyBadgeStyle(difficulty: Difficulty): { label: string; emoji: string; className: string } {
  const meta = getDifficultyMeta(difficulty);
  if (difficulty === 'impossible') {
    return {
      label: meta.label,
      emoji: meta.emoji,
      className:
        'border-fuchsia-400/60 bg-gradient-to-r from-purple-600/35 to-rose-600/35 text-rose-100 shadow-[0_0_10px_rgba(232,121,249,0.3)]',
    };
  }
  return {
    label: meta.label,
    emoji: meta.emoji,
    className: meta.badgeClass,
  };
}

function computeUfscRank(totalScore: number, maxTotalScore: number): UfscRankBadge {
  const ratio = maxTotalScore > 0 ? totalScore / maxTotalScore : 0;
  if (ratio >= 0.98) {
    return { title: 'Lenda do Campus Trindade', tier: 'Platina', emoji: '👑' };
  }
  if (ratio >= 0.84) {
    return { title: 'Veterano de Todos os Centros', tier: 'Ouro', emoji: '🥇' };
  }
  if (ratio >= 0.66) {
    return { title: 'Sobrevivente da Fila do RU', tier: 'Prata', emoji: '🥈' };
  }
  if (ratio >= 0.44) {
    return { title: 'Frequentador da BU', tier: 'Bronze', emoji: '🥉' };
  }
  return { title: 'Calouro Perdido no CTC', tier: 'Calouro', emoji: '🧭' };
}

function buildDefaultChallengeUrl(session: GameSession): string {
  if (typeof window === 'undefined') {
    return `?seed=${encodeURIComponent(session.config.seed)}&rule=${session.config.moveRule}&time=${session.config.timerSeconds}`;
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('room');
  url.searchParams.set('seed', session.config.seed);
  url.searchParams.set('rule', session.config.moveRule);
  if (session.config.timerSeconds > 0) {
    url.searchParams.set('time', String(session.config.timerSeconds));
  } else {
    url.searchParams.delete('time');
  }
  if (session.config.difficultyFilter && session.config.difficultyFilter !== 'all') {
    url.searchParams.set('diff', session.config.difficultyFilter);
  } else {
    url.searchParams.delete('diff');
  }
  return url.toString();
}

function buildDefaultShareText(session: GameSession, challengeUrl: string): string {
  const modeLabel = getGameModeLabel(session.config.mode);
  const ruleLabel = getMoveRuleLabel(session.config.moveRule);
  const lines = [
    `🗺️ UFSCGuessr — Campus Trindade (${modeLabel} • ${ruleLabel})`,
    `🏆 ${formatScorePtBr(session.totalScore)} / ${formatScorePtBr(session.maxTotalScore)} pts`,
    ...session.results.map((r, idx) => {
      const numEmoji = ROUND_EMOJI_NUMBERS[idx] ?? `${idx + 1}.`;
      const distStr =
        r.distanceMeters !== null ? formatDistancePtBr(r.distanceMeters) : 'Tempo esgotado';
      return `${numEmoji} ${getScoreEmoji(r.score)} ${formatScorePtBr(r.score)} pts (${distStr}) — ${r.location.name}`;
    }),
    `🔗 Jogue a mesma partida: ${challengeUrl}`,
  ];
  return lines.join('\n');
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function createNumberedMarkerIcon(
  roundNumber: number,
  variant: 'guess' | 'actual',
  isHighlighted: boolean,
  isDimmed: boolean,
): L.DivIcon {
  const size = isHighlighted ? 34 : 28;
  const opacity = isDimmed ? 0.4 : 1;
  const badgeClass =
    variant === 'actual' ? 'ufsc-pin-badge--gold' : 'ufsc-pin-badge--guess';
  const textColor = variant === 'actual' ? '#0d0c1d' : '#ffffff';
  const ring = isHighlighted
    ? 'box-shadow:0 0 0 4px rgba(254,202,87,0.45),0 8px 20px rgba(0,0,0,0.65);'
    : '';

  return L.divIcon({
    className: variant === 'actual' ? 'ufsc-marker-actual' : 'ufsc-marker-guess',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div class="ufsc-pin-badge ${badgeClass}" style="
        width:${size}px;
        height:${size}px;
        opacity:${opacity};
        color:${textColor};
        font-family:'JetBrains Mono',monospace;
        font-size:${isHighlighted ? 14 : 12}px;
        font-weight:800;
        transition:opacity 180ms ease,transform 180ms ease;
        ${ring}
      ">${roundNumber}</div>
    `,
  });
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

interface MapRoundLayers {
  actualMarker: L.Marker;
  guessMarker: L.Marker | null;
  polyline: L.Polyline | null;
  outlinePolyline: L.Polyline | null;
  result: RoundResult;
}

export default function GameSummaryView({
  session,
  campusBounds,
  onPlayAgain,
  onBackToLobby,
  rank: rankProp,
  shareText: shareTextProp,
  challengeUrl: challengeUrlProp,
  isNewHighScore = false,
  mapLayer: controlledLayer,
  onMapLayerChange,
  multiplayerPlayers,
  currentPlayerId,
  isHost,
  onRematch,
}: GameSummaryViewProps) {
  const isMultiplayer = Boolean(multiplayerPlayers && multiplayerPlayers.length > 0);

  const [internalLayer, setInternalLayer] = useState<MapLayerType>('osm');
  const [selectedRoundIdx, setSelectedRoundIdx] = useState<number | null>(null);
  const [copiedResult, setCopiedResult] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const activeLayer = controlledLayer ?? internalLayer;

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const appliedLayerRef = useRef<MapLayerType | null>(null);
  const roundLayersRef = useRef<MapRoundLayers[]>([]);

  const sortedMultiplayerPlayers = useMemo(() => {
    if (!multiplayerPlayers || multiplayerPlayers.length === 0) return [];
    return [...multiplayerPlayers].sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (a.totalDistanceMeters !== b.totalDistanceMeters) {
        return a.totalDistanceMeters - b.totalDistanceMeters;
      }
      return Number(b.isHost) - Number(a.isHost);
    });
  }, [multiplayerPlayers]);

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

  const resolvedRank = useMemo(
    () => rankProp ?? computeUfscRank(session.totalScore, session.maxTotalScore),
    [rankProp, session.totalScore, session.maxTotalScore],
  );

  const resolvedChallengeUrl = useMemo(
    () => challengeUrlProp ?? buildDefaultChallengeUrl(session),
    [challengeUrlProp, session],
  );

  const resolvedShareText = useMemo(
    () => shareTextProp ?? buildDefaultShareText(session, resolvedChallengeUrl),
    [shareTextProp, session, resolvedChallengeUrl],
  );

  // Derived personal statistics
  const stats = useMemo(() => {
    const guessedDistances = session.results
      .map((r) => r.distanceMeters)
      .filter((d): d is number => d !== null);

    const avgDistance =
      guessedDistances.length > 0
        ? guessedDistances.reduce((acc, d) => acc + d, 0) / guessedDistances.length
        : null;

    const totalTime = session.results.reduce((acc, r) => acc + r.timeSpentSeconds, 0);

    const bestRound = session.results.reduce<RoundResult | null>((best, curr) => {
      if (!best || curr.score > best.score) return curr;
      return best;
    }, null);

    const perfectCount = session.results.filter(
      (r) => r.score >= (r.maxScore || 5000),
    ).length;

    return { avgDistance, totalTime, bestRound, perfectCount };
  }, [session.results]);

  // Celebrate multiplayer victory if current player finished #1
  useEffect(() => {
    if (!isMultiplayer || sortedMultiplayerPlayers.length === 0) return;
    const winner = sortedMultiplayerPlayers[0];
    if (!winner || (currentPlayerId && winner.id !== currentPlayerId)) return;

    const timer = window.setTimeout(() => {
      confetti({
        particleCount: 100,
        spread: 82,
        origin: { y: 0.55 },
        colors: ['#feca57', '#6cd42a', '#7c5cff', '#ffffff'],
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [isMultiplayer, sortedMultiplayerPlayers, currentPlayerId, session.id]);

  const fitAllRounds = useCallback(
    (animate = true) => {
      const map = mapRef.current;
      if (!map) return;

      const points: L.LatLngTuple[] = [];
      for (const r of session.results) {
        points.push([r.location.lat, r.location.lng]);
        if (r.guess) {
          points.push([r.guess.lat, r.guess.lng]);
        }
      }

      if (points.length >= 2) {
        const allBounds = L.latLngBounds(points);
        if (animate) {
          map.flyToBounds(allBounds, { padding: [56, 56], maxZoom: 17.5, duration: 0.65 });
        } else {
          map.fitBounds(allBounds, { padding: [56, 56], maxZoom: 17.5, animate: false });
        }
      } else {
        map.setView(
          [campusBounds.center.lat, campusBounds.center.lng],
          campusBounds.defaultZoom ?? 16,
          { animate },
        );
      }
    },
    [session.results, campusBounds],
  );

  const handleSelectRound = useCallback(
    (index: number) => {
      setSelectedRoundIdx((prev) => {
        const next = prev === index ? null : index;
        const map = mapRef.current;
        if (!map) return next;

        if (next === null) {
          fitAllRounds(true);
          return null;
        }

        const round = session.results[next];
        if (!round) return next;

        const actual: L.LatLngTuple = [round.location.lat, round.location.lng];
        if (round.guess) {
          const guess: L.LatLngTuple = [round.guess.lat, round.guess.lng];
          const pairBounds = L.latLngBounds([guess, actual]);
          map.flyToBounds(pairBounds, {
            padding: [72, 72],
            maxZoom: 18.5,
            duration: 0.65,
          });
        } else {
          map.flyTo(actual, 17.5, { duration: 0.65 });
        }

        return next;
      });
    },
    [session.results, fitAllRounds],
  );

  // Initialize consolidated summary Leaflet map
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

    const layers: MapRoundLayers[] = [];

    session.results.forEach((result, idx) => {
      const roundNum = idx + 1;
      const actualLatLng: L.LatLngTuple = [result.location.lat, result.location.lng];
      const lineColor = getScoreColor(result.score, result.maxScore || 5000);
      const distText =
        result.distanceMeters !== null
          ? formatDistancePtBr(result.distanceMeters)
          : 'Tempo esgotado';

      let outlinePolyline: L.Polyline | null = null;
      let polyline: L.Polyline | null = null;
      let guessMarker: L.Marker | null = null;

      if (result.guess) {
        const guessLatLng: L.LatLngTuple = [result.guess.lat, result.guess.lng];

        outlinePolyline = L.polyline([guessLatLng, actualLatLng], {
          color: '#0d0c1d',
          weight: 5.5,
          opacity: 0.5,
          dashArray: '8, 8',
        }).addTo(map);

        polyline = L.polyline([guessLatLng, actualLatLng], {
          color: lineColor,
          weight: 3,
          opacity: 0.92,
          dashArray: '8, 8',
        }).addTo(map);

        guessMarker = L.marker(guessLatLng, {
          icon: createNumberedMarkerIcon(roundNum, 'guess', false, false),
          zIndexOffset: 100 + roundNum,
        }).addTo(map);

        guessMarker.bindTooltip(
          `Palpite #${roundNum} • ${distText} (${formatScorePtBr(result.score)} pts)`,
          { direction: 'top', offset: [0, -14] },
        );

        guessMarker.on('click', () => handleSelectRound(idx));
      }

      const actualMarker = L.marker(actualLatLng, {
        icon: createNumberedMarkerIcon(roundNum, 'actual', false, false),
        zIndexOffset: 200 + roundNum,
      }).addTo(map);

      actualMarker.bindTooltip(
        `#${roundNum} ${result.location.name} • ${formatScorePtBr(result.score)} pts`,
        { direction: 'top', offset: [0, -14] },
      );

      actualMarker.on('click', () => handleSelectRound(idx));

      layers.push({
        actualMarker,
        guessMarker,
        polyline,
        outlinePolyline,
        result,
      });
    });

    roundLayersRef.current = layers;
    mapRef.current = map;

    const allPoints: L.LatLngTuple[] = [];
    for (const r of session.results) {
      allPoints.push([r.location.lat, r.location.lng]);
      if (r.guess) allPoints.push([r.guess.lat, r.guess.lng]);
    }
    if (allPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(allPoints), {
        padding: [56, 56],
        maxZoom: 17.5,
        animate: false,
      });
    }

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
      roundLayersRef.current = [];
      tileLayerRef.current = null;
      appliedLayerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // Rebuild cleanly when session results or bounds change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    session.id,
    session.results,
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

  // Swap tile layer dynamically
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

  // Update visual highlight on markers & dashed lines when a round is selected
  useEffect(() => {
    roundLayersRef.current.forEach((entry, idx) => {
      const roundNum = idx + 1;
      const hasSelection = selectedRoundIdx !== null;
      const isHighlighted = selectedRoundIdx === idx;
      const isDimmed = hasSelection && !isHighlighted;

      entry.actualMarker.setIcon(
        createNumberedMarkerIcon(roundNum, 'actual', isHighlighted, isDimmed),
      );
      entry.actualMarker.setZIndexOffset(isHighlighted ? 500 : 200 + roundNum);

      if (entry.guessMarker) {
        entry.guessMarker.setIcon(
          createNumberedMarkerIcon(roundNum, 'guess', isHighlighted, isDimmed),
        );
        entry.guessMarker.setZIndexOffset(isHighlighted ? 450 : 100 + roundNum);
      }

      if (entry.polyline) {
        entry.polyline.setStyle({
          weight: isHighlighted ? 4.5 : 3,
          opacity: isDimmed ? 0.22 : 0.95,
        });
      }

      if (entry.outlinePolyline) {
        entry.outlinePolyline.setStyle({
          weight: isHighlighted ? 7.5 : 5.5,
          opacity: isDimmed ? 0.12 : 0.52,
        });
      }
    });
  }, [selectedRoundIdx]);

  // Keyboard shortcut S -> toggle map layer
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) {
        return;
      }
      if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        toggleMapLayer();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleMapLayer]);

  const handleCopyResult = async () => {
    const ok = await copyTextToClipboard(resolvedShareText);
    if (ok) {
      setCopiedResult(true);
      window.setTimeout(() => setCopiedResult(false), 2500);
    }
  };

  const handleCopyChallenge = async () => {
    const ok = await copyTextToClipboard(resolvedChallengeUrl);
    if (ok) {
      setCopiedChallenge(true);
      window.setTimeout(() => setCopiedChallenge(false), 2500);
    }
  };

  const formatPlayerAvgDistance = (player: MultiplayerPlayer): string => {
    if (player.totalScore === 0 && player.totalDistanceMeters === 0) {
      return '—';
    }
    const roundsCount = Math.max(1, player.roundScores.length || session.results.length || 1);
    return formatDistancePtBr(player.totalDistanceMeters / roundsCount);
  };

  const totalPct =
    session.maxTotalScore > 0
      ? Math.min(100, Math.max(0, (session.totalScore / session.maxTotalScore) * 100))
      : 0;

  // Top 3 podium entries (ordered visually as 2nd, 1st, 3rd on desktop)
  const podiumTop3 = sortedMultiplayerPlayers.slice(0, 3);

  return (
    <div className="bg-cosmic-mesh min-h-screen w-full text-white">
      {/* Top Consolidated 5-Round Leaflet Map */}
      <div className="relative h-[44vh] min-h-[300px] max-h-[500px] w-full border-b border-white/10">
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Top-left info pill */}
        <div className="pointer-events-none absolute top-4 left-14 z-[450] flex flex-wrap items-center gap-2">
          <div className="hud-pill flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase">
            <MapPin className="h-3.5 w-3.5 text-[#feca57]" />
            <span>Resumo das {session.results.length} Rodadas</span>
          </div>

          {selectedRoundIdx !== null && (
            <button
              type="button"
              onClick={() => {
                setSelectedRoundIdx(null);
                fitAllRounds(true);
              }}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#7c5cff]/60 bg-[#7c5cff]/90 px-3 py-1.5 text-xs font-bold text-white shadow-lg transition hover:bg-[#6340f2] cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Ver todas</span>
            </button>
          )}
        </div>

        {/* Top-right controls: OSM / Satellite + Fit All */}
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
            onClick={() => {
              setSelectedRoundIdx(null);
              fitAllRounds(true);
            }}
            title="Enquadrar todas as rodadas"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#0d0c1d]/85 text-slate-200 backdrop-blur-md transition-colors hover:bg-[#1f1c3a] hover:text-white shadow-lg cursor-pointer"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom-left legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[450] hidden items-center gap-4 rounded-xl border border-white/10 bg-[#0d0c1d]/80 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-md sm:flex">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7c5cff] ring-2 ring-white/80" />
            Seu palpite (1–{session.results.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#feca57] ring-2 ring-white/80" />
            Local real (1–{session.results.length})
          </span>
          <span className="text-slate-400">• Clique em uma rodada abaixo para dar zoom</span>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-7 sm:px-8 sm:py-9">
        {/* Multiplayer Podium & Room Ranking */}
        {isMultiplayer && sortedMultiplayerPlayers.length > 0 && (
          <section className="overflow-hidden rounded-3xl border border-[#feca57]/30 bg-[#16142c]/95 p-6 sm:p-8 shadow-[0_18px_48px_-12px_rgba(7,6,18,0.82)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 text-[#feca57]" />
                <div>
                  <h2 className="font-display text-xl font-black tracking-wide text-white uppercase sm:text-2xl">
                    Pódio da Sala
                  </h2>
                  <p className="text-xs text-slate-400">
                    Classificação final após {session.results.length} rodadas na UFSC Trindade
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7c5cff]/45 bg-[#7c5cff]/20 px-3 py-1 text-xs font-bold text-[#c4b5fd]">
                <Users className="h-3.5 w-3.5" />
                {sortedMultiplayerPlayers.length}{' '}
                {sortedMultiplayerPlayers.length === 1 ? 'jogador' : 'jogadores'}
              </span>
            </div>

            {/* Visual Top-3 Podium */}
            <div className="mt-6 grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
              {podiumTop3.map((player, index) => {
                const place = index + 1;
                const isMe = Boolean(currentPlayerId && player.id === currentPlayerId);
                const medal = place === 1 ? '🥇' : place === 2 ? '🥈' : '🥉';
                const orderClass =
                  place === 1
                    ? 'sm:order-2'
                    : place === 2
                      ? 'sm:order-1'
                      : 'sm:order-3';
                const cardStyle =
                  place === 1
                    ? 'border-[#feca57]/60 bg-gradient-to-b from-[#feca57]/20 via-[#2b2750]/90 to-[#1f1c3a]/95 sm:py-7 shadow-[0_12px_32px_rgba(254,202,87,0.2)]'
                    : place === 2
                      ? 'border-slate-300/35 bg-gradient-to-b from-slate-300/12 to-[#1f1c3a]/90 sm:py-5'
                      : 'border-amber-600/40 bg-gradient-to-b from-amber-600/15 to-[#1f1c3a]/90 sm:py-4';

                return (
                  <div
                    key={player.id}
                    className={[
                      'relative flex flex-col items-center rounded-2xl border p-5 text-center transition',
                      orderClass,
                      cardStyle,
                      isMe ? 'ring-2 ring-[#7c5cff]' : '',
                    ].join(' ')}
                  >
                    {place === 1 && (
                      <Crown className="mb-1 h-6 w-6 text-[#feca57]" />
                    )}
                    <div className="flex items-center gap-1.5 text-lg font-black">
                      <span aria-hidden="true">{medal}</span>
                      <span className="font-display text-sm tracking-wider text-slate-200 uppercase">
                        {place}º Lugar
                      </span>
                    </div>

                    <div
                      style={{ backgroundColor: player.color }}
                      className="mt-3 flex h-14 w-14 items-center justify-center rounded-full border-3 border-white font-display text-lg font-black text-white shadow-lg"
                    >
                      {getInitials(player.name)}
                    </div>

                    <div className="mt-2.5 flex max-w-full items-center gap-1.5">
                      <span className="truncate font-display text-base font-extrabold text-white">
                        {player.name}
                      </span>
                      {isMe && (
                        <span className="shrink-0 rounded-full bg-[#7c5cff] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                          Você
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 font-mono-num text-2xl font-black text-[#feca57]">
                      {formatScorePtBr(player.totalScore)}
                    </p>
                    <p className="font-mono-num text-xs text-slate-400">
                      / {formatScorePtBr(session.maxTotalScore)} pts • média{' '}
                      {formatPlayerAvgDistance(player)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Full Room Ranking Table */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0c1d]/65">
              <div className="divide-y divide-white/8">
                {sortedMultiplayerPlayers.map((player, idx) => {
                  const place = idx + 1;
                  const isMe = Boolean(currentPlayerId && player.id === currentPlayerId);
                  const pct =
                    session.maxTotalScore > 0
                      ? Math.min(100, Math.max(0, (player.totalScore / session.maxTotalScore) * 100))
                      : 0;
                  const placeIcon =
                    place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : `#${place}`;

                  return (
                    <div
                      key={player.id}
                      className={[
                        'flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5',
                        isMe ? 'bg-[#7c5cff]/18 ring-1 ring-inset ring-[#7c5cff]/50' : '',
                      ].join(' ')}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-7 text-center font-mono-num text-sm font-extrabold text-slate-300">
                          {placeIcon}
                        </span>
                        <span
                          style={{ backgroundColor: player.color }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white/85 font-display text-xs font-extrabold text-white shadow"
                        >
                          {getInitials(player.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-white">
                              {player.name}
                            </span>
                            {isMe && (
                              <span className="shrink-0 rounded-full bg-[#7c5cff]/40 px-2 py-0.5 text-[10px] font-bold text-[#ddd6fe] uppercase">
                                Você
                              </span>
                            )}
                            {player.isHost && (
                              <span className="shrink-0 rounded-full bg-[#feca57]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#feca57] uppercase">
                                Host
                              </span>
                            )}
                            {!player.connected && (
                              <span className="shrink-0 rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                                Offline
                              </span>
                            )}
                          </div>
                          <p className="font-mono-num text-xs text-slate-400">
                            Distância média: {formatPlayerAvgDistance(player)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 pl-10 sm:justify-end sm:pl-0">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-[#16142c]">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-[#feca57] to-[#6cd42a]"
                          />
                        </div>
                        <div className="w-28 text-right font-mono-num">
                          <span className="text-base font-extrabold text-[#feca57]">
                            {formatScorePtBr(player.totalScore)}
                          </span>
                          <span className="ml-1 text-xs text-slate-400">pts</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Hero Score & Rank Panel */}
        <section className="rounded-3xl border border-white/10 bg-[#16142c]/90 p-6 sm:p-8 shadow-[0_18px_48px_-12px_rgba(7,6,18,0.78)]">
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            {/* Total Score + Bar */}
            <div className="flex w-full flex-col items-center text-center md:items-start md:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <span className="rounded-full border border-[#7c5cff]/40 bg-[#7c5cff]/20 px-3 py-0.5 text-xs font-bold tracking-wider text-[#c4b5fd] uppercase">
                  {getGameModeLabel(session.config.mode)}
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-0.5 text-xs font-bold tracking-wider text-slate-200 uppercase">
                  {getMoveRuleLabel(session.config.moveRule)}
                </span>
                {session.config.difficultyFilter && session.config.difficultyFilter !== 'all' && (
                  <span
                    className={[
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase',
                      getDifficultyBadgeStyle(session.config.difficultyFilter).className,
                    ].join(' ')}
                  >
                    <span>{getDifficultyBadgeStyle(session.config.difficultyFilter).emoji}</span>
                    <span>{getDifficultyBadgeStyle(session.config.difficultyFilter).label}</span>
                  </span>
                )}
                {session.config.timerSeconds > 0 && (
                  <span className="rounded-full border border-white/15 bg-white/5 px-3 py-0.5 font-mono-num text-xs font-semibold text-slate-300">
                    {session.config.timerSeconds}s / rodada
                  </span>
                )}
                {isNewHighScore && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#feca57]/60 bg-[#feca57]/20 px-3 py-0.5 text-xs font-extrabold tracking-wide text-[#feca57] uppercase">
                    <Sparkles className="h-3.5 w-3.5" />
                    Novo Recorde!
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-3">
                <span className="font-display text-5xl font-black tracking-tight text-[#feca57] sm:text-6xl font-mono-num">
                  {formatScorePtBr(session.totalScore)}
                </span>
                <span className="text-lg font-bold text-slate-400 font-mono-num sm:text-xl">
                  / {formatScorePtBr(session.maxTotalScore)}
                </span>
              </div>

              {/* Overall progress bar */}
              <div className="mt-4 h-3.5 w-full max-w-md overflow-hidden rounded-full border border-white/10 bg-[#0d0c1d] p-0.5">
                <div
                  style={{ width: `${totalPct}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#feca57] via-[#8ee03e] to-[#56b949] shadow-[0_0_18px_rgba(108,212,42,0.45)]"
                />
              </div>
            </div>

            {/* UFSC Rank Badge */}
            <div className="flex shrink-0 flex-col items-center rounded-2xl border border-[#feca57]/35 bg-gradient-to-b from-[#2b2750]/90 to-[#1f1c3a]/90 px-6 py-5 text-center shadow-[0_10px_28px_rgba(5,4,15,0.5)]">
              <div className="text-4xl leading-none" aria-hidden="true">
                {resolvedRank.emoji ?? '🏆'}
              </div>
              {resolvedRank.tier && (
                <span className="mt-2 rounded-full bg-[#feca57]/20 px-2.5 py-0.5 text-[11px] font-extrabold tracking-widest text-[#feca57] uppercase">
                  Patente {resolvedRank.tier}
                </span>
              )}
              <h2 className="mt-1.5 font-display text-base font-extrabold text-white sm:text-lg">
                {resolvedRank.title}
              </h2>
              <span className="mt-1 font-mono-num text-[11px] text-slate-400">
                Seed: {session.config.seed}
              </span>
            </div>
          </div>

          {/* Summary Statistics Grid */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Target className="h-3.5 w-3.5 text-[#7c5cff]" />
                <span>Distância Média</span>
              </div>
              <p className="mt-1 font-mono-num text-xl font-bold text-white">
                {stats.avgDistance !== null ? formatDistancePtBr(stats.avgDistance) : '—'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Trophy className="h-3.5 w-3.5 text-[#feca57]" />
                <span>Melhor Rodada</span>
              </div>
              <p className="mt-1 font-mono-num text-xl font-bold text-[#6cd42a]">
                {stats.bestRound ? `${formatScorePtBr(stats.bestRound.score)} pts` : '—'}
              </p>
              {stats.bestRound && (
                <p className="truncate text-[11px] text-slate-400">
                  {stats.bestRound.location.shortName ?? stats.bestRound.location.name}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Clock className="h-3.5 w-3.5 text-sky-400" />
                <span>Tempo Total</span>
              </div>
              <p className="mt-1 font-mono-num text-xl font-bold text-white">
                {formatTimeMmSs(stats.totalTime)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/60 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                <Award className="h-3.5 w-3.5 text-[#6cd42a]" />
                <span>Acertos 5K</span>
              </div>
              <p className="mt-1 font-mono-num text-xl font-bold text-white">
                {stats.perfectCount}{' '}
                <span className="text-sm font-medium text-slate-400">
                  / {session.results.length}
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Interactive 5-Rounds Breakdown Table */}
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#16142c]/90 shadow-lg">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-6">
            <div>
              <h3 className="font-display text-base font-extrabold tracking-wide text-white uppercase">
                Detalhes das Rodadas
              </h3>
              <p className="text-xs text-slate-400">
                Clique em uma rodada para focar o palpite e o local real no mapa acima
              </p>
            </div>
            {selectedRoundIdx !== null && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRoundIdx(null);
                  fitAllRounds(true);
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10 cursor-pointer"
              >
                Mostrar todas
              </button>
            )}
          </div>

          <div className="divide-y divide-white/8">
            {session.results.map((round, idx) => {
              const roundNum = idx + 1;
              const isSelected = selectedRoundIdx === idx;
              const maxRoundScore = round.maxScore || 5000;
              const pct = Math.min(100, Math.max(0, (round.score / maxRoundScore) * 100));
              const tierColor = getScoreColor(round.score, maxRoundScore);
              const diffBadge = getDifficultyBadgeStyle(round.location.difficulty);

              return (
                <button
                  key={`${round.location.id}-${round.roundIndex}`}
                  type="button"
                  onClick={() => handleSelectRound(idx)}
                  className={[
                    'flex w-full cursor-pointer flex-col gap-3 px-5 py-4 text-left transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-6',
                    isSelected
                      ? 'bg-[#7c5cff]/20 ring-1 ring-inset ring-[#7c5cff]/60'
                      : 'hover:bg-white/[0.04]',
                  ].join(' ')}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      style={{ borderColor: tierColor }}
                      className={[
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-mono-num text-sm font-extrabold',
                        isSelected
                          ? 'bg-[#feca57] text-[#0d0c1d]'
                          : 'bg-[#0d0c1d] text-white',
                      ].join(' ')}
                    >
                      {roundNum}
                    </span>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">
                        {round.location.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{round.location.category}</span>
                        <span
                          className={[
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase',
                            diffBadge.className,
                          ].join(' ')}
                        >
                          <span aria-hidden="true">{diffBadge.emoji}</span>
                          <span>{diffBadge.label}</span>
                        </span>
                        <span className="font-mono-num">
                          {formatTimeMmSs(round.timeSpentSeconds)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pl-11 sm:justify-end sm:pl-0">
                    <div className="text-left sm:text-right">
                      <p
                        className={[
                          'font-mono-num text-sm font-semibold',
                          round.distanceMeters === null ? 'text-[#ff6b6b]' : 'text-slate-200',
                        ].join(' ')}
                      >
                        {round.distanceMeters !== null
                          ? formatDistancePtBr(round.distanceMeters)
                          : 'Tempo esgotado'}
                      </p>
                      <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-[#0d0c1d]">
                        <div
                          style={{ width: `${pct}%`, backgroundColor: tierColor }}
                          className="h-full rounded-full"
                        />
                      </div>
                    </div>

                    <div className="w-24 text-right">
                      <span
                        style={{ color: tierColor }}
                        className="font-mono-num text-base font-extrabold"
                      >
                        {formatScorePtBr(round.score)}
                      </span>
                      <span className="ml-1 text-xs text-slate-400">pts</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Action Buttons */}
        {isMultiplayer ? (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleCopyResult}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#1f1c3a] px-4 py-3.5 font-display text-xs font-extrabold tracking-wider text-white uppercase transition hover:border-[#7c5cff]/60 hover:bg-[#2b2750] sm:text-sm"
            >
              {copiedResult ? (
                <>
                  <Check className="h-4 w-4 text-[#6cd42a]" />
                  <span className="text-[#a7f37a]">Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#feca57]" />
                  <span>Copiar Resultado</span>
                </>
              )}
            </button>

            {isHost ? (
              <button
                type="button"
                onClick={onRematch ?? onPlayAgain}
                className="btn-guess flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-xs sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Jogar Revanche com a Sala</span>
              </button>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#7c5cff]/40 bg-[#16142c]/95 px-4 py-3.5 text-xs font-bold text-[#ddd6fe] sm:text-sm">
                <Loader2 className="h-4 w-4 animate-spin text-[#7c5cff]" />
                <span>Aguardando Host iniciar revanche...</span>
              </div>
            )}

            <button
              type="button"
              onClick={onBackToLobby}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3.5 font-display text-xs font-extrabold tracking-wider text-rose-200 uppercase transition hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-white sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>Sair da Sala</span>
            </button>
          </section>
        ) : (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={handleCopyResult}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#1f1c3a] px-4 py-3.5 font-display text-xs font-extrabold tracking-wider text-white uppercase transition hover:border-[#7c5cff]/60 hover:bg-[#2b2750] sm:text-sm"
            >
              {copiedResult ? (
                <>
                  <Check className="h-4 w-4 text-[#6cd42a]" />
                  <span className="text-[#a7f37a]">Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#feca57]" />
                  <span>Copiar Resultado</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyChallenge}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#7c5cff]/45 bg-[#7c5cff]/20 px-4 py-3.5 font-display text-xs font-extrabold tracking-wider text-white uppercase transition hover:bg-[#7c5cff]/35 sm:text-sm"
            >
              {copiedChallenge ? (
                <>
                  <Check className="h-4 w-4 text-[#6cd42a]" />
                  <span className="text-[#a7f37a]">Link Copiado!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-[#c4b5fd]" />
                  <span>Desafiar Amigo</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="btn-guess flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-xs sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Jogar Novamente</span>
            </button>

            <button
              type="button"
              onClick={onBackToLobby}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#16142c] px-4 py-3.5 font-display text-xs font-extrabold tracking-wider text-slate-200 uppercase transition hover:border-white/30 hover:bg-[#1f1c3a] hover:text-white sm:text-sm"
            >
              <Home className="h-4 w-4" />
              <span>Voltar ao Lobby</span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
