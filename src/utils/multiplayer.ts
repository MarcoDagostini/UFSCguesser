import Peer, { type DataConnection } from 'peerjs';
import type {
  GameConfig,
  LatLng,
  MultiplayerPlayer,
  MultiplayerRoomState,
  MultiplayerRoundGuess,
} from '../types/game';

/** Internal PeerJS ID prefix to avoid collisions on the public PeerJS signaling cloud. */
export const PEER_ID_PREFIX = 'ufscguessr-v1-';

/** Maximum number of players allowed simultaneously in a room. */
export const MAX_ROOM_PLAYERS = 12;

/** Connection timeout (ms) when creating or joining a room. */
export const CONNECTION_TIMEOUT_MS = 12_000;

/** Distinct high-contrast player colors (emerald, indigo, amber, pink, cyan, violet, coral, lime, sky, fuchsia, rose, teal). */
export const MULTIPLAYER_PLAYER_COLORS: readonly string[] = [
  '#10b981', // esmeralda
  '#6366f1', // índigo
  '#f59e0b', // âmbar
  '#ec4899', // rosa
  '#06b6d4', // ciano
  '#8b5cf6', // violeta
  '#f97316', // coral
  '#84cc16', // lima
  '#38bdf8', // azul céu
  '#e879f9', // fúcsia
  '#fb7185', // salmão
  '#14b8a6', // turquesa
];

const ROOM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

const PEER_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
];

export type MultiplayerConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface MultiplayerManagerCallbacks {
  onStateChange?: (state: MultiplayerRoomState | null) => void;
  onError?: (message: string) => void;
  onConnectionStatus?: (status: MultiplayerConnectionStatus) => void;
}

export interface CreateRoomOptions {
  playerName: string;
  config: GameConfig;
  locationIds?: string[];
  roomCode?: string;
}

export interface JoinRoomOptions {
  roomCode: string;
  playerName: string;
}

type ClientToHostMessage =
  | {
      type: 'join';
      playerId: string;
      playerName: string;
    }
  | {
      type: 'submit-guess';
      playerId: string;
      roundIndex: number;
      guess: LatLng | null;
      distanceMeters: number | null;
      score: number;
      timedOut: boolean;
    }
  | {
      type: 'leave';
      playerId: string;
    };

type HostToClientMessage =
  | {
      type: 'state-sync';
      state: MultiplayerRoomState;
    }
  | {
      type: 'room-error';
      message: string;
    }
  | {
      type: 'host-closed';
      message: string;
    };

type ProtocolMessage = ClientToHostMessage | HostToClientMessage;

function isProtocolMessage(value: unknown): value is ProtocolMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof (value as { type: unknown }).type === 'string'
  );
}

/**
 * Generates a readable 4–6 character room code using an unambiguous alphabet (no 0/O/1/I).
 */
export function generateRoomCode(length = 5): string {
  const safeLength = Math.min(6, Math.max(4, Math.floor(length)));
  const chars: string[] = [];

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(safeLength);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < safeLength; i++) {
      chars.push(ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length]);
    }
    return chars.join('');
  }

  for (let i = 0; i < safeLength; i++) {
    chars.push(ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)]);
  }
  return chars.join('');
}

/**
 * Normalizes a user-typed room code or invite link into a clean uppercase code (e.g. "UFSC-7K4M" -> "7K4M").
 */
