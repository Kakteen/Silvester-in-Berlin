import React from 'react';
import { AlertTriangle, Coins, Pause, Volume2, VolumeX } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface GameHUDProps {
  t: Translations;
  score: number;
  highScore: number;
  coins: number;
  muted: boolean;
  pursuerWarning: number;
  onToggleMute: () => void;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  t,
  score,
  highScore,
  coins,
  muted,
  pursuerWarning,
  onToggleMute,
  onPause,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-4 rounded-xl border border-white/15 bg-slate-950/85 px-4 py-2 text-slate-50 shadow-lg">
          <div>
            <div className="text-[11px] font-medium text-slate-400">{t.score}</div>
            <div className="font-mono-num text-2xl font-bold leading-none text-white sm:text-3xl">
              {score}
            </div>
          </div>
          <div className="h-8 w-px bg-white/15" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-medium text-slate-400">{t.best}</div>
            <div className="font-mono-num text-base font-bold leading-tight text-amber-300 sm:text-lg">
              {Math.max(score, highScore)}
            </div>
          </div>
          <div className="h-8 w-px bg-white/15" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span className="font-mono-num text-base font-bold text-amber-200 sm:text-lg">
              {coins}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            title={muted ? t.soundOff : t.soundOn}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-slate-100 shadow-lg transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {muted ? (
              <VolumeX className="h-5 w-5 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-5 w-5 text-amber-300" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label={t.pause}
            title={t.pause}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/85 text-slate-100 shadow-lg transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Pause className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {pursuerWarning > 0.1 && (
        <div className="mx-auto mb-3 flex items-center gap-2 rounded-xl border border-rose-400/50 bg-rose-950/90 px-4 py-2 text-xs font-semibold text-rose-100 shadow-lg sm:text-sm">
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <span>{t.dangerHawk}</span>
        </div>
      )}
    </div>
  );
};
