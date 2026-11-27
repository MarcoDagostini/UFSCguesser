import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  HelpCircle,
  KeyRound,
  Link2,
  Lock,
  MapPin,
  Navigation,
  Play,
  ShieldCheck,
  Skull,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type {
  DailyStatus,
  Difficulty,
  DifficultyFilter,
  GameConfig,
  GameMode,
  HighScoreEntry,
  LocationCategory,
  MoveRule,
  TimerOption,
  ViewerEngine,
} from '../types/game';
import { formatDistance, formatScore, getDifficultyMeta, getScoreTier } from '../utils/scoring';
import { generateRandomSeed, getDailySeed, getTodayDateKey } from '../utils/seed';
import { buildChallengeUrl, parseChallengeUrl } from '../utils/share';
import {
  getDailyStatus,
  getGoogleMapsApiKey,
  getHighScores,
  getPlayerStats,
  saveGoogleMapsApiKey,
  type PlayerStats,
} from '../utils/storage';

export interface LobbyViewProps {
  totalLocations: number;
  categoryCounts: Partial<Record<LocationCategory, number>>;
  difficultyCounts?: Partial<Record<Difficulty, number>>;
  incomingChallenge: Partial<GameConfig> | null;
  incomingRoomCode?: string | null;
  onStartGame: (config: GameConfig) => void;
  onDismissChallenge?: () => void;
  onOpenMultiplayer?: (roomCode?: string) => void;
  onDismissRoomInvite?: () => void;
  onOpenCaseStudy?: () => void;
}

const DEFAULT_ROUNDS = 5;

const MOVE_RULE_OPTIONS: readonly {
  id: MoveRule;
  label: string;
  badge: string;
  description: string;
  icon: typeof Footprints;
}[] = [
  {
    id: 'move',
    label: 'Move',
    badge: 'Clássico',
    description: 'Caminhe pelas setas do campus, gire a câmera e dê zoom livremente.',
    icon: Footprints,
  },
  {
    id: 'no-move',
    label: 'No Move',
    badge: 'Competitivo',
    description: 'Gire a cena e dê zoom no ponto inicial, mas sem caminhar pelo campus.',
    icon: Eye,
  },
  {
    id: 'nmpz',
    label: 'NMPZ',
    badge: 'Hardcore',
    description: 'Sem mover, sem girar, sem zoom. Apenas um enquadramento congelado!',
    icon: Lock,
  },
];

const TIMER_OPTIONS: readonly { value: TimerOption; label: string }[] = [
  { value: 0, label: 'Ilimitado' },
  { value: 30, label: '30s' },
  { value: 60, label: '60s' },
  { value: 120, label: '120s' },
];

const CATEGORIES: readonly LocationCategory[] = [
  'Centro de Ensino',
  'Alimentação',
  'Esporte & Lazer',
  'Cultura & Serviços',
  'Marco Icônico',
];

const ICONIC_LANDMARKS: readonly string[] = [
  'CTC',
  'Lanchonete do CTC',
  'CDS',
  'Biblioteca Universitária (BU)',
  'Restaurante Universitário (RU)',
  'Reitoria',
  'Praça da Cidadania',
  'Bosque do CFH',
  'Planetário',
  'Centro de Eventos',
];

const RULE_LABEL_MAP: Record<MoveRule, string> = {
  move: 'Move',
  'no-move': 'No Move',
  nmpz: 'NMPZ',
};

const MODE_LABEL_MAP: Record<GameMode, string> = {
  classic: 'Clássico',
  daily: 'Diário',
  challenge: 'Desafio',
  multiplayer: 'Multiplayer',
};

const DIFFICULTY_TIERS: readonly Difficulty[] = ['easy', 'medium', 'hard', 'impossible'];

const DIFFICULTY_CARD_STYLES: Record<
  Difficulty,
  { selected: string; badge: string; dot: string }
> = {
  easy: {
    selected:
      'border-[#6cd42a] bg-[#56b949]/18 shadow-[0_0_0_1px_rgba(108,212,42,0.45),0_8px_20px_rgba(86,185,73,0.18)]',
    badge: 'bg-[#56b949]/25 text-[#86efac]',
    dot: 'bg-[#6cd42a]',
  },
  medium: {
    selected:
      'border-[#feca57] bg-[#feca57]/16 shadow-[0_0_0_1px_rgba(254,202,87,0.45),0_8px_20px_rgba(254,202,87,0.16)]',
    badge: 'bg-[#feca57]/20 text-[#fde68a]',
    dot: 'bg-[#feca57]',
  },
  hard: {
    selected:
      'border-[#fb923c] bg-[#fb923c]/18 shadow-[0_0_0_1px_rgba(251,146,60,0.45),0_8px_20px_rgba(251,146,60,0.18)]',
    badge: 'bg-[#fb923c]/20 text-[#fdba74]',
    dot: 'bg-[#fb923c]',
  },
  impossible: {
    selected:
      'border-rose-500 bg-gradient-to-br from-rose-600/25 via-fuchsia-700/20 to-[#1f1c3a] shadow-[0_0_0_1px_rgba(244,63,94,0.55),0_8px_24px_rgba(225,29,72,0.28)]',
    badge: 'bg-rose-500/25 text-rose-200',
    dot: 'bg-rose-500',
  },
};

function formatTimerLabel(seconds: TimerOption): string {
  return seconds === 0 ? 'Ilimitado' : `${seconds}s`;
}

