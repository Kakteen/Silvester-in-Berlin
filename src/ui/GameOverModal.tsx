import React, { useState } from 'react';
import { Check, Coins, Home, RotateCcw, Share2, Trophy } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { GameOverReason } from '../types/game';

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
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-6 text-slate-50 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="gameover-title"
            className="font-display text-2xl font-extrabold text-white"
          >
            {t.gameOver}
          </h2>
          {isNewBest && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 px-2.5 py-1 text-xs font-bold text-amber-300">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              {t.newBest}
            </span>
          )}
        </div>

        {reason && <p className="mt-1.5 text-sm text-slate-300">{t.reasons[reason]}</p>}

        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-white/10 py-4 text-center">
          <div>
            <div className="text-xs text-slate-400">{t.score}</div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-white">
              {score}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">{t.best}</div>
            <div className="font-mono-num mt-0.5 text-2xl font-bold text-amber-300">
              {highScore}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">{t.coins}</div>
            <div className="font-mono-num mt-0.5 flex items-center justify-center gap-1 text-2xl font-bold text-amber-200">
              <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>+{runCoins}</span>
            </div>
            <div className="font-mono-num text-[11px] text-slate-400">{totalCoins}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-base font-extrabold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.restart}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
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
