import React, { useState } from 'react';
import { Check, Home, RotateCcw, Share2, Trophy } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { GameOverReason } from '../types/game';
import { PralineIcon } from './BrandLogo';

interface GameOverModalProps {
  t: Translations;
  score: number;
  highScore: number;
  runCoins: number;
  totalCoins: number;
  isNewBest: boolean;
  reason: GameOverReason | null;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  t,
  score,
  highScore,
  runCoins,
  totalCoins,
  isNewBest,
  reason,
  onRestart,
  onMainMenu,
}) => {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const text = t.shareText(score);
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: t.title,
          text,
          url,
        });
        return;
      } catch {
        // User cancelled or share unavailable; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#231b14]/55 p-4 backdrop-blur-[1.5px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-xl border-[3px] border-[#1a1715] bg-[#fdf3dd] text-[#1a1715] shadow-[0_8px_0_#1a1715]">
        <div
          className="flex h-3 w-full border-b-[3px] border-[#1a1715]"
          aria-hidden="true"
        >
          <div className="flex-1 bg-[#dc2626]" />
          <div className="flex-1 bg-[#d99b43]" />
          <div className="flex-1 bg-[#4b505d]" />
          <div className="flex-1 bg-[#76b958]" />
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="gameover-title"
              className="font-display text-2xl font-extrabold text-[#1a1715]"
            >
              {t.gameOver}
            </h2>
            {isNewBest && (
              <span className="inline-flex items-center gap-1 rounded-md border-2 border-[#1a1715] bg-[#f6c945] px-2.5 py-1 text-xs font-extrabold text-[#1a1715]">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                {t.newBest}
              </span>
            )}
          </div>

          {reason && (
            <p className="mt-1.5 text-sm font-bold text-[#b91c1c]">
              {t.reasons[reason]}
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-2 py-2.5">
              <div className="text-[11px] font-bold uppercase text-[#574b3e]">
                {t.score}
              </div>
              <div className="font-mono-num mt-0.5 text-2xl font-extrabold text-[#1a1715]">
                {score}
              </div>
            </div>
            <div className="rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-2 py-2.5">
              <div className="text-[11px] font-bold uppercase text-[#574b3e]">
                {t.best}
              </div>
              <div className="font-mono-num mt-0.5 text-2xl font-extrabold text-[#b45309]">
                {highScore}
              </div>
            </div>
            <div className="rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-2 py-2.5">
              <div className="truncate text-[10px] font-bold uppercase text-[#574b3e]">
                {t.coins}
              </div>
              <div className="font-mono-num mt-0.5 flex items-center justify-center gap-1 text-xl font-extrabold text-[#1a1715]">
                <PralineIcon className="h-4 w-4 shrink-0" />
                <span>+{runCoins}</span>
              </div>
              <div className="font-mono-num text-[11px] font-bold text-[#574b3e]">
                {totalCoins}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border-[3px] border-[#1a1715] bg-[#76b958] px-4 py-2.5 font-display text-base font-extrabold text-[#1a1715] shadow-[0_4px_0_#1a1715] transition-transform hover:bg-[#69aa4d] active:translate-y-[2px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c945]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.restart}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-4 py-2.5 text-sm font-bold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#3e8e41]" aria-hidden="true" />
                  <span>{t.shareCopied}</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.share}</span>
                </>
              )}
            </button>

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
