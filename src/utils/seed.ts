import type { UfscLocation } from '../types/game';

const RANDOM_SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RANDOM_SEED_PREFIX = 'UFSC';
const RANDOM_SEED_LENGTH = 5;

/**
 * Hashes an arbitrary string into a 32-bit unsigned integer (xmur3).
 */
function hashStringToUint32(input: string): number {
  let h = 1779033703 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    h = Math.imul(h ^ input.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Creates a deterministic PRNG (Mulberry32) seeded from a string, returning values in [0, 1).
 */
export function createSeededRng(seed: string): () => number {
  let state = hashStringToUint32(seed);

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministically selects `count` unique locations using Fisher-Yates shuffle seeded by `seed`.
 * Never mutates the input array and guarantees no duplicate location IDs.
 */
export function selectLocationsForSeed(
  locations: readonly UfscLocation[],
  seed: string,
  count: number,
): UfscLocation[] {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0 || locations.length === 0) {
    return [];
  }

  // Deduplicate by id defensively while preserving input order before shuffling
  const seenIds = new Set<string>();
  const pool: UfscLocation[] = [];
  for (const location of locations) {
    if (!seenIds.has(location.id)) {
      seenIds.add(location.id);
      pool.push(location);
    }
  }

  const rng = createSeededRng(seed);

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = pool[i];
    pool[i] = pool[j];
    pool[j] = temp;
  }

  return pool.slice(0, Math.min(safeCount, pool.length));
}

/**
 * Formats a Date into local YYYY-MM-DD format.
 */
export function getTodayDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns the deterministic Daily Challenge seed for a given local date (UFSC-YYYY-MM-DD).
 */
export function getDailySeed(date: Date = new Date()): string {
  return `UFSC-${getTodayDateKey(date)}`;
}

/**
 * Generates a short, human-readable random seed (e.g., "UFSC-X7K2P").
 */
export function generateRandomSeed(): string {
  let suffix = '';
  const alphabetLen = RANDOM_SEED_ALPHABET.length;

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(RANDOM_SEED_LENGTH);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < RANDOM_SEED_LENGTH; i += 1) {
      suffix += RANDOM_SEED_ALPHABET[bytes[i] % alphabetLen];
    }
  } else {
    for (let i = 0; i < RANDOM_SEED_LENGTH; i += 1) {
      suffix += RANDOM_SEED_ALPHABET[Math.floor(Math.random() * alphabetLen)];
    }
  }

  return `${RANDOM_SEED_PREFIX}-${suffix}`;
}
