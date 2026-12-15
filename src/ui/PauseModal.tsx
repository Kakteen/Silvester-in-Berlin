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
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#231b14]/55 p-4 backdrop-blur-[1.5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-xl border-[3px] border-[#1a1715] bg-[#fdf3dd] text-[#1a1715] shadow-[0_8px_0_#1a1715]">
        <div
          className="flex h-3 w-full border-b-[3px] border-[#1a1715]"
          aria-hidden="true"
        >
          <div className="flex-1 bg-[#76b958]" />
          <div className="flex-1 bg-[#4b505d]" />
          <div className="w-8 bg-[#dc2626]" />
          <div className="flex-1 bg-[#3ea4dc]" />
        </div>

        <div className="p-6">
          <h2
            id="pause-title"
            className="font-display text-2xl font-extrabold text-[#1a1715]"
          >
            {t.pausedTitle}
          </h2>
          <p className="mt-1 text-xs font-semibold text-[#574b3e]">{t.pausedHint}</p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[3px] border-[#1a1715] bg-[#76b958] px-4 py-2.5 font-display text-base font-extrabold text-[#1a1715] shadow-[0_4px_0_#1a1715] transition-transform hover:bg-[#69aa4d] active:translate-y-[2px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c945]"
            >
              <Play className="h-4 w-4 fill-[#1a1715]" aria-hidden="true" />
              <span>{t.resume}</span>
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-4 py-2.5 text-sm font-bold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.restart}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-3 py-2 text-xs font-bold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-[#7a6b5d]" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#3e8e41]" aria-hidden="true" />
                )}
                <span>{muted ? t.soundOff : t.soundOn}</span>
              </button>

              <button
                type="button"
                onClick={onToggleReducedMotion}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-[2.5px] border-[#1a1715] px-3 py-2 text-xs font-bold shadow-[0_3px_0_#1a1715] transition-transform active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc] ${
                  reducedMotion
                    ? 'bg-[#f6c945] text-[#1a1715]'
                    : 'bg-[#fae8c8] text-[#1a1715] hover:bg-[#f2d9ad]'
                }`}
              >
                <Accessibility className="h-4 w-4" aria-hidden="true" />
                <span>{reducedMotion ? 'Motion: Off' : 'Motion: On'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-[2.5px] border-[#1a1715] bg-[#f2d9ad] px-4 py-2 text-sm font-bold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#e7ca98] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{t.menu}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
