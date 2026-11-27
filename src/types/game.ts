/**
 * Core domain types and contracts for UFSCGuessr.
 * Shared across data catalog, game engine, map components, street-view viewer, and persistence.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface CampusBounds {
  southWest: LatLng;
  northEast: LatLng;
  center: LatLng;
  defaultZoom?: number;
  minZoom?: number;
  maxZoom?: number;
}

export type LocationCategory =
  | 'Centro de Ensino'
  | 'Alimentação'
  | 'Esporte & Lazer'
  | 'Cultura & Serviços'
  | 'Marco Icônico';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'impossible';

export type DifficultyFilter = Difficulty | 'all';

export interface LocationNeighbor {
  /** ID of the neighboring UfscLocation */
  targetId: string;
  /** Compass bearing in degrees (0 = North, 90 = East, 180 = South, 270 = West) */
  bearing: number;
  /** Short label displayed on the street-view navigation arrow */
  label: string;
  /** Optional approximate distance in meters to the neighbor */
  distanceMeters?: number;
}

export interface UfscLocation {
  id: string;
  name: string;
  shortName?: string;
  description?: string;
  lat: number;
  lng: number;
  imageUrl: string;
  fallbackImageUrl?: string;
  /** True when the photo is an equirectangular / 360-degree panorama */
  is360: boolean;
  /** Default camera heading in degrees (0-359, where 0 is North) */
  heading: number;
  /** Attribution / author / license credit for the photo */
  credit: string;
  /** Progressive subtle clues revealed if the player requests a hint */
  hints: string[];
  /** Interesting campus trivia displayed on the round result screen */
  funFact: string;
  category: LocationCategory;
  difficulty: Difficulty;
  /** Connected nearby locations for Street View-style navigation in Move mode */
  neighbors: LocationNeighbor[];
  /** Optional calibrated Google Street View panorama coordinates (nearest drivable/walkable street) */
  svLat?: number;
  svLng?: number;
  svHeading?: number;
}

export type ViewerEngine = 'streetview-free' | 'streetview-pro' | 'photos';

export type GameMode = 'classic' | 'daily' | 'challenge' | 'multiplayer';

/**
 * GeoGuessr movement/interaction rules:
 * - 'move': pan, zoom, and walk between connected campus locations
 * - 'no-move': pan and zoom in place, walking disabled
 * - 'nmpz': No Move, Pan, or Zoom (static frame)
 */
export type MoveRule = 'move' | 'no-move' | 'nmpz';

/** Round time limit in seconds (0 = unlimited) */
export type TimerOption = 0 | 30 | 60 | 120;

export type MapLayerType = 'osm' | 'satellite';

export interface GameConfig {
  mode: GameMode;
  moveRule: MoveRule;
  timerSeconds: TimerOption;
  roundsCount: number;
  seed: string;
  categoryFilter?: LocationCategory | 'all';
  /** Difficulty filter for location selection ('all' or specific tier) */
  difficultyFilter?: DifficultyFilter;
  /** Visual viewer engine for gameplay (defaults to 'streetview-free') */
  viewerEngine?: ViewerEngine;
}

export interface RoundGuess {
  lat: number;
  lng: number;
  /** Seconds elapsed in the round before submitting the guess */
  timeSpentSeconds: number;
  /** True if submitted automatically when the countdown reached zero */
  timedOut?: boolean;
  /** Number of navigation steps taken in Move mode */
  movesCount?: number;
  /** Number of hints revealed during the round */
  hintsUsed?: number;
}

export interface RoundResult {
  roundIndex: number;
  location: UfscLocation;
  /** Null when the player ran out of time without placing a pin */
  guess: RoundGuess | null;
  /** Haversine distance in meters between guess and actual location (null if no pin) */
  distanceMeters: number | null;
  /** Points awarded for the round (0 to 5000) */
  score: number;
  /** Maximum possible points for the round (typically 5000) */
  maxScore: number;
  timeSpentSeconds: number;
  timedOut: boolean;
  movesCount: number;
  hintsUsed: number;
}

export type GamePhase = 'lobby' | 'playing' | 'round-result' | 'summary';

export interface GameSession {
  id: string;
  config: GameConfig;
  phase: GamePhase;
  locations: UfscLocation[];
  currentRoundIndex: number;
  results: RoundResult[];
  totalScore: number;
  maxTotalScore: number;
  startedAt: string;
  completedAt?: string;
}

export interface HighScoreEntry {
  id: string;
  mode: GameMode;
  moveRule: MoveRule;
  timerSeconds: TimerOption;
  score: number;
  maxScore: number;
  totalDistanceMeters: number;
  averageDistanceMeters: number;
  roundsCount: number;
  seed: string;
  dateIso: string;
  playerName?: string;
}

export interface DailyStatus {
  /** Calendar date identifier in YYYY-MM-DD format */
  dateKey: string;
  seed: string;
  completed: boolean;
  score: number | null;
  maxScore: number;
  totalDistanceMeters?: number;
  completedAt?: string;
  streakCount: number;
  results?: RoundResult[];
}

export interface MultiplayerRoundGuess {
  playerId: string;
  playerName: string;
  playerColor: string;
  guess: LatLng | null;
  distanceMeters: number | null;
  score: number;
  timedOut: boolean;
}

export interface MultiplayerPlayer {
  id: string;
  name: string;
  color: string;
  isHost: boolean;
  connected: boolean;
  totalScore: number;
  currentRoundGuessed: boolean;
  roundScores: number[];
  totalDistanceMeters: number;
}

export interface MultiplayerRoomState {
  roomCode: string;
  hostId: string;
  status: 'waiting' | 'playing' | 'round-result' | 'summary';
  config: GameConfig;
  locationIds: string[];
  currentRoundIndex: number;
  players: MultiplayerPlayer[];
  roundGuesses: Record<number, MultiplayerRoundGuess[]>;
}
