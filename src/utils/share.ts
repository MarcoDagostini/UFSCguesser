import type {
  DifficultyFilter,
  GameConfig,
  GameMode,
  GameSession,
  MoveRule,
  TimerOption,
} from '../types/game';
import { formatDistance, formatScore, getScoreTier } from './scoring';

const VALID_MOVE_RULES: readonly MoveRule[] = ['move', 'no-move', 'nmpz'];
const VALID_TIMER_OPTIONS: readonly TimerOption[] = [0, 30, 60, 120];
const VALID_DIFFICULTY_FILTERS: readonly DifficultyFilter[] = [
  'all',
  'easy',
  'medium',
  'hard',
  'impossible',
];
const MAX_SEED_LENGTH = 64;
const SAFE_SEED_REGEX = /^[A-Za-z0-9_-]+$/;
const SAFE_ROOM_CODE_REGEX = /^[A-Za-z0-9-]{3,24}$/;

const MODE_LABELS: Record<GameMode, string> = {
  classic: 'Clássico',
  daily: 'Desafio Diário',
  challenge: 'Desafio',
  multiplayer: 'Multiplayer Online',
};

const RULE_LABELS: Record<MoveRule, string> = {
  move: 'Move',
  'no-move': 'No Move',
  nmpz: 'NMPZ',
};

function isValidMoveRule(value: string): value is MoveRule {
  return (VALID_MOVE_RULES as readonly string[]).includes(value);
}

function isValidTimerOption(value: number): value is TimerOption {
  return (VALID_TIMER_OPTIONS as readonly number[]).includes(value);
}

function isValidDifficultyFilter(value: string): value is DifficultyFilter {
  return (VALID_DIFFICULTY_FILTERS as readonly string[]).includes(value);
}

function extractQueryString(input: string): string {
  let queryString = input.trim();
  const questionMarkIdx = queryString.indexOf('?');
  if (questionMarkIdx !== -1) {
    queryString = queryString.slice(questionMarkIdx + 1);
  }
  const hashIdx = queryString.indexOf('#');
  if (hashIdx !== -1) {
    queryString = queryString.slice(0, hashIdx);
  }
  return queryString;
}

