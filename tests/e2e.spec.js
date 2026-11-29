import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const BRAIN_DIR = 'C:/Users/user/.gemini/antigravity/brain/39d5c07b-359d-418a-9cd8-2c48abfb050d';
const SCREENSHOT_DIR = process.env.VERIFIER_SCREENSHOT_DIR
  || (fs.existsSync(BRAIN_DIR) ? BRAIN_DIR : path.join(os.tmpdir(), 'naruto-sasuke-screenshots'));

function ensureScreenshotDir() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

function shotPath(filename) {
  ensureScreenshotDir();
  return path.join(SCREENSHOT_DIR, filename);
}

/**
 * Attaches strict console.error and pageerror monitors so any runtime, shader,
 * audio, or asset-loading error immediately fails verification.
 */
function attachZeroErrorMonitors(page) {
  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err?.stack || err?.message || String(err));
  });

  return {
    consoleErrors,
    pageErrors,
    assertClean() {
      expect(pageErrors, `Unexpected pageerror(s):\n${pageErrors.join('\n')}`).toEqual([]);
      expect(consoleErrors, `Unexpected console.error(s):\n${consoleErrors.join('\n')}`).toEqual([]);
    },
  };
}

test.describe('Naruto & Sasuke: Path to the Heart — Full E2E & Visual QA', () => {
  test('1. Start screen renders Russian UI, legend, WebGL canvas, album modal, and starts run cleanly', async ({ page }) => {
    const errors = attachZeroErrorMonitors(page);

    await page.goto('/');

    await expect(page).toHaveTitle(/Наруто и Саске/i);

    // Wait for Three.js canvas and window.__GAME__ bridge
    const canvas = page.locator('#app canvas').first();
    await expect(canvas).toBeVisible();

    await expect.poll(async () => {
      return await page.evaluate(() => {
        const g = window.__GAME__;
        return Boolean(
          g &&
          typeof g.start === 'function' &&
          typeof g.restart === 'function' &&
          typeof g.jump === 'function' &&
          typeof g.getState === 'function' &&
          typeof g.forceFinishWith === 'function' &&
          typeof g.setMuted === 'function'
        );
      });
    }).toBe(true);

    // Verify WebGL context is active and viewport matches 1280x720
    const canvasInfo = await page.evaluate(() => {
      const c = document.querySelector('#app canvas');
      if (!c) return null;
      const rect = c.getBoundingClientRect();
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        bufferWidth: c.width,
        bufferHeight: c.height,
      };
    });
    expect(canvasInfo).not.toBeNull();
    expect(canvasInfo.width).toBe(1280);
    expect(canvasInfo.height).toBe(720);
    expect(canvasInfo.bufferWidth).toBeGreaterThan(0);
    expect(canvasInfo.bufferHeight).toBeGreaterThan(0);

    // Verify Russian start screen title, mini-guide legend, and buttons
    await expect(page.locator('body')).toContainText('Наруто и Саске');
    await expect(page.locator('body')).toContainText('Путь к Сердцу');
    await expect(page.locator('body')).toContainText(/Двойной прыжок/i);
    await expect(page.locator('body')).toContainText(/Корни и лужи|лужи/i);
    await expect(page.locator('body')).toContainText(/Камни/i);

    const startBtn = page.getByTestId('start-btn');
    const openAlbumBtn = page.getByTestId('open-album-btn');
    await expect(startBtn).toBeVisible();
    await expect(openAlbumBtn).toBeVisible();

    // Give Three.js forest diorama a few frames to render cleanly, then capture Start Screen
    await page.waitForTimeout(450);
    await page.screenshot({ path: shotPath('01_start_screen.png'), fullPage: false });

    // Start the run via primary CTA button
    await startBtn.click();

    await expect.poll(async () => {
      return await page.evaluate(() => {
        const st = window.__GAME__.getState();
        return st && st.phase === 'running' && st.distance > 5;
      });
    }).toBe(true);

    // Toggle mute button twice to exercise AudioSystem mute controls cleanly
    const muteBtn = page.getByTestId('mute-btn');
    if (await muteBtn.isVisible()) {
      await muteBtn.click();
      await muteBtn.click();
    }

    errors.assertClean();
  });

  test('2. Real keyboard Space single & Chakra double jump, mud puddle faceplant + Dattebayo bubble, rock stumble, flower stage 5, and Biome 2 god-rays', async ({ page }) => {
    const errors = attachZeroErrorMonitors(page);

    await page.goto('/');
    const startBtn = page.getByTestId('start-btn');
    await expect(startBtn).toBeVisible();
    await startBtn.click();

    // Wait for Naruto to start running on flat initial ground
    await expect.poll(async () => {
      return await page.evaluate(() => {
        const st = window.__GAME__?.getState?.();
        return st?.phase === 'running' && st?.isGrounded === true;
      });
    }).toBe(true);

    // --- PART A: Real Keyboard Single Jump + Mid-Air Chakra Double Jump ---
    await page.keyboard.press('Space');

    await expect.poll(async () => {
      return await page.evaluate(() => {
        const st = window.__GAME__.getState();
        return st.jumpCount === 1 && st.narutoY > 0;
      });
    }, { timeout: 3000 }).toBe(true);

    const singleJumpSampleY = await page.evaluate(() => window.__GAME__.getState().narutoY);
    expect(singleJumpSampleY).toBeGreaterThan(0);

    // Press Space again in mid-air -> Chakra Double Jump (jumpCount === 2)
    await page.waitForTimeout(70);
    await page.keyboard.press('Space');

    await expect.poll(async () => {
      return await page.evaluate(() => window.__GAME__.getState().jumpCount);
    }, { timeout: 3000 }).toBe(2);

    // Wait for Naruto to land cleanly back on ground
    await expect.poll(async () => {
      return await page.evaluate(() => {
        const st = window.__GAME__.getState();
        return st.isGrounded === true && st.jumpCount === 0;
      });
    }, { timeout: 5000 }).toBe(true);

    // --- PART B: Smart Live Gameplay Run ---
    // Collects flowers (growing bouquet), captures Biome 2 golden god-rays screenshot,
    // tests rock stumble (-1 flower, no Game Over), and tests root+mud puddle clumsy faceplant
    // with bouquet raised + «Даттебайо» speech bubble!
    let sawTrippingPhase = false;
    let sawFaceplantAnim = false;
    let sawDattebayoBubble = false;
    let capturedMudShot = false;
    let capturedBiome2Shot = false;
    let capturedPolishedRockShot = false;
    let testedRockStumble = false;
    let rockDroppedFlowerVerified = false;
    let maxBouquetStageSeen = 0;
    let lastJumpAt = 0;
    let pendingDoubleJumpAt = 0;

    const loopStart = Date.now();
    while (Date.now() - loopStart < 72_000) {
      const snap = await page.evaluate(() => {
        const st = window.__GAME__.getState();
        const getX = (e) => e?.x ?? e?.worldX ?? e?.distance ?? e?.posX ?? 0;
        const getY = (e) => e?.y ?? e?.worldY ?? e?.height ?? e?.posY ?? 0;
        const bodyText = document.body?.innerText || '';
        return {
          phase: st.phase,
          distance: st.distance,
          biomeId: st.biomeId,
          narutoY: st.narutoY,
          isGrounded: st.isGrounded,
          jumpCount: st.jumpCount,
          animState: st.animState,
          flowerScore: st.flowerScore,
          bouquetStage: st.bouquetStage,
          mudHits: st.mudHits,
          dirtLevel: st.dirtLevel,
          hasDattebayoText: /даттебайо/i.test(bodyText),
          upcomingObstacles: (st.obstacles || [])
            .filter((o) => !o.hit && getX(o) - st.distance > -6 && getX(o) - st.distance < 95)
            .map((o) => ({ type: o.type, dx: getX(o) - st.distance })),
          upcomingFlowers: (st.flowers || [])
            .filter((f) => !f.collected && getX(f) - st.distance > -4 && getX(f) - st.distance < 70)
            .map((f) => ({ type: f.type, dx: getX(f) - st.distance, y: getY(f), value: f.value })),
        };
      });

      if (snap.bouquetStage > maxBouquetStageSeen) {
        maxBouquetStageSeen = snap.bouquetStage;
      }

      // Track mud trip progression & capture faceplant + Dattebayo screenshot
      if (snap.phase === 'tripping' || snap.animState === 'trip_start' || snap.animState === 'faceplant') {
        sawTrippingPhase = true;
      }
      if (snap.animState === 'faceplant') {
        sawFaceplantAnim = true;
      }
      if (snap.hasDattebayoText) {
        sawDattebayoBubble = true;
      }
      if (!capturedMudShot && snap.animState === 'faceplant' && snap.hasDattebayoText) {
        await page.screenshot({ path: shotPath('03_mud_faceplant_dattebayo.png'), fullPage: false });
        capturedMudShot = true;
      }

      // Capture Round #21 screenshot: jagged volcanic hazard rock ahead on Naruto's lane + calm forest with zero decoy stones
      const visibleAheadRock = snap.upcomingObstacles.find(
        (o) => o.type === 'rock' && o.dx >= 30 && o.dx <= 58
      );
      if (
        !capturedPolishedRockShot &&
        visibleAheadRock &&
        snap.phase === 'running' &&
        snap.isGrounded &&
        !snap.hasDattebayoText
      ) {
        await page.screenshot({ path: shotPath('06_polished_rock_and_calm_forest.png'), fullPage: false });
        capturedPolishedRockShot = true;
      }

      // Capture Biome 2 (Sunny Glade / Солнечная просека) mid-run screenshot once golden god-rays are at full blend
      if (
        !capturedBiome2Shot &&
        snap.biomeId === 'glade' &&
        snap.phase === 'running' &&
        snap.distance > 2120 &&
        snap.bouquetStage >= 2 &&
        !snap.hasDattebayoText
      ) {
        await page.screenshot({ path: shotPath('02_biome2_glade_run.png'), fullPage: false });
        capturedBiome2Shot = true;
      }

      // Stop loop once we have verified mud trip, polished rock shot, Biome 2 shot, rock stumble, and stage 5 bouquet
      if (
        capturedMudShot &&
        capturedPolishedRockShot &&
        capturedBiome2Shot &&
        rockDroppedFlowerVerified &&
        maxBouquetStageSeen >= 5
      ) {
        break;
      }
      if (snap.distance >= 4650 || ['idle', 'cutscene', 'ended'].includes(snap.phase)) {
        break;
      }

      const now = Date.now();

      // Execute scheduled mid-air double jump
      if (pendingDoubleJumpAt > 0 && now >= pendingDoubleJumpAt) {
        pendingDoubleJumpAt = 0;
        if (snap.jumpCount === 1 && !snap.isGrounded) {
          await page.keyboard.press('Space');
        }
      }

      if (snap.phase === 'running' && snap.isGrounded && now - lastJumpAt > 260) {
        const nextRootOrPuddle = snap.upcomingObstacles.find(
          (o) => (o.type === 'root' || o.type === 'puddle') && o.dx >= 6 && o.dx <= 22
        );
        const nextRock = snap.upcomingObstacles.find(
          (o) => o.type === 'rock' && o.dx >= 6 && o.dx <= 20
        );
        const nextHighFlower = snap.upcomingFlowers.find(
          (f) => (f.type === 'sakura' || f.type === 'uchiha_iris' || f.value >= 2 || f.y >= 32) && f.dx >= 8 && f.dx <= 34
        );
        const nextMidFlower = snap.upcomingFlowers.find(
          (f) => f.y >= 12 && f.y < 32 && f.dx >= 8 && f.dx <= 24
        );

        // Decide whether to intentionally take a mud hit (once Naruto holds a bouquet >= stage 2, or after 2400m)
        const wantIntentionalMudHit = !capturedMudShot && (snap.bouquetStage >= 2 || snap.distance > 2400);
        // Decide whether to intentionally hit ONE rock (once flowerScore >= 2 and not currently trying to hit mud)
        const wantIntentionalRockHit = !testedRockStumble && snap.flowerScore >= 2 && capturedMudShot;

        if (nextRootOrPuddle) {
          if (wantIntentionalMudHit) {
            // Stay grounded so Naruto trips on the root into the mud puddle!
          } else {
            await page.keyboard.press('Space');
            lastJumpAt = now;
            pendingDoubleJumpAt = now + 210;
          }
        } else if (nextRock) {
          if (wantIntentionalRockHit) {
            // Stay grounded to hit this single rock and verify -1 flower without Game Over
            testedRockStumble = true;
            const scoreBefore = snap.flowerScore;
            await expect.poll(async () => {
              return await page.evaluate(() => window.__GAME__.getState().flowerScore);
            }, { timeout: 3000 }).toBeLessThan(scoreBefore);
            const afterRock = await page.evaluate(() => window.__GAME__.getState());
            expect(afterRock.flowerScore).toBe(Math.max(0, scoreBefore - 1));
            expect(['running', 'stumbling', 'tripping']).toContain(afterRock.phase);
            rockDroppedFlowerVerified = true;
          } else {
            await page.keyboard.press('Space');
            lastJumpAt = now;
          }
        } else if (nextHighFlower) {
          await page.keyboard.press('Space');
          lastJumpAt = now;
          pendingDoubleJumpAt = now + 210;
        } else if (nextMidFlower) {
          await page.keyboard.press('Space');
          lastJumpAt = now;
        }
      }

      await page.waitForTimeout(35);
    }

    // Fallback screenshot capture for Biome 2 if bouquetStage was < 2 when passing 1900m
    if (!capturedBiome2Shot) {
      await page.evaluate(() => window.__GAME__.restart());
      await page.waitForTimeout(100);
      // Fast-advance run into Biome 2 or wait until glade if needed
      const b2Start = Date.now();
      while (Date.now() - b2Start < 22_000) {
        const st = await page.evaluate(() => window.__GAME__.getState());
        if (st.biomeId === 'glade' && st.distance > 1850) {
          await page.screenshot({ path: shotPath('02_biome2_glade_run.png'), fullPage: false });
          capturedBiome2Shot = true;
          break;
        }
        // Jump for flowers along the way
        const shouldJump = await page.evaluate(() => {
          const s = window.__GAME__.getState();
          const getX = (e) => e?.x ?? e?.worldX ?? e?.distance ?? 0;
          const obs = (s.obstacles || []).some((o) => !o.hit && getX(o) - s.distance > 8 && getX(o) - s.distance < 26);
          const fl = (s.flowers || []).some((f) => !f.collected && getX(f) - s.distance > 10 && getX(f) - s.distance < 34 && (f.y ?? 0) > 0.5);
          return s.isGrounded && (obs || fl);
        });
        if (shouldJump) {
          await page.keyboard.press('Space');
          await page.waitForTimeout(170);
          await page.keyboard.press('Space');
        }
        await page.waitForTimeout(45);
      }
    }

    // If stage 5 wasn't reached yet because of intentional mud/rock hits, run a dedicated flower-collection sprint
    if (maxBouquetStageSeen < 5 || !rockDroppedFlowerVerified) {
      await page.evaluate(() => window.__GAME__.restart());
      const sprintStart = Date.now();
      let lastSprintJump = 0;
      let sprintDoubleAt = 0;

      while (Date.now() - sprintStart < 68_000) {
        const st = await page.evaluate(() => {
          const s = window.__GAME__.getState();
          const getX = (e) => e?.x ?? e?.worldX ?? e?.distance ?? 0;
          const getY = (e) => e?.y ?? e?.worldY ?? e?.height ?? 0;
          return {
            phase: s.phase,
            distance: s.distance,
            isGrounded: s.isGrounded,
            jumpCount: s.jumpCount,
            flowerScore: s.flowerScore,
            bouquetStage: s.bouquetStage,
            obs: (s.obstacles || [])
              .filter((o) => !o.hit && getX(o) - s.distance > 6 && getX(o) - s.distance < 22)
              .map((o) => ({ type: o.type, dx: getX(o) - s.distance })),
            fls: (s.flowers || [])
              .filter((f) => !f.collected && getX(f) - s.distance > 8 && getX(f) - s.distance < 34)
              .map((f) => ({ type: f.type, dx: getX(f) - s.distance, y: getY(f), value: f.value })),
          };
        });

        if (st.bouquetStage > maxBouquetStageSeen) {
          maxBouquetStageSeen = st.bouquetStage;
        }
        if (maxBouquetStageSeen >= 5 && rockDroppedFlowerVerified) {
          break;
        }
        if (st.distance >= 4650 || ['idle', 'cutscene', 'ended'].includes(st.phase)) {
          break;
        }

        const now = Date.now();
        if (sprintDoubleAt > 0 && now >= sprintDoubleAt) {
          sprintDoubleAt = 0;
          if (st.jumpCount === 1 && !st.isGrounded) {
            await page.keyboard.press('Space');
          }
        }

        if (st.phase === 'running' && st.isGrounded && now - lastSprintJump > 250) {
          const rock = st.obs.find((o) => o.type === 'rock');
          if (rock && !rockDroppedFlowerVerified && st.flowerScore >= 13) {
            const before = st.flowerScore;
            await expect.poll(async () => {
              return await page.evaluate(() => window.__GAME__.getState().flowerScore);
            }, { timeout: 3000 }).toBeLessThan(before);
            rockDroppedFlowerVerified = true;
          } else if (st.obs.length > 0) {
            await page.keyboard.press('Space');
            lastSprintJump = now;
            sprintDoubleAt = now + 210;
          } else if (st.fls.some((f) => f.type === 'sakura' || f.type === 'uchiha_iris' || f.value >= 2 || f.y >= 32)) {
            await page.keyboard.press('Space');
            lastSprintJump = now;
            sprintDoubleAt = now + 210;
          } else if (st.fls.some((f) => f.y >= 12 && f.y < 32)) {
            await page.keyboard.press('Space');
            lastSprintJump = now;
          }
        }
        await page.waitForTimeout(35);
      }
    }

    // Verify all gameplay assertions from live run
    expect(sawTrippingPhase, 'Expected root+puddle collision to trigger tripping phase').toBe(true);
    expect(sawFaceplantAnim, 'Expected clumsy fall to reach faceplant animation').toBe(true);
    expect(sawDattebayoBubble, 'Expected Naruto «Даттебайо» speech bubble on mud trip').toBe(true);
    expect(capturedMudShot, 'Expected mud faceplant screenshot to be captured').toBe(true);
    expect(capturedPolishedRockShot, 'Expected polished hazard rock & calm forest screenshot to be captured').toBe(true);
    expect(capturedBiome2Shot, 'Expected Biome 2 screenshot to be captured').toBe(true);
    expect(maxBouquetStageSeen, 'Expected flower pickups in gameplay to grow bouquetStage up to 5').toBe(5);
    expect(rockDroppedFlowerVerified, 'Expected rock stumble to drop 1 flower without Game Over').toBe(true);

    // Confirm run never enters Game Over and Naruto keeps advancing after stumbles/mud
    const postRunState = await page.evaluate(() => window.__GAME__.getState());
    expect(postRunState.phase).not.toBe('gameover');

    errors.assertClean();
  });

  test('3. All 5 endings play full cutscenes by the reflective lake and unlock 5/5 cards in Endings Memory Album', async ({ page }) => {
    const errors = attachZeroErrorMonitors(page);

    await page.goto('/');
    await page.evaluate(() => localStorage.removeItem('naruto_sasuke_endings_v1'));
    await page.reload();

    const startBtn = page.getByTestId('start-btn');
    await expect(startBtn).toBeVisible();
    await startBtn.click();

    const endingScenarios = [
      {
        expectedId: 'kiss_clean',
        flowerScore: 14,
        mudHits: 0,
        expectedTitleRegex: /Поцелуй у озера|Идеальное свидание/i,
        cutsceneShot: '04_ending_lake_cutscene.png',
        cutsceneCaptureDelayMs: 3480,
      },
      {
        expectedId: 'mud_knight',
        flowerScore: 14,
        mudHits: 4,
        expectedTitleRegex: /Грязевой рыцарь/i,
        cutsceneShot: '04b_mud_knight_cutscene.png',
        cutsceneCaptureDelayMs: 5600,
      },
      {
        expectedId: 'hold_hands',
        flowerScore: 6,
        mudHits: 1,
        expectedTitleRegex: /Крепко за руку|Тёплая встреча/i,
      },
      {
        expectedId: 'dry_distant',
        flowerScore: 3,
        mudHits: 4,
        expectedTitleRegex: /сухое приветствие|Социальная дистанция/i,
      },
      {
        expectedId: 'empty_handed',
        flowerScore: 0,
        mudHits: 0,
        expectedTitleRegex: /Зато прибежал сам/i,
      },
    ];

    for (let i = 0; i < endingScenarios.length; i++) {
      const scenario = endingScenarios[i];

      if (i > 0) {
        const restartBtn = page.getByTestId('restart-btn');
        if (await restartBtn.isVisible()) {
          await restartBtn.click();
        } else {
          await page.evaluate(() => window.__GAME__.restart());
        }
        await expect(page.getByTestId('ending-modal')).toBeHidden();
      }

      // Trigger deterministic finish right before Sasuke by Biome 3 reflective lake
      await page.evaluate(
        ({ flowerScore, mudHits }) => {
          window.__GAME__.forceFinishWith({ flowerScore, mudHits });
        },
        { flowerScore: scenario.flowerScore, mudHits: scenario.mudHits }
      );

      // Verify Naruto meets Sasuke and resolves the exact expected endingId
      await expect.poll(async () => {
        return await page.evaluate(() => window.__GAME__.getState().endingId);
      }, { timeout: 6000 }).toBe(scenario.expectedId);

      // Verify we are in Biome 3 ('lake')
      const cutsceneState = await page.evaluate(() => window.__GAME__.getState());
      expect(cutsceneState.biomeId).toBe('lake');

      // Capture Lake Cutscene screenshots mid-animation (hearts / speech bubble / water reflection)
      if (scenario.cutsceneShot) {
        await page.waitForTimeout(scenario.cutsceneCaptureDelayMs);
        await page.screenshot({ path: shotPath(scenario.cutsceneShot), fullPage: false });
      }

      // Wait for full cutscene animation to complete and Endings Memory Album modal to open
      const endingModal = page.getByTestId('ending-modal');
      await expect(endingModal).toBeVisible({ timeout: 18_000 });
      await expect(endingModal).toContainText(scenario.expectedTitleRegex);
    }

    // Verify ALL 5/5 endings are persisted in localStorage and displayed unlocked in the Album modal
    const unlockedIds = await page.evaluate(() => {
      const raw = localStorage.getItem('naruto_sasuke_endings_v1');
      return raw ? JSON.parse(raw) : [];
    });
    expect(unlockedIds).toEqual(
      expect.arrayContaining(['kiss_clean', 'mud_knight', 'hold_hands', 'dry_distant', 'empty_handed'])
    );
    expect(unlockedIds.length).toBe(5);

    const endingModal = page.getByTestId('ending-modal');
    await expect(endingModal).toContainText(/5\s*\/\s*5/);
    await expect(endingModal).toContainText(/Поцелуй у озера/i);
    await expect(endingModal).toContainText(/Грязевой рыцарь/i);
    await expect(endingModal).toContainText(/Крепко за руку/i);
    await expect(endingModal).toContainText(/сухое приветствие/i);
    await expect(endingModal).toContainText(/Зато прибежал сам/i);

    // Capture full 5/5 Endings Memory Album screenshot
    await page.waitForTimeout(250);
    await page.screenshot({ path: shotPath('05_endings_album_5_of_5.png'), fullPage: false });

    errors.assertClean();
  });
});
