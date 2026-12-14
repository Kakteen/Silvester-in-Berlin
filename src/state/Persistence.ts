import { detectBrowserLanguage } from '../i18n/translations';
import { SKINS, type Language, type SkinId, type UserPreferences } from '../types/game';

const STORAGE_KEY = 'strata_hop_save_v1';

function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getDefaultPreferences(): UserPreferences {
  return {
    muted: false,
    reducedMotion: getSystemReducedMotion(),
    language: detectBrowserLanguage(),
    highScore: 0,
    totalCoins: 0,
    unlockedSkins: ['kip', 'kleinkuenstler'],
    selectedSkin: 'kip',
  };
}

export function loadPreferences(): UserPreferences {
  const defaults = getDefaultPreferences();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const validSkinIds = new Set(SKINS.map((s) => s.id));

    const unlocked = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins
          .map((id) => ((id as string) === 'pip' ? 'kip' : id))
          .filter((id): id is SkinId => validSkinIds.has(id))
      : [...defaults.unlockedSkins];
    if (!unlocked.includes('kip')) unlocked.unshift('kip');
    if (!unlocked.includes('kleinkuenstler')) unlocked.push('kleinkuenstler');

    const rawSelected =
      (parsed.selectedSkin as string | undefined) === 'pip'
        ? 'kip'
        : parsed.selectedSkin;
    const selected =
      rawSelected && validSkinIds.has(rawSelected) && unlocked.includes(rawSelected)
        ? rawSelected
        : 'kip';

    const language: Language =
      parsed.language === 'de' || parsed.language === 'en'
        ? parsed.language
        : defaults.language;

    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : defaults.muted,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : defaults.reducedMotion,
      language,
      highScore:
        typeof parsed.highScore === 'number' && parsed.highScore >= 0
          ? Math.floor(parsed.highScore)
          : 0,
      totalCoins:
        typeof parsed.totalCoins === 'number' && parsed.totalCoins >= 0
          ? Math.floor(parsed.totalCoins)
          : 0,
      unlockedSkins: unlocked,
      selectedSkin: selected,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}
