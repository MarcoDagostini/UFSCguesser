import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type {
  GameConfig,
  GameSession,
  HighScoreEntry,
  LatLng,
  MapLayerType,
  MultiplayerRoomState,
  RoundResult,
  UfscLocation,
  ViewerEngine,
} from './types/game';
import {
  UFSC_CAMPUS_BOUNDS,
  UFSC_LOCATIONS,
  getCategoryCounts,
  getDifficultyCounts,
  getLocationById,
  getLocationsByCategory,
  getLocationsByDifficulty,
} from './data/ufscLocations';
import {
  MAX_ROUND_SCORE,
  calculateDistanceMeters,
  calculateScore,
  getScoreTier,
} from './utils/scoring';
import { generateRandomSeed, getTodayDateKey, selectLocationsForSeed } from './utils/seed';
import {
  buildChallengeUrl,
  buildShareResultText,
  parseChallengeUrl,
  parseRoomCodeFromUrl,
} from './utils/share';
import {
  getDailyStatus,
  getGoogleMapsApiKey,
  getPlayerStats,
  recordCompletedSession,
  saveDailyStatus,
  saveHighScore,
} from './utils/storage';
import {
  createMultiplayerRoomManager,
  type MultiplayerConnectionStatus,
  type MultiplayerRoomManager,
} from './utils/multiplayer';
import { LobbyView } from './components/LobbyView';
import { StreetViewer } from './components/StreetViewer';
import { GoogleStreetViewer } from './components/GoogleStreetViewer';
import { CompassBar } from './components/CompassBar';
import { GameHud } from './components/GameHud';
import { LeftControls } from './components/LeftControls';
import GuessMinimap from './components/GuessMinimap';
import RoundResultView from './components/RoundResultView';
import GameSummaryView from './components/GameSummaryView';
import { CaseStudyModal } from './components/CaseStudyModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { MultiplayerOverlay } from './components/MultiplayerOverlay';

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 3.2;
const ZOOM_STEP = 0.45;

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ufsc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clearBrowserSearchQuery(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) {
    return;
  }
  if (window.location.search) {
    window.history.replaceState({}, '', window.location.pathname);
  }
}

function selectPoolForConfig(config: GameConfig): UfscLocation[] {
  const byDifficulty =
    config.difficultyFilter && config.difficultyFilter !== 'all'
      ? getLocationsByDifficulty(config.difficultyFilter, UFSC_LOCATIONS)
      : UFSC_LOCATIONS;

  const byBoth =
    config.categoryFilter && config.categoryFilter !== 'all'
      ? getLocationsByCategory(config.categoryFilter, byDifficulty)
      : byDifficulty;

  if (byBoth.length > 0) {
    return byBoth;
  }
  if (byDifficulty.length > 0) {
    return byDifficulty;
  }
  if (config.categoryFilter && config.categoryFilter !== 'all') {
    const byCat = getLocationsByCategory(config.categoryFilter, UFSC_LOCATIONS);
    if (byCat.length > 0) {
      return byCat;
    }
  }
  return UFSC_LOCATIONS;
}

function resolveLocationsForConfig(config: GameConfig): UfscLocation[] {
  const pool = selectPoolForConfig(config);
  const count = Math.min(Math.max(1, config.roundsCount), pool.length);
  return selectLocationsForSeed(pool, config.seed, count);
}

function buildMultiplayerRoundResult(
  roomState: MultiplayerRoomState,
  roundIndex: number,
  playerId: string | null,
): RoundResult | null {
  const locId = roomState.locationIds[roundIndex];
  const location = locId ? getLocationById(locId, UFSC_LOCATIONS) : undefined;
  if (!location) {
    return null;
  }

  const guesses = roomState.roundGuesses[roundIndex] ?? [];
  const mine = playerId ? guesses.find((g) => g.playerId === playerId) : undefined;

  return {
    roundIndex,
    location,
    guess: mine?.guess
      ? {
          lat: mine.guess.lat,
          lng: mine.guess.lng,
          timeSpentSeconds: 0,
          timedOut: mine.timedOut,
        }
      : null,
    distanceMeters: mine?.distanceMeters ?? null,
    score: mine?.score ?? 0,
    maxScore: MAX_ROUND_SCORE,
    timeSpentSeconds: 0,
    timedOut: mine?.timedOut ?? false,
    movesCount: 0,
    hintsUsed: 0,
  };
}

function buildMultiplayerSessionSnapshot(
  roomState: MultiplayerRoomState,
  playerId: string | null,
): GameSession {
  const locations = roomState.locationIds
    .map((id) => getLocationById(id, UFSC_LOCATIONS))
    .filter((loc): loc is UfscLocation => Boolean(loc));

  const results: RoundResult[] = [];
  for (let i = 0; i < locations.length; i += 1) {
    if (roomState.roundGuesses[i]) {
      const roundRes = buildMultiplayerRoundResult(roomState, i, playerId);
      if (roundRes) {
        results.push(roundRes);
      }
    }
  }

  const me = playerId ? roomState.players.find((p) => p.id === playerId) : undefined;
  const totalScore = me?.totalScore ?? results.reduce((sum, r) => sum + r.score, 0);

  return {
    id: `mp-${roomState.roomCode}`,
    config: { ...roomState.config, mode: 'multiplayer', roundsCount: locations.length },
    phase: roomState.status === 'waiting' ? 'lobby' : roomState.status,
    locations,
    currentRoundIndex: roomState.currentRoundIndex,
    results,
    totalScore,
    maxTotalScore: locations.length * MAX_ROUND_SCORE,
    startedAt: new Date().toISOString(),
  };
}

