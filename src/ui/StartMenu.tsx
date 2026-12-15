import React from 'react';
import {
  Accessibility,
  Check,
  Globe,
  Lock,
  Play,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { SKINS, type Language, type SkinId } from '../types/game';
import { BrandLogo, PralineIcon, VoxelCharacterBadge } from './BrandLogo';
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
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#231b14]/45 p-3 backdrop-blur-[1.5px] sm:p-6">
      <div className="w-full max-w-lg max-h-[94dvh] overflow-y-auto rounded-xl border-[3px] border-[#1a1715] bg-[#fdf3dd] text-[#1a1715] shadow-[0_8px_0_#1a1715]">
        {/* Decorative Berlin-Kiez Voxel Map Strip across top of menu */}
        <div
          className="flex h-3.5 w-full border-b-[3px] border-[#1a1715]"
          aria-hidden="true"
        >
          <div className="flex-1 bg-[#76b958]" />
          <div className="w-3 bg-[#3e8e41]" />
          <div className="relative flex-1 bg-[#4b505d]">
            <div className="absolute inset-x-2 top-1/2 h-[2px] -translate-y-1/2 bg-[#f6c945]" />
          </div>
          <div className="w-8 bg-[#d99b43]" />
          <div className="w-6 bg-[#dc2626]" />
          <div className="flex-1 bg-[#3ea4dc]" />
          <div className="flex-1 bg-[#76b958]" />
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <BrandLogo className="h-13 w-13 shrink-0" />
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1a1715] sm:text-3xl">
                  {t.title}
                </h1>
                <p className="text-xs font-semibold text-[#574b3e] sm:text-sm">
                  {t.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label="Language"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-3 py-2 text-xs font-extrabold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[2px] active:shadow-[0_1px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
            >
              <Globe className="h-4 w-4 text-[#278283]" aria-hidden="true" />
              <span>{language.toUpperCase()}</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="flex items-center justify-between rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#574b3e]">
                <Trophy className="h-4 w-4 text-[#d97706]" aria-hidden="true" />
                <span>{t.best}</span>
              </div>
              <span className="font-mono-num text-lg font-extrabold text-[#1a1715]">
                {highScore}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#574b3e]">
                <PralineIcon className="h-5 w-5" />
                <span>{t.coins}</span>
              </div>
              <span className="font-mono-num text-lg font-extrabold text-[#1a1715]">
                {totalCoins}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPlay}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-lg border-[3px] border-[#1a1715] bg-[#76b958] px-6 py-3 font-display text-lg font-extrabold text-[#1a1715] shadow-[0_5px_0_#1a1715] transition-transform hover:bg-[#69aa4d] active:translate-y-[2px] active:shadow-[0_3px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c945]"
          >
            <Play className="h-5 w-5 fill-[#1a1715]" aria-hidden="true" />
            <span>{t.play}</span>
          </button>

          <div className="mt-5">
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#574b3e]">
              {t.characters}
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                    className={`flex min-h-14 items-center justify-between gap-2.5 rounded-lg border-[2.5px] border-[#1a1715] px-3 py-2 text-left transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc] ${
                      isSelected
                        ? 'bg-[#f6c945] text-[#1a1715] shadow-[0_3px_0_#1a1715]'
                        : isUnlocked
                          ? 'bg-[#fae8c8] text-[#1a1715] shadow-[0_3px_0_#1a1715] hover:bg-[#f2d9ad] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715]'
                          : canAfford
                            ? 'bg-[#fae8c8] text-[#1a1715] shadow-[0_3px_0_#1a1715] hover:bg-[#f2d9ad]'
                            : 'cursor-not-allowed bg-[#ead7b7] text-[#7a6b5d] opacity-70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <VoxelCharacterBadge
                        skinId={skin.id}
                        className="h-10 w-10 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-extrabold leading-tight text-[#1a1715]">
                          {skinCopy.name}
                        </div>
                        <div className="truncate text-[11px] font-semibold text-[#574b3e]">
                          {skinCopy.tagline}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-xs font-extrabold">
                      {isSelected ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border-2 border-[#1a1715] bg-[#76b958]">
                          <Check
                            className="h-4 w-4 text-[#1a1715]"
                            aria-label={t.selected}
                          />
                        </span>
                      ) : isUnlocked ? (
                        <span className="text-[#574b3e]">{t.unlocked}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono-num text-[#1a1715]">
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

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-[2.5px] border-[#1a1715]/20 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border-[2.5px] border-[#1a1715] bg-[#fae8c8] px-3 py-2 text-xs font-bold text-[#1a1715] shadow-[0_3px_0_#1a1715] transition-transform hover:bg-[#f2d9ad] active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc]"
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
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border-[2.5px] border-[#1a1715] px-3 py-2 text-xs font-bold shadow-[0_3px_0_#1a1715] transition-transform active:translate-y-[1px] active:shadow-[0_2px_0_#1a1715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea4dc] ${
                  reducedMotion
                    ? 'bg-[#f6c945] text-[#1a1715]'
                    : 'bg-[#fae8c8] text-[#1a1715] hover:bg-[#f2d9ad]'
                }`}
              >
                <Accessibility className="h-4 w-4" aria-hidden="true" />
                <span>{reducedMotion ? t.reducedMotionOn : t.reducedMotionOff}</span>
              </button>
            </div>

            <PWAInstallButton t={t} />
          </div>

          <p className="mt-3 text-center text-xs font-semibold text-[#574b3e]">
            {t.controlsDesktop} · {t.controlsMobile}
          </p>
        </div>
      </div>
    </div>
  );
};