function formatDatePtBr(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) {
    return dateKey;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatIsoDateShort(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

async function copyTextToClipboard(text: string): Promise<boolean> {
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

export function LobbyView({
  totalLocations,
  categoryCounts,
  difficultyCounts,
  incomingChallenge,
  incomingRoomCode,
  onStartGame,
  onDismissChallenge,
  onOpenMultiplayer,
  onDismissRoomInvite,
  onOpenCaseStudy,
}: LobbyViewProps) {
  const [moveRule, setMoveRule] = useState<MoveRule>(incomingChallenge?.moveRule ?? 'move');
  const [timerSeconds, setTimerSeconds] = useState<TimerOption>(
    incomingChallenge?.timerSeconds ?? 0,
  );
  const [categoryFilter, setCategoryFilter] = useState<LocationCategory | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>(
    incomingChallenge?.difficultyFilter ?? 'all',
  );

  const [savedApiKey, setSavedApiKey] = useState<string | null>(() => getGoogleMapsApiKey());
  const [viewerEngine, setViewerEngine] = useState<ViewerEngine>(() => {
    if (incomingChallenge?.viewerEngine) {
      return incomingChallenge.viewerEngine;
    }
    return getGoogleMapsApiKey() ? 'streetview-pro' : 'streetview-free';
  });

  const [activeModal, setActiveModal] = useState<'how-to-play' | 'records' | 'pro-key' | null>(
    null,
  );
  const [apiKeyDraft, setApiKeyDraft] = useState<string>(() => getGoogleMapsApiKey() ?? '');
  const [showApiKeyValue, setShowApiKeyValue] = useState(false);
  const [apiKeyMessage, setApiKeyMessage] = useState<string | null>(null);
  const [createdSeed, setCreatedSeed] = useState<string | null>(null);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const [seedInputOpen, setSeedInputOpen] = useState(false);
  const [seedInputValue, setSeedInputValue] = useState('');
  const [seedInputError, setSeedInputError] = useState<string | null>(null);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailySeed = useMemo(() => getDailySeed(), []);

  const [stats, setStats] = useState<PlayerStats>(() => getPlayerStats(todayKey));
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => getHighScores());
  const [dailyStatus, setDailyStatus] = useState<DailyStatus | null>(() =>
    getDailyStatus(todayKey),
  );

  // Sync localStorage data on mount or when modal opens
  useEffect(() => {
    setStats(getPlayerStats(todayKey));
    setHighScores(getHighScores());
    setDailyStatus(getDailyStatus(todayKey));
  }, [todayKey, activeModal]);

  // Close modals on Escape key
  useEffect(() => {
    if (!activeModal) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  const availableLocationsCount = useMemo(() => {
    const catCount =
      categoryFilter === 'all' ? Math.max(0, totalLocations) : (categoryCounts[categoryFilter] ?? 0);
    if (difficultyFilter === 'all') {
      return catCount;
    }
    const diffCount = difficultyCounts?.[difficultyFilter] ?? totalLocations;
    return categoryFilter === 'all' ? diffCount : Math.min(catCount, diffCount);
  }, [categoryFilter, categoryCounts, difficultyFilter, difficultyCounts, totalLocations]);

  const classicRoundsCount = Math.min(
    DEFAULT_ROUNDS,
    Math.max(1, availableLocationsCount || totalLocations || DEFAULT_ROUNDS),
  );
  const fullCampusRoundsCount = Math.min(
    DEFAULT_ROUNDS,
    Math.max(1, totalLocations || DEFAULT_ROUNDS),
  );

  const resolvedViewerEngine: ViewerEngine =
    viewerEngine === 'streetview-pro' && !savedApiKey ? 'streetview-free' : viewerEngine;

  const handleOpenProModal = () => {
    setApiKeyDraft(savedApiKey ?? '');
    setShowApiKeyValue(false);
    setApiKeyMessage(null);
    setActiveModal('pro-key');
  };

  const handleSaveProApiKey = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = apiKeyDraft.trim();
    if (!trimmed) {
      setApiKeyMessage('Cole uma Google Maps API Key válida antes de salvar.');
      return;
    }
    saveGoogleMapsApiKey(trimmed);
    setSavedApiKey(trimmed);
    setViewerEngine('streetview-pro');
    setApiKeyMessage(null);
    setActiveModal(null);
  };

  const handleRemoveProApiKey = () => {
    saveGoogleMapsApiKey(null);
    setSavedApiKey(null);
    setApiKeyDraft('');
    if (viewerEngine === 'streetview-pro') {
      setViewerEngine('streetview-free');
    }
    setApiKeyMessage('Chave removida do navegador.');
  };

  const handleStartClassic = () => {
    const seed = generateRandomSeed();
    onStartGame({
      mode: 'classic',
      moveRule,
      timerSeconds,
      roundsCount: classicRoundsCount,
      seed,
      categoryFilter,
      difficultyFilter,
      viewerEngine: resolvedViewerEngine,
    });
  };

  const handleStartDaily = () => {
    onStartGame({
      mode: 'daily',
      moveRule,
      timerSeconds,
      roundsCount: fullCampusRoundsCount,
      seed: dailySeed,
      categoryFilter: 'all',
      difficultyFilter: 'all',
      viewerEngine: resolvedViewerEngine,
    });
  };

  const handleAcceptIncomingChallenge = () => {
    if (!incomingChallenge?.seed) {
      return;
    }
    onStartGame({
      mode: 'challenge',
      moveRule: incomingChallenge.moveRule ?? moveRule,
      timerSeconds: incomingChallenge.timerSeconds ?? timerSeconds,
      roundsCount: fullCampusRoundsCount,
      seed: incomingChallenge.seed,
      categoryFilter: 'all',
      difficultyFilter: incomingChallenge.difficultyFilter ?? 'all',
      viewerEngine: resolvedViewerEngine,
    });
  };

  const handleCreateChallengeLink = async () => {
    const seed = generateRandomSeed();
    setCreatedSeed(seed);
    const url = buildChallengeUrl({ seed, moveRule, timerSeconds, difficultyFilter });
    const copied = await copyTextToClipboard(url);
    setCopiedChallenge(copied);
    window.setTimeout(() => {
      setCopiedChallenge(false);
    }, 2800);
  };

  const handlePlayCreatedSeed = () => {
    if (!createdSeed) {
      return;
    }
    onStartGame({
      mode: 'challenge',
      moveRule,
      timerSeconds,
      roundsCount: fullCampusRoundsCount,
      seed: createdSeed,
      categoryFilter: 'all',
      difficultyFilter,
      viewerEngine: resolvedViewerEngine,
    });
  };

  const handleJoinCustomSeed = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = seedInputValue.trim();
    if (!trimmed) {
      setSeedInputError('Cole um link de desafio ou digite uma seed (ex: UFSC-X7K2P).');
      return;
    }

    // Allow pasting either a full challenge URL or a bare seed code
    const parsedFromUrl = trimmed.includes('seed=') ? parseChallengeUrl(trimmed) : null;
    if (parsedFromUrl?.seed) {
      setSeedInputError(null);
      onStartGame({
        mode: 'challenge',
        moveRule: parsedFromUrl.moveRule ?? moveRule,
        timerSeconds: parsedFromUrl.timerSeconds ?? timerSeconds,
        roundsCount: fullCampusRoundsCount,
        seed: parsedFromUrl.seed,
        categoryFilter: 'all',
        viewerEngine: resolvedViewerEngine,
      });
      return;
    }

    if (!/^[A-Za-z0-9_-]{3,64}$/.test(trimmed)) {
      setSeedInputError('Seed inválida. Use apenas letras, números, hífen ou underline.');
      return;
    }

    setSeedInputError(null);
    onStartGame({
      mode: 'challenge',
      moveRule,
      timerSeconds,
      roundsCount: fullCampusRoundsCount,
      seed: trimmed.toUpperCase(),
      categoryFilter: 'all',
      viewerEngine: resolvedViewerEngine,
    });
  };

  const dailyTier =
    dailyStatus?.completed && dailyStatus.score !== null
      ? getScoreTier(dailyStatus.score, dailyStatus.maxScore || 25_000)
      : null;

  return (
    <div className="bg-cosmic-mesh relative flex min-h-screen flex-col text-white">
      {/* Subtle decorative cosmic grid / glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden opacity-40"
      >
        <div className="absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-[#7c5cff]/25 blur-[110px]" />
        <div className="absolute top-1/3 -right-24 h-72 w-72 rounded-full bg-[#56b949]/20 blur-[110px]" />
      </div>

      {/* Top Navigation Header */}
      <header className="relative z-10 border-b border-white/10 bg-[#0d0c1d]/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-[#7c5cff]/40 bg-gradient-to-br from-[#2b2750] to-[#16142c] shadow-[0_8px_24px_rgba(124,92,255,0.3)]">
              <MapPin className="h-6 w-6 text-[#6cd42a]" strokeWidth={2.5} />
              <Compass
                className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full bg-[#0d0c1d] p-0.5 text-[#feca57]"
                strokeWidth={2.5}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-black tracking-tight italic sm:text-2xl">
                  UFSC<span className="text-[#6cd42a]">GUESSR</span>
                </span>
                <span className="rounded-full border border-[#7c5cff]/40 bg-[#7c5cff]/20 px-2.5 py-0.5 text-[10px] font-bold tracking-widest text-[#c4b5fd] uppercase">
                  Campus Trindade
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Florianópolis · {totalLocations} pontos reais do campus
              </p>
            </div>
          </div>

          {/* Mini Player Stats & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {stats.gamesPlayed > 0 && (
              <div className="hidden items-center gap-3 rounded-xl border border-white/10 bg-[#16142c]/90 px-3.5 py-1.5 text-xs lg:flex">
                <div className="flex flex-col">
                  <span className="text-[10px] tracking-wider text-slate-400 uppercase">
                    Partidas
                  </span>
                  <span className="font-mono-num font-bold text-white">{stats.gamesPlayed}</span>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[10px] tracking-wider text-slate-400 uppercase">
                    Recorde
                  </span>
                  <span className="font-mono-num font-bold text-[#feca57]">
                    {formatScore(stats.bestScore)}
                  </span>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[10px] tracking-wider text-slate-400 uppercase">Média</span>
                  <span className="font-mono-num font-bold text-slate-200">
                    {formatScore(stats.averageScore)}
                  </span>
                </div>
                {stats.dailyStreak > 0 && (
                  <>
                    <div className="h-6 w-px bg-white/10" />
                    <div className="flex items-center gap-1 text-[#feca57]">
                      <Flame className="h-4 w-4 fill-[#feca57]/20" />
                      <span className="font-mono-num font-bold">{stats.dailyStreak}d</span>
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveModal('records')}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-[#16142c]/90 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#feca57]/50 hover:bg-[#1f1c3a] hover:text-white"
            >
              <Trophy className="h-4 w-4 text-[#feca57]" />
              <span>Recordes</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModal('how-to-play')}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/12 bg-[#16142c]/90 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-[#7c5cff]/50 hover:bg-[#1f1c3a] hover:text-white"
            >
              <HelpCircle className="h-4 w-4 text-[#967bff]" />
              <span>Como Jogar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Mobile/Tablet compact player stats strip */}
        {stats.gamesPlayed > 0 && (
          <div className="grid grid-cols-4 gap-2 rounded-2xl border border-white/10 bg-[#16142c]/80 p-3 text-center lg:hidden">
            <div>
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Partidas</p>
              <p className="font-mono-num text-sm font-bold text-white">{stats.gamesPlayed}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Recorde</p>
              <p className="font-mono-num text-sm font-bold text-[#feca57]">
                {formatScore(stats.bestScore)}
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Média</p>
              <p className="font-mono-num text-sm font-bold text-slate-200">
                {formatScore(stats.averageScore)}
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Sequência</p>
              <p className="font-mono-num inline-flex items-center justify-center gap-1 text-sm font-bold text-[#feca57]">
                <Flame className="h-3.5 w-3.5" />
                {stats.dailyStreak}
              </p>
            </div>
          </div>
        )}

        {/* Incoming Multiplayer Room Invite Banner */}
        {incomingRoomCode && onOpenMultiplayer && (
          <section
            aria-label="Convite de sala multiplayer"
            className="animate-slide-up relative overflow-hidden rounded-2xl border-2 border-cyan-400/70 bg-gradient-to-r from-[#13293d] via-[#1c1a42] to-[#17282b] p-5 shadow-[0_16px_42px_rgba(34,211,238,0.22)] sm:p-6"
          >
            {onDismissRoomInvite && (
              <button
                type="button"
                onClick={onDismissRoomInvite}
                aria-label="Dispensar convite de sala"
                className="absolute top-3.5 right-3.5 cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-2 pr-6">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3 py-0.5 text-xs font-bold tracking-wider text-cyan-200 uppercase">
                  <Users className="h-3.5 w-3.5" />
                  Convite Multiplayer Online
                </div>
                <h2 className="font-display text-xl font-black tracking-tight text-white italic sm:text-2xl">
                  Você foi convidado para a sala{' '}
                  <span className="font-mono-num text-cyan-300">{incomingRoomCode}</span>!
                </h2>
                <p className="text-sm text-slate-300">
                  Entre agora para jogar os mesmos pontos da UFSC em tempo real com seus amigos.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenMultiplayer(incomingRoomCode)}
                className="btn-guess flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base sm:text-lg"
              >
                <Users className="h-5 w-5" />
                ENTRAR NA SALA
              </button>
            </div>
          </section>
        )}

        {/* Incoming Shared Challenge Banner */}
        {incomingChallenge?.seed && (
          <section
            aria-label="Desafio compartilhado"
            className="animate-slide-up relative overflow-hidden rounded-2xl border-2 border-[#7c5cff]/70 bg-gradient-to-r from-[#241b4d] via-[#1b1740] to-[#17282b] p-5 shadow-[0_16px_42px_rgba(124,92,255,0.28)] sm:p-6"
          >
            {onDismissChallenge && (
              <button
                type="button"
                onClick={onDismissChallenge}
                aria-label="Dispensar desafio"
                className="absolute top-3.5 right-3.5 cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-2 pr-6">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#feca57]/40 bg-[#feca57]/15 px-3 py-0.5 text-xs font-bold tracking-wider text-[#feca57] uppercase">
                  <Sparkles className="h-3.5 w-3.5" />
                  Link de Desafio Detectado
                </div>
                <h2 className="font-display text-xl font-black tracking-tight text-white italic sm:text-2xl">
                  Você recebeu um Desafio UFSCGuessr!
                </h2>
                <p className="text-sm text-slate-300">
                  Jogue exatamente os mesmos {fullCampusRoundsCount} locais na mesma ordem e compare
                  sua pontuação.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="font-mono-num rounded-lg border border-white/15 bg-[#0d0c1d]/70 px-2.5 py-1 font-semibold text-[#c4b5fd]">
                    Seed: {incomingChallenge.seed}
                  </span>
                  <span className="rounded-lg border border-white/15 bg-[#0d0c1d]/70 px-2.5 py-1 font-semibold text-white">
                    Regra: {RULE_LABEL_MAP[incomingChallenge.moveRule ?? moveRule]}
                  </span>
                  <span className="rounded-lg border border-white/15 bg-[#0d0c1d]/70 px-2.5 py-1 font-semibold text-white">
                    Tempo: {formatTimerLabel(incomingChallenge.timerSeconds ?? timerSeconds)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAcceptIncomingChallenge}
                className="btn-guess flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base sm:text-lg"
              >
                <Play className="h-5 w-5 fill-current" />
                ACEITAR DESAFIO
              </button>
            </div>
          </section>
        )}

        {/* Hero Headline */}
        <section className="text-center">
          <h1 className="font-display text-3xl font-black tracking-tight text-white uppercase italic sm:text-4xl lg:text-5xl">
            Descubra onde você está na{' '}
            <span className="bg-gradient-to-r from-[#6cd42a] via-[#feca57] to-[#967bff] bg-clip-text text-transparent">
              UFSC Trindade
            </span>
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            Explore fotos reais dos centros, cantinas e praças do campus. Marque seu palpite no mapa
            e chegue o mais perto possível dos <span className="font-bold text-[#feca57]">25.000 pontos</span>.
          </p>
        </section>

        {/* Hero Game Mode Cards */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Primary Card: Classic UFSC */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#56b949]/35 bg-gradient-to-br from-[#1b1938] via-[#16142c] to-[#122026] p-6 shadow-[0_18px_48px_-12px_rgba(7,6,18,0.82)] lg:col-span-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 h-52 w-52 rounded-full bg-[#56b949]/15 blur-3xl"
            />

            <div className="relative space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6cd42a]/35 bg-[#56b949]/15 px-3 py-1 text-xs font-bold tracking-wider text-[#86efac] uppercase">
                  <Compass className="h-3.5 w-3.5" />
                  Modo Principal
                </span>
                <span className="font-mono-num rounded-full border border-white/10 bg-[#0d0c1d]/70 px-3 py-1 text-xs font-semibold text-[#feca57]">
                  {classicRoundsCount} Rodadas · {formatScore(classicRoundsCount * 5000)} pts
                </span>
              </div>

              <h2 className="font-display text-2xl font-black tracking-tight text-white italic sm:text-3xl">
                CLÁSSICO UFSC
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                Partida sorteada pelo Campus Trindade com suas regras escolhidas abaixo:{' '}
                <strong className="text-white">{RULE_LABEL_MAP[moveRule]}</strong>, tempo{' '}
                <strong className="text-white">{formatTimerLabel(timerSeconds)}</strong>
                {categoryFilter !== 'all' && (
                  <>
                    {' '}
                    e foco em <strong className="text-[#c4b5fd]">{categoryFilter}</strong>
                  </>
                )}
                .
              </p>
            </div>

            <div className="relative mt-6 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleStartClassic}
                  disabled={totalLocations === 0}
                  className="btn-guess flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base sm:text-lg"
                >
                  <Play className="h-5 w-5 fill-current" />
                  JOGAR AGORA
                </button>

                <button
                  type="button"
                  onClick={handleCreateChallengeLink}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#7c5cff]/45 bg-[#1f1c3a]/90 px-5 py-4 text-sm font-bold text-white transition hover:border-[#967bff] hover:bg-[#2b2750]"
                >
                  {copiedChallenge ? (
                    <>
                      <Check className="h-4 w-4 text-[#6cd42a]" />
                      <span className="text-[#86efac]">Link copiado!</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4 text-[#967bff]" />
                      <span>Criar Link de Desafio</span>
                    </>
                  )}
                </button>
              </div>

              {/* Feedback when a challenge link was just generated */}
              {createdSeed && (
                <div className="animate-fade-in flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7c5cff]/35 bg-[#0d0c1d]/75 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-300">
                    Desafio pronto com seed{' '}
                    <strong className="font-mono-num text-[#c4b5fd]">{createdSeed}</strong> — envie
                    o link para um amigo!
                  </span>
                  <button
                    type="button"
                    onClick={handlePlayCreatedSeed}
                    className="cursor-pointer font-bold text-[#6cd42a] underline-offset-2 hover:underline"
                  >
                    Jogar esta seed →
                  </button>
                </div>
              )}

              {/* Optional manual seed/link input toggle */}
              <div className="pt-1">
                {!seedInputOpen ? (
                  <button
                    type="button"
                    onClick={() => setSeedInputOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-[#c4b5fd]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Tem um código de seed ou link? Clique para entrar
                  </button>
                ) : (
                  <form
                    onSubmit={handleJoinCustomSeed}
                    className="animate-fade-in flex flex-col gap-2 rounded-xl border border-white/10 bg-[#0d0c1d]/75 p-2.5 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={seedInputValue}
                      onChange={(e) => {
                        setSeedInputValue(e.target.value);
                        setSeedInputError(null);
                      }}
                      placeholder="Ex: UFSC-X7K2P ou cole o link do desafio..."
                      className="font-mono-num flex-1 rounded-lg border border-white/10 bg-[#16142c] px-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#7c5cff]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="cursor-pointer rounded-lg bg-[#7c5cff] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#6340f2]"
                      >
                        Entrar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSeedInputOpen(false);
                          setSeedInputError(null);
                        }}
                        className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-2 text-xs text-slate-400 transition hover:text-white"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                )}
                {seedInputError && (
                  <p className="mt-1.5 text-xs text-[#ff5252]">{seedInputError}</p>
                )}
              </div>
            </div>
          </div>

          {/* Secondary Card: Daily Challenge */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#feca57]/35 bg-gradient-to-br from-[#231942] via-[#181532] to-[#1e1830] p-6 shadow-[0_18px_48px_-12px_rgba(7,6,18,0.82)] lg:col-span-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-[#feca57]/15 blur-3xl"
            />

            <div className="relative space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#feca57]/40 bg-[#feca57]/15 px-3 py-1 text-xs font-bold tracking-wider text-[#feca57] uppercase">
                  <Calendar className="h-3.5 w-3.5" />
                  Desafio Diário
                </span>
                <span className="font-mono-num text-xs font-semibold text-slate-400">
                  {formatDatePtBr(todayKey)}
                </span>
              </div>

              <h2 className="font-display text-2xl font-black tracking-tight text-white italic">
                SEED DO DIA
              </h2>

              <p className="text-sm leading-relaxed text-slate-300">
                Todos os estudantes enfrentam os mesmos {fullCampusRoundsCount} locais hoje. Mantenha
                sua sequência ativa!
              </p>

              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#0d0c1d]/70 px-3 py-1.5 text-xs">
                <span className="text-slate-400">Seed de hoje:</span>
                <span className="font-mono-num font-bold text-[#feca57]">{dailySeed}</span>
              </div>
            </div>

            <div className="relative mt-6">
              {dailyStatus?.completed ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#6cd42a]/35 bg-[#0d0c1d]/75 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#86efac] uppercase">
                        <Check className="h-4 w-4" />
                        Concluído hoje
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#feca57]/15 px-2.5 py-0.5 text-xs font-bold text-[#feca57]">
                        <Flame className="h-3.5 w-3.5" />
                        {dailyStatus.streakCount} {dailyStatus.streakCount === 1 ? 'dia' : 'dias'}
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-mono-num text-2xl font-bold text-[#feca57]">
                        {formatScore(dailyStatus.score ?? 0)}
                      </span>
                      <span className="font-mono-num text-xs text-slate-400">
                        / {formatScore(dailyStatus.maxScore || 25_000)} pts
                      </span>
                    </div>

                    {dailyTier && (
                      <p className="mt-1 text-xs font-medium text-slate-300">
                        {dailyTier.emoji} {dailyTier.title}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleStartDaily}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#1f1c3a] px-5 py-3 text-sm font-bold text-slate-200 transition hover:border-[#feca57]/50 hover:bg-[#2b2750] hover:text-white"
                  >
                    <Play className="h-4 w-4" />
                    REJOGAR SEED DE HOJE
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleStartDaily}
                  disabled={totalLocations === 0}
                  className="font-display flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#7c5cff] via-[#965cff] to-[#f5b324] px-6 py-4 text-base font-extrabold tracking-wider text-white uppercase shadow-[0_10px_28px_rgba(124,92,255,0.42)] transition hover:brightness-110 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className="h-5 w-5" />
                  JOGAR DESAFIO DO DIA
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Multiplayer Online Highlight Card */}
        {onOpenMultiplayer && (
          <section
            aria-label="Multiplayer Online com Amigos"
            className="relative overflow-hidden rounded-3xl border border-cyan-400/35 bg-gradient-to-r from-[#13253a] via-[#1c1840] to-[#23163b] p-5 shadow-[0_16px_42px_rgba(7,6,18,0.75)] sm:p-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-16 h-48 w-48 rounded-full bg-cyan-400/15 blur-3xl"
            />
            <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3 py-0.5 text-xs font-bold tracking-wider text-cyan-200 uppercase">
                    <Users className="h-3.5 w-3.5" />
                    Multiplayer Online · Tempo Real
                  </span>
                  <span className="rounded-full border border-[#6cd42a]/35 bg-[#56b949]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#86efac] uppercase">
                    100% Grátis · WebRTC
                  </span>
                </div>
                <h2 className="font-display text-xl font-black tracking-tight text-white italic sm:text-2xl">
                  JOGAR ONLINE COM AMIGOS
                </h2>
                <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                  Crie uma sala instantânea com código ou link de convite, escolha a dificuldade e
                  dispute em tempo real vendo os pins de todos no mapa e o pódio ao final!
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenMultiplayer()}
                className="font-display flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-[#7c5cff] to-fuchsia-500 px-6 py-4 text-sm font-extrabold tracking-wider text-white uppercase shadow-[0_10px_28px_rgba(56,189,248,0.32)] transition hover:brightness-110 active:translate-y-0.5 sm:text-base"
              >
                <Users className="h-5 w-5" />
                Criar / Entrar em Sala
              </button>
            </div>
          </section>
        )}

        {/* Match Rules Panel */}
        <section className="rounded-3xl border border-white/10 bg-[#16142c]/85 p-5 shadow-[0_14px_38px_rgba(5,4,15,0.5)] backdrop-blur-md sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-extrabold tracking-widest text-slate-200 uppercase">
                Regras da Partida
              </h3>
              <p className="text-xs text-slate-400">
                Personalize o nível de desafio estilo GeoGuessr competitivo
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-[#0d0c1d]/70 px-3 py-1 text-xs font-semibold text-slate-300">
              {difficultyFilter === 'all'
                ? 'Todas as dificuldades'
                : getDifficultyMeta(difficultyFilter).label}{' '}
              · {RULE_LABEL_MAP[moveRule]} · {formatTimerLabel(timerSeconds)}
            </span>
          </div>

          <div className="space-y-6">
            {/* Visual Experience Engine Selector */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  Experiência Visual
                </span>
                <button
                  type="button"
                  onClick={handleOpenProModal}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#feca57]/30 bg-[#feca57]/10 px-3 py-1 text-[11px] font-bold text-[#feca57] transition hover:border-[#feca57]/60 hover:bg-[#feca57]/18"
                >
                  <KeyRound className="h-3 w-3" />
                  {savedApiKey ? 'Gerenciar API Key Pro' : 'Ativar Modo Pro (API Key opcional)'}
                </button>
              </div>

              <div
                className={`grid grid-cols-1 gap-3 ${savedApiKey ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}
              >
                {/* Street View 360° Free (Default) */}
                <button
                  type="button"
                  onClick={() => setViewerEngine('streetview-free')}
                  aria-pressed={resolvedViewerEngine === 'streetview-free'}
                  className={`group flex cursor-pointer flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                    resolvedViewerEngine === 'streetview-free'
                      ? 'border-[#6cd42a] bg-[#56b949]/16 shadow-[0_0_0_1px_rgba(108,212,42,0.45),0_10px_24px_rgba(86,185,73,0.18)]'
                      : 'border-white/10 bg-[#1f1c3a]/55 hover:border-white/25 hover:bg-[#1f1c3a]'
                  }`}
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                          resolvedViewerEngine === 'streetview-free'
                            ? 'bg-[#56b949] text-white'
                            : 'bg-[#0d0c1d]/70 text-slate-300 group-hover:text-white'
                        }`}
                      >
                        <Navigation className="h-4 w-4" />
                      </span>
                      <span className="font-display text-sm font-extrabold tracking-wide text-white">
                        Street View 360°
                      </span>
                    </div>
                    <span className="rounded-full bg-[#56b949]/25 px-2 py-0.5 text-[10px] font-bold text-[#86efac] uppercase">
                      Estilo Google Maps · Grátis
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Ande pelas ruas e calçadas reais da UFSC em 360° clicando nas setas do chão —
                    sem precisar de API Key.
                  </p>
                </button>

                {/* Street View Pro (shown when API key is configured) */}
                {savedApiKey && (
                  <button
                    type="button"
                    onClick={() => setViewerEngine('streetview-pro')}
                    aria-pressed={resolvedViewerEngine === 'streetview-pro'}
                    className={`group flex cursor-pointer flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                      resolvedViewerEngine === 'streetview-pro'
                        ? 'border-[#feca57] bg-[#feca57]/14 shadow-[0_0_0_1px_rgba(254,202,87,0.45),0_10px_24px_rgba(254,202,87,0.16)]'
                        : 'border-white/10 bg-[#1f1c3a]/55 hover:border-white/25 hover:bg-[#1f1c3a]'
                    }`}
                  >
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                            resolvedViewerEngine === 'streetview-pro'
                              ? 'bg-[#feca57] text-[#0d0c1d]'
                              : 'bg-[#0d0c1d]/70 text-[#feca57]'
                          }`}
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </span>
                        <span className="font-display text-sm font-extrabold tracking-wide text-white">
                          Street View Pro
                        </span>
                      </div>
                      <span className="rounded-full bg-[#feca57]/20 px-2 py-0.5 text-[10px] font-bold text-[#feca57] uppercase">
                        Zero Spoilers
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">
                      Sem rótulos de rua, bússola sincronizada em tempo real, geofence da UFSC e
                      trava rígida de No Move/NMPZ.
                    </p>
                  </button>
                )}

                {/* Curated Photos Mode */}
                <button
                  type="button"
                  onClick={() => setViewerEngine('photos')}
                  aria-pressed={resolvedViewerEngine === 'photos'}
                  className={`group flex cursor-pointer flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                    resolvedViewerEngine === 'photos'
                      ? 'border-[#7c5cff] bg-[#7c5cff]/18 shadow-[0_0_0_1px_rgba(124,92,255,0.5),0_10px_24px_rgba(124,92,255,0.2)]'
                      : 'border-white/10 bg-[#1f1c3a]/55 hover:border-white/25 hover:bg-[#1f1c3a]'
                  }`}
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                          resolvedViewerEngine === 'photos'
                            ? 'bg-[#7c5cff] text-white'
                            : 'bg-[#0d0c1d]/70 text-slate-300 group-hover:text-white'
                        }`}
                      >
                        <Camera className="h-4 w-4" />
                      </span>
                      <span className="font-display text-sm font-extrabold tracking-wide text-white">
                        Fotos Curadas
                      </span>
                    </div>
                    <span className="rounded-full bg-[#7c5cff]/25 px-2 py-0.5 text-[10px] font-bold text-[#c4b5fd] uppercase">
                      Sem nomes de rua
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Explore {totalLocations} fotos reais de pátios, cantinas e bosques da UFSC com
                    bússola interativa e zero spoilers de rua.
                  </p>
                </button>
              </div>
            </div>

            {/* Difficulty Selector (4 Tiers + All) */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  Nível de Dificuldade
                </span>
                <span className="text-[11px] text-slate-400">
                  {difficultyFilter === 'all'
                    ? `Mix completo de todos os ${totalLocations} locais`
                    : getDifficultyMeta(difficultyFilter).description}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <button
                  type="button"
                  onClick={() => setDifficultyFilter('all')}
                  aria-pressed={difficultyFilter === 'all'}
                  className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition ${
                    difficultyFilter === 'all'
                      ? 'border-[#7c5cff] bg-[#7c5cff]/20 shadow-[0_0_0_1px_rgba(124,92,255,0.45)]'
                      : 'border-white/10 bg-[#1f1c3a]/55 hover:border-white/25 hover:bg-[#1f1c3a]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="font-display text-xs font-extrabold tracking-wide text-white uppercase">
                      Todas
                    </span>
                    <span className="font-mono-num rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                      {totalLocations}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">Campus inteiro</span>
                </button>

                {DIFFICULTY_TIERS.map((tier) => {
                  const meta = getDifficultyMeta(tier);
                  const style = DIFFICULTY_CARD_STYLES[tier];
                  const count = difficultyCounts?.[tier] ?? 0;
                  const selected = difficultyFilter === tier;
                  const disabled = difficultyCounts !== undefined && count === 0;
                  return (
                    <button
                      key={tier}
                      type="button"
                      disabled={disabled}
                      onClick={() => setDifficultyFilter(tier)}
                      aria-pressed={selected}
                      className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        selected
                          ? style.selected
                          : 'border-white/10 bg-[#1f1c3a]/55 hover:border-white/25 hover:bg-[#1f1c3a]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="font-display inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-white uppercase">
                          {tier === 'impossible' ? (
                            <Skull className="h-3.5 w-3.5 text-rose-400" />
                          ) : (
                            <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                          )}
                          {meta.label}
                        </span>
                        <span
                          className={`font-mono-num rounded-full px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                        >
                          {count}
                        </span>
                      </div>
                      <span className="line-clamp-1 text-[11px] text-slate-400">
                        {tier === 'easy'
                          ? 'Marcos icônicos'
                          : tier === 'medium'
                            ? 'Blocos & acessos'
                            : tier === 'hard'
                              ? 'Labs & vias internas'
                              : 'Sem placas · Hardcore'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Movement Rules */}
            <div>
              <span className="mb-2.5 block text-xs font-bold tracking-wider text-slate-400 uppercase">
                Regra de Movimento
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {MOVE_RULE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = moveRule === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setMoveRule(option.id)}
                      aria-pressed={selected}
                      className={`group flex cursor-pointer flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-[#7c5cff] bg-[#7c5cff]/18 shadow-[0_0_0_1px_rgba(124,92,255,0.5),0_10px_24px_rgba(124,92,255,0.2)]'
                          : 'border-white/10 bg-[#1f1c3a]/55 hover:border-white/25 hover:bg-[#1f1c3a]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                              selected
                                ? 'bg-[#7c5cff] text-white'
                                : 'bg-[#0d0c1d]/70 text-slate-300 group-hover:text-white'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase">
                            {option.label}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            option.id === 'nmpz'
                              ? 'bg-[#ff5252]/20 text-[#fca5a5]'
                              : selected
                                ? 'bg-[#7c5cff]/35 text-[#e9d5ff]'
                                : 'bg-white/8 text-slate-400'
                          }`}
                        >
                          {option.badge}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">{option.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Timer & Category Filter Row */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Timer */}
              <div className="lg:col-span-5">
                <span className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-400 uppercase">
                  <Clock className="h-3.5 w-3.5 text-[#feca57]" />
                  Cronômetro por Rodada
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {TIMER_OPTIONS.map((opt) => {
                    const selected = timerSeconds === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setTimerSeconds(opt.value)}
                        aria-pressed={selected}
                        className={`font-mono-num cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                          selected
                            ? 'border-[#feca57] bg-[#feca57]/18 text-[#feca57] shadow-[0_6px_16px_rgba(254,202,87,0.18)]'
                            : 'border-white/10 bg-[#1f1c3a]/55 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Category Filter */}
              <div className="lg:col-span-7">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                    Filtro de Setor (Modo Clássico)
                  </span>
                  {categoryFilter !== 'all' && availableLocationsCount < DEFAULT_ROUNDS && (
                    <span className="text-[11px] font-medium text-[#feca57]">
                      Partida de {classicRoundsCount} rodadas nesta categoria
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    aria-pressed={categoryFilter === 'all'}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      categoryFilter === 'all'
                        ? 'border-[#6cd42a] bg-[#56b949]/20 text-[#bbf7d0]'
                        : 'border-white/10 bg-[#1f1c3a]/55 text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    Todo o Campus{' '}
                    <span className="font-mono-num ml-1 opacity-75">({totalLocations})</span>
                  </button>

                  {CATEGORIES.map((category) => {
                    const count = categoryCounts[category] ?? 0;
                    const selected = categoryFilter === category;
                    const disabled = count === 0;
                    return (
                      <button
                        key={category}
                        type="button"
                        disabled={disabled}
                        onClick={() => setCategoryFilter(category)}
                        aria-pressed={selected}
                        className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          selected
                            ? 'border-[#7c5cff] bg-[#7c5cff]/25 text-white'
                            : 'border-white/10 bg-[#1f1c3a]/55 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {category}{' '}
                        <span className="font-mono-num ml-1 opacity-75">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Visual Preview of Iconic Trindade Landmarks */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            <MapPin className="h-3.5 w-3.5 text-[#6cd42a]" />
            <span>Marcos reais que você pode encontrar</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {ICONIC_LANDMARKS.map((landmark) => (
              <span
                key={landmark}
                className="rounded-full border border-white/10 bg-[#16142c]/80 px-3 py-1 text-xs font-medium text-slate-300"
              >
                {landmark}
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* Footer Info Bar */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0d0c1d]/75 py-4 text-center text-xs text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 sm:justify-between sm:px-6">
          <span>
            100% gratuito · Sem API Key · Mapas OpenStreetMap &amp; Esri · Fotos Wikimedia Commons
          </span>
          {onOpenCaseStudy && (
            <button
              type="button"
              onClick={onOpenCaseStudy}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#c4b5fd] transition hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Estudo de Caso GeoGuessr
            </button>
          )}
        </div>
      </footer>

      {/* Modal: Como Jogar */}
      {activeModal === 'how-to-play' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
          onClick={() => setActiveModal(null)}
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#16142c] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="h-6 w-6 text-[#967bff]" />
                <h2
                  id="how-to-play-title"
                  className="font-display text-xl font-black tracking-tight text-white italic"
                >
                  COMO JOGAR UFSCGUESSR
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Fechar"
                className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm text-slate-300">
              <p>
                Em cada rodada você aparece em um ponto real do{' '}
                <strong className="text-white">Campus Trindade da UFSC</strong>. Analise placas,
                fachadas, árvores e a bússola no topo para marcar seu palpite no minimapa.
              </p>

              {/* Scoring Calibration */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4">
                <h3 className="font-display mb-2.5 text-xs font-extrabold tracking-wider text-[#feca57] uppercase">
                  Pontuação Calibrada em Metros (0 – 5.000 pts)
                </h3>
                <p className="mb-3 text-xs text-slate-400">
                  O Campus Trindade tem cerca de 1,6 km de ponta a ponta. Palpites a até{' '}
                  <strong className="text-white">15 m</strong> garantem 5K perfeito!
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  {[
                    { dist: '≤ 15 m', pts: '5.000 pts', color: 'text-[#6cd42a]' },
                    { dist: '50 m', pts: '4.482 pts', color: 'text-[#86efac]' },
                    { dist: '100 m', pts: '3.834 pts', color: 'text-[#feca57]' },
                    { dist: '250 m', pts: '2.399 pts', color: 'text-[#fb923c]' },
                    { dist: '500 m', pts: '1.098 pts', color: 'text-[#fb923c]' },
                    { dist: '1.000 m', pts: '230 pts', color: 'text-[#ff5252]' },
                  ].map((row) => (
                    <div
                      key={row.dist}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-[#16142c] px-3 py-2"
                    >
                      <span className="font-mono-num text-slate-300">{row.dist}</span>
                      <span className={`font-mono-num font-bold ${row.color}`}>{row.pts}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rules */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4">
                <h3 className="font-display mb-2.5 text-xs font-extrabold tracking-wider text-[#c4b5fd] uppercase">
                  Modos de Movimento
                </h3>
                <ul className="space-y-2 text-xs">
                  <li>
                    <strong className="text-white">Move:</strong> arraste, dê zoom e clique nas
                    setas para caminhar até locais vizinhos. O alvo final continua sendo o ponto
                    onde a rodada começou!
                  </li>
                  <li>
                    <strong className="text-white">No Move:</strong> você pode olhar ao redor e dar
                    zoom, mas sem se deslocar.
                  </li>
                  <li>
                    <strong className="text-white">NMPZ:</strong> câmera totalmente travada (sem
                    mover, girar ou dar zoom).
                  </li>
                </ul>
              </div>

              {/* Keyboard Shortcuts */}
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4">
                <h3 className="font-display mb-2.5 text-xs font-extrabold tracking-wider text-[#86efac] uppercase">
                  Atalhos de Teclado
                </h3>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {[
                    { key: 'Espaço', action: 'Confirmar chute / Próxima rodada' },
                    { key: '← / →', action: 'Girar câmera horizontalmente' },
                    { key: '+ / -', action: 'Zoom In / Zoom Out na cena' },
                    { key: 'R', action: 'Voltar ao ponto inicial (Move)' },
                    { key: 'M', action: 'Fixar / soltar minimapa expandido' },
                    { key: 'S', action: 'Alternar Mapa OSM ↔ Satélite' },
                  ].map((shortcut) => (
                    <div
                      key={shortcut.key}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#16142c] px-3 py-2"
                    >
                      <span className="text-slate-300">{shortcut.action}</span>
                      <kbd className="font-mono-num rounded-md border border-white/15 bg-[#0d0c1d] px-2 py-0.5 text-[11px] font-bold text-[#feca57]">
                        {shortcut.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="btn-guess cursor-pointer rounded-xl px-6 py-2.5 text-sm"
              >
                ENTENDI, VAMOS JOGAR!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Recordes Locais */}
      {activeModal === 'records' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="records-title"
          onClick={() => setActiveModal(null)}
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in flex max-h-[88vh] w-full max-w-2xl flex-col rounded-3xl border border-white/15 bg-[#16142c] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <Trophy className="h-6 w-6 text-[#feca57]" />
                <h2
                  id="records-title"
                  className="font-display text-xl font-black tracking-tight text-white italic"
                >
                  SEUS RECORDES NA UFSC
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Fechar"
                className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Summary Metrics */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-3">
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Partidas
                </p>
                <p className="font-mono-num mt-1 text-lg font-bold text-white">
                  {stats.gamesPlayed}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-3">
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Recorde
                </p>
                <p className="font-mono-num mt-1 text-lg font-bold text-[#feca57]">
                  {formatScore(stats.bestScore)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-3">
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  5Ks Perfeitos
                </p>
                <p className="font-mono-num mt-1 text-lg font-bold text-[#6cd42a]">
                  {stats.perfectRoundsCount}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-3">
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Sequência
                </p>
                <p className="font-mono-num mt-1 inline-flex items-center gap-1 text-lg font-bold text-[#feca57]">
                  <Flame className="h-4 w-4" />
                  {stats.dailyStreak}d
                </p>
              </div>
            </div>

            {/* High Scores List */}
            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              {highScores.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0d0c1d]/50 px-6 py-12 text-center">
                  <Award className="h-10 w-10 text-slate-500" />
                  <p className="mt-3 font-semibold text-slate-300">
                    Nenhuma partida concluída ainda
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Complete uma partida Clássica ou o Desafio Diário para registrar seu recorde
                    aqui!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {highScores.slice(0, 15).map((entry, idx) => {
                    const tier = getScoreTier(entry.score, entry.maxScore || 25_000);
                    return (
                      <div
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d0c1d]/75 px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono-num flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                              idx === 0
                                ? 'bg-[#feca57]/20 text-[#feca57]'
                                : idx === 1
                                  ? 'bg-slate-300/20 text-slate-200'
                                  : idx === 2
                                    ? 'bg-amber-600/25 text-amber-400'
                                    : 'bg-white/8 text-slate-400'
                            }`}
                          >
                            #{idx + 1}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono-num text-sm font-bold text-white">
                                {formatScore(entry.score)}
                              </span>
                              <span className="font-mono-num text-xs text-slate-400">
                                / {formatScore(entry.maxScore)}
                              </span>
                              <span className="text-xs" title={tier.title}>
                                {tier.emoji}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                              <span>{MODE_LABEL_MAP[entry.mode]}</span>
                              <span>·</span>
                              <span>{RULE_LABEL_MAP[entry.moveRule]}</span>
                              <span>·</span>
                              <span>Média {formatDistance(entry.averageDistanceMeters)}</span>
                              {entry.dateIso && (
                                <>
                                  <span>·</span>
                                  <span>{formatIsoDateShort(entry.dateIso)}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onStartGame({
                              mode: 'challenge',
                              moveRule: entry.moveRule,
                              timerSeconds: entry.timerSeconds,
                              roundsCount: entry.roundsCount || fullCampusRoundsCount,
                              seed: entry.seed,
                              categoryFilter: 'all',
                              viewerEngine: resolvedViewerEngine,
                            });
                          }}
                          className="font-mono-num cursor-pointer rounded-xl border border-[#7c5cff]/35 bg-[#7c5cff]/15 px-3 py-1.5 text-[11px] font-semibold text-[#c4b5fd] transition hover:bg-[#7c5cff] hover:text-white"
                          title="Jogar esta mesma seed novamente"
                        >
                          {entry.seed}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Street View Pro (Google Maps API Key opcional) */}
      {activeModal === 'pro-key' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pro-key-modal-title"
          onClick={() => setActiveModal(null)}
          className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop-in w-full max-w-xl rounded-3xl border border-[#feca57]/30 bg-[#16142c] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#feca57]/40 bg-[#feca57]/15 text-[#feca57]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="pro-key-modal-title"
                    className="font-display text-lg font-black tracking-tight text-white italic"
                  >
                    STREET VIEW PRO (API KEY OPCIONAL)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Experiência idêntica ao GeoGuessr oficial, 100% no seu navegador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Fechar"
                className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4 space-y-2">
                <p className="font-semibold text-white">O que o Modo Pro desbloqueia:</p>
                <ul className="list-disc space-y-1.5 pl-4 text-slate-300">
                  <li>
                    <strong className="text-white">Zero spoilers nativos:</strong> remove nomes de
                    ruas pintados no asfalto (<code className="font-mono-num text-[#c4b5fd]">showRoadLabels: false</code>) e cartões de endereço.
                  </li>
                  <li>
                    <strong className="text-white">Regras estritas:</strong> trava nativa real em{' '}
                    <strong>No Move</strong> e <strong>NMPZ</strong> + bússola superior girando em
                    tempo real.
                  </li>
                  <li>
                    <strong className="text-white">Geofence da UFSC:</strong> mantém sua caminhada
                    automaticamente dentro dos limites do Campus Trindade.
                  </li>
                  <li>
                    <strong className="text-white">Cota gratuita:</strong> o Google Cloud inclui{' '}
                    <strong>5.000 carregamentos grátis/mês</strong> no Dynamic Street View (Maps JS
                    API).
                  </li>
                </ul>
              </div>

              <form onSubmit={handleSaveProApiKey} className="space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    Sua Google Maps JavaScript API Key
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type={showApiKeyValue ? 'text' : 'password'}
                      value={apiKeyDraft}
                      onChange={(e) => {
                        setApiKeyDraft(e.target.value);
                        setApiKeyMessage(null);
                      }}
                      placeholder="AIzaSy..."
                      autoComplete="off"
                      className="font-mono-num flex-1 rounded-xl border border-white/15 bg-[#0d0c1d] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[#feca57]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKeyValue((prev) => !prev)}
                      aria-label={showApiKeyValue ? 'Ocultar chave' : 'Mostrar chave'}
                      className="cursor-pointer rounded-xl border border-white/15 bg-[#1f1c3a] p-2.5 text-slate-300 transition hover:text-white"
                    >
                      {showApiKeyValue ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </label>

                <p className="text-[11px] text-slate-400">
                  Privacidade: sua chave é salva apenas localmente no{' '}
                  <code className="font-mono-num text-slate-300">localStorage</code> deste
                  navegador. O modo <strong>Street View 360° Grátis</strong> e o modo{' '}
                  <strong>Fotos Curadas</strong> continuam sempre disponíveis sem chave.
                </p>

                {apiKeyMessage && (
                  <p className="text-xs font-medium text-[#feca57]">{apiKeyMessage}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  {savedApiKey ? (
                    <button
                      type="button"
                      onClick={handleRemoveProApiKey}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ff5252]/40 bg-[#ff5252]/12 px-3.5 py-2.5 text-xs font-bold text-[#fca5a5] transition hover:bg-[#ff5252]/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remover chave
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="cursor-pointer rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="btn-guess cursor-pointer rounded-xl px-5 py-2.5 text-xs"
                    >
                      Salvar e Ativar Pro
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LobbyView;
