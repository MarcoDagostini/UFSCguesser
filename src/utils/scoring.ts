import type { Difficulty, LatLng } from '../types/game';

export const EARTH_RADIUS_METERS = 6_371_000;
export const PERFECT_DISTANCE_METERS = 15;
export const SCORE_DECAY_SCALE_METERS = 320;
export const MAX_ROUND_SCORE = 5_000;

export interface DifficultyMeta {
  id: Difficulty;
  label: string;
  shortLabel: string;
  emoji: string;
  color: string;
  colorClass: string;
  badgeClass: string;
  description: string;
}

const DIFFICULTY_META_MAP: Record<Difficulty, DifficultyMeta> = {
  easy: {
    id: 'easy',
    label: 'Fácil',
    shortLabel: 'Fácil',
    emoji: '🟢',
    color: '#56b949',
    colorClass: 'text-[#6cd42a]',
    badgeClass: 'bg-[#56b949]/20 border-[#6cd42a]/45 text-[#86efac]',
    description: 'Marcos icônicos, fachadas famosas e praças clássicas da UFSC.',
  },
  medium: {
    id: 'medium',
    label: 'Médio',
    shortLabel: 'Médio',
    emoji: '🟡',
    color: '#feca57',
    colorClass: 'text-[#feca57]',
    badgeClass: 'bg-[#feca57]/20 border-[#feca57]/45 text-[#fde68a]',
    description: 'Blocos acadêmicos, cantinas, acessos secundários e centros.',
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    shortLabel: 'Difícil',
    emoji: '🟠',
    color: '#fb923c',
    colorClass: 'text-[#fb923c]',
    badgeClass: 'bg-[#fb923c]/20 border-[#fb923c]/45 text-[#fdba74]',
    description: 'Laboratórios, fundos de prédios, rotatórias e vias internas.',
  },
  impossible: {
    id: 'impossible',
    label: 'Impossível',
    shortLabel: 'Impossível',
    emoji: '💀',
    color: '#e11d48',
    colorClass: 'text-[#fb7185]',
    badgeClass: 'bg-rose-500/20 border-rose-400/50 text-rose-200',
    description: 'Alamedas genéricas, muros, árvores e ângulos sem placas.',
  },
};

/**
 * Returns display metadata (label, emoji, colors, description) for a difficulty tier.
 */
export function getDifficultyMeta(difficulty: Difficulty): DifficultyMeta {
  return DIFFICULTY_META_MAP[difficulty];
}

export interface ScoreTier {
  title: string;
  medal: string;
  emoji: string;
  color: string;
  description: string;
  minRatio: number;
}

export interface RoundBadge {
  label: string;
  emoji: string;
  color: string;
}

const SCORE_TIERS: readonly ScoreTier[] = [
  {
    title: 'Lenda da Trindade',
    medal: 'Platina',
    emoji: '👑',
    color: '#feca57',
    description: 'Conhece cada árvore, passarela e bloco do campus de olhos fechados.',
    minRatio: 24_500 / 25_000, // 0.98
  },
  {
    title: 'Veterano do CTC',
    medal: 'Ouro',
    emoji: '🥇',
    color: '#56b949',
    description: 'Domina todos os centros e nunca erra um atalho na Trindade.',
    minRatio: 21_000 / 25_000, // 0.84
  },
  {
    title: 'Habitante do RU',
    medal: 'Prata',
    emoji: '🥈',
    color: '#7c5cff',
    description: 'Sobrevivente experiente do campus, sabe bem onde pisa.',
    minRatio: 16_500 / 25_000, // 0.66
  },
  {
    title: 'Calouro Explorador',
    medal: 'Bronze',
    emoji: '🥉',
    color: '#f59e0b',
    description: 'Já frequenta a BU e os centros, mas alguns blocos ainda confundem.',
    minRatio: 11_000 / 25_000, // 0.44
  },
  {
    title: 'Perdido no Bosque',
    medal: 'Calouro',
    emoji: '🧭',
    color: '#ff5252',
    description: 'Hora de dar mais uma volta pela UFSC antes da próxima aula!',
    minRatio: 0,
  },
];

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates geodesic distance in meters between two coordinates using the Haversine formula.
 */
export function calculateDistanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h = Math.min(
    1,
    Math.max(0, sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng),
  );

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Calculates round score (0–5000) calibrated for the UFSC Trindade campus (~1.6 km span).
 * Distances <= 15 m award a perfect 5000 points; beyond 15 m decays exponentially with S = 320 m.
 */
export function calculateScore(distanceMeters: number | null): number {
  if (distanceMeters === null || !Number.isFinite(distanceMeters) || distanceMeters < 0) {
    return 0;
  }

  if (distanceMeters <= PERFECT_DISTANCE_METERS) {
    return MAX_ROUND_SCORE;
  }

  const raw =
    MAX_ROUND_SCORE *
    Math.exp(-(distanceMeters - PERFECT_DISTANCE_METERS) / SCORE_DECAY_SCALE_METERS);

  return Math.max(0, Math.min(MAX_ROUND_SCORE, Math.round(raw)));
}

/**
 * Formats a distance in meters in pt-BR style (e.g., "12 m", "340 m", "1,25 km").
 */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return '0 m';
  }

  const roundedMeters = Math.round(meters);
  if (roundedMeters < 1000) {
    return `${roundedMeters} m`;
  }

  return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
}

/**
 * Formats an integer score using pt-BR thousands separators (e.g., 21430 -> "21.430").
 */
export function formatScore(score: number): string {
  if (!Number.isFinite(score)) {
    return '0';
  }
  return Math.max(0, Math.round(score)).toLocaleString('pt-BR');
}

/**
 * Returns a UFSC-themed player tier based on totalScore / maxScore ratio.
 */
export function getScoreTier(totalScore: number, maxScore: number = 25_000): ScoreTier {
  const ratio =
    Number.isFinite(totalScore) && Number.isFinite(maxScore) && maxScore > 0
      ? Math.max(0, Math.min(1, totalScore / maxScore))
      : 0;

  for (const tier of SCORE_TIERS) {
    if (ratio >= tier.minRatio) {
      return tier;
    }
  }

  return SCORE_TIERS[SCORE_TIERS.length - 1];
}

/**
 * Returns a visual badge describing a single round's score performance.
 */
export function getRoundBadge(score: number): RoundBadge {
  if (!Number.isFinite(score) || score < 1500) {
    return { label: 'Longe', emoji: '🟥', color: '#ff5252' };
  }
  if (score >= MAX_ROUND_SCORE) {
    return { label: '5K PERFEITO!', emoji: '🎯', color: '#feca57' };
  }
  if (score >= 4500) {
    return { label: 'Na Mosca!', emoji: '🟩', color: '#56b949' };
  }
  if (score >= 3000) {
    return { label: 'Quase lá!', emoji: '🟨', color: '#facc15' };
  }
  return { label: 'Perto', emoji: '🟧', color: '#fb923c' };
}
