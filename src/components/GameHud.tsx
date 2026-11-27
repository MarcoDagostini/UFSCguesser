import React from 'react';
import {
  Calendar,
  Camera,
  Clock,
  Compass,
  Footprints,
  Globe,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameMode, MoveRule, TimerOption, ViewerEngine } from '../types/game';

export interface GameHudProps {
  /** Map label displayed in the first HUD block (defaults to "UFSC Trindade") */
  mapName?: string;
  /** Current round number (1-based, e.g. 1 to 5) */
  currentRound: number;
  /** Total rounds in the session (typically 5) */
  totalRounds: number;
  /** Cumulative score across completed rounds */
  totalScore: number;
  /** Configured round timer in seconds (0 = unlimited) */
  timerSeconds: TimerOption;
  /** Remaining seconds in the current round (used when timerSeconds > 0) */
  timeRemaining?: number | null;
  /** Active GeoGuessr movement rule */
  moveRule: MoveRule;
  /** Active game mode */
  mode: GameMode;
  /** Number of navigation steps taken in the current round (Move mode) */
  stepsCount?: number;
  /** Optional active visual viewer engine badge */
  viewerEngine?: ViewerEngine;
  /** Optional quick toggle between Street View 360° and Curated Photos */
  onToggleViewerEngine?: () => void;
  /** Optional extra CSS classes */
  className?: string;
}

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const RULE_META: Record<
  MoveRule,
  { label: string; badgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  move: {
    label: 'MOVE',
    badgeClass: 'bg-[#56b949]/18 border-[#6cd42a]/40 text-[#9bf06b]',
    Icon: Footprints,
  },
  'no-move': {
    label: 'NO MOVE',
    badgeClass: 'bg-[#7c5cff]/20 border-[#967bff]/45 text-[#c7b8ff]',
    Icon: Compass,
  },
  nmpz: {
    label: 'NMPZ',
    badgeClass: 'bg-[#ff5252]/20 border-[#ff5252]/45 text-[#ff9494]',
    Icon: Lock,
  },
};

const ENGINE_META: Record<
  ViewerEngine,
  { label: string; badgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  'streetview-free': {
    label: 'STREET VIEW 360°',
    badgeClass: 'bg-sky-500/18 border-sky-400/40 text-sky-200',
    Icon: Globe,
  },
  'streetview-pro': {
    label: 'STREET VIEW PRO',
    badgeClass: 'bg-amber-500/20 border-[#feca57]/50 text-[#feca57]',
    Icon: Sparkles,
  },
  photos: {
    label: 'FOTOS CURADAS',
    badgeClass: 'bg-white/10 border-white/20 text-white/85',
    Icon: Camera,
  },
};

