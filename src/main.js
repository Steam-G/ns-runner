import { BOUQUET_STAGES } from './constants.js';
import { createSpriteAtlas } from './sprites/index.js';
import {
  GameplayManager,
  resolveEnding,
  EndingsPersistence,
  ALL_ENDINGS_META,
} from './gameplay/index.js';
import { AudioSystem } from './audio/index.js';
import { UIManager } from './ui/index.js';
import { WorldScene } from './world/WorldScene.js';

const POST_CUTSCENE_HOLD_SEC = 1.8;
const MIN_VARIABLE_JUMP_HOLD_MS = 30;

function bootstrapGame() {
  const container = document.getElementById('app') || document.body;

  // 1. Core subsystems (no fixed seed so every normal session gets a fresh track)
  const spriteAtlas = createSpriteAtlas();
  const persistence = new EndingsPersistence();
  const gameplay = new GameplayManager();
  const audio = new AudioSystem();

  // Initialize Web Audio non-blockingly
  audio.init().catch(() => {});

  // 2. Three.js HD-2D World Diorama (mounts <canvas> as first child inside #app)
  const world = new WorldScene({
    container,
    spriteAtlas,
  });

  // 3. Cutscene, Pause & Variable-Jump Input runtime state
  let activeCutscene = null;
  let lastCutsceneFrame = null;
  let cutsceneElapsed = 0;
  let postCutsceneHoldElapsed = 0;
  let endingScreenShown = false;

  let isPaused = false;
  let pauseReason = 'manual'; // 'manual' | 'auto' | 'portrait'
  let hasInteracted = false;
  let rotateWarningDismissed = false;
  let lastNow = performance.now();

  let jumpKeyDownCode = null;
  let jumpKeyPressStartMs = 0;
  let pointerDownActive = false;
  let pointerDownStartMs = 0;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerSwipedDown = false;

  // 4. Konoha Scroll HUD, Pause Modal, Portrait Rotate Overlay & Endings Memory Album UI
  const ui = new UIManager({
    container,
    portraitRenderer: spriteAtlas.portrait,
    bouquetIconGetter: (stage) => spriteAtlas.bouquet.getDataURL(stage),
    persistence,
    onStart: () => {
      tryEnterMobileLandscapeFullscreen();
      startGame();
    },
    onRestart: () => {
      restartGame();
    },
    onToggleMute: () => {
      hasInteracted = true;
      audio.init().catch(() => {});
      const muted = audio.toggleMute();
      return muted;
    },
    onTogglePause: (explicitState) => {
      hasInteracted = true;
      if (typeof explicitState === 'boolean') {
        return explicitState ? pauseGame('manual') : resumeGame();
      }
      return isPaused ? resumeGame() : pauseGame('manual');
    },
    onResume: () => {
      hasInteracted = true;
      return resumeGame();
    },
    onVolumeChange: (vol0to1) => {
      hasInteracted = true;
      setVolume(vol0to1);
    },
    onDismissRotateWarning: () => {
      hasInteracted = true;
      rotateWarningDismissed = true;
      ui.setRotateOverlayVisible?.(false);
      if (!document.hidden) {
        audio.setSystemSuspended?.(false);
      }
    },
  });

  if (typeof ui.setVolumeState === 'function') {
    const initVol = typeof audio.getVolume === 'function' ? audio.getVolume() : audio.volume ?? 0.85;
    ui.setVolumeState(initVol);
  }

  function isMobilePortraitViewport() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    return h > w && w <= 960;
  }

  function tryEnterMobileLandscapeFullscreen() {
    const isCoarseOrCompact =
      Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
      Math.min(window.innerWidth || 1280, window.innerHeight || 720) <= 600;
    if (!isCoarseOrCompact) return;

    try {
      const docEl = document.documentElement;
      const fsPromise = docEl?.requestFullscreen?.();
      if (fsPromise && typeof fsPromise.then === 'function') {
        fsPromise
          .then(() => {
            screen.orientation?.lock?.('landscape')?.catch?.(() => {});
          })
          .catch(() => {
            screen.orientation?.lock?.('landscape')?.catch?.(() => {});
          });
      } else {
        screen.orientation?.lock?.('landscape')?.catch?.(() => {});
      }
    } catch {
      // Safe no-op on browsers that disallow programmatic fullscreen/orientation lock
    }
  }

  function resetInputTracking() {
    jumpKeyDownCode = null;
    jumpKeyPressStartMs = 0;
    pointerDownActive = false;
    pointerSwipedDown = false;
  }

  function clearPauseState() {
    isPaused = false;
    pauseReason = 'manual';
    lastNow = performance.now();
    resetInputTracking();
    audio.setPausedDuck?.(false);
    if (!document.hidden && !(isMobilePortraitViewport() && !rotateWarningDismissed)) {
      audio.setSystemSuspended?.(false);
    }
    ui.hidePauseModal?.();
  }

  function pauseGame(reason = 'manual') {
    const st = gameplay.getState();
    if (st.phase === 'idle' || st.phase === 'ended') {
      return false;
    }

    isPaused = true;
    pauseReason = reason;
    lastNow = performance.now();
    resetInputTracking();

    if (reason === 'auto' || reason === 'portrait') {
      audio.setSystemSuspended?.(true);
    } else {
      audio.setPausedDuck?.(true);
    }

    ui.showPauseModal?.({ reason });
    return true;
  }

  function resumeGame() {
    if (!isPaused) return false;

    isPaused = false;
    pauseReason = 'manual';
    lastNow = performance.now();
    resetInputTracking();

    audio.setPausedDuck?.(false);
    if (!document.hidden) {
      audio.setSystemSuspended?.(false);
    }
    ui.hidePauseModal?.();
    return true;
  }

  function evaluateViewportOrientation() {
    const portraitActive = isMobilePortraitViewport() && !rotateWarningDismissed;
    ui.setRotateOverlayVisible?.(portraitActive);

    if (portraitActive) {
      const st = gameplay.getState();
      if (st.phase !== 'idle' && st.phase !== 'ended') {
        pauseGame('portrait');
      } else {
        audio.setSystemSuspended?.(true);
      }
    } else if (!document.hidden) {
      audio.setSystemSuspended?.(false);
      if (isPaused) {
        audio.setPausedDuck?.(true);
      }
    }
  }

  function startGame() {
    hasInteracted = true;
    audio.init().catch(() => {});
    activeCutscene = null;
    lastCutsceneFrame = null;
    cutsceneElapsed = 0;
    postCutsceneHoldElapsed = 0;
    endingScreenShown = false;

    clearPauseState();
    ui.hideStartScreen();
    ui.hideEndingScreen();
    ui.closeAlbumModal();
    ui.clearSpeechBubbles();

    const state = gameplay.start();
    audio.startRunMusic(state.biomeId || 'thicket');
    ui.updateHUD(state, {
      bouquetStageName: BOUQUET_STAGES[state.bouquetStage]?.name,
    });

    evaluateViewportOrientation();
    return state;
  }

  function restartGame(seed) {
    hasInteracted = true;
    audio.init().catch(() => {});
    activeCutscene = null;
    lastCutsceneFrame = null;
    cutsceneElapsed = 0;
    postCutsceneHoldElapsed = 0;
    endingScreenShown = false;

    clearPauseState();
    ui.hideStartScreen();
    ui.hideEndingScreen();
    ui.closeAlbumModal();
    ui.clearSpeechBubbles();

    if (seed !== undefined) {
      gameplay.reset(seed);
    } else {
      gameplay.reset();
    }
    const state = gameplay.start();
    audio.startRunMusic(state.biomeId || 'thicket');

    world.update(0.016, state, null);
    ui.updateHUD(state, {
      bouquetStageName: BOUQUET_STAGES[state.bouquetStage]?.name,
    });

    evaluateViewportOrientation();
    return state;
  }

  function triggerJump() {
    if (isPaused) return false;
    hasInteracted = true;
    audio.init().catch(() => {});
    return gameplay.jump();
  }

  function triggerReleaseJump() {
    if (isPaused) return false;
    return typeof gameplay.releaseJump === 'function' ? gameplay.releaseJump() : false;
  }

  function triggerFastFall() {
    if (isPaused) return false;
    hasInteracted = true;
    audio.init().catch(() => {});
    return typeof gameplay.fastFall === 'function' ? gameplay.fastFall() : false;
  }

  function setMuted(muted) {
    audio.setMuted(Boolean(muted));
    const nowMuted = audio.isMuted();
    ui.setMutedState(nowMuted);
    return nowMuted;
  }

  function setVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    if (!Number.isFinite(clamped)) return audio.getVolume?.() ?? 0.85;
    audio.setVolume(clamped);
    if (clamped > 0 && audio.isMuted()) {
      audio.setMuted(false);
      ui.setMutedState(false);
    }
    ui.setVolumeState?.(clamped);
    return clamped;
  }

  function forceFinishWith({ flowerScore = 0, mudHits = 0 } = {}) {
    hasInteracted = true;
    audio.init().catch(() => {});
    activeCutscene = null;
    lastCutsceneFrame = null;
    cutsceneElapsed = 0;
    postCutsceneHoldElapsed = 0;
    endingScreenShown = false;

    clearPauseState();
    ui.hideStartScreen();
    ui.hideEndingScreen();
    ui.closeAlbumModal();
    ui.clearSpeechBubbles();

    const state = gameplay.forceFinishWith({ flowerScore, mudHits });
    audio.setBiome('lake');

    world.update(0.016, state, null);
    ui.updateHUD(state, {
      bouquetStageName: BOUQUET_STAGES[state.bouquetStage]?.name,
    });
    return state;
  }

  function handleGameplayEvents(events, stateSnapshot) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'jump':
          audio.playSfx('jump');
          break;

        case 'double_jump':
          audio.playSfx('double_jump');
          world.triggerDoubleJumpFx(ev.x ?? stateSnapshot.distance, ev.y ?? stateSnapshot.narutoY);
          break;

        case 'fast_fall':
          audio.playSfx('fast_fall');
          break;

        case 'frog_bounce':
          audio.playSfx('frog_bounce');
          world.triggerFrogBounceFx(ev.x ?? stateSnapshot.distance, ev.y ?? 0);
          break;

        case 'bee_sting': {
          audio.playSfx('bee_sting');
          audio.playVoice('naruto', 'dattebayo');
          world.triggerBeeStingFx(ev.x ?? stateSnapshot.distance, ev.y ?? stateSnapshot.narutoY);
          world.triggerCameraShake(0.16, 0.24);
          if (typeof ui.triggerNarutoBeeShout === 'function') {
            ui.triggerNarutoBeeShout();
          } else {
            ui.showSpeechBubble({
              speaker: 'naruto',
              text: '«Ай-яй-яй, пчела!! Даттебайо!»',
              style: 'shout',
              durationMs: 2400,
            });
          }
          break;
        }

        case 'banana_slip': {
          audio.playSfx('banana_slip');
          world.triggerBananaSlipFx(ev.x ?? stateSnapshot.distance, 0);
          if (typeof ui.triggerNarutoBananaShout === 'function') {
            ui.triggerNarutoBananaShout();
          } else {
            ui.showSpeechBubble({
              speaker: 'naruto',
              text: '«Уо-о-о, банановая кожура!! Даттебайо!»',
              style: 'shout',
              durationMs: 2400,
            });
          }
          break;
        }

        case 'flower_collected':
          audio.playSfx('flower_pickup', { bouquetStage: ev.bouquetStage });
          world.triggerFlowerPickupFx(ev.x, ev.y, ev.flowerType);
          break;

        case 'root_trip': {
          audio.playSfx('root_trip');
          audio.playVoice('naruto', 'dattebayo');
          ui.triggerNarutoTripShout((ev.mudHits ?? 0) + 1);
          break;
        }

        case 'mud_faceplant':
          audio.playSfx('mud_splat');
          world.triggerMudSplashAt(ev.x ?? stateSnapshot.distance);
          break;

        case 'rock_stumble':
          audio.playSfx('rock_hit');
          world.triggerCameraShake(0.14, 0.22);
          break;

        case 'flower_dropped':
          audio.playSfx('flower_drop');
          world.triggerFlowerDropFx(
            ev.x ?? stateSnapshot.distance,
            ev.y ?? stateSnapshot.narutoY ?? 0,
            ev.flowerType || 'sunflower'
          );
          break;

        case 'biome_change':
          audio.setBiome(ev.biomeId);
          break;

        case 'reach_sasuke': {
          ui.clearSpeechBubbles();
          const endingId =
            ev.endingId ||
            resolveEnding({
              dirtLevel: stateSnapshot.dirtLevel,
              bouquetStage: stateSnapshot.bouquetStage,
              flowerScore: stateSnapshot.flowerScore,
              mudHits: stateSnapshot.mudHits,
            }).id;

          audio.playEndingMusic(endingId);
          activeCutscene = spriteAtlas.cutscene.createDirector({
            endingId,
            dirtLevel: stateSnapshot.dirtLevel,
            bouquetStage: stateSnapshot.bouquetStage,
          });
          cutsceneElapsed = 0;
          postCutsceneHoldElapsed = 0;
          lastCutsceneFrame = activeCutscene.update(0);
          endingScreenShown = false;
          break;
        }

        default:
          break;
      }
    }
  }

  function stepCutscene(dt) {
    if (!activeCutscene) return null;

    cutsceneElapsed += dt;
    const frame = activeCutscene.update(cutsceneElapsed);
    lastCutsceneFrame = frame;

    if (frame.sfxEvent) {
      const sfxName = typeof frame.sfxEvent === 'string' ? frame.sfxEvent : frame.sfxEvent.name;
      if (sfxName) {
        audio.playSfx(sfxName, typeof frame.sfxEvent === 'object' ? frame.sfxEvent : {});
      }
      if (sfxName === 'wipe_cheek') {
        world.triggerEndingParticles('sparkles', { count: 10 });
      }
    }

    if (frame.voiceEvent) {
      audio.playVoice(frame.voiceEvent.character, frame.voiceEvent.lineType);
    }

    if (frame.speechEvent) {
      const speaker = frame.speechEvent.speaker || 'sasuke';
      const pos = world.getActorScreenPercent(speaker);
      ui.showSpeechBubble({
        ...frame.speechEvent,
        speaker,
        xPercent: pos.xPercent,
        yPercent: Math.max(18, pos.yPercent - 5),
        durationMs: 3600,
      });
    }

    if (frame.particleEvent) {
      world.triggerEndingParticles(frame.particleEvent.type, frame.particleEvent);
    }

    if (frame.completed && !endingScreenShown) {
      postCutsceneHoldElapsed += dt;
      if (postCutsceneHoldElapsed >= POST_CUTSCENE_HOLD_SEC) {
        endingScreenShown = true;
        const finalState = gameplay.markEnded();
        const endingResult =
          finalState.endingResult ||
          resolveEnding({
            dirtLevel: finalState.dirtLevel,
            bouquetStage: finalState.bouquetStage,
            flowerScore: finalState.flowerScore,
            mudHits: finalState.mudHits,
          });
        const unlockedEndings = persistence.unlock(endingResult.id);

        ui.showEndingScreen({
          endingResult,
          stateSnapshot: finalState,
          unlockedEndings,
          allEndingsMeta: ALL_ENDINGS_META,
        });
      }
    }

    return frame;
  }

  function isAlbumModalOpen() {
    const albumEl = ui.endingsAlbum?.albumOverlay;
    return Boolean(albumEl && !albumEl.classList.contains('ns-hidden'));
  }

  function isActiveRunPhase(phase) {
    return (
      phase === 'running' ||
      phase === 'tripping' ||
      phase === 'stumbling' ||
      phase === 'sliding'
    );
  }

  // 5. Keyboard, Pointer (Variable Jump + Fast-Fall Swipe), Visibility & Orientation Listeners
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    hasInteracted = true;

    if (e.code === 'KeyM') {
      const next = audio.toggleMute();
      ui.setMutedState(next);
      return;
    }

    const st = gameplay.getState();

    if (isPaused) {
      if (e.code === 'Escape' && isAlbumModalOpen()) {
        return;
      }
      if (e.code === 'Space' || e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        resumeGame();
        return;
      }
      if (e.code === 'KeyR') {
        e.preventDefault();
        restartGame();
        return;
      }
      return;
    }

    if (e.code === 'KeyP' || (e.code === 'Escape' && !isAlbumModalOpen())) {
      if (st.phase !== 'idle' && st.phase !== 'ended') {
        e.preventDefault();
        pauseGame('manual');
        return;
      }
    }

    if (e.code === 'KeyR') {
      if (st.phase !== 'idle') {
        e.preventDefault();
        restartGame();
      }
      return;
    }

    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (isActiveRunPhase(st.phase)) {
        e.preventDefault();
        triggerFastFall();
      }
      return;
    }

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (st.phase === 'ended' && e.code === 'Space') {
        e.preventDefault();
        restartGame();
        return;
      }

      if (isActiveRunPhase(st.phase)) {
        e.preventDefault();
        jumpKeyDownCode = e.code;
        jumpKeyPressStartMs = performance.now();
        triggerJump();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (jumpKeyDownCode && e.code === jumpKeyDownCode) {
      const heldMs = performance.now() - jumpKeyPressStartMs;
      jumpKeyDownCode = null;
      if (!isPaused && heldMs >= MIN_VARIABLE_JUMP_HOLD_MS) {
        triggerReleaseJump();
      }
    }
  });

  if (world.canvas) {
    world.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      hasInteracted = true;
      if (isPaused) return;
      const st = gameplay.getState();
      if (isActiveRunPhase(st.phase)) {
        pointerDownActive = true;
        pointerDownStartMs = performance.now();
        pointerStartX = e.clientX ?? 0;
        pointerStartY = e.clientY ?? 0;
        pointerSwipedDown = false;
        triggerJump();
      }
    });
  }

  window.addEventListener('pointermove', (e) => {
    if (!pointerDownActive || pointerSwipedDown || isPaused) return;
    const dx = (e.clientX ?? 0) - pointerStartX;
    const dy = (e.clientY ?? 0) - pointerStartY;
    if (dy > 32 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      pointerSwipedDown = true;
      triggerFastFall();
    }
  });

  const onPointerEnd = () => {
    if (!pointerDownActive) return;
    const heldMs = performance.now() - pointerDownStartMs;
    const wasSwipeDown = pointerSwipedDown;
    pointerDownActive = false;
    pointerSwipedDown = false;
    if (!isPaused && !wasSwipeDown && heldMs >= MIN_VARIABLE_JUMP_HOLD_MS) {
      triggerReleaseJump();
    }
  };
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.setSystemSuspended?.(true);
      if (hasInteracted) {
        const st = gameplay.getState();
        if (st.phase !== 'idle' && st.phase !== 'ended') {
          pauseGame('auto');
        }
      }
    } else {
      lastNow = performance.now();
      const portraitBlocked = isMobilePortraitViewport() && !rotateWarningDismissed;
      if (!portraitBlocked) {
        audio.setSystemSuspended?.(false);
        if (isPaused) {
          audio.setPausedDuck?.(true);
        }
      }
    }
  });

  window.addEventListener('blur', () => {
    if (!hasInteracted) return;
    const st = gameplay.getState();
    if (st.phase !== 'idle' && st.phase !== 'ended') {
      pauseGame('auto');
    } else {
      audio.setSystemSuspended?.(true);
    }
  });

  window.addEventListener('focus', () => {
    lastNow = performance.now();
    const portraitBlocked = isMobilePortraitViewport() && !rotateWarningDismissed;
    if (!portraitBlocked && !document.hidden) {
      audio.setSystemSuspended?.(false);
      if (isPaused) {
        audio.setPausedDuck?.(true);
      }
    }
  });

  window.addEventListener('resize', evaluateViewportOrientation);
  window.addEventListener('orientationchange', evaluateViewportOrientation);

  // 6. Main RequestAnimationFrame Loop
  function frameLoop(now) {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.08);

    if (isPaused) {
      world.update(0, gameplay.getState(), lastCutsceneFrame);
      requestAnimationFrame(frameLoop);
      return;
    }

    const { stateSnapshot, events } = gameplay.update(dt);
    if (events.length > 0) {
      handleGameplayEvents(events, stateSnapshot);
    }

    let cutsceneFrame = lastCutsceneFrame;
    if (gameplay.getState().phase === 'cutscene') {
      cutsceneFrame = stepCutscene(dt);
    }

    const latestState = gameplay.getState();
    world.update(dt, latestState, cutsceneFrame);

    if (latestState.phase !== 'idle') {
      ui.updateHUD(latestState, {
        bouquetStageName: BOUQUET_STAGES[latestState.bouquetStage]?.name,
        cheekWiped: Boolean(cutsceneFrame?.cheekWiped),
        narutoPose: cutsceneFrame?.narutoPose || latestState.animState,
      });
    }

    requestAnimationFrame(frameLoop);
  }

  const initialState = gameplay.getState();
  world.update(0.016, initialState, null);
  evaluateViewportOrientation();
  requestAnimationFrame(frameLoop);

  // 7. Deterministic QA & Automation Bridge
  const gameApi = {
    start: () => startGame(),
    restart: (seed) => restartGame(seed),
    jump: () => triggerJump(),
    releaseJump: () => triggerReleaseJump(),
    fastFall: () => triggerFastFall(),
    pause: (reason = 'manual') => pauseGame(reason),
    resume: () => resumeGame(),
    isPaused: () => isPaused,
    getState: () => ({
      ...gameplay.getState(),
      muted: audio.isMuted(),
      volume: typeof audio.getVolume === 'function' ? audio.getVolume() : audio.volume ?? 0.85,
      paused: isPaused,
      pauseReason: isPaused ? pauseReason : null,
    }),
    forceFinishWith: (opts) => forceFinishWith(opts),
    setMuted: (muted) => setMuted(muted),
    setVolume: (vol) => setVolume(vol),
  };

  window.__GAME__ = gameApi;
  return gameApi;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrapGame, { once: true });
  } else {
    bootstrapGame();
  }
}
