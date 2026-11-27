import type {
  CampusBounds,
  Difficulty,
  DifficultyFilter,
  LatLng,
  LocationCategory,
  LocationNeighbor,
  UfscLocation,
} from '../types/game';
import { calculateDistanceMeters } from '../utils/scoring';
import { EASY_LOCATIONS, MEDIUM_LOCATIONS } from './locationsEasyMedium';
import { HARD_LOCATIONS, IMPOSSIBLE_LOCATIONS } from './locationsHardImpossible';
import { RANDOM_CAMPUS_LOCATIONS } from './locationsRandomCampus';

/**
 * Geographic bounds for UFSC Campus Reitor João David Ferreira Lima (Trindade, Florianópolis/SC).
 * Derived from verified OpenStreetMap API v0.6 polygons and centroids.
 */
export const UFSC_CAMPUS_BOUNDS: CampusBounds = {
  southWest: {
    lat: -27.6075,
    lng: -48.5268,
  },
  northEast: {
    lat: -27.5945,
    lng: -48.5125,
  },
  center: {
    lat: -27.6009,
    lng: -48.5196,
  },
  defaultZoom: 16,
  minZoom: 15,
  maxZoom: 19,
};

const AUTO_NEIGHBORS_COUNT = 3;

function calculateBearingDegrees(from: LatLng, to: LatLng): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  const theta = Math.atan2(y, x);
  return Math.round(((theta * 180) / Math.PI + 360) % 360) % 360;
}

function buildConnectedCatalog(rawLocations: readonly UfscLocation[]): UfscLocation[] {
  // Defensive deduplication by ID while preserving tier ordering
  const seen = new Set<string>();
  const unique: UfscLocation[] = [];
  for (const loc of rawLocations) {
    if (!seen.has(loc.id)) {
      seen.add(loc.id);
      unique.push(loc);
    }
  }

  return unique.map((loc) => {
    if (loc.neighbors && loc.neighbors.length > 0) {
      return loc;
    }

    const nearest = unique
      .filter((other) => other.id !== loc.id)
      .map((other) => ({
        other,
        distance: calculateDistanceMeters(
          { lat: loc.lat, lng: loc.lng },
          { lat: other.lat, lng: other.lng },
        ),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, AUTO_NEIGHBORS_COUNT);

    const neighbors: LocationNeighbor[] = nearest.map(({ other, distance }) => ({
      targetId: other.id,
      bearing: calculateBearingDegrees(
        { lat: loc.lat, lng: loc.lng },
        { lat: other.lat, lng: other.lng },
      ),
      label: `Seguir em direção a ${other.shortName || other.name}`,
      distanceMeters: Math.round(distance),
    }));

    return {
      ...loc,
      neighbors,
    };
  });
}

/**
 * Consolidated catalog of 200 real calibrated UFSC Trindade locations:
 * 50 Easy + 50 Medium + 50 Hard + 50 Impossible (120 curated + 80 random campus spots),
 * all synced to exact Google Street View pegman coordinates (0m offset) and auto-connected for Move mode.
 */
export const UFSC_LOCATIONS: UfscLocation[] = buildConnectedCatalog([
  ...EASY_LOCATIONS,
  ...MEDIUM_LOCATIONS,
  ...HARD_LOCATIONS,
  ...IMPOSSIBLE_LOCATIONS,
  ...RANDOM_CAMPUS_LOCATIONS,
]);

export {
  EASY_LOCATIONS,
  MEDIUM_LOCATIONS,
  HARD_LOCATIONS,
  IMPOSSIBLE_LOCATIONS,
  RANDOM_CAMPUS_LOCATIONS,
};

const LOCATIONS_BY_ID = new Map<string, UfscLocation>(
  UFSC_LOCATIONS.map((location) => [location.id, location]),
);

/**
 * Computes location counts grouped by category.
 */
export function getCategoryCounts(
  locations: readonly UfscLocation[] = UFSC_LOCATIONS,
): Partial<Record<LocationCategory, number>> {
  const counts: Partial<Record<LocationCategory, number>> = {};
  for (const location of locations) {
    counts[location.category] = (counts[location.category] ?? 0) + 1;
  }
  return counts;
}

/**
 * Computes location counts grouped by difficulty tier.
 */
export function getDifficultyCounts(
  locations: readonly UfscLocation[] = UFSC_LOCATIONS,
): Record<Difficulty, number> {
  const counts: Record<Difficulty, number> = {
    easy: 0,
    medium: 0,
    hard: 0,
    impossible: 0,
  };
  for (const location of locations) {
    counts[location.difficulty] = (counts[location.difficulty] ?? 0) + 1;
  }
  return counts;
}

/**
 * Looks up a location by its unique ID.
 */
export function getLocationById(
  id: string,
  locations: readonly UfscLocation[] = UFSC_LOCATIONS,
): UfscLocation | undefined {
  if (locations === UFSC_LOCATIONS) {
    return LOCATIONS_BY_ID.get(id);
  }
  return locations.find((location) => location.id === id);
}

/**
 * Filters locations by category ('all' returns the full catalog).
 */
export function getLocationsByCategory(
  category: LocationCategory | 'all' = 'all',
  locations: readonly UfscLocation[] = UFSC_LOCATIONS,
): UfscLocation[] {
  if (category === 'all') {
    return [...locations];
  }
  return locations.filter((location) => location.category === category);
}

/**
 * Filters locations by difficulty tier ('all' returns the full catalog).
 */
export function getLocationsByDifficulty(
  difficulty: DifficultyFilter = 'all',
  locations: readonly UfscLocation[] = UFSC_LOCATIONS,
): UfscLocation[] {
  if (difficulty === 'all') {
    return [...locations];
  }
  return locations.filter((location) => location.difficulty === difficulty);
}
