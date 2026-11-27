import type { DailyStatus, GameSession, HighScoreEntry } from '../types/game';
import { MAX_ROUND_SCORE } from './scoring';
import { getTodayDateKey } from './seed';

const STORAGE_KEYS = {
  HIGH_SCORES: 'ufscguessr:high-scores:v1',
  DAILY_HISTORY: 'ufscguessr:daily-history:v1',
  STATS: 'ufscguessr:player-stats:v1',
  GOOGLE_MAPS_API_KEY: 'ufscguessr_gmaps_key',
} as const;

const MAX_HIGH_SCORES = 50;

export interface PlayerStats {
  gamesPlayed: number;
  averageScore: number;
  bestScore: number;
  perfectRoundsCount: number;
  dailyStreak: number;
}

interface StoredStatsCounters {
  gamesPlayed: number;
  totalScoreSum: number;
  bestScore: number;
  perfectRoundsCount: number;
  recordedSessionIds: string[];
}

type DailyHistoryMap = Record<string, DailyStatus>;

function getStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
      return null;
    }
    const storage = globalThis.localStorage;
    if (!storage) {
      return null;
    }
    return storage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string, fallback: T): T {
  const storage = getStorage();
  if (!storage) {
    return fallback;
  }

  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): boolean {
  const storage = getStorage();
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function isValidHighScoreEntry(item: unknown): item is HighScoreEntry {
  if (!item || typeof item !== 'object') {
    return false;
  }
  const candidate = item as Partial<HighScoreEntry>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.score === 'number' &&
    Number.isFinite(candidate.score) &&
    typeof candidate.maxScore === 'number' &&
    typeof candidate.seed === 'string' &&
    typeof candidate.dateIso === 'string'
  );
}

function sortHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    const distA = Number.isFinite(a.totalDistanceMeters) ? a.totalDistanceMeters : Infinity;
    const distB = Number.isFinite(b.totalDistanceMeters) ? b.totalDistanceMeters : Infinity;
    if (distA !== distB) {
      return distA - distB;
    }
    return b.dateIso.localeCompare(a.dateIso);
  });
}

function parseDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function shiftDateKey(dateKey: string, deltaDays: number): string | null {
  const parsed = parseDateKey(dateKey);
  if (!parsed) {
    return null;
  }
  parsed.setDate(parsed.getDate() + deltaDays);
  return getTodayDateKey(parsed);
}

