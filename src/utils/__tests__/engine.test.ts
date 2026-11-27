import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyStatus, GameSession, HighScoreEntry, UfscLocation } from '../../types/game';
import {
  calculateDistanceMeters,
  calculateScore,
  formatDistance,
  formatScore,
  getDifficultyMeta,
  getRoundBadge,
  getScoreTier,
} from '../scoring';
import {
  createSeededRng,
  generateRandomSeed,
  getDailySeed,
  getTodayDateKey,
  selectLocationsForSeed,
} from '../seed';
import {
  buildChallengeUrl,
  buildRoomInviteUrl,
  buildShareResultText,
  getScoreEmoji,
  parseChallengeUrl,
  parseRoomCodeFromUrl,
} from '../share';
import {
  clearAllStorage,
  getDailyStatus,
  getGoogleMapsApiKey,
  getHighScores,
  getPlayerStats,
  recordCompletedSession,
  saveDailyStatus,
  saveGoogleMapsApiKey,
  saveHighScore,
} from '../storage';
import {
  UFSC_CAMPUS_BOUNDS,
  UFSC_LOCATIONS,
  getDifficultyCounts,
  getLocationById,
  getLocationsByDifficulty,
} from '../../data/ufscLocations';

function makeMockLocations(count: number): UfscLocation[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `loc-${index + 1}`,
    name: `Local UFSC ${index + 1}`,
    shortName: `Local ${index + 1}`,
    lat: -27.6005 + index * 0.0004,
    lng: -48.5195 + index * 0.0004,
    imageUrl: `https://example.com/ufsc-${index + 1}.jpg`,
    is360: false,
    heading: (index * 45) % 360,
    credit: 'Wikimedia Commons CC-BY-SA',
    hints: [`Dica do local ${index + 1}`],
    funFact: `Curiosidade do local ${index + 1}`,
    category: 'Centro de Ensino',
    difficulty: 'medium',
    neighbors: [],
  }));
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('scoring utilities', () => {
  it('computes zero distance for identical coordinates and preserves symmetry', () => {
    const reitoria = { lat: -27.60065, lng: -48.51935 };
    const ctc = { lat: -27.6002, lng: -48.51805 };

    expect(calculateDistanceMeters(reitoria, reitoria)).toBe(0);

    const dAB = calculateDistanceMeters(reitoria, ctc);
    const dBA = calculateDistanceMeters(ctc, reitoria);
    expect(dAB).toBeCloseTo(dBA, 9);
    // Reitoria <-> CTC is roughly ~130–145 m apart
    expect(dAB).toBeGreaterThan(120);
    expect(dAB).toBeLessThan(155);
  });

  it('matches known geodesic reference distance (1 degree latitude ≈ 111.195 km)', () => {
    const dist = calculateDistanceMeters({ lat: -27.0, lng: -48.5 }, { lat: -28.0, lng: -48.5 });
    expect(dist).toBeCloseTo(111_194.9, 0);
  });

  it('matches the calibrated UFSC scoring curve checkpoints', () => {
    expect(calculateScore(0)).toBe(5000);
    expect(calculateScore(10)).toBe(5000);
    expect(calculateScore(15)).toBe(5000);
    expect(calculateScore(25)).toBe(4846);
    expect(calculateScore(50)).toBe(4482);
    expect(calculateScore(100)).toBe(3834);
    expect(calculateScore(150)).toBe(3279);
    expect(calculateScore(250)).toBe(2399);
    expect(calculateScore(400)).toBe(1501);
    expect(calculateScore(500)).toBe(1098);
    expect(calculateScore(750)).toBe(503);
    expect(calculateScore(1000)).toBe(230);
    expect(calculateScore(1600)).toBe(35);
  });

  it('clamps and handles edge/invalid distances safely', () => {
    expect(calculateScore(null)).toBe(0);
    expect(calculateScore(-5)).toBe(0);
    expect(calculateScore(Number.NaN)).toBe(0);
    expect(calculateScore(Number.POSITIVE_INFINITY)).toBe(0);
    expect(calculateScore(50_000)).toBe(0);

    // Strictly monotonic non-increasing across campus span
    let prev = 5000;
    for (let d = 0; d <= 2000; d += 25) {
      const current = calculateScore(d);
      expect(current).toBeLessThanOrEqual(prev);
      expect(current).toBeGreaterThanOrEqual(0);
      expect(current).toBeLessThanOrEqual(5000);
      prev = current;
    }
  });

  it('formats distances in pt-BR accurately', () => {
    expect(formatDistance(0)).toBe('0 m');
    expect(formatDistance(12.4)).toBe('12 m');
    expect(formatDistance(340)).toBe('340 m');
    expect(formatDistance(999.4)).toBe('999 m');
    expect(formatDistance(999.6)).toBe('1,00 km');
    expect(formatDistance(1250)).toBe('1,25 km');
    expect(formatDistance(-10)).toBe('0 m');
  });

  it('formats scores in pt-BR and resolves UFSC tiers and round badges', () => {
    expect(formatScore(25000)).toBe('25.000');
    expect(formatScore(5000)).toBe('5.000');

    expect(getScoreTier(25000, 25000).title).toBe('Lenda da Trindade');
    expect(getScoreTier(24500, 25000).title).toBe('Lenda da Trindade');
    expect(getScoreTier(22000, 25000).title).toBe('Veterano do CTC');
    expect(getScoreTier(18000, 25000).title).toBe('Habitante do RU');
    expect(getScoreTier(12000, 25000).title).toBe('Calouro Explorador');
    expect(getScoreTier(5000, 25000).title).toBe('Perdido no Bosque');
    expect(getScoreTier(0, 0).title).toBe('Perdido no Bosque');

    expect(getRoundBadge(5000).label).toBe('5K PERFEITO!');
    expect(getRoundBadge(4600).label).toBe('Na Mosca!');
    expect(getRoundBadge(3500).label).toBe('Quase lá!');
    expect(getRoundBadge(2000).label).toBe('Perto');
    expect(getRoundBadge(900).label).toBe('Longe');

    expect(getDifficultyMeta('easy').label).toBe('Fácil');
    expect(getDifficultyMeta('medium').label).toBe('Médio');
    expect(getDifficultyMeta('hard').label).toBe('Difícil');
    expect(getDifficultyMeta('impossible').label).toBe('Impossível');
    expect(getDifficultyMeta('impossible').emoji).toBe('💀');
  });
});