export const GameHud: React.FC<GameHudProps> = ({
  mapName = 'UFSC Trindade',
  currentRound,
  totalRounds,
  totalScore,
  timerSeconds,
  timeRemaining = null,
  moveRule,
  mode,
  stepsCount = 0,
  viewerEngine,
  onToggleViewerEngine,
  className = '',
}) => {
  const showTimer = timerSeconds > 0 && timeRemaining !== null;
  const remaining = showTimer ? Math.max(0, Math.ceil(timeRemaining)) : 0;
  const isCritical = showTimer && remaining <= 10;
  const isWarning = showTimer && remaining > 10 && remaining <= 15;

  const ruleMeta = RULE_META[moveRule];
  const RuleIcon = ruleMeta.Icon;

  return (
    <div
      className={`fixed top-3.5 right-3.5 sm:right-5 z-30 flex flex-col items-end gap-2 pointer-events-none select-none ${className}`}
    >
      {/* Iconic GeoGuessr slanted dark-glass status ribbon */}
      <div
        className={`pointer-events-auto relative -skew-x-10 rounded-xl overflow-hidden border backdrop-blur-md transition-colors duration-300 shadow-[0_14px_34px_rgba(5,4,15,0.62)] ${
          isCritical
            ? 'bg-gradient-to-r from-[#2c1220]/95 via-[#1f1326]/95 to-[#140d1f]/95 border-[#ff5252]/55 shadow-[0_0_24px_rgba(255,82,82,0.32)]'
            : isWarning
              ? 'bg-gradient-to-r from-[#281e2c]/95 via-[#1b1731]/95 to-[#0f0e21]/95 border-amber-400/45'
              : 'bg-gradient-to-r from-[#231f42]/92 via-[#171530]/92 to-[#0d0c1d]/94 border-white/15'
        }`}
      >
        {/* Left signature gradient accent bar */}
        <div
          className={`absolute left-0 inset-y-0 w-1.5 ${
            isCritical
              ? 'bg-gradient-to-b from-[#ff5252] to-rose-600'
              : isWarning
                ? 'bg-gradient-to-b from-amber-300 to-amber-500'
                : 'bg-gradient-to-b from-[#7c5cff] via-[#967bff] to-[#6cd42a]'
          }`}
          aria-hidden="true"
        />

        {/* Un-skewed HUD content */}
        <div className="skew-x-10 flex items-center divide-x divide-white/10 pl-4 pr-3.5 py-2 sm:py-2.5">
          {/* MAPA */}
          <div className="hidden sm:flex flex-col pr-3.5">
            <span className="font-display text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/50 leading-none mb-1">
              Mapa
            </span>
            <span className="font-display text-xs sm:text-[13px] font-extrabold text-white tracking-tight whitespace-nowrap leading-none">
              {mapName}
            </span>
          </div>

          {/* RODADA */}
          <div className="flex flex-col px-2.5 sm:px-3.5">
            <span className="font-display text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/50 leading-none mb-1">
              Rodada
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-white leading-none whitespace-nowrap">
              {currentRound}
              <span className="text-white/45 font-medium"> / {totalRounds}</span>
            </span>
          </div>

          {/* PONTOS */}
          <div className="flex flex-col px-2.5 sm:px-3.5">
            <span className="font-display text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/50 leading-none mb-1">
              Pontos
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-extrabold text-[#feca57] leading-none whitespace-nowrap drop-shadow-[0_0_10px_rgba(254,202,87,0.3)]">
              {totalScore.toLocaleString('pt-BR')}
            </span>
          </div>

          {/* TEMPO (when timer is active) */}
          {showTimer && (
            <div className="flex flex-col pl-2.5 sm:pl-3.5 min-w-[68px]">
              <span className="font-display text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/50 leading-none mb-1 flex items-center gap-1">
                <Clock
                  className={`w-2.5 h-2.5 ${
                    isCritical
                      ? 'text-[#ff5252]'
                      : isWarning
                        ? 'text-amber-400'
                        : 'text-white/50'
                  }`}
                />
                Tempo
              </span>
              <span
                className={`font-mono-num text-xs sm:text-sm font-extrabold leading-none whitespace-nowrap ${
                  isCritical
                    ? 'text-[#ff5252] animate-pulse drop-shadow-[0_0_10px_rgba(255,82,82,0.75)]'
                    : isWarning
                      ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                      : 'text-white'
                }`}
                aria-live={isCritical ? 'polite' : 'off'}
              >
                {formatTimer(remaining)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Discrete secondary badges row: Mode + Move Rule + Move Steps */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
        {mode === 'daily' && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider bg-[#feca57]/16 border border-[#feca57]/40 text-[#feca57] backdrop-blur-md shadow-md">
            <Calendar className="w-3 h-3" />
            Desafio Diário
          </span>
        )}

        {mode === 'challenge' && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider bg-[#7c5cff]/22 border border-[#967bff]/45 text-[#d4c8ff] backdrop-blur-md shadow-md">
            <Trophy className="w-3 h-3" />
            Desafio
          </span>
        )}

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider border backdrop-blur-md shadow-md ${ruleMeta.badgeClass}`}
        >
          <RuleIcon className="w-3 h-3" />
          {ruleMeta.label}
        </span>

        {moveRule === 'move' && viewerEngine !== 'streetview-free' && (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono-num font-bold bg-[#0d0c1d]/80 border border-white/15 text-white/80 backdrop-blur-md shadow-md"
            title="Passos dados nesta rodada"
          >
            <Footprints className="w-3 h-3 text-[#6cd42a]" />
            {stepsCount} {stepsCount === 1 ? 'passo' : 'passos'}
          </span>
        )}

        {viewerEngine && (() => {
          const engineMeta = ENGINE_META[viewerEngine];
          const EngineIcon = engineMeta.Icon;
          if (onToggleViewerEngine) {
            return (
              <button
                type="button"
                onClick={onToggleViewerEngine}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider border backdrop-blur-md shadow-md transition-all hover:brightness-115 active:scale-95 cursor-pointer ${engineMeta.badgeClass}`}
                title="Clique para alternar entre Street View 360° e Fotos Curadas"
              >
                <EngineIcon className="w-3 h-3" />
                {engineMeta.label}
              </button>
            );
          }
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider border backdrop-blur-md shadow-md ${engineMeta.badgeClass}`}
            >
              <EngineIcon className="w-3 h-3" />
              {engineMeta.label}
            </span>
          );
        })()}
      </div>
    </div>
  );
};

export default GameHud;