function getDefaultBaseUrl(baseUrl?: string): string {
  const originAndPath =
    baseUrl ??
    (typeof window !== 'undefined' && window.location
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://ufscguessr.app/');
  return originAndPath.split('?')[0].split('#')[0];
}

/**
 * Maps a round score (0–5000) to its Wordle/GeoGuessr-style emoji block.
 */
export function getScoreEmoji(score: number): string {
  if (!Number.isFinite(score) || score < 1500) {
    return '🟥';
  }
  if (score >= 4500) {
    return '🟩';
  }
  if (score >= 3000) {
    return '🟨';
  }
  return '🟧';
}

/**
 * Builds a shareable challenge URL containing seed, move rule, timer, and optional difficulty.
 */
export function buildChallengeUrl(
  config: Pick<GameConfig, 'seed' | 'moveRule' | 'timerSeconds'> &
    Partial<Pick<GameConfig, 'difficultyFilter'>>,
  baseUrl?: string,
): string {
  const cleanBase = getDefaultBaseUrl(baseUrl);

  const params = new URLSearchParams();
  params.set('seed', config.seed.trim());
  params.set('rule', config.moveRule);
  params.set('timer', String(config.timerSeconds));
  if (config.difficultyFilter && config.difficultyFilter !== 'all') {
    params.set('diff', config.difficultyFilter);
  }

  return `${cleanBase}?${params.toString()}`;
}

/**
 * Safely parses challenge parameters from a URL query string (or full URL).
 * Returns null if no valid seed parameter is present.
 */
export function parseChallengeUrl(search: string): Partial<GameConfig> | null {
  if (!search || typeof search !== 'string') {
    return null;
  }

  const queryString = extractQueryString(search);
  if (!queryString) {
    return null;
  }

  let params: URLSearchParams;
  try {
    params = new URLSearchParams(queryString);
  } catch {
    return null;
  }

  const rawSeed = params.get('seed')?.trim() ?? '';
  if (!rawSeed || rawSeed.length > MAX_SEED_LENGTH || !SAFE_SEED_REGEX.test(rawSeed)) {
    return null;
  }

  const parsed: Partial<GameConfig> = {
    mode: 'challenge',
    seed: rawSeed,
  };

  const rawRule = params.get('rule')?.trim().toLowerCase();
  if (rawRule && isValidMoveRule(rawRule)) {
    parsed.moveRule = rawRule;
  }

  const rawTimer = params.get('timer') ?? params.get('time');
  if (rawTimer !== null && rawTimer.trim() !== '') {
    const timerNumber = Number(rawTimer.trim());
    if (Number.isInteger(timerNumber) && isValidTimerOption(timerNumber)) {
      parsed.timerSeconds = timerNumber;
    }
  }

  const rawDiff = params.get('diff')?.trim().toLowerCase();
  if (rawDiff && isValidDifficultyFilter(rawDiff)) {
    parsed.difficultyFilter = rawDiff;
  }

  return parsed;
}

/**
 * Builds a shareable multiplayer room invite URL (`?room=CODE`).
 */
export function buildRoomInviteUrl(roomCode: string, baseUrl?: string): string {
  const cleanBase = getDefaultBaseUrl(baseUrl);
  const params = new URLSearchParams();
  params.set('room', roomCode.trim().toUpperCase());
  return `${cleanBase}?${params.toString()}`;
}

/**
 * Safely extracts and validates a multiplayer room code from a URL query string or full URL.
 */
export function parseRoomCodeFromUrl(search: string): string | null {
  if (!search || typeof search !== 'string') {
    return null;
  }

  const queryString = extractQueryString(search);
  if (!queryString) {
    return null;
  }

  let params: URLSearchParams;
  try {
    params = new URLSearchParams(queryString);
  } catch {
    return null;
  }

  const rawRoom = params.get('room')?.trim().toUpperCase() ?? '';
  if (!rawRoom || !SAFE_ROOM_CODE_REGEX.test(rawRoom)) {
    return null;
  }

  return rawRoom;
}

/**
 * Builds a Wordle/GeoGuessr-style shareable summary text for WhatsApp, Discord, or X.
 */
export function buildShareResultText(session: GameSession, challengeUrl?: string): string {
  const { config, results, totalScore, maxTotalScore } = session;
  const effectiveMaxScore = maxTotalScore > 0 ? maxTotalScore : 25_000;
  const tier = getScoreTier(totalScore, effectiveMaxScore);

  const modeLabel = MODE_LABELS[config.mode] ?? config.mode;
  const ruleLabel = RULE_LABELS[config.moveRule] ?? config.moveRule;
  const timerLabel = config.timerSeconds > 0 ? ` • ${config.timerSeconds}s` : '';

  const emojiBar = results.map((round) => getScoreEmoji(round.score)).join('');
  const roundLines = results.map((round, index) => {
    const emoji = getScoreEmoji(round.score);
    const locationName = round.location.shortName || round.location.name;
    const distanceLabel =
      round.distanceMeters === null ? 'Tempo esgotado' : formatDistance(round.distanceMeters);
    return `${index + 1}. ${emoji} ${formatScore(round.score)} pts (${distanceLabel}) — ${locationName}`;
  });

  const url = challengeUrl ?? buildChallengeUrl(config);

  const lines: string[] = [
    '🗺️ UFSCGuessr — Campus Trindade',
    `🎯 ${modeLabel} • ${ruleLabel}${timerLabel}`,
    `🏆 ${formatScore(totalScore)} / ${formatScore(effectiveMaxScore)} pts (${tier.emoji} ${tier.title})`,
  ];

  if (emojiBar) {
    lines.push(emojiBar);
  }

  if (roundLines.length > 0) {
    lines.push(...roundLines);
  }

  lines.push(`🔗 Jogue a mesma partida: ${url}`);

  return lines.join('\n');
}
