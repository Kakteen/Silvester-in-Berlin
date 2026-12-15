import { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AudioEngine } from './engine/AudioEngine';
import { GameSimulation } from './engine/GameSimulation';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { TRANSLATIONS } from './i18n/translations';
import { InputManager } from './input/InputManager';
import { ThreeRenderer } from './render/ThreeRenderer';
import { loadPreferences, savePreferences } from './state/Persistence';
import {
  FIXED_DT,
  SKINS,
  type GamePhase,
  type GameSnapshot,
  type SkinId,
  type UserPreferences,
} from './types/game';
import { GameHUD } from './ui/GameHUD';
import { GameOverModal } from './ui/GameOverModal';
import { PauseModal } from './ui/PauseModal';
import { StartMenu } from './ui/StartMenu';

export default function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => ({
    phase: 'menu',
    score: 0,
    highScore: prefs.highScore,
    runCoins: 0,
    totalCoins: prefs.totalCoins,
    isNewBest: false,
    gameOverReason: null,
    selectedSkin: prefs.selectedSkin,
    unlockedSkins: prefs.unlockedSkins,
  }));
  const [webglError, setWebglError] = useState(false);

  const isOnline = useOnlineStatus();
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const rendererRef = useRef<ThreeRenderer | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const gameOverTimerRef = useRef<number | null>(null);
  const prefsRef = useRef<UserPreferences>(prefs);
  prefsRef.current = prefs;

  const t = TRANSLATIONS[prefs.language];

  const syncSnapshotFromSim = useCallback(
    (phaseOverride?: GamePhase, isNewBest = false) => {
      const sim = simRef.current;
      const p = prefsRef.current;
      if (!sim) return;
      setSnapshot({
        phase: phaseOverride ?? sim.phase,
        score: sim.score,
        highScore: p.highScore,
        runCoins: sim.runCoins,
        totalCoins: p.totalCoins,
        isNewBest,
        gameOverReason: sim.gameOverReason,
        selectedSkin: p.selectedSkin,
        unlockedSkins: p.unlockedSkins,
      });
    },
    [],
  );

  // Initialize simulation, Three.js renderer, audio, input, and fixed-timestep loop once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const audio = new AudioEngine(prefsRef.current.muted);
    audioRef.current = audio;

    let threeRenderer: ThreeRenderer;
    try {
      threeRenderer = new ThreeRenderer(host, prefsRef.current.selectedSkin, () => {
        setWebglError(true);
      });
      rendererRef.current = threeRenderer;
    } catch {
      setWebglError(true);
      audio.dispose();
      return;
    }

    const sim = new GameSimulation({
      onHop: (dir) => {
        audio.playHop(dir);
      },
      onCoin: (amount) => {
        audio.playCoin();
        threeRenderer.spawnBurst(sim.player.x, sim.player.z, 'coin');
        const nextTotal = prefsRef.current.totalCoins + amount;
        const updated: UserPreferences = {
          ...prefsRef.current,
          totalCoins: nextTotal,
        };
        prefsRef.current = updated;
        setPrefs(updated);
        savePreferences(updated);
      },
      onSplash: (x, z) => {
        audio.playSplash();
        threeRenderer.spawnBurst(x, z, 'splash');
      },
      onCrash: (x, z) => {
        audio.playCrash();
        threeRenderer.spawnBurst(x, z, 'crash');
      },
      onFreeze: (x, z) => {
        audio.playFreeze();
        threeRenderer.spawnBurst(x, z, 'ice');
      },
      onTrainWarning: () => {
        audio.playTrainWarning();
      },
      onTrainPass: () => {
        audio.playTrainPass();
      },
      onPursuerAlert: () => {
        audio.playPursuerAlert();
      },
      onFirecrackerThrow: () => {
        audio.playFirecrackerThrow();
      },
      onExplosion: (x, z) => {
        audio.playExplosion();
        threeRenderer.spawnBurst(x, z, 'explosion');
      },
      onScoreChange: (score, runCoins) => {
        setSnapshot((prev) => ({
          ...prev,
          score,
          runCoins,
          totalCoins: prefsRef.current.totalCoins,
        }));
      },
      onGameOver: (reason, score) => {
        const isNewBest = score > prefsRef.current.highScore;
        if (isNewBest) {
          const updated: UserPreferences = {
            ...prefsRef.current,
            highScore: score,
          };
          prefsRef.current = updated;
          setPrefs(updated);
          savePreferences(updated);
        }
        if (gameOverTimerRef.current !== null) {
          window.clearTimeout(gameOverTimerRef.current);
          gameOverTimerRef.current = null;
        }
        if (reason === 'pursuer' && !sim.reducedMotion) {
          gameOverTimerRef.current = window.setTimeout(() => {
            gameOverTimerRef.current = null;
            syncSnapshotFromSim('gameover', isNewBest);
          }, 1050);
        } else {
          syncSnapshotFromSim('gameover', isNewBest);
        }
      },
    });
    sim.reducedMotion = prefsRef.current.reducedMotion;
    simRef.current = sim;

    const input = new InputManager(host, {
      onUserGesture: () => audio.unlock(),
      onHop: (dir) => sim.queueHop(dir),
      onTogglePause: () => {
        if (sim.phase === 'playing') {
          sim.pause();
          syncSnapshotFromSim('paused');
        } else if (sim.phase === 'paused') {
          sim.resume();
          syncSnapshotFromSim('playing');
        }
      },
      onQuickRestart: () => {
        if (sim.phase === 'gameover') {
          if (gameOverTimerRef.current !== null) {
            window.clearTimeout(gameOverTimerRef.current);
            gameOverTimerRef.current = null;
          }
          sim.startRun();
          syncSnapshotFromSim('playing');
        }
      },
    });

    const handleResize = () => {
      threeRenderer.resize(host.clientWidth, host.clientHeight);
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Auto-pause on tab switch or window blur
    const handleVisibility = () => {
      if (document.hidden && sim.phase === 'playing') {
        sim.pause();
        syncSnapshotFromSim('paused');
      }
    };
    const handleBlur = () => {
      if (sim.phase === 'playing') {
        sim.pause();
        syncSnapshotFromSim('paused');
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);

    // Fixed-timestep simulation + software-WebGL-aware rendering loop
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let accumulator = 0;

    const afterDraw = (cb: () => void) => {
      const gl = threeRenderer.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const frameDt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      accumulator += frameDt;
      while (accumulator >= FIXED_DT) {
        sim.step(FIXED_DT);
        accumulator -= FIXED_DT;
      }

      threeRenderer.syncAndRender(sim, frameDt);

      if (threeRenderer.isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (threeRenderer.isSoftwareGl) {
      frameId = window.setTimeout(tick, 0);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (gameOverTimerRef.current !== null) {
        window.clearTimeout(gameOverTimerRef.current);
        gameOverTimerRef.current = null;
      }
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      input.dispose();
      threeRenderer.dispose();
      audio.dispose();
    };
  }, [syncSnapshotFromSim]);

  // Keep renderer skin, audio mute, and reducedMotion synced with prefs
  useEffect(() => {
    audioRef.current?.setMuted(prefs.muted);
    if (simRef.current) {
      simRef.current.reducedMotion = prefs.reducedMotion;
    }
    rendererRef.current?.setPlayerSkin(prefs.selectedSkin);
  }, [prefs.muted, prefs.reducedMotion, prefs.selectedSkin]);

  const updatePrefs = (updater: (prev: UserPreferences) => UserPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      prefsRef.current = next;
      savePreferences(next);
      return next;
    });
  };

  const handlePlay = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (gameOverTimerRef.current !== null) {
      window.clearTimeout(gameOverTimerRef.current);
      gameOverTimerRef.current = null;
    }
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    simRef.current?.startRun();
    syncSnapshotFromSim('playing', false);
  };

  const handlePause = () => {
    audioRef.current?.playClick();
    simRef.current?.pause();
    syncSnapshotFromSim('paused');
  };

  const handleResume = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.playClick();
    simRef.current?.resume();
    syncSnapshotFromSim('playing');
  };

  const handleMainMenu = () => {
    if (gameOverTimerRef.current !== null) {
      window.clearTimeout(gameOverTimerRef.current);
      gameOverTimerRef.current = null;
    }
    audioRef.current?.playClick();
    simRef.current?.returnToMenu();
    syncSnapshotFromSim('menu', false);
  };

  const handleToggleMute = () => {
    audioRef.current?.unlock();
    updatePrefs((prev) => ({ ...prev, muted: !prev.muted }));
  };

  const handleToggleReducedMotion = () => {
    audioRef.current?.playClick();
    updatePrefs((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  };

  const handleToggleLanguage = () => {
    audioRef.current?.playClick();
    updatePrefs((prev) => ({
      ...prev,
      language: prev.language === 'de' ? 'en' : 'de',
    }));
  };

  const handleSelectOrUnlockSkin = (skinId: SkinId) => {
    audioRef.current?.unlock();
    const skin = SKINS.find((s) => s.id === skinId);
    if (!skin) return;

    if (prefs.unlockedSkins.includes(skinId)) {
      audioRef.current?.playClick();
      updatePrefs((prev) => ({ ...prev, selectedSkin: skinId }));
      return;
    }

    if (prefs.totalCoins >= skin.cost) {
      audioRef.current?.playCoin();
      updatePrefs((prev) => ({
        ...prev,
        totalCoins: prev.totalCoins - skin.cost,
        unlockedSkins: [...prev.unlockedSkins, skinId],
        selectedSkin: skinId,
      }));
    }
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-950">
      <div
        ref={canvasHostRef}
        className="absolute inset-0 h-full w-full"
        aria-label={t.title}
      />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center text-slate-100">
          <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6">
            <h1 className="font-display text-xl font-bold">{t.webglErrorTitle}</h1>
            <p className="mt-2 text-sm text-slate-300">{t.webglErrorBody}</p>
          </div>
        </div>
      )}

      {!isOnline && (
        <div className="pointer-events-none fixed bottom-3 left-3 z-40 flex items-center gap-2 rounded-lg border-[2.5px] border-[#1a1715] bg-[#fdf3dd] px-3 py-1.5 text-xs font-bold text-[#1a1715] shadow-[0_3px_0_#1a1715]">
          <WifiOff className="h-3.5 w-3.5 text-[#d97706]" aria-hidden="true" />
          <span>{t.offlineNotice}</span>
        </div>
      )}

      {snapshot.phase === 'playing' && (
        <GameHUD
          t={t}
          score={snapshot.score}
          highScore={prefs.highScore}
          coins={prefs.totalCoins}
          muted={prefs.muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
        />
      )}

      {snapshot.phase === 'menu' && (
        <StartMenu
          t={t}
          language={prefs.language}
          highScore={prefs.highScore}
          totalCoins={prefs.totalCoins}
          selectedSkin={prefs.selectedSkin}
          unlockedSkins={prefs.unlockedSkins}
          muted={prefs.muted}
          reducedMotion={prefs.reducedMotion}
          onPlay={handlePlay}
          onSelectOrUnlockSkin={handleSelectOrUnlockSkin}
          onToggleMute={handleToggleMute}
          onToggleReducedMotion={handleToggleReducedMotion}
          onToggleLanguage={handleToggleLanguage}
        />
      )}

      {snapshot.phase === 'paused' && (
        <PauseModal
          t={t}
          muted={prefs.muted}
          reducedMotion={prefs.reducedMotion}
          onResume={handleResume}
          onRestart={handlePlay}
          onMainMenu={handleMainMenu}
          onToggleMute={handleToggleMute}
          onToggleReducedMotion={handleToggleReducedMotion}
        />
      )}

      {snapshot.phase === 'gameover' && (
        <GameOverModal
          t={t}
          score={snapshot.score}
          highScore={prefs.highScore}
          runCoins={snapshot.runCoins}
          totalCoins={prefs.totalCoins}
          isNewBest={snapshot.isNewBest}
          reason={snapshot.gameOverReason}
          onRestart={handlePlay}
          onMainMenu={handleMainMenu}
        />
      )}
    </main>
  );
}