export function normalizeRoomCode(raw: string): string {
  if (!raw || typeof raw !== 'string') {
    return '';
  }

  let candidate = raw.trim();

  // Support pasting a full invite URL containing ?room=CODE
  if (candidate.includes('room=')) {
    try {
      const queryPart = candidate.includes('?') ? candidate.split('?')[1] : candidate;
      const cleanQuery = queryPart.split('#')[0];
      const params = new URLSearchParams(cleanQuery);
      const fromParam = params.get('room');
      if (fromParam) {
        candidate = fromParam.trim();
      }
    } catch {
      // Fallback to string normalization below
    }
  }

  candidate = candidate.toUpperCase();
  if (candidate.startsWith('UFSC-')) {
    candidate = candidate.slice(5);
  } else if (candidate.startsWith('UFSC') && candidate.length > 6) {
    candidate = candidate.slice(4);
  }

  return candidate.replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

/**
 * Maps a short room code to its deterministic PeerJS peer ID.
 */
export function roomCodeToPeerId(roomCode: string): string {
  const normalized = normalizeRoomCode(roomCode).toLowerCase();
  return `${PEER_ID_PREFIX}${normalized}`;
}

/**
 * Builds a shareable invite URL (`?room=XXXX`) for friends to join the multiplayer room.
 */
export function buildMultiplayerInviteUrl(roomCode: string, baseUrl?: string): string {
  const normalized = normalizeRoomCode(roomCode);
  const originAndPath =
    baseUrl ??
    (typeof window !== 'undefined' && window.location
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://ufscguessr.app/');

  const cleanBase = originAndPath.split('?')[0].split('#')[0];
  const params = new URLSearchParams();
  params.set('room', normalized);
  return `${cleanBase}?${params.toString()}`;
}

/**
 * Extracts 1–2 uppercase initials from a player display name for map pins and avatars.
 */
export function getPlayerInitials(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return 'JG';
  }
  const words = cleaned.split(' ');
  if (words.length >= 2) {
    return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function sanitizePlayerName(raw: string, fallback: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 22);
  return trimmed || fallback;
}

function createGuestPeerId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36).slice(-4);
  return `${PEER_ID_PREFIX}p-${stamp}${rand}`;
}

function cloneRoomState(state: MultiplayerRoomState): MultiplayerRoomState {
  return {
    ...state,
    config: { ...state.config },
    locationIds: [...state.locationIds],
    players: state.players.map((player) => ({
      ...player,
      roundScores: [...player.roundScores],
    })),
    roundGuesses: Object.fromEntries(
      Object.entries(state.roundGuesses).map(([roundKey, guesses]) => [
        Number(roundKey),
        guesses.map((entry) => ({
          ...entry,
          guess: entry.guess ? { ...entry.guess } : null,
        })),
      ]),
    ),
  };
}

function pickNextPlayerColor(players: MultiplayerPlayer[]): string {
  const used = new Set(players.map((player) => player.color));
  for (const color of MULTIPLAYER_PLAYER_COLORS) {
    if (!used.has(color)) {
      return color;
    }
  }
  return MULTIPLAYER_PLAYER_COLORS[players.length % MULTIPLAYER_PLAYER_COLORS.length];
}

function mapPeerErrorToPortuguese(errorType: string | undefined, isHost: boolean): string {
  switch (errorType) {
    case 'peer-unavailable':
      return 'Sala não encontrada. Verifique o código e confirme se o Host está conectado.';
    case 'unavailable-id':
      return 'Este código de sala já está em uso. Tente novamente.';
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return isHost
        ? 'Falha ao conectar ao servidor de salas. Verifique sua internet e tente novamente.'
        : 'Não foi possível alcançar o servidor de salas. Verifique sua conexão.';
    case 'browser-incompatible':
      return 'Seu navegador não oferece suporte a WebRTC para partidas online.';
    case 'ssl-unavailable':
      return 'Erro de segurança na conexão WebRTC. Tente novamente em uma página HTTPS.';
    case 'disconnected':
      return isHost ? 'Você foi desconectado do servidor de salas.' : 'Conexão perdida com o Host.';
    default:
      return isHost
        ? 'Ocorreu um erro na conexão da sala.'
        : 'Não foi possível conectar à sala. Tente novamente.';
  }
}

/**
 * Serverless real-time multiplayer room controller built on PeerJS (WebRTC DataChannels).
 * Host acts as the authoritative star-topology state owner and broadcasts `state-sync` updates.
 */
