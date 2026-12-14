import type { GameOverReason, Language, SkinId } from '../types/game';

export interface Translations {
  title: string;
  subtitle: string;
  play: string;
  resume: string;
  restart: string;
  menu: string;
  pause: string;
  pausedTitle: string;
  pausedHint: string;
  score: string;
  best: string;
  coins: string;
  newBest: string;
  gameOver: string;
  share: string;
  shareCopied: string;
  shareText: (score: number) => string;
  controlsDesktop: string;
  controlsMobile: string;
  soundOn: string;
  soundOff: string;
  reducedMotion: string;
  reducedMotionOn: string;
  reducedMotionOff: string;
  characters: string;
  unlocked: string;
  selected: string;
  unlockFor: (cost: number) => string;
  notEnoughCoins: string;
  installApp: string;
  installIOS: string;
  iosTitle: string;
  iosStep1: string;
  iosStep2: string;
  close: string;
  offlineNotice: string;
  dangerHawk: string;
  webglErrorTitle: string;
  webglErrorBody: string;
  reasons: Record<GameOverReason, string>;
  skins: Record<SkinId, { name: string; tagline: string }>;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  de: {
    title: 'STRATA HOP',
    subtitle: 'Berlin-Kiez · Spätis · Straßenbahn & Kanal',
    play: 'Spielen',
    resume: 'Weiterspielen',
    restart: 'Nochmal',
    menu: 'Hauptmenü',
    pause: 'Pause',
    pausedTitle: 'Pausiert',
    pausedHint: 'Drücke Leertaste, P oder Tippe auf Weiterspielen',
    score: 'Punkte',
    best: 'Rekord',
    coins: 'Münzen',
    newBest: 'Neuer Rekord!',
    gameOver: 'Lauf beendet',
    share: 'Ergebnis teilen',
    shareCopied: 'Link & Score kopiert',
    shareText: (score: number) =>
      `Ich habe ${score} Reihen in Strata Hop erreicht! Kannst du das schlagen?`,
    controlsDesktop: 'WASD / Pfeiltasten zum Springen · P Pause',
    controlsMobile: 'Tippen = Vorwärts · Wischen = Richtung',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    reducedMotion: 'Reduzierte Bewegung',
    reducedMotionOn: 'Reduzierte Bewegung: Ein',
    reducedMotionOff: 'Reduzierte Bewegung: Aus',
    characters: 'Charaktere',
    unlocked: 'Bereit',
    selected: 'Ausgewählt',
    unlockFor: (cost: number) => `Freischalten (${cost})`,
    notEnoughCoins: 'Zu wenig Münzen',
    installApp: 'App installieren',
    installIOS: 'Auf iOS installieren',
    iosTitle: 'Auf Home-Bildschirm hinzufügen',
    iosStep1: '1. Tippe unten auf das Teilen-Symbol in Safari.',
    iosStep2: '2. Wähle „Zum Home-Bildschirm“.',
    close: 'Schließen',
    offlineNotice: 'Offline-Modus aktiv — lokal spielbar',
    dangerHawk: 'Achtung: Falke im Anflug! Schnell weiter!',
    webglErrorTitle: '3D-Grafik konnte nicht initialisiert werden',
    webglErrorBody:
      'Bitte aktiviere Hardware-Beschleunigung / WebGL in deinem Browser.',
    reasons: {
      collision: 'Kollision auf Straße oder Straßenbahn-Gleis',
      drowned: 'Ins tiefe Wasser geplumpst',
      offscreen: 'Aus dem Sichtfeld getrieben',
      pursuer: 'Zu lange gezögert — der Kiez-Falke hat dich erwischt',
    },
    skins: {
      kip: { name: 'Boxendes Känguru', tagline: 'Boxhandschuhe & roter Schal' },
      kleinkuenstler: {
        name: 'Kleinkünstler',
        tagline: 'Beanie, Brille, Mikro & Beutel',
      },
    },
  },
  en: {
    title: 'STRATA HOP',
    subtitle: 'Berlin Kiez · Corner Shops · Trams & Canal',
    play: 'Play',
    resume: 'Resume',
    restart: 'Play Again',
    menu: 'Main Menu',
    pause: 'Pause',
    pausedTitle: 'Paused',
    pausedHint: 'Press Space, P, or click Resume',
    score: 'Score',
    best: 'Best',
    coins: 'Coins',
    newBest: 'New High Score!',
    gameOver: 'Run Ended',
    share: 'Share Score',
    shareCopied: 'Score copied',
    shareText: (score: number) =>
      `I reached row ${score} in Strata Hop! Can you beat my run?`,
    controlsDesktop: 'WASD / Arrows to hop · P to pause',
    controlsMobile: 'Tap = Forward · Swipe = Direction',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    reducedMotion: 'Reduced Motion',
    reducedMotionOn: 'Reduced Motion: On',
    reducedMotionOff: 'Reduced Motion: Off',
    characters: 'Characters',
    unlocked: 'Ready',
    selected: 'Selected',
    unlockFor: (cost: number) => `Unlock (${cost})`,
    notEnoughCoins: 'Need more coins',
    installApp: 'Install App',
    installIOS: 'Install on iOS',
    iosTitle: 'Add to Home Screen',
    iosStep1: '1. Tap the Share button in Safari.',
    iosStep2: '2. Scroll down and tap "Add to Home Screen".',
    close: 'Close',
    offlineNotice: 'Offline mode — playing from local cache',
    dangerHawk: 'Warning: Kiez Hawk closing in! Keep moving!',
    webglErrorTitle: 'Unable to start 3D graphics',
    webglErrorBody: 'Please make sure WebGL is enabled in your browser settings.',
    reasons: {
      collision: 'Hit by oncoming traffic or tram',
      drowned: 'Splashed into the canal current',
      offscreen: 'Carried beyond the map edge',
      pursuer: 'Waited too long — caught by the Kiez Hawk',
    },
    skins: {
      kip: { name: 'Boxing Kangaroo', tagline: 'Boxing gloves & red scarf' },
      kleinkuenstler: {
        name: 'Indie Performer',
        tagline: 'Beanie, glasses, mic & tote',
      },
    },
  },
};

export function detectBrowserLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const lang = (navigator.language || 'en').toLowerCase();
  return lang.startsWith('de') ? 'de' : 'en';
}
