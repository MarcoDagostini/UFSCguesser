import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Crown,
  Eye,
  Flame,
  Footprints,
  Globe,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Play,
  Rocket,
  Shield,
  Sparkles,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  DifficultyFilter,
  GameConfig,
  MoveRule,
  MultiplayerRoomState,
  TimerOption,
  ViewerEngine,
} from '../types/game';
import {
  MAX_ROOM_PLAYERS,
  type MultiplayerConnectionStatus,
  buildMultiplayerInviteUrl,
  getPlayerInitials,
  normalizeRoomCode,
} from '../utils/multiplayer';
import { generateRandomSeed } from '../utils/seed';

const PLAYER_NAME_STORAGE_KEY = 'ufscguessr_mp_player_name';

export interface MultiplayerModalProps {
  open: boolean;
  onClose: () => void;
  roomState: MultiplayerRoomState | null;
  currentPlayerId: string | null;
  isHost: boolean;
  connectionStatus: MultiplayerConnectionStatus;
  error: string | null;
  initialRoomCode?: string | null;
  initialConfig?: Partial<GameConfig>;
  hasGoogleMapsApiKey?: boolean;
  onCreateRoom: (playerName: string, config: GameConfig) => void | Promise<void>;
  onJoinRoom: (roomCode: string, playerName: string) => void | Promise<void>;
  onUpdateConfig: (config: Partial<GameConfig>) => void;
  onStartGame: (config: GameConfig) => void;
  onLeaveRoom: () => void;
  onClearError?: () => void;
}

const DIFFICULTY_OPTIONS: readonly {
  id: DifficultyFilter;
  label: string;
  activeClass: string;
  dotClass: string;
}[] = [
  {
    id: 'all',
    label: 'Todas',
    activeClass: 'border-[#7c5cff] bg-[#7c5cff]/25 text-white shadow-[0_0_18px_rgba(124,92,255,0.28)]',
    dotClass: 'bg-[#967bff]',
  },
  {
    id: 'easy',
    label: 'Fácil',
    activeClass: 'border-emerald-400 bg-emerald-500/20 text-emerald-200',
    dotClass: 'bg-emerald-400',
  },
  {
    id: 'medium',
    label: 'Médio',
    activeClass: 'border-amber-400 bg-amber-500/20 text-amber-200',
    dotClass: 'bg-amber-400',
  },
  {
    id: 'hard',
    label: 'Difícil',
    activeClass: 'border-orange-500 bg-orange-500/20 text-orange-200',
    dotClass: 'bg-orange-400',
  },
  {
    id: 'impossible',
    label: 'Impossível',
    activeClass: 'border-rose-500 bg-rose-500/25 text-rose-200 shadow-[0_0_18px_rgba(244,63,94,0.25)]',
    dotClass: 'bg-rose-400',
  },
];

const MOVE_RULE_OPTIONS: readonly {
  id: MoveRule;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'move', label: 'Move', Icon: Footprints },
  { id: 'no-move', label: 'No Move', Icon: Eye },
  { id: 'nmpz', label: 'NMPZ', Icon: Lock },
];

const TIMER_OPTIONS: readonly { value: TimerOption; label: string }[] = [
  { value: 0, label: 'Ilimitado' },
  { value: 30, label: '30s' },
  { value: 60, label: '60s' },
  { value: 120, label: '120s' },
];

function getSavedPlayerName(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY) ?? '';
    }
  } catch {
    // Ignore storage failures
  }
  return '';
}

