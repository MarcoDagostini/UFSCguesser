import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Flag,
  Globe,
  Keyboard,
  Lightbulb,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { MoveRule, ViewerEngine } from '../types/game';

export interface LeftControlsProps {
  /** Active movement rule ('move' | 'no-move' | 'nmpz') */
  moveRule: MoveRule;
  /** Current zoom level (e.g. 1.0 - 3.2) */
  zoom: number;
  /** Minimum allowed zoom (default 1.0) */
  minZoom?: number;
  /** Maximum allowed zoom (default 3.2) */
  maxZoom?: number;
  /** Increase viewer zoom */
  onZoomIn: () => void;
  /** Decrease viewer zoom */
  onZoomOut: () => void;
  /** Reset pan/zoom and return to the original round spawn location in Move mode */
  onReturnToStart: () => void;
  /** Return to the main lobby (parent may show a confirmation dialog) */
  onBackToLobby: () => void;
  /** Whether the player is currently at the starting location of the round */
  isAtStart?: boolean;
  /** Number of navigation steps taken from the starting location */
  stepsCount?: number;
  /** Available subtle hints for the current round's target location */
  hints?: string[];
  /** Number of hints already revealed this round */
  hintsRevealed?: number;
  /** Triggered when the player reveals a new hint */
  onRequestHint?: () => void;
  /** Optional active visual viewer engine (hides redundant external zoom buttons in streetview-free) */
  viewerEngine?: ViewerEngine;
  /** Optional quick switcher between Street View 360° and Curated Photos */
  onSwitchViewerEngine?: () => void;
  /** Optional extra CSS classes */
  className?: string;
}

interface ShortcutItem {
  keys: string;
  description: string;
}

const KEYBOARD_SHORTCUTS: ShortcutItem[] = [
  { keys: '← / →', description: 'Girar câmera e bússola' },
  { keys: '+ / -', description: 'Aumentar / diminuir zoom' },
  { keys: 'R', description: 'Resetar visão / voltar ao início' },
  { keys: 'Espaço', description: 'Confirmar palpite (Chutar)' },
  { keys: 'M', description: 'Fixar / soltar minimapa' },
  { keys: 'S', description: 'Alternar Mapa OSM / Satélite' },
];

