import React from 'react';
import {
  Accessibility,
  Check,
  Coins,
  Globe,
  Lock,
  Play,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { SKINS, type Language, type SkinId } from '../types/game';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface StartMenuProps {
  t: Translations;
  language: Language;
  highScore: number;
  totalCoins: number;
  selectedSkin: SkinId;
  unlockedSkins: SkinId[];
  muted: boolean;
  reducedMotion: boolean;
  onPlay: () => void;
  onSelectOrUnlockSkin: (skinId: SkinId) => void;
  onToggleMute: () => void;
  onToggleReducedMotion: () => void;
  onToggleLanguage: () => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  t,
  language,
  highScore,
  totalCoins,
  selectedSkin,
  unlockedSkins,
  muted,
  reducedMotion,
  onPlay,
  onSelectOrUnlockSkin,
  onToggleMute,
  onToggleReducedMotion,
  onToggleLanguage,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-950/55 p-3 sm:p-6">
      <div className="w-full max-w-lg max-h-[94dvh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/92 p-5 text-slate-50 shadow-2xl sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BrandLogo className="h-12 w-12 shrink-0" />
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {t.title}
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">{t.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Language"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-100 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
          >
            <Globe className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>{language.toUpperCase()}</span>
          </button>
        </div>

        <div className="mt-5 flex items-center justify-between border-y border-white/10 py-3 text-sm">
          <div className="flex items-center gap-2 text-slate-200">
            <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span className="text-slate-400">{t.best}:</span>
            <span className="font-mono-num text-base font-bold text-white">
              {highScore}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-200">
            <Coins className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span className="text-slate-400">{t.coins}:</span>
            <span className="font-mono-num text-base font-bold text-amber-300">
              {totalCoins}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlay}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-amber-400 px-6 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition-colors hover:bg-amber-300 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Play className="h-5 w-5 fill-slate-950" aria-hidden="true" />
          <span>{t.play}</span>
        </button>

        <div className="mt-5">
          <div className="mb-2.5 text-xs font-semibold tracking-wide text-slate-300">
            {t.characters}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SKINS.map((skin) => {
              const isUnlocked = unlockedSkins.includes(skin.id);
              const isSelected = selectedSkin === skin.id;
              const canAfford = totalCoins >= skin.cost;
              const skinCopy = t.skins[skin.id];

              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onSelectOrUnlockSkin(skin.id)}
                  disabled={!isUnlocked && !canAfford}
                  className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isSelected
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : isUnlocked
                        ? 'border-white/15 bg-slate-900/90 text-slate-100 hover:bg-slate-800'
                        : canAfford
                          ? 'border-amber-400/40 bg-slate-900/90 text-slate-100 hover:bg-slate-800'
                          : 'cursor-not-allowed border-white/10 bg-slate-900/50 text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-4 w-4 shrink-0 rounded-md border border-white/30"
                      style={{ backgroundColor: skin.previewHex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold leading-tight">
                        {skinCopy.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        {skinCopy.tagline}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-xs font-semibold">
                    {isSelected ? (
                      <Check
                        className="h-4 w-4 text-amber-300"
                        aria-label={t.selected}
                      />
                    ) : isUnlocked ? (
                      <span className="text-slate-300">{t.unlocked}</span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 font-mono-num ${
                          canAfford ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        {skin.cost}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap shrink-0"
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
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap shrink-0 ${
                reducedMotion
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                  : 'border-white/15 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Accessibility className="h-4 w-4" aria-hidden="true" />
              <span>{reducedMotion ? t.reducedMotionOn : t.reducedMotionOff}</span>
            </button>
          </div>

          <PWAInstallButton t={t} />
        </div>

        <p className="mt-3 text-center text-xs text-slate-400">
          {t.controlsDesktop} · {t.controlsMobile}
        </p>
      </div>
    </div>
  );
};
