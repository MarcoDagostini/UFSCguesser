import React from 'react';
import { Check, FastForward, Users, WifiOff } from 'lucide-react';
import type { MultiplayerRoomState } from '../types/game';
import { getPlayerInitials } from '../utils/multiplayer';

export interface MultiplayerOverlayProps {
  roomState: MultiplayerRoomState;
  currentPlayerId: string | null;
  isHost: boolean;
  onForceEndRound?: () => void;
  className?: string;
}

/**
 * Compact HUD overlay displayed during active multiplayer rounds (`playing`).
 * Shows the room code, live guessed counter, player status avatars, and an optional
 * Host button to end the round early if someone takes too long.
 */
export const MultiplayerOverlay: React.FC<MultiplayerOverlayProps> = ({
  roomState,
  currentPlayerId,
  isHost,
  onForceEndRound,
  className = '',
}) => {
  const connectedPlayers = roomState.players.filter((player) => player.connected);
  const totalCount = Math.max(1, connectedPlayers.length);
  const guessedCount = connectedPlayers.filter((player) => player.currentRoundGuessed).length;
  const allGuessed = guessedCount >= totalCount;

  const currentPlayer = roomState.players.find((player) => player.id === currentPlayerId);
  const selfHasGuessed = Boolean(currentPlayer?.currentRoundGuessed);

  return (
    <div
      className={`pointer-events-none fixed top-3.5 left-3.5 z-30 flex max-w-[calc(100vw-2rem)] flex-col items-start gap-2 select-none ${className}`}
      aria-label={`Sala multiplayer ${roomState.roomCode}: ${guessedCount} de ${totalCount} jogadores chutaram`}
    >
      {/* Main compact pill */}
      <div className="hud-pill pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl px-3 py-2">
        {/* Room Code Badge */}
        <div className="flex items-center gap-1.5 border-r border-white/12 pr-2.5">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6cd42a] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#6cd42a]" />
          </span>
          <Users className="h-3.5 w-3.5 text-[#c4b5fd]" />
          <span className="font-mono-num text-xs font-extrabold tracking-wider text-white">
            {roomState.roomCode}
          </span>
        </div>

        {/* Guessed Counter */}
        <div className="flex items-center gap-1.5 text-xs">
          <span
            className={`font-mono-num font-extrabold ${
              allGuessed ? 'text-[#6cd42a]' : 'text-[#feca57]'
            }`}
          >
            {guessedCount}/{totalCount}
          </span>
          <span className="hidden text-[11px] font-semibold text-slate-300 sm:inline">
            chutaram
          </span>
        </div>

        {/* Player Avatars with Live Status */}
        <div className="flex items-center gap-1.5 pl-0.5">
          {roomState.players.map((player) => {
            const isSelf = player.id === currentPlayerId;
            const statusText = !player.connected
              ? 'Desconectado'
              : player.currentRoundGuessed
                ? 'Já chutou'
                : 'Pensando...';

            return (
              <div
                key={player.id}
                title={`${player.name}${isSelf ? ' (Você)' : ''} — ${statusText}`}
                className={`relative flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-black text-white shadow transition ${
                  !player.connected
                    ? 'border-slate-600 opacity-45 grayscale'
                    : player.currentRoundGuessed
                      ? 'border-[#6cd42a] shadow-[0_0_10px_rgba(108,212,42,0.45)]'
                      : isSelf
                        ? 'border-white'
                        : 'border-white/50'
                }`}
                style={{ backgroundColor: player.color }}
              >
                <span>{getPlayerInitials(player.name)}</span>

                {/* Status micro-badge */}
                {!player.connected ? (
                  <span className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#0d0c1d] bg-slate-700 text-slate-200">
                    <WifiOff className="h-2 w-2" />
                  </span>
                ) : player.currentRoundGuessed ? (
                  <span className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#0d0c1d] bg-[#56b949] text-white">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                ) : (
                  <span className="absolute -right-1 -bottom-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-[#0d0c1d] bg-[#16142c] px-0.5 text-[8px] font-black leading-none text-[#feca57]">
                    ...
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Host Optional Force-End Button */}
        {isHost && onForceEndRound && !allGuessed && (
          <button
            type="button"
            onClick={onForceEndRound}
            title="Encerrar esta rodada agora para todos os jogadores"
            className="ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:border-amber-400/70 hover:bg-amber-500/25 hover:text-white"
          >
            <FastForward className="h-3 w-3" />
            <span>Encerrar rodada</span>
          </button>
        )}
      </div>

      {/* Subtle waiting pill after current player submits their guess */}
      {selfHasGuessed && !allGuessed && (
        <div className="animate-fade-in hud-glass pointer-events-auto flex items-center gap-2 rounded-xl border border-[#6cd42a]/35 px-3 py-1.5 text-[11px] font-semibold text-[#9bf06b]">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>Palpite enviado! Aguardando os outros jogadores...</span>
        </div>
      )}
    </div>
  );
};

export default MultiplayerOverlay;
