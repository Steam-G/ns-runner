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

function bootstrapGame() {
  const container = document.getElementById('app') || document.body;

  // 1. Core subsystems
  const spriteAtlas = createSpriteAtlas();
  const persistence = new EndingsPersistence();
  const gameplay = new GameplayManager({ seed: 2026 });
  const audio = new AudioSystem();

  // Initialize Web Audio non-blockingly
  audio.init().catch(() => {});

  // 2. Three.js HD-2D World Diorama (mounts <canvas> as first child inside #app)
  const world = new WorldScene({
    container,
    spriteAtlas,
  });

  // 3. Cutscene runtime state
  let activeCutscene = null;
  let lastCutsceneFrame = null;
  let cutsceneElapsed = 0;
  let endingScreenShown = false;

  // 4. Konoha Scroll HUD, Speech Bubbles & Endings Memory Album UI
  const ui = new UIManager({
    container,
    portraitRenderer: spriteAtlas.portrait,
    bouquetIconGetter: (stage) => spriteAtlas.bouquet.getDataURL(stage),
    persistence,
    onStart: () => {
      startGame();
    },
    onRestart: () => {
      restartGame();
    },
    onToggleMute: () => {
      audio.init().catch(() => {});
      const muted = audio.toggleMute();
      return muted;
    },
  });

  function startGame() {
    audio.init().catch(() => {});
    activeCutscene = null;
    lastCutsceneFrame = null;
    cutsceneElapsed = 0;
    endingScreenShown = false;

    ui.hideStartScreen();
    ui.hideEndingScreen();
    ui.closeAlbumModal();
    ui.clearSpeechBubbles();

    const state = gameplay.start();
    audio.startRunMusic(state.biomeId || 'thicket');
    ui.updateHUD(state, {
      bouquetStageName: BOUQUET_STAGES[state.bouquetStage]?.name,
    });
    return state;
  }

  function restartGame() {
    audio.init().catch(() => {});
    activeCutscene = null;
    lastCutsceneFrame = null;
    cutsceneElapsed = 0;
    endingScreenShown = false;

    ui.hideStartScreen();
    ui.hideEndingScreen();
    ui.closeAlbumModal();
    ui.clearSpeechBubbles();

    gameplay.reset();
    const state = gameplay.start();
    audio.startRunMusic(state.biomeId || 'thicket');

    // Update world & HUD immediately so camera snaps cleanly to start
    world.update(0.016, state, null);
    ui.updateHUD(state, {
      bouquetStageName: BOUQUET_STAGES[state.bouquetStage]?.name,
    });
    return state;
  }

  function triggerJump() {
    audio.init().catch(() => {});
    return gameplay.jump();
  }

  function setMuted(muted) {
    audio.setMuted(Boolean(muted));
    const nowMuted = audio.isMuted();
    ui.setMutedState(nowMuted);
    return nowMuted;
  }

  function forceFinishWith({ flowerScore = 0, mudHits = 0 } = {}) {
    audio.init().catch(() => {});
    activeCutscene = null;
    lastCutsceneFrame = null;
    cutsceneElapsed = 0;
    endingScreenShown = false;

    ui.hideStartScreen();
    ui.hideEndingScreen();
    ui.closeAlbumModal();
    ui.clearSpeechBubbles();

    const state = gameplay.forceFinishWith({ flowerScore, mudHits });
    audio.setBiome('lake');

    // Immediately snap 3D world & HUD to Biome 3 lake approach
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
          world.triggerFlowerDropFx(ev.x ?? stateSnapshot.distance, 0);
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
          lastCutsceneFrame = activeCutscene.update(0);
          endingScreenShown = false;
          break;
        }

        default:
          break;
      }
    }
  }

  function stepCutscene(dt, stateSnapshot) {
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

    return frame;
  }

  // 5. Keyboard & Pointer Controls
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;

    if (e.code === 'KeyM') {
      const next = audio.toggleMute();
      ui.setMutedState(next);
      return;
    }

    const st = gameplay.getState();

    if (e.code === 'KeyR') {
      if (st.phase !== 'idle') {
        e.preventDefault();
        restartGame();
      }
      return;
    }

    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (st.phase === 'ended' && e.code === 'Space') {
        e.preventDefault();
        restartGame();
        return;
      }

      if (st.phase === 'running' || st.phase === 'tripping' || st.phase === 'stumbling') {
        e.preventDefault();
        triggerJump();
      }
    }
  });

  if (world.canvas) {
    world.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const st = gameplay.getState();
      if (st.phase === 'running' || st.phase === 'tripping' || st.phase === 'stumbling') {
        triggerJump();
      }
    });
  }

  // 6. Main RequestAnimationFrame Loop
  let lastNow = performance.now();

  function frameLoop(now) {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.08);

    const { stateSnapshot, events } = gameplay.update(dt);
    if (events.length > 0) {
      handleGameplayEvents(events, stateSnapshot);
    }

    let cutsceneFrame = lastCutsceneFrame;
    if (gameplay.getState().phase === 'cutscene') {
      cutsceneFrame = stepCutscene(dt, gameplay.getState());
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

  // Render initial scenic Start Screen frame immediately
  const initialState = gameplay.getState();
  world.update(0.016, initialState, null);
  requestAnimationFrame(frameLoop);

  // 7. Deterministic QA & Automation Bridge
  const gameApi = {
    start: () => startGame(),
    restart: () => restartGame(),
    jump: () => triggerJump(),
    getState: () => ({
      ...gameplay.getState(),
      muted: audio.isMuted(),
    }),
    forceFinishWith: (opts) => forceFinishWith(opts),
    setMuted: (muted) => setMuted(muted),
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
