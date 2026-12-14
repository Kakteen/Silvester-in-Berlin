import React from 'react';
import { Accessibility, Home, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { Translations } from '../i18n/translations';

interface PauseModalProps {
  t: Translations;
  muted: boolean;
  reducedMotion: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onToggleMute: () => void;
  onToggleReducedMotion: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  t,
  muted,
  reducedMotion,
  onResume,
  onRestart,
  onMainMenu,
  onToggleMute,
  onToggleReducedMotion,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-6 text-slate-50 shadow-2xl">
        <h2
          id="pause-title"
          className="font-display text-2xl font-extrabold text-white"
        >
          {t.pausedTitle}
        </h2>
        <p className="mt-1 text-xs text-slate-400">{t.pausedHint}</p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-base font-extrabold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Play className="h-4 w-4 fill-slate-950" aria-hidden="true" />
            <span>{t.resume}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.restart}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
              )}
              <span>{muted ? t.soundOff : t.soundOn}</span>
            </button>

            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Accessibility className="h-4 w-4" aria-hidden="true" />
              <span>{reducedMotion ? 'Motion: Off' : 'Motion: On'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-4 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{t.menu}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