export const LeftControls: React.FC<LeftControlsProps> = ({
  moveRule,
  zoom,
  minZoom = 1.0,
  maxZoom = 3.2,
  onZoomIn,
  onZoomOut,
  onReturnToStart,
  onBackToLobby,
  isAtStart = true,
  stepsCount = 0,
  hints = [],
  hintsRevealed = 0,
  onRequestHint,
  viewerEngine,
  onSwitchViewerEngine,
  className = '',
}) => {
  const [hintOpen, setHintOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const isNmpz = moveRule === 'nmpz';
  const isFreeStreetView = viewerEngine === 'streetview-free';
  const zoomInDisabled = isNmpz || zoom >= maxZoom - 0.01;
  const zoomOutDisabled = isNmpz || zoom <= minZoom + 0.01;
  const resetDisabled = isNmpz;
  const hasHints = hints.length > 0;
  const canRevealMoreHints = hasHints && hintsRevealed < hints.length;

  // Automatically close hint panel on fresh round reset
  useEffect(() => {
    if (hintsRevealed === 0) {
      setHintOpen(false);
    }
  }, [hintsRevealed]);

  // Close popovers on Escape
  useEffect(() => {
    if (!hintOpen && !shortcutsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHintOpen(false);
        setShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hintOpen, shortcutsOpen]);

  const handleHintClick = () => {
    setShortcutsOpen(false);
    if (!hintOpen) {
      if (hintsRevealed === 0 && hasHints) {
        onRequestHint?.();
      }
      setHintOpen(true);
    } else {
      setHintOpen(false);
    }
  };

  const handleShortcutsClick = () => {
    setHintOpen(false);
    setShortcutsOpen((prev) => !prev);
  };

  const visibleHints = hints.slice(0, Math.max(0, hintsRevealed));

  const buttonBase =
    'group relative w-11 h-11 rounded-full hud-glass flex items-center justify-center text-white/90 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7c5cff]';
  const buttonInteractive =
    'hover:bg-[#2b2750]/90 hover:border-white/30 hover:text-white hover:scale-105 active:scale-95 cursor-pointer';
  const buttonDisabled = 'opacity-45 cursor-not-allowed text-white/40';

  const tooltipClass =
    'pointer-events-none absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-[#0d0c1d]/95 border border-white/15 text-xs font-medium text-white whitespace-nowrap shadow-xl opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 z-40';

  return (
    <div
      className={`fixed bottom-4 left-4 z-30 flex items-end gap-3 pointer-events-none select-none ${className}`}
    >
      {/* Vertical floating column of circular dark-glass buttons */}
      <div className="pointer-events-auto flex flex-col items-center gap-2.5">
        {/* Back to Lobby */}
        <button
          type="button"
          onClick={onBackToLobby}
          className={`${buttonBase} ${buttonInteractive}`}
          aria-label="Voltar ao Lobby"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className={tooltipClass}>Voltar ao Lobby</span>
        </button>

        {/* Zoom + / - (hidden in streetview-free since the iframe provides native zoom) */}
        {!isFreeStreetView && (
          <div className="flex flex-col items-center gap-1.5 py-1.5 px-1 rounded-full hud-glass">
            <button
              type="button"
              onClick={onZoomIn}
              disabled={zoomInDisabled}
              className={`group relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7c5cff] ${
                zoomInDisabled
                  ? 'opacity-35 cursor-not-allowed text-white/40'
                  : 'text-white/90 hover:bg-white/12 hover:text-white active:scale-90 cursor-pointer'
              }`}
              aria-label={isNmpz ? 'Zoom bloqueado no modo NMPZ' : 'Aumentar zoom'}
            >
              {isNmpz ? <Lock className="w-3.5 h-3.5" /> : <Plus className="w-5 h-5" />}
              <span className={tooltipClass}>
                {isNmpz ? 'Zoom bloqueado (NMPZ)' : 'Aumentar zoom (+)'}
              </span>
            </button>

            <div
              className="text-[10px] font-mono-num font-bold text-white/60 leading-none py-0.5"
              aria-hidden="true"
            >
              {zoom.toFixed(1)}×
            </div>

            <button
              type="button"
              onClick={onZoomOut}
              disabled={zoomOutDisabled}
              className={`group relative w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7c5cff] ${
                zoomOutDisabled
                  ? 'opacity-35 cursor-not-allowed text-white/40'
                  : 'text-white/90 hover:bg-white/12 hover:text-white active:scale-90 cursor-pointer'
              }`}
              aria-label={isNmpz ? 'Zoom bloqueado no modo NMPZ' : 'Diminuir zoom'}
            >
              <Minus className="w-5 h-5" />
              <span className={tooltipClass}>
                {isNmpz ? 'Zoom bloqueado (NMPZ)' : 'Diminuir zoom (-)'}
              </span>
            </button>
          </div>
        )}

        {/* Quick switch between Street View 360° and Curated Photos */}
        {onSwitchViewerEngine && viewerEngine && (
          <button
            type="button"
            onClick={onSwitchViewerEngine}
            className={`${buttonBase} ${buttonInteractive}`}
            aria-label={
              viewerEngine === 'photos'
                ? 'Alternar para Street View 360°'
                : 'Alternar para Fotos Curadas'
            }
          >
            {viewerEngine === 'photos' ? (
              <Globe className="w-4.5 h-4.5 text-sky-300" />
            ) : (
              <Camera className="w-4.5 h-4.5 text-[#feca57]" />
            )}
            <span className={tooltipClass}>
              {viewerEngine === 'photos'
                ? 'Alternar para Street View 360°'
                : 'Alternar para Fotos Curadas'}
            </span>
          </button>
        )}

        {/* Return to Start / Reset Camera */}
        <button
          type="button"
          onClick={onReturnToStart}
          disabled={resetDisabled}
          className={`${buttonBase} ${
            resetDisabled
              ? buttonDisabled
              : !isAtStart && moveRule === 'move'
                ? `${buttonInteractive} border-[#6cd42a]/55 text-[#9bf06b] shadow-[0_0_18px_rgba(108,212,42,0.28)]`
                : buttonInteractive
          }`}
          aria-label={
            moveRule === 'move' && (!isAtStart || isFreeStreetView)
              ? 'Voltar ao ponto inicial da rodada'
              : 'Resetar visão e zoom'
          }
        >
          {moveRule === 'move' && (!isAtStart || isFreeStreetView) ? (
            <Flag className="w-4 h-4" />
          ) : (
            <RotateCcw className="w-4 h-4" />
          )}
          {moveRule === 'move' && !isAtStart && stepsCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#56b949] text-[#0d0c1d] font-mono-num text-[10px] font-extrabold flex items-center justify-center border border-[#0d0c1d]">
              {stepsCount}
            </span>
          )}
          <span className={tooltipClass}>
            {isNmpz
              ? 'Visão travada (NMPZ)'
              : moveRule === 'move' && (!isAtStart || isFreeStreetView)
                ? 'Voltar ao ponto inicial da rodada (R)'
                : 'Resetar zoom e câmera (R)'}
          </span>
        </button>

        {/* Hint Button */}
        <button
          type="button"
          onClick={handleHintClick}
          disabled={!hasHints && hintsRevealed === 0}
          className={`${buttonBase} ${
            !hasHints && hintsRevealed === 0
              ? buttonDisabled
              : hintOpen || hintsRevealed > 0
                ? `${buttonInteractive} border-[#feca57]/55 text-[#feca57] shadow-[0_0_18px_rgba(254,202,87,0.25)]`
                : buttonInteractive
          }`}
          aria-label="Revelar dica do local"
          aria-expanded={hintOpen}
        >
          <Lightbulb className="w-4.5 h-4.5" />
          {hintsRevealed > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#feca57] text-[#0d0c1d] font-mono-num text-[10px] font-extrabold flex items-center justify-center border border-[#0d0c1d]"
              title={`${hintsRevealed} dica(s) usada(s)`}
            >
              {hintsRevealed}
            </span>
          )}
          <span className={tooltipClass}>
            {hintsRevealed > 0
              ? `Dica usada (${hintsRevealed}/${Math.max(hints.length, hintsRevealed)})`
              : 'Pedir dica sutil'}
          </span>
        </button>

        {/* Keyboard Shortcuts Button */}
        <button
          type="button"
          onClick={handleShortcutsClick}
          className={`${buttonBase} ${
            shortcutsOpen
              ? `${buttonInteractive} border-[#7c5cff]/65 text-[#c7b8ff] shadow-[0_0_18px_rgba(124,92,255,0.3)]`
              : buttonInteractive
          }`}
          aria-label="Atalhos de teclado"
          aria-expanded={shortcutsOpen}
        >
          <Keyboard className="w-4.5 h-4.5" />
          <span className={tooltipClass}>Atalhos de teclado</span>
        </button>
      </div>

      {/* Hint Popover Card */}
      {hintOpen && (
        <div
          className="pointer-events-auto w-[272px] sm:w-[310px] rounded-2xl hud-pill p-4 text-white animate-[ufsc-slide-up_0.2s_ease-out_forwards]"
          role="dialog"
          aria-label="Dicas do local"
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[#feca57]/20 border border-[#feca57]/40 flex items-center justify-center text-[#feca57]">
                <Lightbulb className="w-3.5 h-3.5" />
              </div>
              <span className="font-display text-xs font-extrabold uppercase tracking-wider text-[#feca57]">
                Dica do Campus
              </span>
              {hintsRevealed > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#feca57]/15 border border-[#feca57]/30 font-mono-num text-[10px] font-bold text-[#feca57]">
                  Usada
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setHintOpen(false)}
              className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Fechar dicas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {visibleHints.length > 0 ? (
            <ul className="space-y-2">
              {visibleHints.map((hint, idx) => (
                <li
                  key={`${idx}-${hint}`}
                  className="text-xs leading-relaxed text-white/90 bg-white/5 border border-white/10 rounded-xl px-3 py-2 flex items-start gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#feca57] shrink-0 mt-0.5" />
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-white/65">
              Nenhuma dica adicional disponível para este local.
            </p>
          )}

          {canRevealMoreHints && onRequestHint && (
            <button
              type="button"
              onClick={onRequestHint}
              className="mt-3 w-full py-1.5 px-3 rounded-lg bg-[#feca57]/15 hover:bg-[#feca57]/25 border border-[#feca57]/35 text-[#feca57] font-display text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Ver mais uma dica ({hintsRevealed}/{hints.length})
            </button>
          )}
        </div>
      )}

      {/* Keyboard Shortcuts Popover Card */}
      {shortcutsOpen && (
        <div
          className="pointer-events-auto w-[272px] sm:w-[300px] rounded-2xl hud-pill p-4 text-white animate-[ufsc-slide-up_0.2s_ease-out_forwards]"
          role="dialog"
          aria-label="Atalhos de teclado"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[#7c5cff]/25 border border-[#967bff]/45 flex items-center justify-center text-[#c7b8ff]">
                <Keyboard className="w-3.5 h-3.5" />
              </div>
              <span className="font-display text-xs font-extrabold uppercase tracking-wider text-white">
                Atalhos de Teclado
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShortcutsOpen(false)}
              className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Fechar atalhos"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ul className="space-y-2">
            {KEYBOARD_SHORTCUTS.map((item) => (
              <li
                key={item.keys}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-white/75">{item.description}</span>
                <kbd className="shrink-0 px-2 py-0.5 rounded-md bg-white/10 border border-white/15 font-mono-num text-[11px] font-bold text-white">
                  {item.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default LeftControls;