function readDailyHistory(): DailyHistoryMap {
  const raw = readJson<unknown>(STORAGE_KEYS.DAILY_HISTORY, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  return raw as DailyHistoryMap;
}

function computeStreakEndingAt(history: DailyHistoryMap, startDateKey: string): number {
  let streak = 0;
  let cursor: string | null = startDateKey;

  while (cursor) {
    const entry: DailyStatus | undefined = history[cursor];
    if (!entry || !entry.completed) {
      break;
    }
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return streak;
}

function computeCurrentDailyStreak(history: DailyHistoryMap, referenceDateKey: string): number {
  const todayEntry = history[referenceDateKey];
  if (todayEntry?.completed) {
    const contiguous = computeStreakEndingAt(history, referenceDateKey);
    return Math.max(contiguous, todayEntry.streakCount || 0);
  }

  const yesterdayKey = shiftDateKey(referenceDateKey, -1);
  if (yesterdayKey && history[yesterdayKey]?.completed) {
    const contiguous = computeStreakEndingAt(history, yesterdayKey);
    return Math.max(contiguous, history[yesterdayKey].streakCount || 0);
  }

  return 0;
}

function readStoredCounters(): StoredStatsCounters {
  const fallback: StoredStatsCounters = {
    gamesPlayed: 0,
    totalScoreSum: 0,
    bestScore: 0,
    perfectRoundsCount: 0,
    recordedSessionIds: [],
  };

  const raw = readJson<unknown>(STORAGE_KEYS.STATS, fallback);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }

  const candidate = raw as Partial<StoredStatsCounters>;
  return {
    gamesPlayed: typeof candidate.gamesPlayed === 'number' && candidate.gamesPlayed >= 0 ? candidate.gamesPlayed : 0,
    totalScoreSum:
      typeof candidate.totalScoreSum === 'number' && candidate.totalScoreSum >= 0
        ? candidate.totalScoreSum
        : 0,
    bestScore: typeof candidate.bestScore === 'number' && candidate.bestScore >= 0 ? candidate.bestScore : 0,
    perfectRoundsCount:
      typeof candidate.perfectRoundsCount === 'number' && candidate.perfectRoundsCount >= 0
        ? candidate.perfectRoundsCount
        : 0,
    recordedSessionIds: Array.isArray(candidate.recordedSessionIds)
      ? candidate.recordedSessionIds.filter((id): id is string => typeof id === 'string')
      : [],
  };
}

/**
 * Returns saved high scores sorted descending by score.
 */
export function getHighScores(): HighScoreEntry[] {
  const raw = readJson<unknown>(STORAGE_KEYS.HIGH_SCORES, []);
  if (!Array.isArray(raw)) {
    return [];
  }

  return sortHighScores(raw.filter(isValidHighScoreEntry));
}

/**
 * Persists a new high score entry (deduplicating by id) and returns the sorted top list.
 */
export function saveHighScore(entry: HighScoreEntry): HighScoreEntry[] {
  const existing = getHighScores().filter((item) => item.id !== entry.id);
  const updated = sortHighScores([...existing, entry]).slice(0, MAX_HIGH_SCORES);
  writeJson(STORAGE_KEYS.HIGH_SCORES, updated);
  return updated;
}

/**
 * Retrieves the Daily Challenge status for a specific YYYY-MM-DD dateKey (defaults to today).
 */
export function getDailyStatus(dateKey: string = getTodayDateKey()): DailyStatus | null {
  const history = readDailyHistory();
  const entry = history[dateKey];
  if (!entry || typeof entry !== 'object' || typeof entry.dateKey !== 'string') {
    return null;
  }
  return entry;
}

/**
 * Persists the Daily Challenge status for its dateKey, automatically computing streakCount when needed.
 */
export function saveDailyStatus(status: DailyStatus): DailyStatus {
  const history = readDailyHistory();
  const nextHistory: DailyHistoryMap = {
    ...history,
    [status.dateKey]: status,
  };

  let resolvedStreak = status.streakCount;
  if (status.completed) {
    const computedStreak = computeStreakEndingAt(nextHistory, status.dateKey);
    resolvedStreak = Math.max(computedStreak, status.streakCount || 0);
  }

  const savedStatus: DailyStatus = {
    ...status,
    streakCount: resolvedStreak,
  };

  nextHistory[status.dateKey] = savedStatus;
  writeJson(STORAGE_KEYS.DAILY_HISTORY, nextHistory);
  return savedStatus;
}

/**
 * Records a completed GameSession into cumulative player stats (including exact 5K round count).
 * Safe to call multiple times for the same session ID (idempotent).
 */
export function recordCompletedSession(session: GameSession): PlayerStats {
  const counters = readStoredCounters();
  if (!counters.recordedSessionIds.includes(session.id)) {
    const fiveKs = session.results.filter((round) => round.score >= MAX_ROUND_SCORE).length;
    counters.gamesPlayed += 1;
    counters.totalScoreSum += Math.max(0, session.totalScore);
    counters.bestScore = Math.max(counters.bestScore, session.totalScore);
    counters.perfectRoundsCount += fiveKs;
    counters.recordedSessionIds = [...counters.recordedSessionIds, session.id].slice(-200);
    writeJson(STORAGE_KEYS.STATS, counters);
  }

  return getPlayerStats();
}

/**
 * Computes aggregated player statistics from stored counters, high scores, and daily challenge history.
 */
export function getPlayerStats(referenceDateKey: string = getTodayDateKey()): PlayerStats {
  const highScores = getHighScores();
  const dailyHistory = readDailyHistory();
  const counters = readStoredCounters();

  const dailyPerfectRounds = Object.values(dailyHistory).reduce((acc, status) => {
    if (!status.results) {
      return acc;
    }
    return acc + status.results.filter((round) => round.score >= MAX_ROUND_SCORE).length;
  }, 0);

  const highScorePerfectGamesRounds = highScores.reduce((acc, entry) => {
    if (entry.maxScore > 0 && entry.score >= entry.maxScore && entry.roundsCount > 0) {
      return acc + entry.roundsCount;
    }
    return acc;
  }, 0);

  const highScoreBest = highScores.length > 0 ? highScores[0].score : 0;
  const gamesPlayed = Math.max(counters.gamesPlayed, highScores.length);

  let averageScore = 0;
  if (counters.gamesPlayed >= highScores.length && counters.gamesPlayed > 0) {
    averageScore = Math.round(counters.totalScoreSum / counters.gamesPlayed);
  } else if (highScores.length > 0) {
    const sum = highScores.reduce((acc, item) => acc + item.score, 0);
    averageScore = Math.round(sum / highScores.length);
  }

  return {
    gamesPlayed,
    averageScore,
    bestScore: Math.max(counters.bestScore, highScoreBest),
    perfectRoundsCount: Math.max(
      counters.perfectRoundsCount,
      dailyPerfectRounds,
      highScorePerfectGamesRounds,
    ),
    dailyStreak: computeCurrentDailyStreak(dailyHistory, referenceDateKey),
  };
}

/**
 * Reads the optional user-provided Google Maps API Key from localStorage (Pro Street View mode).
 */
export function getGoogleMapsApiKey(): string | null {
  const storage = getStorage();
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(STORAGE_KEYS.GOOGLE_MAPS_API_KEY);
    const trimmed = raw?.trim() ?? '';
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

/**
 * Persists or clears the optional Google Maps API Key in localStorage (client-only).
 */
export function saveGoogleMapsApiKey(key: string | null): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  try {
    const trimmed = key?.trim() ?? '';
    if (!trimmed) {
      storage.removeItem(STORAGE_KEYS.GOOGLE_MAPS_API_KEY);
    } else {
      storage.setItem(STORAGE_KEYS.GOOGLE_MAPS_API_KEY, trimmed);
    }
  } catch {
    // Ignore storage write errors
  }
}

/**
 * Clears all UFSCGuessr persisted data from localStorage safely.
 */
export function clearAllStorage(): void {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  try {
    storage.removeItem(STORAGE_KEYS.HIGH_SCORES);
    storage.removeItem(STORAGE_KEYS.DAILY_HISTORY);
    storage.removeItem(STORAGE_KEYS.STATS);
    storage.removeItem(STORAGE_KEYS.GOOGLE_MAPS_API_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