describe('seed and deterministic selection utilities', () => {
  it('produces identical PRNG sequences for the same seed and diverges for different seeds', () => {
    const rngA1 = createSeededRng('UFSC-2026-11-25');
    const rngA2 = createSeededRng('UFSC-2026-11-25');
    const rngB = createSeededRng('UFSC-2026-11-26');

    const seqA1 = Array.from({ length: 10 }, () => rngA1());
    const seqA2 = Array.from({ length: 10 }, () => rngA2());
    const seqB = Array.from({ length: 10 }, () => rngB());

    expect(seqA1).toEqual(seqA2);
    expect(seqA1).not.toEqual(seqB);

    for (const val of seqA1) {
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });

  it('deterministically selects unique locations without mutating input array', () => {
    const catalog = makeMockLocations(20);
    const snapshotIds = catalog.map((l) => l.id);

    const pick1 = selectLocationsForSeed(catalog, 'UFSC-X7K2P', 5);
    const pick2 = selectLocationsForSeed(catalog, 'UFSC-X7K2P', 5);
    const pickOther = selectLocationsForSeed(catalog, 'UFSC-9M4QZ', 5);

    expect(pick1).toHaveLength(5);
    expect(pick1.map((l) => l.id)).toEqual(pick2.map((l) => l.id));
    expect(pick1.map((l) => l.id)).not.toEqual(pickOther.map((l) => l.id));

    // Unique IDs only
    expect(new Set(pick1.map((l) => l.id)).size).toBe(5);
    // Input not mutated
    expect(catalog.map((l) => l.id)).toEqual(snapshotIds);

    // Caps cleanly when count > catalog length
    expect(selectLocationsForSeed(catalog, 'UFSC-X7K2P', 50)).toHaveLength(20);
    expect(selectLocationsForSeed(catalog, 'UFSC-X7K2P', 0)).toEqual([]);
  });

  it('formats daily date keys, daily seeds, and random seeds', () => {
    const localDate = new Date(2026, 4, 9); // May 9, 2026
    expect(getTodayDateKey(localDate)).toBe('2026-05-09');
    expect(getDailySeed(localDate)).toBe('UFSC-2026-05-09');

    const randomSeeds = new Set(Array.from({ length: 20 }, () => generateRandomSeed()));
    expect(randomSeeds.size).toBeGreaterThan(15);
    for (const seed of randomSeeds) {
      expect(seed).toMatch(/^UFSC-[A-Z0-9]{5}$/);
    }
  });
});

describe('share and challenge URL utilities', () => {
  it('builds and parses challenge URLs cleanly', () => {
    const url = buildChallengeUrl(
      { seed: 'UFSC-X7K2P', moveRule: 'no-move', timerSeconds: 60 },
      'https://ufscguessr.app/play',
    );

    expect(url).toBe('https://ufscguessr.app/play?seed=UFSC-X7K2P&rule=no-move&timer=60');

    const parsedFromQuery = parseChallengeUrl('?seed=UFSC-X7K2P&rule=no-move&timer=60');
    expect(parsedFromQuery).toEqual({
      mode: 'challenge',
      seed: 'UFSC-X7K2P',
      moveRule: 'no-move',
      timerSeconds: 60,
    });

    const parsedFromFullUrl = parseChallengeUrl(url);
    expect(parsedFromFullUrl).toEqual(parsedFromQuery);
  });

  it('validates and rejects malformed challenge URL parameters safely', () => {
    expect(parseChallengeUrl('')).toBeNull();
    expect(parseChallengeUrl('?rule=move&timer=30')).toBeNull();
    expect(parseChallengeUrl('?seed=invalid%20space!')).toBeNull();
    expect(parseChallengeUrl(`?seed=${'A'.repeat(100)}`)).toBeNull();

    // Valid seed with invalid rule/timer ignores bad fields but keeps seed
    expect(parseChallengeUrl('?seed=CTC-4829&rule=teleport&timer=999')).toEqual({
      mode: 'challenge',
      seed: 'CTC-4829',
    });

    // Supports NMPZ, unlimited timer (0), and difficulty filter (?diff=impossible)
    expect(parseChallengeUrl('?seed=UFSC-2026-11-25&rule=nmpz&timer=0&diff=impossible')).toEqual({
      mode: 'challenge',
      seed: 'UFSC-2026-11-25',
      moveRule: 'nmpz',
      timerSeconds: 0,
      difficultyFilter: 'impossible',
    });

    const diffUrl = buildChallengeUrl(
      { seed: 'UFSC-IMP99', moveRule: 'nmpz', timerSeconds: 30, difficultyFilter: 'impossible' },
      'https://ufscguessr.app/',
    );
    expect(diffUrl).toBe(
      'https://ufscguessr.app/?seed=UFSC-IMP99&rule=nmpz&timer=30&diff=impossible',
    );
    expect(parseChallengeUrl(diffUrl)?.difficultyFilter).toBe('impossible');
  });

  it('builds and parses multiplayer room invite URLs safely', () => {
    const inviteUrl = buildRoomInviteUrl('ufsc-7k4m', 'https://ufscguessr.app/');
    expect(inviteUrl).toBe('https://ufscguessr.app/?room=UFSC-7K4M');
    expect(parseRoomCodeFromUrl(inviteUrl)).toBe('UFSC-7K4M');
    expect(parseRoomCodeFromUrl('?room=7k4m')).toBe('7K4M');
    expect(parseRoomCodeFromUrl('')).toBeNull();
    expect(parseRoomCodeFromUrl('?room=ab')).toBeNull();
    expect(parseRoomCodeFromUrl('?room=bad%20code!')).toBeNull();
  });

  it('builds Wordle/GeoGuessr-style share text with score emojis, total, rule, and URL', () => {
    const locations = makeMockLocations(5);
    const scores = [5000, 4550, 3400, 1800, 0];
    const distances: (number | null)[] = [8, 44, 138, 340, null];

    const session: GameSession = {
      id: 'sess-1',
      config: {
        mode: 'daily',
        moveRule: 'no-move',
        timerSeconds: 60,
        roundsCount: 5,
        seed: 'UFSC-2026-11-25',
      },
      phase: 'summary',
      locations,
      currentRoundIndex: 4,
      results: locations.map((location, index) => ({
        roundIndex: index,
        location,
        guess:
          distances[index] === null
            ? null
            : { lat: location.lat, lng: location.lng, timeSpentSeconds: 15 },
        distanceMeters: distances[index],
        score: scores[index],
        maxScore: 5000,
        timeSpentSeconds: 15,
        timedOut: distances[index] === null,
        movesCount: 0,
        hintsUsed: 0,
      })),
      totalScore: scores.reduce((a, b) => a + b, 0),
      maxTotalScore: 25_000,
      startedAt: '2026-11-25T18:00:00.000Z',
      completedAt: '2026-11-25T18:05:00.000Z',
    };

    expect(getScoreEmoji(5000)).toBe('🟩');
    expect(getScoreEmoji(4500)).toBe('🟩');
    expect(getScoreEmoji(3000)).toBe('🟨');
    expect(getScoreEmoji(1500)).toBe('🟧');
    expect(getScoreEmoji(1499)).toBe('🟥');

    const text = buildShareResultText(
      session,
      'https://ufscguessr.app/?seed=UFSC-2026-11-25&rule=no-move&timer=60',
    );

    expect(text).toContain('UFSCGuessr');
    expect(text).toContain('Desafio Diário');
    expect(text).toContain('No Move');
    expect(text).toContain('60s');
    expect(text).toContain('14.750 / 25.000');
    expect(text).toContain('🟩🟩🟨🟧🟥');
    expect(text).toContain('8 m');
    expect(text).toContain('Tempo esgotado');
    expect(text).toContain('https://ufscguessr.app/?seed=UFSC-2026-11-25&rule=no-move&timer=60');
  });
});

describe('storage utilities', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    clearAllStorage();
  });

  it('persists and sorts high scores, daily status, and player stats with streaks and 5Ks', () => {
    const entry1: HighScoreEntry = {
      id: 'hs-1',
      mode: 'classic',
      moveRule: 'move',
      timerSeconds: 0,
      score: 18500,
      maxScore: 25000,
      totalDistanceMeters: 820,
      averageDistanceMeters: 164,
      roundsCount: 5,
      seed: 'UFSC-AAA11',
      dateIso: '2026-11-24T12:00:00.000Z',
    };

    const entry2: HighScoreEntry = {
      ...entry1,
      id: 'hs-2',
      score: 23400,
      totalDistanceMeters: 210,
      averageDistanceMeters: 42,
      seed: 'UFSC-BBB22',
      dateIso: '2026-11-25T12:00:00.000Z',
    };

    saveHighScore(entry1);
    const scores = saveHighScore(entry2);
    expect(scores.map((s) => s.id)).toEqual(['hs-2', 'hs-1']);
    expect(getHighScores().map((s) => s.score)).toEqual([23400, 18500]);

    const day1: DailyStatus = {
      dateKey: '2026-11-24',
      seed: 'UFSC-2026-11-24',
      completed: true,
      score: 21000,
      maxScore: 25000,
      streakCount: 0,
    };
    const day2: DailyStatus = {
      dateKey: '2026-11-25',
      seed: 'UFSC-2026-11-25',
      completed: true,
      score: 24100,
      maxScore: 25000,
      streakCount: 0,
    };

    const savedDay1 = saveDailyStatus(day1);
    const savedDay2 = saveDailyStatus(day2);
    expect(savedDay1.streakCount).toBe(1);
    expect(savedDay2.streakCount).toBe(2);
    expect(getDailyStatus('2026-11-25')?.score).toBe(24100);
    expect(getDailyStatus('2026-11-20')).toBeNull();

    const locations = makeMockLocations(5);
    const session: GameSession = {
      id: 'sess-stats-1',
      config: {
        mode: 'daily',
        moveRule: 'move',
        timerSeconds: 0,
        roundsCount: 5,
        seed: 'UFSC-2026-11-25',
      },
      phase: 'summary',
      locations,
      currentRoundIndex: 4,
      results: locations.map((loc, idx) => ({
        roundIndex: idx,
        location: loc,
        guess: { lat: loc.lat, lng: loc.lng, timeSpentSeconds: 10 },
        distanceMeters: idx < 2 ? 5 : 100,
        score: idx < 2 ? 5000 : 3834,
        maxScore: 5000,
        timeSpentSeconds: 10,
        timedOut: false,
        movesCount: 0,
        hintsUsed: 0,
      })),
      totalScore: 21502,
      maxTotalScore: 25000,
      startedAt: '2026-11-25T15:00:00.000Z',
    };

    recordCompletedSession(session);
    // Calling twice for same session id should be idempotent
    recordCompletedSession(session);

    const stats = getPlayerStats('2026-11-25');
    expect(stats.gamesPlayed).toBe(2);
    expect(stats.bestScore).toBe(23400);
    expect(stats.perfectRoundsCount).toBe(2);
    expect(stats.dailyStreak).toBe(2);
    expect(stats.averageScore).toBe(Math.round((23400 + 18500) / 2));
  });

  it('degrades gracefully when localStorage throws or contains corrupted JSON', () => {
    const brokenStorage: Storage = {
      length: 0,
      clear: () => {
        throw new Error('blocked');
      },
      getItem: () => '{not-valid-json',
      key: () => null,
      removeItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    vi.stubGlobal('localStorage', brokenStorage);

    expect(getHighScores()).toEqual([]);
    expect(getDailyStatus('2026-11-25')).toBeNull();
    expect(getPlayerStats('2026-11-25')).toEqual({
      gamesPlayed: 0,
      averageScore: 0,
      bestScore: 0,
      perfectRoundsCount: 0,
      dailyStreak: 0,
    });
    expect(() =>
      saveHighScore({
        id: 'safe-1',
        mode: 'classic',
        moveRule: 'move',
        timerSeconds: 0,
        score: 1000,
        maxScore: 25000,
        totalDistanceMeters: 500,
        averageDistanceMeters: 100,
        roundsCount: 5,
        seed: 'UFSC-SAFE1',
        dateIso: '2026-11-25T00:00:00.000Z',
      }),
    ).not.toThrow();
  });

  it('saves, reads, and clears the optional Google Maps API Key safely', () => {
    expect(getGoogleMapsApiKey()).toBeNull();
    saveGoogleMapsApiKey('  AIzaSyTestKey123  ');
    expect(getGoogleMapsApiKey()).toBe('AIzaSyTestKey123');
    saveGoogleMapsApiKey(null);
    expect(getGoogleMapsApiKey()).toBeNull();
  });
});

