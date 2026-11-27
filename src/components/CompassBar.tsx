import React from 'react';
import { Lock } from 'lucide-react';

export interface CompassBarProps {
  /** Camera yaw/heading in degrees (0-359, where 0 = North, 90 = East, 180 = South, 270 = West) */
  heading: number;
  /** True in NMPZ mode when camera rotation is locked */
  locked?: boolean;
  /** Optional extra CSS classes for container positioning */
  className?: string;
}

const PIXELS_PER_DEGREE = 2.6;
const TICK_STEP = 15;
// Render from -180° to 540° so any normalized heading in [0, 360) has >= 180° of tape on both sides
const START_DEG = -180;
const END_DEG = 540;

const CARDINAL_LABELS: Record<number, string> = {
  0: 'N',
  45: 'NE',
  90: 'L',
  135: 'SE',
  180: 'S',
  225: 'SO',
  270: 'O',
  315: 'NO',
};

interface CompassTick {
  rawDeg: number;
  normalizedDeg: number;
  label?: string;
  isNorth: boolean;
  isCardinal: boolean;
  isIntercardinal: boolean;
}

const COMPASS_TICKS: CompassTick[] = (() => {
  const ticks: CompassTick[] = [];
  for (let rawDeg = START_DEG; rawDeg <= END_DEG; rawDeg += TICK_STEP) {
    const normalizedDeg = ((rawDeg % 360) + 360) % 360;
    const label = CARDINAL_LABELS[normalizedDeg];
    ticks.push({
      rawDeg,
      normalizedDeg,
      label,
      isNorth: normalizedDeg === 0,
      isCardinal: normalizedDeg % 90 === 0,
      isIntercardinal: normalizedDeg % 90 !== 0 && normalizedDeg % 45 === 0,
    });
  }
  return ticks;
})();

function getCardinalAbbrev(deg: number): string {
  const sectors = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return sectors[idx];
}

export const CompassBar: React.FC<CompassBarProps> = ({
  heading,
  locked = false,
  className = '',
}) => {
  const normalizedHeading = ((heading % 360) + 360) % 360;
  const displayDeg = Math.round(normalizedHeading) % 360;
  const cardinal = getCardinalAbbrev(normalizedHeading);
  const trackOffsetX = -normalizedHeading * PIXELS_PER_DEGREE;

  return (
    <div
      className={`fixed top-3.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none select-none ${className}`}
      aria-label={`Bússola apontando para ${cardinal}, ${displayDeg} graus`}
    >
      {/* Main translucent dark-glass compass housing */}
      <div
        className="group relative pointer-events-auto hud-glass rounded-full px-3 h-11 w-[264px] sm:w-[320px] flex items-center justify-center overflow-hidden"
        title={`${cardinal} • ${String(displayDeg).padStart(3, '0')}°${locked ? ' (Travada — NMPZ)' : ''}`}
      >
        {/* Subtle top highlight line */}
        <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        {/* Fixed center pointer triangle + vertical hairline */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
          <div
            className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#feca57] drop-shadow-[0_0_6px_rgba(254,202,87,0.85)]"
            aria-hidden="true"
          />
          <div className="w-px h-7 bg-gradient-to-b from-[#feca57]/75 via-[#feca57]/20 to-transparent" />
        </div>

        {/* Continuous horizontal sliding tape with soft edge fade */}
        <div
          className="relative w-full h-full overflow-hidden"
          style={{
            maskImage:
              'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
          }}
        >
          <div
            className="absolute top-0 left-1/2 h-full will-change-transform"
            style={{
              transform: `translate3d(${trackOffsetX}px, 0, 0)`,
            }}
          >
            {COMPASS_TICKS.map((tick) => {
              const x = tick.rawDeg * PIXELS_PER_DEGREE;
              return (
                <div
                  key={tick.rawDeg}
                  className="absolute top-0 bottom-0 flex flex-col items-center justify-end pb-1.5 -translate-x-1/2"
                  style={{ left: `${x}px` }}
                >
                  {tick.label ? (
                    <span
                      className={`font-display leading-none tracking-wider mb-1 ${
                        tick.isNorth
                          ? 'text-[13px] font-black text-[#ff5252] drop-shadow-[0_0_8px_rgba(255,82,82,0.75)]'
                          : tick.isCardinal
                            ? 'text-[12px] font-extrabold text-white'
                            : 'text-[10px] font-bold text-white/60'
                      }`}
                    >
                      {tick.label}
                    </span>
                  ) : (
                    <span className="h-[13px] mb-1" aria-hidden="true" />
                  )}

                  {/* Tick mark */}
                  <span
                    className={`block rounded-full ${
                      tick.isNorth
                        ? 'w-[2.5px] h-2.5 bg-gradient-to-b from-[#ff5252] to-[#feca57] shadow-[0_0_6px_rgba(255,82,82,0.8)]'
                        : tick.isCardinal
                          ? 'w-[2px] h-2 bg-white/85'
                          : tick.isIntercardinal
                            ? 'w-[1.5px] h-1.5 bg-white/50'
                            : 'w-px h-1 bg-white/25'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Locked badge when in NMPZ */}
        {locked && (
          <div
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-5 h-5 rounded-full bg-[#ff5252]/20 border border-[#ff5252]/40 text-[#ff8a8a]"
            aria-label="Bússola travada"
          >
            <Lock className="w-3 h-3" />
          </div>
        )}
      </div>

      {/* Subtle numeric readout pill on hover or subtle indicator underneath */}
      <div className="mt-1 px-2 py-0.5 rounded-full bg-[#0d0c1d]/75 border border-white/10 backdrop-blur-md text-[10px] font-mono-num font-semibold text-white/75 tracking-wider shadow-md flex items-center gap-1.5">
        <span className={cardinal === 'N' ? 'text-[#ff5252] font-bold' : 'text-[#feca57] font-bold'}>
          {cardinal}
        </span>
        <span className="text-white/30">•</span>
        <span>{String(displayDeg).padStart(3, '0')}°</span>
      </div>
    </div>
  );
};

export default CompassBar;