function persistPlayerName(name: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name.trim());
    }
  } catch {
    // Ignore storage failures
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function getDifficultyLabel(diff: DifficultyFilter | undefined): string {
  const found = DIFFICULTY_OPTIONS.find((item) => item.id === (diff ?? 'all'));
  return found ? found.label : 'Todas';
}

function getRuleLabel(rule: MoveRule): string {
  if (rule === 'no-move') return 'No Move';
  if (rule === 'nmpz') return 'NMPZ';
  return 'Move';
}

function getTimerLabel(seconds: TimerOption): string {
  return seconds === 0 ? 'Ilimitado' : `${seconds}s`;
}

function getEngineLabel(engine: ViewerEngine | undefined): string {
  return engine === 'photos' ? 'Fotos Curadas' : 'Street View 360°';
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  open,
  onClose,
  roomState,
  currentPlayerId,
  isHost,
  connectionStatus,
  error,
  initialRoomCode,
  initialConfig,
  hasGoogleMapsApiKey = false,
  onCreateRoom,
  onJoinRoom,
  onUpdateConfig,
  onStartGame,
  onLeaveRoom,
  onClearError,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'join'>(() =>
    initialRoomCode ? 'join' : 'create',
  );
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName());
  const [roomCodeInput, setRoomCodeInput] = useState<string>(() =>
    initialRoomCode ? normalizeRoomCode(initialRoomCode) : '',
  );
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);

  // Draft settings before creating a room
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>(
    initialConfig?.difficultyFilter ?? 'all',
  );
  const [moveRule, setMoveRule] = useState<MoveRule>(initialConfig?.moveRule ?? 'move');
  const [timerSeconds, setTimerSeconds] = useState<TimerOption>(initialConfig?.timerSeconds ?? 60);
  const [viewerEngine, setViewerEngine] = useState<ViewerEngine>(() => {
    if (initialConfig?.viewerEngine) {
      return initialConfig.viewerEngine;
    }
    return hasGoogleMapsApiKey ? 'streetview-pro' : 'streetview-free';
  });

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [deployGuideOpen, setDeployGuideOpen] = useState(false);

  const isLocalhost = useMemo(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  }, []);

  // Sync incoming ?room=CODE when modal opens
  useEffect(() => {
    if (!open) {
      return;
    }
    if (initialRoomCode && !roomState) {
      setActiveTab('join');
      setRoomCodeInput(normalizeRoomCode(initialRoomCode));
    }
  }, [open, initialRoomCode, roomState]);

  // Sync Escape key to close modal when not mid-connection
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && connectionStatus !== 'connecting') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, connectionStatus, onClose]);

  if (!open) {
    return null;
  }

  const isConnecting = connectionStatus === 'connecting';
  const displayedError = localValidationError ?? error;
  const preferredStreetViewEngine: ViewerEngine = hasGoogleMapsApiKey
    ? 'streetview-pro'
    : 'streetview-free';

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setLocalValidationError('Escolha um apelido para entrar na sala.');
      return;
    }
    setLocalValidationError(null);
    onClearError?.();
    persistPlayerName(trimmedName);

    const config: GameConfig = {
      mode: 'multiplayer',
      moveRule,
      timerSeconds,
      roundsCount: 5,
      seed: generateRandomSeed(),
      categoryFilter: 'all',
      difficultyFilter,
      viewerEngine,
    };

    void onCreateRoom(trimmedName, config);
  };

  const handleJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = playerName.trim();
    const normalized = normalizeRoomCode(roomCodeInput);

    if (!trimmedName) {
      setLocalValidationError('Escolha um apelido antes de entrar na sala.');
      return;
    }
    if (normalized.length < 4) {
      setLocalValidationError('Digite o código da sala (4 a 6 caracteres) ou cole o link de convite.');
      return;
    }

    setLocalValidationError(null);
    onClearError?.();
    persistPlayerName(trimmedName);
    setRoomCodeInput(normalized);
    void onJoinRoom(normalized, trimmedName);
  };

  const handleCopyInviteLink = async () => {
    if (!roomState) {
      return;
    }
    const url = buildMultiplayerInviteUrl(roomState.roomCode);
    const ok = await copyText(url);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    }
  };

  const handleCopyRoomCode = async () => {
    if (!roomState) {
      return;
    }
    const ok = await copyText(roomState.roomCode);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    }
  };

  const handleHostStartGame = () => {
    if (!roomState || !isHost) {
      return;
    }
    const nextConfig: GameConfig = {
      ...roomState.config,
      mode: 'multiplayer',
      seed: generateRandomSeed(),
      roundsCount: 5,
    };
    onStartGame(nextConfig);
  };

  const connectedPlayersCount = roomState
    ? roomState.players.filter((player) => player.connected).length
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mp-modal-title"
      onClick={() => {
        if (!roomState && !isConnecting) {
          onClose();
        }
      }}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-[#070614]/82 p-3 backdrop-blur-md sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-pop-in relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#7c5cff]/35 bg-gradient-to-b from-[#1a1736] via-[#141229] to-[#0f0e22] shadow-[0_24px_68px_rgba(4,3,14,0.88)]"
      >
        {/* Top ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full bg-[#7c5cff]/25 blur-3xl"
        />

        {/* Modal Header */}
        <div className="relative flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#7c5cff]/45 bg-gradient-to-br from-[#7c5cff]/30 to-[#56b949]/20 shadow-[0_6px_20px_rgba(124,92,255,0.3)]">
              <Users className="h-5 w-5 text-[#c4b5fd]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="mp-modal-title"
                  className="font-display text-lg font-black tracking-tight text-white uppercase italic sm:text-xl"
                >
                  {roomState ? 'Sala Party Online' : 'Multiplayer com Amigos'}
                </h2>
                <span className="rounded-full border border-[#6cd42a]/35 bg-[#56b949]/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#86efac] uppercase">
                  P2P Grátis
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {roomState
                  ? 'Todos jogam os mesmos 5 pontos da UFSC em tempo real'
                  : 'Crie uma sala com código ou entre pelo link de um amigo'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isConnecting}
            aria-label="Fechar modal multiplayer"
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="relative flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Error Banner */}
          {displayedError && (
            <div
              role="alert"
              className="animate-fade-in mb-4 flex items-start justify-between gap-3 rounded-2xl border border-rose-500/45 bg-rose-500/12 px-4 py-3 text-xs text-rose-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span className="leading-relaxed">{displayedError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLocalValidationError(null);
                  onClearError?.();
                }}
                aria-label="Dispensar erro"
                className="cursor-pointer rounded-lg p-1 text-rose-300/80 transition hover:bg-rose-500/20 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* STATE A: NOT IN A ROOM YET (Create / Join Tabs) */}
          {!roomState && (
            <div className="space-y-5">
              {/* Tab Switcher */}
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#0d0c1d]/80 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('create');
                    setLocalValidationError(null);
                    onClearError?.();
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                    activeTab === 'create'
                      ? 'bg-gradient-to-r from-[#7c5cff] to-[#6340f2] text-white shadow-[0_6px_20px_rgba(124,92,255,0.38)]'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  Criar Sala
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('join');
                    setLocalValidationError(null);
                    onClearError?.();
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                    activeTab === 'join'
                      ? 'bg-gradient-to-r from-[#7c5cff] to-[#6340f2] text-white shadow-[0_6px_20px_rgba(124,92,255,0.38)]'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  Entrar em Sala
                </button>
              </div>

              {/* CREATE ROOM FORM */}
              {activeTab === 'create' ? (
                <form onSubmit={handleCreateSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="mp-host-name"
                      className="mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase"
                    >
                      Seu Apelido
                    </label>
                    <input
                      id="mp-host-name"
                      type="text"
                      maxLength={22}
                      value={playerName}
                      onChange={(e) => {
                        setPlayerName(e.target.value);
                        setLocalValidationError(null);
                      }}
                      placeholder="Ex: VeteranoCTC, CalouroBU..."
                      autoFocus
                      className="w-full rounded-2xl border border-white/15 bg-[#0d0c1d]/85 px-4 py-3 text-sm font-semibold text-white placeholder-slate-500 outline-none transition focus:border-[#7c5cff] focus:ring-2 focus:ring-[#7c5cff]/25"
                    />
                  </div>

                  {/* Difficulty Picker */}
                  <div>
                    <span className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-300 uppercase">
                      <Flame className="h-3.5 w-3.5 text-[#feca57]" />
                      Dificuldade dos Locais
                    </span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {DIFFICULTY_OPTIONS.map((option) => {
                        const selected = difficultyFilter === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setDifficultyFilter(option.id)}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition ${
                              selected
                                ? option.activeClass
                                : 'border-white/10 bg-[#0d0c1d]/65 text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <span className={`h-2 w-2 rounded-full ${option.dotClass}`} />
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Move Rule & Timer Grid */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="mb-2 block text-xs font-bold tracking-wider text-slate-300 uppercase">
                        Regra de Movimento
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {MOVE_RULE_OPTIONS.map(({ id, label, Icon }) => {
                          const selected = moveRule === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setMoveRule(id)}
                              className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-bold transition ${
                                selected
                                  ? 'border-[#6cd42a] bg-[#56b949]/20 text-[#9bf06b]'
                                  : 'border-white/10 bg-[#0d0c1d]/65 text-slate-300 hover:border-white/25 hover:text-white'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-300 uppercase">
                        <Clock className="h-3.5 w-3.5 text-[#967bff]" />
                        Tempo por Rodada
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {TIMER_OPTIONS.map((opt) => {
                          const selected = timerSeconds === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setTimerSeconds(opt.value)}
                              className={`font-mono-num cursor-pointer rounded-xl border px-2 py-3 text-xs font-bold transition ${
                                selected
                                  ? 'border-[#feca57] bg-[#feca57]/20 text-[#feca57]'
                                  : 'border-white/10 bg-[#0d0c1d]/65 text-slate-300 hover:border-white/25 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Viewer Engine */}
                  <div>
                    <span className="mb-2 block text-xs font-bold tracking-wider text-slate-300 uppercase">
                      Motor Visual
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setViewerEngine(preferredStreetViewEngine)}
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          viewerEngine !== 'photos'
                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                            : 'border-white/10 bg-[#0d0c1d]/65 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <Globe className="h-4 w-4" />
                        Street View 360°
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewerEngine('photos')}
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          viewerEngine === 'photos'
                            ? 'border-[#7c5cff] bg-[#7c5cff]/25 text-[#c4b5fd]'
                            : 'border-white/10 bg-[#0d0c1d]/65 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <Camera className="h-4 w-4" />
                        Fotos Curadas
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="btn-guess flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        CRIANDO SALA ONLINE...
                      </>
                    ) : (
                      <>
                        <Rocket className="h-5 w-5" />
                        CRIAR SALA E GERAR CÓDIGO
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* JOIN ROOM FORM */
                <form onSubmit={handleJoinSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="mp-guest-name"
                      className="mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase"
                    >
                      Seu Apelido
                    </label>
                    <input
                      id="mp-guest-name"
                      type="text"
                      maxLength={22}
                      value={playerName}
                      onChange={(e) => {
                        setPlayerName(e.target.value);
                        setLocalValidationError(null);
                      }}
                      placeholder="Ex: EstudanteUFSC, BixoINE..."
                      autoFocus
                      className="w-full rounded-2xl border border-white/15 bg-[#0d0c1d]/85 px-4 py-3 text-sm font-semibold text-white placeholder-slate-500 outline-none transition focus:border-[#7c5cff] focus:ring-2 focus:ring-[#7c5cff]/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="mp-room-code"
                      className="mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase"
                    >
                      Código da Sala ou Link de Convite
                    </label>
                    <input
                      id="mp-room-code"
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setRoomCodeInput(raw.includes('room=') ? normalizeRoomCode(raw) : raw.toUpperCase());
                        setLocalValidationError(null);
                      }}
                      placeholder="Ex: 7K4MX"
                      className="font-mono-num w-full rounded-2xl border border-white/15 bg-[#0d0c1d]/85 px-4 py-3.5 text-center text-xl font-black tracking-[0.22em] text-[#feca57] uppercase placeholder-slate-600 outline-none transition focus:border-[#feca57] focus:ring-2 focus:ring-[#feca57]/20"
                    />
                    <p className="mt-1.5 text-center text-xs text-slate-400">
                      Peça o código ao Host ou cole o link completo com <span className="font-mono-num text-slate-300">?room=XXXX</span>.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="btn-guess flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        CONECTANDO À SALA...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-5 w-5" />
                        ENTRAR NA SALA
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* STATE B: CONNECTED IN WAITING ROOM */}
          {roomState && (
            <div className="space-y-5">
              {/* Giant Room Code + Invite Link Card */}
              <div className="relative overflow-hidden rounded-2xl border border-[#7c5cff]/40 bg-gradient-to-br from-[#231d4a] via-[#181536] to-[#13222b] p-5 text-center">
                <span className="text-[11px] font-bold tracking-[0.2em] text-[#c4b5fd] uppercase">
                  Código da Sala
                </span>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <span className="font-mono-num select-all text-3xl font-black tracking-[0.26em] text-[#feca57] drop-shadow-[0_4px_16px_rgba(254,202,87,0.3)] sm:text-4xl">
                    {roomState.roomCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyRoomCode}
                    title="Copiar apenas o código"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#0d0c1d]/70 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:border-white/30 hover:text-white"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#6cd42a]" />
                        <span className="text-[#86efac]">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-400" />
                        <span>Código</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleCopyInviteLink}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#7c5cff]/55 bg-[#7c5cff]/25 px-5 py-2.5 text-xs font-extrabold tracking-wide text-white uppercase transition hover:bg-[#7c5cff]/40 sm:w-auto"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-4 w-4 text-[#6cd42a]" />
                        <span className="text-[#86efac]">Link copiado!</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="h-4 w-4 text-[#c4b5fd]" />
                        <span>Copiar Link de Convite (?room={roomState.roomCode})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Live Players List */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#6cd42a]" />
                    <h3 className="text-xs font-extrabold tracking-wider text-white uppercase">
                      Jogadores na Sala
                    </h3>
                  </div>
                  <span className="font-mono-num inline-flex items-center gap-1.5 rounded-full border border-[#6cd42a]/35 bg-[#56b949]/15 px-2.5 py-0.5 text-xs font-bold text-[#86efac]">
                    <Wifi className="h-3 w-3" />
                    {connectedPlayersCount} / {MAX_ROOM_PLAYERS}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {roomState.players.map((player) => {
                    const isSelf = player.id === currentPlayerId;
                    return (
                      <div
                        key={player.id}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition ${
                          isSelf
                            ? 'border-[#7c5cff]/50 bg-[#7c5cff]/14'
                            : 'border-white/8 bg-[#16142c]/85'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/85 text-xs font-black text-white shadow-md"
                            style={{ backgroundColor: player.color }}
                          >
                            {getPlayerInitials(player.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-bold text-white">
                                {player.name}
                              </span>
                              {isSelf && (
                                <span className="shrink-0 text-[10px] font-semibold text-[#c4b5fd]">
                                  (Você)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                              {player.connected ? (
                                <span className="inline-flex items-center gap-1.5 text-[#86efac]">
                                  <span className="relative flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6cd42a] opacity-75" />
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#6cd42a]" />
                                  </span>
                                  Online
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <WifiOff className="h-3 w-3" />
                                  Offline
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {player.isHost && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#feca57]/45 bg-[#feca57]/15 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#feca57] uppercase">
                            <Crown className="h-3 w-3" />
                            HOST
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Room Settings (Editable for Host, Live Read-Only Summary for Guests) */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold tracking-wider text-slate-200 uppercase">
                    <Shield className="h-3.5 w-3.5 text-[#967bff]" />
                    Configurações da Partida
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {isHost ? 'Você pode ajustar ao vivo' : 'Definido pelo Host'}
                  </span>
                </div>

                {isHost ? (
                  <div className="space-y-3">
                    {/* Live Difficulty */}
                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                      {DIFFICULTY_OPTIONS.map((opt) => {
                        const selected = (roomState.config.difficultyFilter ?? 'all') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onUpdateConfig({ difficultyFilter: opt.id })}
                            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-bold transition ${
                              selected
                                ? opt.activeClass
                                : 'border-white/10 bg-[#16142c] text-slate-400 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            <span className={`h-2 w-2 rounded-full ${opt.dotClass}`} />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Rule + Timer + Engine */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <div className="flex rounded-xl border border-white/10 bg-[#16142c] p-1">
                        {MOVE_RULE_OPTIONS.map(({ id, label }) => {
                          const selected = roomState.config.moveRule === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onUpdateConfig({ moveRule: id })}
                              className={`flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                                selected
                                  ? 'bg-[#56b949]/25 text-[#9bf06b]'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex rounded-xl border border-white/10 bg-[#16142c] p-1">
                        {TIMER_OPTIONS.map((opt) => {
                          const selected = roomState.config.timerSeconds === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onUpdateConfig({ timerSeconds: opt.value })}
                              className={`font-mono-num flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                                selected
                                  ? 'bg-[#feca57]/20 text-[#feca57]'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.value === 0 ? '∞' : `${opt.value}s`}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex rounded-xl border border-white/10 bg-[#16142c] p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateConfig({ viewerEngine: preferredStreetViewEngine })}
                          className={`flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                            roomState.config.viewerEngine !== 'photos'
                              ? 'bg-sky-500/20 text-sky-200'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          360°
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateConfig({ viewerEngine: 'photos' })}
                          className={`flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition ${
                            roomState.config.viewerEngine === 'photos'
                              ? 'bg-[#7c5cff]/25 text-[#c4b5fd]'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Fotos
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-xl border border-white/12 bg-[#16142c] px-3 py-1.5 font-bold text-white">
                      Dificuldade:{' '}
                      <span className="text-[#feca57]">
                        {getDifficultyLabel(roomState.config.difficultyFilter)}
                      </span>
                    </span>
                    <span className="rounded-xl border border-white/12 bg-[#16142c] px-3 py-1.5 font-bold text-white">
                      Regra:{' '}
                      <span className="text-[#86efac]">{getRuleLabel(roomState.config.moveRule)}</span>
                    </span>
                    <span className="rounded-xl border border-white/12 bg-[#16142c] px-3 py-1.5 font-bold text-white">
                      Tempo:{' '}
                      <span className="font-mono-num text-[#c4b5fd]">
                        {getTimerLabel(roomState.config.timerSeconds)}
                      </span>
                    </span>
                    <span className="rounded-xl border border-white/12 bg-[#16142c] px-3 py-1.5 font-bold text-white">
                      Visual:{' '}
                      <span className="text-sky-300">
                        {getEngineLabel(roomState.config.viewerEngine)}
                      </span>
                    </span>
                  </div>
                )}
              </div>

              {/* Friendly Localhost Deploy Notice */}
              {isLocalhost && (
                <div className="rounded-2xl border border-[#feca57]/30 bg-[#feca57]/8 px-4 py-3 text-xs text-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 shrink-0 text-[#feca57]" />
                      <span>
                        Rodando em <strong className="font-mono-num text-[#feca57]">localhost</strong>:
                        para amigos fora da sua rede entrarem pelo link, publique grátis em 30s!
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeployGuideOpen((prev) => !prev)}
                      className="inline-flex cursor-pointer items-center gap-1 font-bold text-[#feca57] underline-offset-2 hover:underline"
                    >
                      <span>{deployGuideOpen ? 'Ocultar guia' : 'Ver instruções'}</span>
                      {deployGuideOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {deployGuideOpen && (
                    <div className="animate-fade-in mt-3 space-y-2 border-t border-[#feca57]/20 pt-3 text-[11px] leading-relaxed text-slate-300">
                      <p>
                        <strong className="text-white">1. Netlify Drop (mais rápido — 30s):</strong>{' '}
                        rode <code className="rounded bg-black/40 px-1.5 py-0.5 text-[#86efac]">npm.cmd run build</code>{' '}
                        e arraste a pasta <code className="rounded bg-black/40 px-1.5 py-0.5 text-white">dist</code> em{' '}
                        <a
                          href="https://app.netlify.com/drop"
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-[#feca57] underline"
                        >
                          app.netlify.com/drop
                        </a>
                        .
                      </p>
                      <p>
                        <strong className="text-white">2. Vercel CLI:</strong> rode{' '}
                        <code className="rounded bg-black/40 px-1.5 py-0.5 text-[#c4b5fd]">npx.cmd vercel --prod</code>{' '}
                        para ganhar um link <code className="text-white">.vercel.app</code> grátis.
                      </p>
                      <p className="text-slate-400">
                        Guia completo em <code className="text-slate-200">docs/como-deixar-online.md</code>.
                        Você já pode testar agora mesmo abrindo o link em outra aba do navegador!
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer (when inside a room) */}
        {roomState && (
          <div className="relative border-t border-white/10 bg-[#0d0c1d]/80 px-5 py-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sair da Sala
              </button>

              {isHost ? (
                <button
                  type="button"
                  onClick={handleHostStartGame}
                  className="btn-guess flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm sm:text-base"
                >
                  <Play className="h-5 w-5 fill-current" />
                  INICIAR PARTIDA PARA TODOS
                </button>
              ) : (
                <div className="flex flex-1 items-center justify-center gap-2.5 rounded-2xl border border-[#7c5cff]/40 bg-[#7c5cff]/15 px-5 py-3.5 text-xs font-bold text-[#c4b5fd] sm:text-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-[#feca57]" />
                  <span>Aguardando o Host iniciar a partida...</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MultiplayerModal;