export class MultiplayerRoomManager {
  private peer: Peer | null = null;
  private hostConnection: DataConnection | null = null;
  private guestConnections = new Map<string, DataConnection>();
  private connPeerToPlayerId = new Map<string, string>();
  private state: MultiplayerRoomState | null = null;
  private playerId: string | null = null;
  private isHost = false;
  private connectionStatus: MultiplayerConnectionStatus = 'idle';
  private callbacks: MultiplayerManagerCallbacks;
  private activeTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor(callbacks: MultiplayerManagerCallbacks = {}) {
    this.callbacks = { ...callbacks };
  }

  public setCallbacks(callbacks: MultiplayerManagerCallbacks): void {
    this.callbacks = { ...callbacks };
  }

  public getState(): MultiplayerRoomState | null {
    return this.state ? cloneRoomState(this.state) : null;
  }

  public getPlayerId(): string | null {
    return this.playerId;
  }

  public getIsHost(): boolean {
    return this.isHost;
  }

  public getConnectionStatus(): MultiplayerConnectionStatus {
    return this.connectionStatus;
  }

  private setStatus(status: MultiplayerConnectionStatus): void {
    this.connectionStatus = status;
    this.callbacks.onConnectionStatus?.(status);
  }

  private emitState(): void {
    this.callbacks.onStateChange?.(this.state ? cloneRoomState(this.state) : null);
  }

  private emitError(message: string): void {
    this.callbacks.onError?.(message);
  }

  private clearActiveTimeout(): void {
    if (this.activeTimeoutId !== null) {
      clearTimeout(this.activeTimeoutId);
      this.activeTimeoutId = null;
    }
  }

  private resetInternal(notifyHostClosed: boolean): void {
    this.clearActiveTimeout();

    if (notifyHostClosed) {
      if (this.isHost) {
        const closeMsg: HostToClientMessage = {
          type: 'host-closed',
          message: 'O Host encerrou a sala.',
        };
        for (const conn of this.guestConnections.values()) {
          try {
            if (conn.open) {
              conn.send(closeMsg);
            }
            conn.close();
          } catch {
            // Ignore errors while tearing down
          }
        }
      } else if (this.hostConnection && this.playerId) {
        const leaveMsg: ClientToHostMessage = {
          type: 'leave',
          playerId: this.playerId,
        };
        try {
          if (this.hostConnection.open) {
            this.hostConnection.send(leaveMsg);
          }
          this.hostConnection.close();
        } catch {
          // Ignore errors while tearing down
        }
      }
    }

    this.guestConnections.clear();
    this.connPeerToPlayerId.clear();
    this.hostConnection = null;

    if (this.peer) {
      try {
        this.peer.removeAllListeners();
        this.peer.destroy();
      } catch {
        // Ignore teardown errors
      }
      this.peer = null;
    }

    this.state = null;
    this.playerId = null;
    this.isHost = false;
  }

  /**
   * Opens a PeerJS Host peer and initializes a new multiplayer room.
   */
  public async createRoom(options: CreateRoomOptions): Promise<MultiplayerRoomState> {
    this.destroyed = false;
    this.resetInternal(false);
    this.setStatus('connecting');

    const safeName = sanitizePlayerName(options.playerName, 'Host UFSC');
    const maxAttempts = options.roomCode ? 1 : 3;

    let lastErrorMessage = 'Não foi possível criar a sala. Tente novamente.';

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const code = options.roomCode ? normalizeRoomCode(options.roomCode) : generateRoomCode(5);
      if (code.length < 4) {
        const msg = 'Código de sala inválido (use entre 4 e 6 caracteres).';
        this.setStatus('error');
        this.emitError(msg);
        throw new Error(msg);
      }

      try {
        const created = await this.openHostPeer(code, safeName, options);
        return created;
      } catch (err) {
        const errorType = (err as { peerErrorType?: string })?.peerErrorType;
        lastErrorMessage = err instanceof Error ? err.message : lastErrorMessage;
        if (errorType === 'unavailable-id' && attempt + 1 < maxAttempts) {
          continue;
        }
        this.resetInternal(false);
        this.setStatus('error');
        this.emitError(lastErrorMessage);
        throw new Error(lastErrorMessage);
      }
    }