describe('UFSC 200-location catalog integrity', () => {
  it('contains exactly 200 unique locations with 50 per difficulty tier', () => {
    expect(UFSC_LOCATIONS).toHaveLength(200);

    const counts = getDifficultyCounts(UFSC_LOCATIONS);
    expect(counts).toEqual({
      easy: 50,
      medium: 50,
      hard: 50,
      impossible: 50,
    });

    expect(getLocationsByDifficulty('easy')).toHaveLength(50);
    expect(getLocationsByDifficulty('medium')).toHaveLength(50);
    expect(getLocationsByDifficulty('hard')).toHaveLength(50);
    expect(getLocationsByDifficulty('impossible')).toHaveLength(50);
    expect(getLocationsByDifficulty('all')).toHaveLength(200);

    const uniqueIds = new Set(UFSC_LOCATIONS.map((loc) => loc.id));
    expect(uniqueIds.size).toBe(200);
  });

  it('places all 200 locations synced 0m to Street View pegman inside UFSC_CAMPUS_BOUNDS with valid neighbors', () => {
    const { southWest, northEast } = UFSC_CAMPUS_BOUNDS;

    for (const loc of UFSC_LOCATIONS) {
      expect(loc.lat).toBeGreaterThanOrEqual(southWest.lat);
      expect(loc.lat).toBeLessThanOrEqual(northEast.lat);
      expect(loc.lng).toBeGreaterThanOrEqual(southWest.lng);
      expect(loc.lng).toBeLessThanOrEqual(northEast.lng);

      expect(typeof loc.svLat).toBe('number');
      expect(typeof loc.svLng).toBe('number');
      expect(typeof loc.svHeading).toBe('number');
      // 0m exact pegman sync: target lat/lng matches Street View panorama coordinates
      expect(loc.lat).toBeCloseTo(loc.svLat!, 6);
      expect(loc.lng).toBeCloseTo(loc.svLng!, 6);
      expect(loc.svLat!).toBeGreaterThanOrEqual(southWest.lat);
      expect(loc.svLat!).toBeLessThanOrEqual(northEast.lat);
      expect(loc.svLng!).toBeGreaterThanOrEqual(southWest.lng);
      expect(loc.svLng!).toBeLessThanOrEqual(northEast.lng);

      expect(loc.neighbors.length).toBeGreaterThanOrEqual(3);
      for (const neighbor of loc.neighbors) {
        expect(neighbor.targetId).not.toBe(loc.id);
        expect(getLocationById(neighbor.targetId)).toBeDefined();
        expect(neighbor.bearing).toBeGreaterThanOrEqual(0);
        expect(neighbor.bearing).toBeLessThan(360);
      }
    }
  });
});