export function App() {
  const categoryCounts = useMemo(() => getCategoryCounts(UFSC_LOCATIONS), []);
  const difficultyCounts = useMemo(() => getDifficultyCounts(UFSC_LOCATIONS), []);

  const [incomingChallenge, setIncomingChallenge] = useState<Partial<GameConfig> | null>(() => {
    if (typeof window === 'undefined') {
      return null;
    }
    return parseChallengeUrl(window.location.search);
  });

  const [incomingRoomCode, setIncomingRoomCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') {
      return null;
    }
    return parseRoomCodeFromUrl(window.location.search);
  });

  const [session, setSession] = useState<GameSession | null>(null);
  const [mapLayer, setMapLayer] = useState<MapLayerType>('osm');
  const [activeViewerEngine, setActiveViewerEngine] = useState<ViewerEngine>('streetview-free');
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [caseStudyOpen, setCaseStudyOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  // Multiplayer state
  const roomManagerRef = useRef<MultiplayerRoomManager | null>(null);
  const lastMpRoundKeyRef = useRef<string>('');
  const [multiplayerModalOpen, setMultiplayerModalOpen] = useState(false);
  const [modalInitialRoomCode, setModalInitialRoomCode] = useState<string | null>(null);
  const [roomState, setRoomState] = useState<MultiplayerRoomState | null>(null);
  const [mpConnectionStatus, setMpConnectionStatus] =
    useState<MultiplayerConnectionStatus>('idle');
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpPlayerId, setMpPlayerId] = useState<string | null>(null);
  const [mpIsHost, setMpIsHost] = useState(false);

  // Active round gameplay states
  const [currentViewLocationId, setCurrentViewLocationId] = useState<string>('');
  const [selectedGuess, setSelectedGuess] = useState<LatLng | null>(null);
  const [zoom, setZoom] = useState<number>(MIN_ZOOM);
  const [yaw, setYaw] = useState<number>(0);
  const [stepsCount, setStepsCount] = useState<number>(0);
  const [hintsRevealed, setHintsRevealed] = useState<number>(0);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);

  // Mutable refs for drift-free countdown, exact Pro spawn coords, and safe auto-submit
  const roundStartedAtMsRef = useRef<number>(Date.now());
  const selectedGuessRef = useRef<LatLng | null>(null);
  const exactSpawnCoordsRef = useRef<LatLng | null>(null);
  const stepsCountRef = useRef<number>(0);
  const hintsRevealedRef = useRef<number>(0);
  const roundSubmittedRef = useRef<boolean>(false);

  useEffect(() => {
    selectedGuessRef.current = selectedGuess;
  }, [selectedGuess]);

  useEffect(() => {
    stepsCountRef.current = stepsCount;
  }, [stepsCount]);

  useEffect(() => {
    hintsRevealedRef.current = hintsRevealed;
  }, [hintsRevealed]);

  // Clean up PeerJS resources on unmount
  useEffect(() => {
    return () => {
      roomManagerRef.current?.destroy();
      roomManagerRef.current = null;
    };
  }, []);

  const initializeRoundControls = useCallback(
    (targetLocationId: string, heading: number, timerSeconds: number) => {
      setCurrentViewLocationId(targetLocationId);
      setSelectedGuess(null);
      selectedGuessRef.current = null;
      exactSpawnCoordsRef.current = null;
      setZoom(MIN_ZOOM);
      setYaw(heading);
      setStepsCount(0);
      stepsCountRef.current = 0;
      setHintsRevealed(0);
      hintsRevealedRef.current = 0;
      setResetSignal((prev) => prev + 1);
      roundStartedAtMsRef.current = Date.now();
      roundSubmittedRef.current = false;
      setTimeRemaining(timerSeconds > 0 ? timerSeconds : null);
    },
    [],
  );

  const handleExactSpawnPosition = useCallback((coords: LatLng) => {
    exactSpawnCoordsRef.current = coords;
  }, []);

  // Synchronize multiplayer room state changes into local round controls & modal visibility
  useEffect(() => {
    if (!roomState) {
      lastMpRoundKeyRef.current = '';
      return;
    }

    if (roomState.status === 'waiting') {
      lastMpRoundKeyRef.current = '';
      setMultiplayerModalOpen(true);
      return;
    }

    // Active multiplayer game closes the modal
    setMultiplayerModalOpen(false);
    setConfirmExitOpen(false);

    if (roomState.status === 'playing') {
      const roundLocId = roomState.locationIds[roomState.currentRoundIndex];
      const roundKey = `${roomState.roomCode}:${roomState.config.seed}:${roomState.currentRoundIndex}:${roundLocId}`;

      if (lastMpRoundKeyRef.current !== roundKey && roundLocId) {
        lastMpRoundKeyRef.current = roundKey;
        const targetLoc = getLocationById(roundLocId, UFSC_LOCATIONS);
        const savedKey = getGoogleMapsApiKey();
        const requestedEngine: ViewerEngine = roomState.config.viewerEngine ?? 'streetview-free';
        const resolvedEngine: ViewerEngine =
          requestedEngine === 'streetview-pro' && !savedKey ? 'streetview-free' : requestedEngine;

        setActiveViewerEngine(resolvedEngine);
        if (targetLoc) {
          initializeRoundControls(
            targetLoc.id,
            resolvedEngine === 'photos'
              ? targetLoc.heading
              : (targetLoc.svHeading ?? targetLoc.heading),
            roomState.config.timerSeconds,
          );
        }
      }
    }
  }, [roomState, initializeRoundControls]);

  const ensureRoomManager = useCallback((): MultiplayerRoomManager => {
    if (roomManagerRef.current) {
      return roomManagerRef.current;
    }
    const manager = createMultiplayerRoomManager({
      onStateChange: (nextState) => {
        setRoomState(nextState);
        setMpPlayerId(manager.getPlayerId());
        setMpIsHost(manager.getIsHost());
      },
      onError: (message) => {
        setMpError(message);
      },
      onConnectionStatus: (status) => {
        setMpConnectionStatus(status);
      },
    });
    roomManagerRef.current = manager;
    return manager;
  }, []);

  const handleLeaveMultiplayerRoom = useCallback(() => {
    roomManagerRef.current?.destroy();
    roomManagerRef.current = null;
    lastMpRoundKeyRef.current = '';
    setRoomState(null);
    setMpConnectionStatus('idle');
    setMpError(null);
    setMpPlayerId(null);
    setMpIsHost(false);
    setMultiplayerModalOpen(false);
    setConfirmExitOpen(false);
    setSession(null);
  }, []);

  const handleOpenMultiplayer = useCallback((roomCode?: string) => {
    setMpError(null);
    if (roomCode) {
      setModalInitialRoomCode(roomCode);
      setIncomingRoomCode(null);
      clearBrowserSearchQuery();
    } else {
      setModalInitialRoomCode(null);
    }
    setMultiplayerModalOpen(true);
  }, []);

  const handleCreateMultiplayerRoom = useCallback(
    async (playerName: string, config: GameConfig) => {
      setMpError(null);
      roomManagerRef.current?.destroy();
      roomManagerRef.current = null;

      const manager = ensureRoomManager();
      const seed = config.seed || generateRandomSeed();
      const normalizedConfig: GameConfig = {
        ...config,
        mode: 'multiplayer',
        seed,
      };
      const locs = resolveLocationsForConfig(normalizedConfig);
      await manager.createRoom({
        playerName,
        config: { ...normalizedConfig, roundsCount: locs.length },
        locationIds: locs.map((l) => l.id),
      });
      setMpPlayerId(manager.getPlayerId());
      setMpIsHost(manager.getIsHost());
    },
    [ensureRoomManager],
  );

  const handleJoinMultiplayerRoom = useCallback(
    async (roomCode: string, playerName: string) => {
      setMpError(null);
      roomManagerRef.current?.destroy();
      roomManagerRef.current = null;

      const manager = ensureRoomManager();
      await manager.joinRoom({ roomCode, playerName });
      setMpPlayerId(manager.getPlayerId());
      setMpIsHost(manager.getIsHost());
      setIncomingRoomCode(null);
      clearBrowserSearchQuery();
    },
    [ensureRoomManager],
  );

  const handleUpdateMultiplayerConfig = useCallback((partialConfig: Partial<GameConfig>) => {
    roomManagerRef.current?.updateConfig(partialConfig);
  }, []);

  const handleStartMultiplayerGame = useCallback((config: GameConfig) => {
    const manager = roomManagerRef.current;
    if (!manager || !manager.getIsHost()) {
      return;
    }
    const seed = generateRandomSeed();
    const matchConfig: GameConfig = {
      ...config,
      mode: 'multiplayer',
      seed,
      roundsCount: 5,
    };
    const locs = resolveLocationsForConfig(matchConfig);
    if (locs.length === 0) {
      return;
    }
    manager.startGame(
      { ...matchConfig, roundsCount: locs.length },
      locs.map((l) => l.id),
    );
  }, []);

  const handleMultiplayerRematch = useCallback(() => {
    const manager = roomManagerRef.current;
    if (!manager || !manager.getIsHost() || !roomState) {
      return;
    }
    const seed = generateRandomSeed();
    const rematchConfig: GameConfig = {
      ...roomState.config,
      mode: 'multiplayer',
      seed,
      roundsCount: 5,
    };
    const locs = resolveLocationsForConfig(rematchConfig);
    if (locs.length === 0) {
      return;
    }
    manager.rematch(
      { ...rematchConfig, roundsCount: locs.length },
      locs.map((l) => l.id),
    );
  }, [roomState]);

  const handleDismissChallenge = useCallback(() => {
    setIncomingChallenge(null);
    clearBrowserSearchQuery();
  }, []);

  const handleDismissRoomInvite = useCallback(() => {
    setIncomingRoomCode(null);
    clearBrowserSearchQuery();
  }, []);

  const handleStartGame = useCallback(
    (config: GameConfig) => {
      const selectedLocations = resolveLocationsForConfig(config);
      if (selectedLocations.length === 0) {
        return;
      }

      const savedKey = getGoogleMapsApiKey();
      const requestedEngine: ViewerEngine = config.viewerEngine ?? 'streetview-free';
      const resolvedEngine: ViewerEngine =
        requestedEngine === 'streetview-pro' && !savedKey ? 'streetview-free' : requestedEngine;

      const normalizedConfig: GameConfig = {
        ...config,
        roundsCount: selectedLocations.length,
        viewerEngine: resolvedEngine,
      };

      const firstLocation = selectedLocations[0];
      const newSession: GameSession = {
        id: createSessionId(),
        config: normalizedConfig,
        phase: 'playing',
        locations: selectedLocations,
        currentRoundIndex: 0,
        results: [],
        totalScore: 0,
        maxTotalScore: selectedLocations.length * MAX_ROUND_SCORE,
        startedAt: new Date().toISOString(),
      };

      setIncomingChallenge(null);
      clearBrowserSearchQuery();
      setConfirmExitOpen(false);
      setFallbackNotice(null);
      setIsNewHighScore(false);
      setActiveViewerEngine(resolvedEngine);
      setSession(newSession);
      initializeRoundControls(
        firstLocation.id,
        resolvedEngine === 'photos'
          ? firstLocation.heading
          : (firstLocation.svHeading ?? firstLocation.heading),
        normalizedConfig.timerSeconds,
      );
    },
    [initializeRoundControls],
  );

  // Active multiplayer mode flag (room is actively playing, showing round result, or summary)
  const isMultiplayerActive = Boolean(roomState && roomState.status !== 'waiting');

  const activeMpTargetLocation = useMemo(() => {
    if (!isMultiplayerActive || !roomState) {
      return null;
    }
    const id = roomState.locationIds[roomState.currentRoundIndex];
    return id ? (getLocationById(id, UFSC_LOCATIONS) ?? null) : null;
  }, [isMultiplayerActive, roomState]);

  const finalizeRound = useCallback(
    (timedOut: boolean) => {
      if (roundSubmittedRef.current) {
        return;
      }

      // Multiplayer submission path
      if (isMultiplayerActive && roomState && roomState.status === 'playing') {
        const targetLocation = activeMpTargetLocation;
        if (!targetLocation) {
          return;
        }
        const guessCoords = selectedGuessRef.current;
        if (!timedOut && !guessCoords) {
          return;
        }

        roundSubmittedRef.current = true;
        const effectiveTarget: LatLng =
          activeViewerEngine !== 'photos' && exactSpawnCoordsRef.current
            ? exactSpawnCoordsRef.current
            : { lat: targetLocation.lat, lng: targetLocation.lng };
        const distanceMeters = guessCoords
          ? calculateDistanceMeters(guessCoords, effectiveTarget)
          : null;
        const score = calculateScore(distanceMeters);

        roomManagerRef.current?.submitGuess(
          roomState.currentRoundIndex,
          guessCoords,
          distanceMeters,
          score,
          timedOut,
        );
        return;
      }

      // Single-player submission path
      setSession((prev) => {
        if (!prev || prev.phase !== 'playing') {
          return prev;
        }

        const targetLocation = prev.locations[prev.currentRoundIndex];
        if (!targetLocation) {
          return prev;
        }

        const guessCoords = selectedGuessRef.current;
        if (!timedOut && !guessCoords) {
          return prev;
        }

        roundSubmittedRef.current = true;

        const elapsedSeconds = Math.max(
          1,
          Math.round((Date.now() - roundStartedAtMsRef.current) / 1000),
        );
        const clampedElapsed =
          prev.config.timerSeconds > 0
            ? Math.min(prev.config.timerSeconds, elapsedSeconds)
            : elapsedSeconds;

        const effectiveTarget: LatLng =
          activeViewerEngine !== 'photos' && exactSpawnCoordsRef.current
            ? exactSpawnCoordsRef.current
            : { lat: targetLocation.lat, lng: targetLocation.lng };

        const resolvedLocation: UfscLocation =
          effectiveTarget.lat !== targetLocation.lat || effectiveTarget.lng !== targetLocation.lng
            ? { ...targetLocation, lat: effectiveTarget.lat, lng: effectiveTarget.lng }
            : targetLocation;

        const distanceMeters = guessCoords
          ? calculateDistanceMeters(guessCoords, effectiveTarget)
          : null;

        const score = calculateScore(distanceMeters);
        const moves = stepsCountRef.current;
        const hints = hintsRevealedRef.current;

        const roundResult: RoundResult = {
          roundIndex: prev.currentRoundIndex,
          location: resolvedLocation,
          guess: guessCoords
            ? {
                lat: guessCoords.lat,
                lng: guessCoords.lng,
                timeSpentSeconds: clampedElapsed,
                timedOut,
                movesCount: moves,
                hintsUsed: hints,
              }
            : null,
          distanceMeters,
          score,
          maxScore: MAX_ROUND_SCORE,
          timeSpentSeconds: clampedElapsed,
          timedOut,
          movesCount: moves,
          hintsUsed: hints,
        };

        return {
          ...prev,
          phase: 'round-result',
          results: [...prev.results, roundResult],
          totalScore: prev.totalScore + score,
        };
      });
    },
    [isMultiplayerActive, roomState, activeMpTargetLocation, activeViewerEngine],
  );

  // Real-time countdown timer when timerSeconds > 0 (works for both single-player & multiplayer)
  const isPlaying = isMultiplayerActive
    ? roomState?.status === 'playing'
    : session?.phase === 'playing';
  const activeTimerSeconds = isMultiplayerActive
    ? (roomState?.config.timerSeconds ?? 0)
    : (session?.config.timerSeconds ?? 0);
  const activeRoundIndex = isMultiplayerActive
    ? (roomState?.currentRoundIndex ?? 0)
    : (session?.currentRoundIndex ?? 0);

  useEffect(() => {
    if (!isPlaying || activeTimerSeconds <= 0) {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (roundSubmittedRef.current) {
        return;
      }

      const elapsed = (Date.now() - roundStartedAtMsRef.current) / 1000;
      const remaining = Math.max(0, activeTimerSeconds - elapsed);
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        window.clearInterval(intervalId);
        finalizeRound(true);
      }
    }, 200);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, activeTimerSeconds, activeRoundIndex, finalizeRound]);

  const handleSubmitGuess = useCallback(() => {
    finalizeRound(false);
  }, [finalizeRound]);

  const handleNextRound = useCallback(() => {
    if (isMultiplayerActive) {
      if (mpIsHost) {
        roomManagerRef.current?.nextRound();
      }
      return;
    }

    if (!session || session.phase !== 'round-result') {
      return;
    }

    const nextIndex = session.currentRoundIndex + 1;

    if (nextIndex < session.locations.length) {
      const nextLocation = session.locations[nextIndex];
      setSession({
        ...session,
        phase: 'playing',
        currentRoundIndex: nextIndex,
      });
      initializeRoundControls(
        nextLocation.id,
        activeViewerEngine === 'photos'
          ? nextLocation.heading
          : (nextLocation.svHeading ?? nextLocation.heading),
        session.config.timerSeconds,
      );
      return;
    }

    // Complete session and persist results
    const completedAt = new Date().toISOString();
    const completedSession: GameSession = {
      ...session,
      phase: 'summary',
      completedAt,
    };

    const previousStats = getPlayerStats();
    const achievedNewRecord =
      completedSession.totalScore > previousStats.bestScore && completedSession.totalScore > 0;
    setIsNewHighScore(achievedNewRecord);

    const measuredDistances = completedSession.results
      .map((round) => round.distanceMeters)
      .filter((dist): dist is number => dist !== null && Number.isFinite(dist));

    const totalDistanceMeters = measuredDistances.reduce((sum, dist) => sum + dist, 0);
    const averageDistanceMeters =
      measuredDistances.length > 0 ? totalDistanceMeters / measuredDistances.length : 0;

    const highScoreEntry: HighScoreEntry = {
      id: completedSession.id,
      mode: completedSession.config.mode,
      moveRule: completedSession.config.moveRule,
      timerSeconds: completedSession.config.timerSeconds,
      score: completedSession.totalScore,
      maxScore: completedSession.maxTotalScore,
      totalDistanceMeters,
      averageDistanceMeters,
      roundsCount: completedSession.results.length,
      seed: completedSession.config.seed,
      dateIso: completedAt,
    };

    saveHighScore(highScoreEntry);

    if (completedSession.config.mode === 'daily') {
      const todayKey = getTodayDateKey();
      const existingDaily = getDailyStatus(todayKey);
      const shouldSaveDaily =
        !existingDaily?.completed || completedSession.totalScore >= (existingDaily.score ?? 0);

      if (shouldSaveDaily) {
        saveDailyStatus({
          dateKey: todayKey,
          seed: completedSession.config.seed,
          completed: true,
          score: completedSession.totalScore,
          maxScore: completedSession.maxTotalScore,
          totalDistanceMeters,
          completedAt,
          streakCount: existingDaily?.streakCount ?? 0,
          results: completedSession.results,
        });
      }
    }

    recordCompletedSession(completedSession);
    setSession(completedSession);
  }, [isMultiplayerActive, mpIsHost, session, activeViewerEngine, initializeRoundControls]);

  const roundTargetLocation = useMemo(() => {
    if (isMultiplayerActive) {
      return activeMpTargetLocation;
    }
    if (!session) {
      return null;
    }
    return session.locations[session.currentRoundIndex] ?? null;
  }, [isMultiplayerActive, activeMpTargetLocation, session]);

  const displayedLocation = useMemo(() => {
    if (!roundTargetLocation) {
      return null;
    }
    return getLocationById(currentViewLocationId, UFSC_LOCATIONS) ?? roundTargetLocation;
  }, [currentViewLocationId, roundTargetLocation]);

  const activeConfig: GameConfig | null = isMultiplayerActive
    ? (roomState?.config ?? null)
    : (session?.config ?? null);

  const handleMoveToLocation = useCallback(
    (targetLocationId: string) => {
      if (!activeConfig || activeConfig.moveRule !== 'move' || !displayedLocation) {
        return;
      }

      const nextLocation = getLocationById(targetLocationId, UFSC_LOCATIONS);
      if (!nextLocation) {
        return;
      }

      const neighborEdge = displayedLocation.neighbors.find(
        (neighbor) => neighbor.targetId === targetLocationId,
      );

      setCurrentViewLocationId(nextLocation.id);
      setZoom(MIN_ZOOM);
      setYaw(neighborEdge ? neighborEdge.bearing : nextLocation.heading);
      setStepsCount((prev) => prev + 1);
    },
    [activeConfig, displayedLocation],
  );

  const handleReturnToStart = useCallback(() => {
    if (!roundTargetLocation) {
      return;
    }
    setCurrentViewLocationId(roundTargetLocation.id);
    setZoom(MIN_ZOOM);
    setYaw(
      activeViewerEngine === 'photos'
        ? roundTargetLocation.heading
        : (roundTargetLocation.svHeading ?? roundTargetLocation.heading),
    );
    setResetSignal((prev) => prev + 1);
  }, [roundTargetLocation, activeViewerEngine]);

  const handleToggleViewerEngine = useCallback(() => {
    if (!roundTargetLocation) {
      return;
    }
    setFallbackNotice(null);
    setActiveViewerEngine((prev) => {
      if (prev === 'photos') {
        const preferred: ViewerEngine = getGoogleMapsApiKey()
          ? 'streetview-pro'
          : 'streetview-free';
        setYaw(roundTargetLocation.svHeading ?? roundTargetLocation.heading);
        setResetSignal((sig) => sig + 1);
        return preferred;
      }
      setCurrentViewLocationId(roundTargetLocation.id);
      setZoom(MIN_ZOOM);
      setYaw(roundTargetLocation.heading);
      setResetSignal((sig) => sig + 1);
      return 'photos';
    });
  }, [roundTargetLocation]);

  const handleSwitchToPhotos = useCallback(() => {
    if (!roundTargetLocation) {
      return;
    }
    setFallbackNotice(null);
    setActiveViewerEngine('photos');
    setCurrentViewLocationId(roundTargetLocation.id);
    setZoom(MIN_ZOOM);
    setYaw(roundTargetLocation.heading);
    setResetSignal((sig) => sig + 1);
  }, [roundTargetLocation]);

  const handleFallbackToFree = useCallback((reason: string) => {
    setActiveViewerEngine('streetview-free');
    setFallbackNotice(reason);
    window.setTimeout(() => {
      setFallbackNotice((current) => (current === reason ? null : current));
    }, 6000);
  }, []);

  const handleZoomIn = useCallback(() => {
    if (activeConfig?.moveRule === 'nmpz') {
      return;
    }
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  }, [activeConfig?.moveRule]);

  const handleZoomOut = useCallback(() => {
    if (activeConfig?.moveRule === 'nmpz') {
      return;
    }
    setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  }, [activeConfig?.moveRule]);

  const handleRequestHint = useCallback(() => {
    if (!roundTargetLocation) {
      return;
    }
    setHintsRevealed((prev) => Math.min(roundTargetLocation.hints.length, prev + 1));
  }, [roundTargetLocation]);

  const handleBackToLobby = useCallback(() => {
    if (isMultiplayerActive) {
      handleLeaveMultiplayerRoom();
      return;
    }
    setConfirmExitOpen(false);
    setSession(null);
    setIsNewHighScore(false);
  }, [isMultiplayerActive, handleLeaveMultiplayerRoom]);

  const handlePlayAgain = useCallback(() => {
    if (isMultiplayerActive) {
      handleMultiplayerRematch();
      return;
    }
    if (!session) {
      return;
    }
    handleStartGame({
      mode: 'classic',
      moveRule: session.config.moveRule,
      timerSeconds: session.config.timerSeconds,
      roundsCount: 5,
      seed: generateRandomSeed(),
      categoryFilter: session.config.categoryFilter ?? 'all',
      difficultyFilter: session.config.difficultyFilter ?? 'all',
      viewerEngine: activeViewerEngine,
    });
  }, [isMultiplayerActive, handleMultiplayerRematch, session, activeViewerEngine, handleStartGame]);

  // Close exit confirmation modal with Escape
  useEffect(() => {
    if (!confirmExitOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setConfirmExitOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmExitOpen]);

  // Phase 1: Lobby (when neither single-player nor active multiplayer match is running)
  if (!isMultiplayerActive && (!session || session.phase === 'lobby')) {
    return (
      <>
        <LobbyView
          totalLocations={UFSC_LOCATIONS.length}
          categoryCounts={categoryCounts}
          difficultyCounts={difficultyCounts}
          incomingChallenge={incomingChallenge}
          incomingRoomCode={incomingRoomCode}
          onStartGame={handleStartGame}
          onDismissChallenge={handleDismissChallenge}
          onOpenMultiplayer={handleOpenMultiplayer}
          onDismissRoomInvite={handleDismissRoomInvite}
          onOpenCaseStudy={() => setCaseStudyOpen(true)}
        />
        <CaseStudyModal open={caseStudyOpen} onClose={() => setCaseStudyOpen(false)} />
        <MultiplayerModal
          open={multiplayerModalOpen}
          onClose={() => {
            if (!roomState) {
              setMultiplayerModalOpen(false);
            } else {
              handleLeaveMultiplayerRoom();
            }
          }}
          roomState={roomState}
          currentPlayerId={mpPlayerId}
          isHost={mpIsHost}
          connectionStatus={mpConnectionStatus}
          error={mpError}
          initialRoomCode={modalInitialRoomCode}
          hasGoogleMapsApiKey={Boolean(getGoogleMapsApiKey())}
          onCreateRoom={handleCreateMultiplayerRoom}
          onJoinRoom={handleJoinMultiplayerRoom}
          onUpdateConfig={handleUpdateMultiplayerConfig}
          onStartGame={handleStartMultiplayerGame}
          onLeaveRoom={handleLeaveMultiplayerRoom}
          onClearError={() => setMpError(null)}
        />
      </>
    );
  }

  // Phase 2: Playing (Single-Player OR Multiplayer)
  if (isPlaying && activeConfig && roundTargetLocation && displayedLocation) {
    const isAtStart =
      activeViewerEngine === 'photos'
        ? displayedLocation.id === roundTargetLocation.id
        : stepsCount === 0;
    const totalRoundsCount = isMultiplayerActive
      ? (roomState?.locationIds.length ?? 5)
      : (session?.locations.length ?? 5);
    const currentDisplayScore = isMultiplayerActive
      ? (roomState?.players.find((p) => p.id === mpPlayerId)?.totalScore ?? 0)
      : (session?.totalScore ?? 0);
    const roundKey = isMultiplayerActive
      ? `mp-${roomState?.roomCode}-${activeRoundIndex}`
      : `${session?.id}-${activeRoundIndex}`;
    const googleMapsApiKey = getGoogleMapsApiKey();
    const effectiveEngine: ViewerEngine =
      activeViewerEngine === 'streetview-pro' && !googleMapsApiKey
        ? 'streetview-free'
        : activeViewerEngine;

    const mpSelfGuessed = Boolean(
      isMultiplayerActive &&
        roomState?.players.find((p) => p.id === mpPlayerId)?.currentRoundGuessed,
    );

    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#0d0c1d]">
        {/* Fullscreen Interactive Scene: Google Street View 360° (Free/Pro) OR Curated Photos */}
        {effectiveEngine === 'photos' ? (
          <StreetViewer
            currentLocation={displayedLocation}
            allLocations={UFSC_LOCATIONS}
            moveRule={activeConfig.moveRule}
            onMoveToLocation={handleMoveToLocation}
            onReturnToStart={handleReturnToStart}
            zoom={zoom}
            onZoomChange={setZoom}
            yaw={yaw}
            onYawChange={setYaw}
            stepsCount={stepsCount}
            isAtStart={isAtStart}
            resetSignal={resetSignal}
            minZoom={MIN_ZOOM}
            maxZoom={MAX_ZOOM}
            className="z-0"
          />
        ) : (
          <GoogleStreetViewer
            location={roundTargetLocation}
            campusBounds={UFSC_CAMPUS_BOUNDS}
            engine={effectiveEngine}
            apiKey={googleMapsApiKey}
            moveRule={activeConfig.moveRule}
            resetSignal={resetSignal}
            zoom={zoom}
            onYawChange={setYaw}
            onStepChange={setStepsCount}
            onExactSpawnPosition={handleExactSpawnPosition}
            onFallbackToFree={handleFallbackToFree}
            onSwitchToPhotos={handleSwitchToPhotos}
            className="z-0"
          />
        )}

        {/* Multiplayer Live Status Pill (offset below anti-spoiler card in streetview-free) */}
        {isMultiplayerActive && roomState && (
          <MultiplayerOverlay
            roomState={roomState}
            currentPlayerId={mpPlayerId}
            isHost={mpIsHost}
            onForceEndRound={() => roomManagerRef.current?.forceEndRound()}
            className={effectiveEngine === 'streetview-free' ? '!top-[106px]' : ''}
          />
        )}

        {/* Waiting for friends pill after submitting guess in multiplayer */}
        {mpSelfGuessed && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
            <div className="hud-pill flex items-center gap-2.5 rounded-full border border-[#6cd42a]/45 px-5 py-2.5 text-xs font-bold text-[#bbf7d0] shadow-2xl">
              <CheckCircle2 className="h-4 w-4 text-[#6cd42a]" />
              <span>Palpite enviado! Aguardando os outros jogadores...</span>
            </div>
          </div>
        )}

        {/* Pro API fallback notice toast */}
        {fallbackNotice && (
          <div className="pointer-events-auto fixed top-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-[#feca57]/45 bg-[#16142c]/95 px-4 py-2.5 text-xs text-slate-200 shadow-xl backdrop-blur-md">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#feca57]" />
            <span>{fallbackNotice}</span>
            <button
              type="button"
              onClick={() => setFallbackNotice(null)}
              aria-label="Fechar aviso"
              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Top-Center Live Compass (hidden in streetview-free since the iframe includes a native compass) */}
        {effectiveEngine !== 'streetview-free' && (
          <CompassBar heading={yaw} locked={activeConfig.moveRule === 'nmpz'} />
        )}

        {/* Top-Right GeoGuessr HUD Ribbon (z-30) */}
        <GameHud
          mapName="UFSC Trindade"
          currentRound={activeRoundIndex + 1}
          totalRounds={totalRoundsCount}
          totalScore={currentDisplayScore}
          timerSeconds={activeConfig.timerSeconds}
          timeRemaining={timeRemaining}
          moveRule={activeConfig.moveRule}
          mode={activeConfig.mode}
          stepsCount={stepsCount}
          viewerEngine={effectiveEngine}
          onToggleViewerEngine={handleToggleViewerEngine}
        />

        {/* Bottom-Left Controls Column (z-30, popovers z-40) */}
        <LeftControls
          moveRule={activeConfig.moveRule}
          zoom={zoom}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onReturnToStart={handleReturnToStart}
          onBackToLobby={() => setConfirmExitOpen(true)}
          isAtStart={isAtStart}
          stepsCount={stepsCount}
          hints={roundTargetLocation.hints}
          hintsRevealed={hintsRevealed}
          onRequestHint={handleRequestHint}
          viewerEngine={effectiveEngine}
          onSwitchViewerEngine={handleToggleViewerEngine}
        />

        {/* Bottom-Right Expandable Leaflet Minimap (z-30) */}
        <GuessMinimap
          campusBounds={UFSC_CAMPUS_BOUNDS}
          selectedGuess={selectedGuess}
          onSelectGuess={setSelectedGuess}
          onSubmitGuess={handleSubmitGuess}
          disabled={confirmExitOpen || mpSelfGuessed}
          mapLayer={mapLayer}
          onMapLayerChange={setMapLayer}
          roundKey={roundKey}
        />

        {/* Exit Confirmation Modal (z-50) */}
        {confirmExitOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-exit-title"
            onClick={() => setConfirmExitOpen(false)}
            className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-pop-in w-full max-w-md rounded-3xl border border-white/15 bg-[#16142c] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#ff5252]/40 bg-[#ff5252]/15 text-[#ff8a8a]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="confirm-exit-title"
                      className="font-display text-lg font-black tracking-tight text-white italic"
                    >
                      {isMultiplayerActive ? 'SAIR DA SALA ONLINE?' : 'SAIR DA PARTIDA?'}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Rodada {activeRoundIndex + 1} de {totalRoundsCount}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmExitOpen(false)}
                  aria-label="Continuar jogando"
                  className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {isMultiplayerActive
                  ? mpIsHost
                    ? 'Você é o Host desta sala. Se sair agora, a partida será encerrada para todos os amigos conectados.'
                    : 'Você será desconectado da sala multiplayer atual.'
                  : 'Seu progresso na partida atual não será salvo nos recordes se você voltar ao lobby agora.'}
              </p>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmExitOpen(false)}
                  className="cursor-pointer rounded-xl border border-white/15 bg-[#1f1c3a] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#2b2750]"
                >
                  Continuar Jogando
                </button>
                <button
                  type="button"
                  onClick={handleBackToLobby}
                  className="font-display cursor-pointer rounded-xl bg-[#ff5252] px-4 py-2.5 text-xs font-extrabold tracking-wider text-white uppercase transition hover:brightness-110"
                >
                  {isMultiplayerActive ? 'Sair da Sala' : 'Voltar ao Lobby'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Phase 3: Round Result (Multiplayer OR Single-Player)
  if (isMultiplayerActive && roomState && roomState.status === 'round-result') {
    const mpRoundResult = buildMultiplayerRoundResult(
      roomState,
      roomState.currentRoundIndex,
      mpPlayerId,
    );
    if (mpRoundResult) {
      return (
        <RoundResultView
          result={mpRoundResult}
          roundNumber={roomState.currentRoundIndex + 1}
          totalRounds={roomState.locationIds.length}
          campusBounds={UFSC_CAMPUS_BOUNDS}
          isLastRound={roomState.currentRoundIndex + 1 >= roomState.locationIds.length}
          onNextRound={handleNextRound}
          mapLayer={mapLayer}
          onMapLayerChange={setMapLayer}
          multiplayerGuesses={roomState.roundGuesses[roomState.currentRoundIndex] ?? []}
          multiplayerPlayers={roomState.players}
          currentPlayerId={mpPlayerId ?? undefined}
          isHost={mpIsHost}
        />
      );
    }
  }

  if (!isMultiplayerActive && session && session.phase === 'round-result') {
    const latestResult = session.results[session.results.length - 1];
    if (latestResult) {
      return (
        <RoundResultView
          result={latestResult}
          roundNumber={session.currentRoundIndex + 1}
          totalRounds={session.locations.length}
          campusBounds={UFSC_CAMPUS_BOUNDS}
          isLastRound={session.currentRoundIndex + 1 >= session.locations.length}
          onNextRound={handleNextRound}
          mapLayer={mapLayer}
          onMapLayerChange={setMapLayer}
        />
      );
    }
  }

  // Phase 4: Summary (Multiplayer Podium OR Single-Player Summary)
  if (isMultiplayerActive && roomState && roomState.status === 'summary') {
    const mpSession = buildMultiplayerSessionSnapshot(roomState, mpPlayerId);
    const tier = getScoreTier(mpSession.totalScore, mpSession.maxTotalScore);
    const challengeUrl = buildChallengeUrl(mpSession.config);
    const shareText = buildShareResultText(mpSession, challengeUrl);

    return (
      <GameSummaryView
        session={mpSession}
        campusBounds={UFSC_CAMPUS_BOUNDS}
        onPlayAgain={handleMultiplayerRematch}
        onBackToLobby={handleLeaveMultiplayerRoom}
        rank={{
          title: tier.title,
          tier: tier.medal,
          emoji: tier.emoji,
        }}
        shareText={shareText}
        challengeUrl={challengeUrl}
        mapLayer={mapLayer}
        onMapLayerChange={setMapLayer}
        multiplayerPlayers={roomState.players}
        currentPlayerId={mpPlayerId ?? undefined}
        isHost={mpIsHost}
        onRematch={handleMultiplayerRematch}
      />
    );
  }

  if (!session) {
    return null;
  }

  const tier = getScoreTier(session.totalScore, session.maxTotalScore);
  const challengeUrl = buildChallengeUrl(session.config);
  const shareText = buildShareResultText(session, challengeUrl);

  return (
    <GameSummaryView
      session={session}
      campusBounds={UFSC_CAMPUS_BOUNDS}
      onPlayAgain={handlePlayAgain}
      onBackToLobby={handleBackToLobby}
      rank={{
        title: tier.title,
        tier: tier.medal,
        emoji: tier.emoji,
      }}
      shareText={shareText}
      challengeUrl={challengeUrl}
      isNewHighScore={isNewHighScore}
      mapLayer={mapLayer}
      onMapLayerChange={setMapLayer}
    />
  );
}

export default App;