    this.resetInternal(false);
    this.setStatus('error');
    this.emitError(lastErrorMessage);
    throw new Error(lastErrorMessage);
  }

  private openHostPeer(
    roomCode: string,
    playerName: string,
    options: CreateRoomOptions,
  ): Promise<MultiplayerRoomState> {
    return new Promise<MultiplayerRoomState>((resolve, reject) => {
      const peerId = roomCodeToPeerId(roomCode);
      let settled = false;

      const peer = new Peer(peerId, {
        debug: 0,
        config: {
          iceServers: PEER_ICE_SERVERS,
        },
      });

      this.peer = peer;
      this.isHost = true;

      this.activeTimeoutId = setTimeout(() => {
        if (settled) {
          return;
        }
        settled = true;
        try {
          peer.destroy();
        } catch {
          // Ignore
        }
        reject(new Error('Tempo esgotado (12s) ao criar a sala. Verifique sua conexão.'));
      }, CONNECTION_TIMEOUT_MS);

      peer.on('open', (openedId: string) => {
        if (settled || this.destroyed) {
          return;
        }
        settled = true;
        this.clearActiveTimeout();

        this.playerId = openedId;
        const hostPlayer: MultiplayerPlayer = {
          id: openedId,
          name: playerName,
          color: MULTIPLAYER_PLAYER_COLORS[0],
          isHost: true,
          connected: true,
          totalScore: 0,
          currentRoundGuessed: false,
          roundScores: [],
          totalDistanceMeters: 0,
        };

        const normalizedConfig: GameConfig = {
          ...options.config,
          mode: 'multiplayer',
          roundsCount: options.locationIds?.length || options.config.roundsCount || 5,
        };

        this.state = {
          roomCode,
          hostId: openedId,
          status: 'waiting',
          config: normalizedConfig,
          locationIds: options.locationIds ? [...options.locationIds] : [],
          currentRoundIndex: 0,
          players: [hostPlayer],
          roundGuesses: {},
        };

        this.setStatus('connected');
        this.emitState();
        resolve(cloneRoomState(this.state));
      });

      peer.on('connection', (conn: DataConnection) => {
        this.attachGuestConnection(conn);
      });

      peer.on('disconnected', () => {
        if (!settled || this.destroyed) {
          return;
        }
        // Attempt silent reconnection to signaling server while keeping active WebRTC channels alive
        try {
          if (!peer.destroyed) {
            peer.reconnect();
          }
        } catch {
          // Ignore
        }
      });

      peer.on('error', (err: { type?: string; message?: string }) => {
        const msg = mapPeerErrorToPortuguese(err.type, true);
        if (!settled) {
          settled = true;
          this.clearActiveTimeout();
          const wrapped = new Error(msg) as Error & { peerErrorType?: string };
          wrapped.peerErrorType = err.type;
          reject(wrapped);
          return;
        }
        if (this.destroyed) {
          return;
        }
        this.emitError(msg);
      });
    });
  }

  private attachGuestConnection(conn: DataConnection): void {
    conn.on('data', (raw: unknown) => {
      if (!this.isHost || !this.state || !isProtocolMessage(raw)) {
        return;
      }

      if (raw.type === 'join') {
        this.handleGuestJoin(conn, raw.playerId, raw.playerName);
        return;
      }

      if (raw.type === 'submit-guess') {
        this.recordGuess(
          raw.playerId,
          raw.roundIndex,
          raw.guess,
          raw.distanceMeters,
          raw.score,
          raw.timedOut,
        );
        return;
      }

      if (raw.type === 'leave') {
        this.handleGuestDisconnect(raw.playerId, conn.peer);
      }
    });

    conn.on('close', () => {
      const knownPlayerId = this.connPeerToPlayerId.get(conn.peer);
      this.handleGuestDisconnect(knownPlayerId, conn.peer);
    });

    conn.on('error', () => {
      const knownPlayerId = this.connPeerToPlayerId.get(conn.peer);
      this.handleGuestDisconnect(knownPlayerId, conn.peer);
    });
  }

  private handleGuestJoin(conn: DataConnection, guestId: string, rawName: string): void {
    if (!this.state) {
      return;
    }

    const safeName = sanitizePlayerName(rawName, `Jogador ${this.state.players.length + 1}`);
    const existingIndex = this.state.players.findIndex((p) => p.id === guestId);

    if (existingIndex === -1) {
      if (this.state.status !== 'waiting') {
        this.safeSend(conn, {
          type: 'room-error',
          message: 'A partida nesta sala já começou. Aguarde a próxima revanche!',
        });
        setTimeout(() => {
          try {
            conn.close();
          } catch {
            // Ignore
          }
        }, 250);
        return;
      }

      if (this.state.players.length >= MAX_ROOM_PLAYERS) {
        this.safeSend(conn, {
          type: 'room-error',
          message: `A sala atingiu o limite máximo de ${MAX_ROOM_PLAYERS} jogadores.`,
        });
        setTimeout(() => {
          try {
            conn.close();
          } catch {
            // Ignore
          }
        }, 250);
        return;
      }

      const newPlayer: MultiplayerPlayer = {
        id: guestId,
        name: safeName,
        color: pickNextPlayerColor(this.state.players),
        isHost: false,
        connected: true,
        totalScore: 0,
        currentRoundGuessed: false,
        roundScores: [],
        totalDistanceMeters: 0,
      };

      this.state = {
        ...this.state,
        players: [...this.state.players, newPlayer],
      };
    } else {
      const updatedPlayers = this.state.players.map((player, idx) =>
        idx === existingIndex ? { ...player, name: safeName, connected: true } : player,
      );
      this.state = {
        ...this.state,
        players: updatedPlayers,
      };
    }

    this.guestConnections.set(guestId, conn);
    this.connPeerToPlayerId.set(conn.peer, guestId);
    this.broadcastState();
  }

  private handleGuestDisconnect(playerId: string | undefined, connPeerId: string): void {
    this.connPeerToPlayerId.delete(connPeerId);
    if (!playerId) {
      return;
    }

    this.guestConnections.delete(playerId);
    if (!this.state) {
      return;
    }

    if (this.state.status === 'waiting') {
      this.state = {
        ...this.state,
        players: this.state.players.filter((player) => player.id !== playerId),
      };
      this.broadcastState();
      return;
    }

    const updatedPlayers = this.state.players.map((player) =>
      player.id === playerId ? { ...player, connected: false } : player,
    );

    this.state = {
      ...this.state,
      players: updatedPlayers,
    };

    // If we're mid-round, check whether all remaining connected players already guessed
    this.checkAutoAdvanceToRoundResult();
    this.broadcastState();
  }

  /**
   * Connects as a Guest to an existing Host room using its short room code.
   */
  public async joinRoom(options: JoinRoomOptions): Promise<MultiplayerRoomState> {
    this.destroyed = false;
    this.resetInternal(false);

    const normalizedCode = normalizeRoomCode(options.roomCode);
    if (normalizedCode.length < 4) {
      const msg = 'Digite um código de sala válido (ex: 7K4MX).';
      this.setStatus('error');
      this.emitError(msg);
      throw new Error(msg);
    }

    const safeName = sanitizePlayerName(options.playerName, 'Visitante UFSC');
    this.setStatus('connecting');

    return new Promise<MultiplayerRoomState>((resolve, reject) => {
      const localPeerId = createGuestPeerId();
      const targetHostPeerId = roomCodeToPeerId(normalizedCode);
      let settled = false;

      const failJoin = (message: string) => {
        if (settled) {
          return;
        }
        settled = true;
        this.resetInternal(false);
        this.setStatus('error');
        this.emitError(message);
        reject(new Error(message));
      };

      const peer = new Peer(localPeerId, {
        debug: 0,
        config: {
          iceServers: PEER_ICE_SERVERS,
        },
      });

      this.peer = peer;
      this.isHost = false;

      this.activeTimeoutId = setTimeout(() => {
        failJoin(
          'Tempo esgotado (12s): sala não encontrada ou bloqueada pela rede. Confirme o código com o Host.',
        );
      }, CONNECTION_TIMEOUT_MS);

      peer.on('open', (openedId: string) => {
        if (settled || this.destroyed) {
          return;
        }
        this.playerId = openedId;

        const conn = peer.connect(targetHostPeerId, {
          reliable: true,
          serialization: 'json',
        });

        this.hostConnection = conn;

        conn.on('open', () => {
          if (settled || this.destroyed) {
            return;
          }
          const joinMsg: ClientToHostMessage = {
            type: 'join',
            playerId: openedId,
            playerName: safeName,
          };
          this.safeSend(conn, joinMsg);
        });

        conn.on('data', (raw: unknown) => {
          if (this.destroyed || !isProtocolMessage(raw)) {
            return;
          }

          if (raw.type === 'room-error') {
            if (!settled) {
              failJoin(raw.message);
            } else {
              this.emitError(raw.message);
            }
            return;
          }

          if (raw.type === 'host-closed') {
            const msg = raw.message || 'O Host encerrou a sala.';
            if (!settled) {
              failJoin(msg);
            } else {
              this.resetInternal(false);
              this.setStatus('disconnected');
              this.emitState();
              this.emitError(msg);
            }
            return;
          }

          if (raw.type === 'state-sync') {
            this.state = cloneRoomState(raw.state);
            if (!settled) {
              settled = true;
              this.clearActiveTimeout();
              this.setStatus('connected');
              this.emitState();
              resolve(cloneRoomState(this.state));
            } else {
              this.emitState();
            }
          }
        });

        conn.on('close', () => {
          if (this.destroyed) {
            return;
          }
          if (!settled) {
            failJoin('Sala não encontrada ou conexão recusada pelo Host.');
            return;
          }
          this.hostConnection = null;
          this.setStatus('disconnected');
          this.emitError('Conexão perdida com o Host.');
        });

        conn.on('error', () => {
          if (this.destroyed) {
            return;
          }
          if (!settled) {
            failJoin('Não foi possível conectar ao Host da sala.');
            return;
          }
          this.setStatus('disconnected');
          this.emitError('Conexão perdida com o Host.');
        });
      });

      peer.on('error', (err: { type?: string; message?: string }) => {
        const msg = mapPeerErrorToPortuguese(err.type, false);
        if (!settled) {
          failJoin(msg);
          return;
        }
        if (this.destroyed) {
          return;
        }
        this.emitError(msg);
      });
    });
  }

  /**
   * Submits the local player's guess for the given round.
   * Host records immediately and broadcasts; Guest sends to Host.
   */
  public submitGuess(
    roundIndex: number,
    guess: LatLng | null,
    distanceMeters: number | null,
    score: number,
    timedOut: boolean,
  ): void {
    if (!this.state || !this.playerId) {
      return;
    }

    const safeScore = Number.isFinite(score) ? Math.max(0, Math.round(score)) : 0;
    const safeDistance =
      distanceMeters !== null && Number.isFinite(distanceMeters)
        ? Math.max(0, distanceMeters)
        : null;

    if (this.isHost) {
      this.recordGuess(this.playerId, roundIndex, guess, safeDistance, safeScore, timedOut);
      return;
    }

    if (!this.hostConnection || !this.hostConnection.open) {
      this.emitError('Conexão perdida com o Host. Não foi possível enviar o palpite.');
      return;
    }

    const msg: ClientToHostMessage = {
      type: 'submit-guess',
      playerId: this.playerId,
      roundIndex,
      guess,
      distanceMeters: safeDistance,
      score: safeScore,
      timedOut,
    };

    this.safeSend(this.hostConnection, msg);

    // Optimistically mark local player as having guessed until Host state-sync arrives
    this.state = {
      ...this.state,
      players: this.state.players.map((player) =>
        player.id === this.playerId ? { ...player, currentRoundGuessed: true } : player,
      ),
    };
    this.emitState();
  }

  private recordGuess(
    playerId: string,
    roundIndex: number,
    guess: LatLng | null,
    distanceMeters: number | null,
    score: number,
    timedOut: boolean,
  ): void {
    if (!this.isHost || !this.state) {
      return;
    }
    if (this.state.status !== 'playing' || roundIndex !== this.state.currentRoundIndex) {
      return;
    }

    const player = this.state.players.find((p) => p.id === playerId);
    if (!player) {
      return;
    }

    const existingRoundGuesses = this.state.roundGuesses[roundIndex] ?? [];
    if (existingRoundGuesses.some((entry) => entry.playerId === playerId)) {
      return;
    }

    const guessEntry: MultiplayerRoundGuess = {
      playerId: player.id,
      playerName: player.name,
      playerColor: player.color,
      guess: guess ? { lat: guess.lat, lng: guess.lng } : null,
      distanceMeters,
      score,
      timedOut,
    };

    const updatedPlayers = this.state.players.map((p) => {
      if (p.id !== playerId) {
        return p;
      }
      const nextScores = [...p.roundScores];
      nextScores[roundIndex] = score;
      return {
        ...p,
        currentRoundGuessed: true,
        totalScore: p.totalScore + score,
        roundScores: nextScores,
        totalDistanceMeters: p.totalDistanceMeters + (distanceMeters ?? 0),
      };
    });

    this.state = {
      ...this.state,
      players: updatedPlayers,
      roundGuesses: {
        ...this.state.roundGuesses,
        [roundIndex]: [...existingRoundGuesses, guessEntry],
      },
    };

    this.checkAutoAdvanceToRoundResult();
    this.broadcastState();
  }

  private checkAutoAdvanceToRoundResult(): void {
    if (!this.state || this.state.status !== 'playing') {
      return;
    }

    const activePlayers = this.state.players.filter((player) => player.connected);
    if (activePlayers.length === 0) {
      return;
    }

    const allGuessed = activePlayers.every((player) => player.currentRoundGuessed);
    if (allGuessed) {
      this.state = {
        ...this.state,
        status: 'round-result',
      };
    }
  }

  /**
   * Host-only: forces the current round to finish immediately, recording 0 pts (timedOut) for pending players.
   */
  public forceEndRound(): void {
    if (!this.isHost || !this.state || this.state.status !== 'playing') {
      return;
    }

    const roundIndex = this.state.currentRoundIndex;
    const existingGuesses = [...(this.state.roundGuesses[roundIndex] ?? [])];
    const guessedIds = new Set(existingGuesses.map((g) => g.playerId));

    const updatedPlayers = this.state.players.map((player) => {
      if (guessedIds.has(player.id)) {
        return player;
      }

      existingGuesses.push({
        playerId: player.id,
        playerName: player.name,
        playerColor: player.color,
        guess: null,
        distanceMeters: null,
        score: 0,
        timedOut: true,
      });

      const nextScores = [...player.roundScores];
      nextScores[roundIndex] = 0;

      return {
        ...player,
        currentRoundGuessed: true,
        roundScores: nextScores,
      };
    });

    this.state = {
      ...this.state,
      status: 'round-result',
      players: updatedPlayers,
      roundGuesses: {
        ...this.state.roundGuesses,
        [roundIndex]: existingGuesses,
      },
    };

    this.broadcastState();
  }

  /**
   * Host-only: updates room settings live while in the waiting lobby (or before rematch).
   */
  public updateConfig(config: Partial<GameConfig>): void {
    if (!this.isHost || !this.state) {
      return;
    }

    this.state = {
      ...this.state,
      config: {
        ...this.state.config,
        ...config,
        mode: 'multiplayer',
      },
    };

    this.broadcastState();
  }

  /**
   * Host-only: starts the match for all connected players with the selected config and location IDs.
   */
  public startGame(config: GameConfig, locationIds: string[]): void {
    if (!this.isHost || !this.state || locationIds.length === 0) {
      return;
    }

    const activePlayers = this.state.players
      .filter((player) => player.connected || player.isHost)
      .map((player) => ({
        ...player,
        connected: player.isHost ? true : player.connected,
        totalScore: 0,
        currentRoundGuessed: false,
        roundScores: [],
        totalDistanceMeters: 0,
      }));

    this.state = {
      ...this.state,
      status: 'playing',
      config: {
        ...config,
        mode: 'multiplayer',
        roundsCount: locationIds.length,
      },
      locationIds: [...locationIds],
      currentRoundIndex: 0,
      players: activePlayers,
      roundGuesses: {},
    };

    this.broadcastState();
  }

  /**
   * Host-only: advances from `'round-result'` to the next round (or finishes the game after the final round).
   */
  public nextRound(): void {
    if (!this.isHost || !this.state || this.state.status !== 'round-result') {
      return;
    }

    const nextIndex = this.state.currentRoundIndex + 1;
    if (nextIndex >= this.state.locationIds.length) {
      this.finishGame();
      return;
    }

    this.state = {
      ...this.state,
      status: 'playing',
      currentRoundIndex: nextIndex,
      players: this.state.players.map((player) => ({
        ...player,
        currentRoundGuessed: false,
      })),
    };

    this.broadcastState();
  }

  /**
   * Host-only: transitions the room to the final podium summary.
   */
  public finishGame(): void {
    if (!this.isHost || !this.state) {
      return;
    }

    this.state = {
      ...this.state,
      status: 'summary',
    };

    this.broadcastState();
  }

  /**
   * Host-only: starts a fresh rematch immediately for all players still in the room.
   */
  public rematch(newConfig: GameConfig, newLocationIds: string[]): void {
    this.startGame(newConfig, newLocationIds);
  }

  /**
   * Host-only: returns everyone to the waiting lobby screen without closing the room.
   */
  public returnToWaitingRoom(): void {
    if (!this.isHost || !this.state) {
      return;
    }

    this.state = {
      ...this.state,
      status: 'waiting',
      currentRoundIndex: 0,
      roundGuesses: {},
      players: this.state.players
        .filter((player) => player.connected || player.isHost)
        .map((player) => ({
          ...player,
          totalScore: 0,
          currentRoundGuessed: false,
          roundScores: [],
          totalDistanceMeters: 0,
        })),
    };

    this.broadcastState();
  }

  /**
   * Gracefully leaves or closes the room and cleans up all WebRTC / PeerJS resources.
   */
  public destroy(): void {
    this.destroyed = true;
    this.resetInternal(true);
    this.setStatus('idle');
    this.emitState();
  }

  private safeSend(conn: DataConnection, payload: ProtocolMessage): void {
    try {
      if (conn.open) {
        conn.send(payload);
      }
    } catch {
      // Ignore transient send errors; close handler will clean up disconnected peers
    }
  }

  private broadcastState(): void {
    if (!this.isHost || !this.state) {
      return;
    }

    const snapshot = cloneRoomState(this.state);
    const message: HostToClientMessage = {
      type: 'state-sync',
      state: snapshot,
    };

    for (const conn of this.guestConnections.values()) {
      this.safeSend(conn, message);
    }

    this.emitState();
  }
}

/**
 * Factory helper for creating a configured MultiplayerRoomManager instance.
 */
export function createMultiplayerRoomManager(
  callbacks: MultiplayerManagerCallbacks = {},
): MultiplayerRoomManager {
  return new MultiplayerRoomManager(callbacks);
}
