import React from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { PralineIcon } from './BrandLogo';

interface GameHUDProps {
  t: Translations;
  score: number;
  highScore: number;
  coins: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  t,
  score,
  highScore,
  coins,
  muted,
  onToggleMute,
  onPause,
}) => {
  const bestValue = Math.max(score, highScore);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      <div className="flex items-start justify-between gap-2.5">
        {/* Top-left Score Counter + Schnapspralinen Counter side by side in Berlin-Kiez voxel map style */}
        <div className="pointer-events-auto flex items-stretch gap-2.5">
          {/* Score Counter */}
          <div className="flex items-center gap-2.5 rounded-lg border-[3px] border-[#1a1715] bg-[#fdf3dd] px-3 py-1.5 text-[#1a1715] shadow-[0_4px_0_#1a1715]">
            <div
              className="flex h-8 w-3 shrink-0 rounded-sm border-2 border-[#1a1715] bg-[#76b958]"
              aria-hidden="true"
            />
            <div>
              <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#574b3e]">
                <span>{t.score}</span>
                <span className="text-[#8a755f]">·</span>
                <span className="font-mono-num text-[#7c5319]">
                  {t.best}: {bestValue}
                </span>
              </div>
              <div className="font-mono-num text-2xl font-extrabold leading-none text-[#1a1715] sm:text-3xl">
                {score}
              </div>
            </div>
          </div>

          {/* Schnapspralinen Counter */}
          <div className="flex items-center gap-2 rounded-lg border-[3px] border-[#1a1715] bg-[#fdf3dd] px-3 py-1.5 text-[#1a1715] shadow-[0_4px_0_#1a1715]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 border-[#1a1715] bg-[#fae8c8]">
              <PralineIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#574b3e]">
                {t.coins}
              </div>
              <div className="font-mono-num text-2xl font-extrabold leading-none text-[#1a1715] sm:text-3xl">
                {coins}
              </div>
            </div>
          </div>
        </div>

        {/* Top-right voxel map-style controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            title={muted ? t.soundOff : t.soundOn}
            className="flex h-11 w-11 items-center justify-center rounded-lg border-[3px] border-[#1a1715] bg-[#fdf3dd] text-[#1a1715] shadow-[0_4px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[2px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c945]"
          >
            {muted ? (
              <VolumeX className="h-5 w-5 text-[#7a6b5d]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5 text-[#3e8e41]" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={t.pause}
            title={t.pause}
            className="flex h-11 w-11 items-center justify-center rounded-lg border-[3px] border-[#1a1715] bg-[#fdf3dd] text-[#1a1715] shadow-[0_4px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[2px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c945]"
          >
            <Pause className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
