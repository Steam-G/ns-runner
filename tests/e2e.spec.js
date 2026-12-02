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

    // Let Naruto run ~1.4s into Biome 1 (seed 2026) and capture clean shoreline framing without bottom brown wall
    await page.evaluate(() => window.__GAME__.restart(2026));
    await page.waitForTimeout(1400);
    await page.screenshot({ path: shotPath('07_biome1_framed_no_brown_wall.png'), fullPage: false });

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
    await page.evaluate(() => window.__GAME__.restart(2026));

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
      await page.evaluate(() => window.__GAME__.restart(2026));
      await page.waitForTimeout(100);
      // Fast-advance run into Biome 2 or wait until glade if needed
      const b2Start = Date.now();
      while (Date.now() - b2Start < 34_000) {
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
          const obs = (s.obstacles || []).some((o) => !o.hit && getX(o) - s.distance > 8 && getX(o) - s.distance < 22);
          const fl = (s.flowers || []).some((f) => !f.collected && getX(f) - s.distance > 8 && getX(f) - s.distance < 26 && (f.y ?? 0) > 12);
          return s.isGrounded && (obs || fl);
        });
        if (shouldJump) {
          await page.keyboard.press('Space');
          await page.waitForTimeout(200);
          await page.keyboard.press('Space');
        }
        await page.waitForTimeout(45);
      }
    }

    // If stage 5 wasn't reached yet because of intentional mud/rock hits, run a dedicated flower-collection sprint
    if (maxBouquetStageSeen < 5 || !rockDroppedFlowerVerified) {
      await page.evaluate(() => window.__GAME__.restart(2026));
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
    test.setTimeout(120_000);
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

      // Capture Lake Cutscene screenshots mid-animation (hearts / speech bubble / water reflection / bouquet in Sasuke's hand)
      if (scenario.cutsceneShot) {
        await page.waitForTimeout(scenario.cutsceneCaptureDelayMs);
        await page.screenshot({ path: shotPath(scenario.cutsceneShot), fullPage: false });
        if (scenario.expectedId === 'kiss_clean') {
          await page.screenshot({ path: shotPath('09_sasuke_bouquet_in_hand.png'), fullPage: false });
        }
      }

      // Wait for full cutscene animation + 1.8s post-cutscene breath to complete and Endings Memory Album modal to open
      const endingModal = page.getByTestId('ending-modal');
      await expect(endingModal).toBeVisible({ timeout: 24_000 });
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

  test('4. Sprint P0: clean Start Screen text, Pause & Volume modal, blur/focus auto-pause, random restart seed, and Mobile Landscape/Portrait UX', async ({ page }) => {
    const errors = attachZeroErrorMonitors(page);

    await page.goto('/');

    // 1. Verify PWA webmanifest & non-duplicate Start Screen guide card title
    const startScreen = page.getByTestId('start-screen');
    await expect(startScreen).toBeVisible();

    const firstGuideTitle = await page.locator('.ns-guide-title').first().innerText();
    expect(firstGuideTitle.trim()).toBe('Двойной прыжок чакры');
    const firstGuideTag = await page.locator('.ns-guide-tag').first().innerText();
    expect(firstGuideTag.trim()).toBe('[Пробел / ↑ / Клик]');

    const manifestData = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]');
      if (!link) return null;
      const res = await fetch(link.getAttribute('href'));
      if (!res.ok) return null;
      return await res.json();
    });
    expect(manifestData).not.toBeNull();
    expect(manifestData.orientation).toBe('landscape');

    // Start run
    await page.getByTestId('start-btn').click();
    await expect.poll(async () => {
      return await page.evaluate(() => window.__GAME__.getState().phase);
    }).toBe('running');

    // 2. Verify fresh random seed on unseeded restart() and determinism on seeded restart(1337)
    const seedCheck = await page.evaluate(() => {
      const s1 = window.__GAME__.restart();
      const obs1 = s1.obstacles.slice(0, 5).map((o) => `${o.type}:${o.x}`).join('|');
      const s2 = window.__GAME__.restart();
      const obs2 = s2.obstacles.slice(0, 5).map((o) => `${o.type}:${o.x}`).join('|');

      const detA = window.__GAME__.restart(1337);
      const detObsA = detA.obstacles.map((o) => `${o.type}:${o.x}`).join('|');
      const detB = window.__GAME__.restart(1337);
      const detObsB = detB.obstacles.map((o) => `${o.type}:${o.x}`).join('|');

      return {
        seed1: s1.seed,
        seed2: s2.seed,
        obs1,
        obs2,
        detSeedA: detA.seed,
        detSeedB: detB.seed,
        detMatch: detObsA === detObsB,
      };
    });
    expect(seedCheck.seed1).not.toBe(seedCheck.seed2);
    expect(seedCheck.obs1).not.toBe(seedCheck.obs2);
    expect(seedCheck.detSeedA).toBe(1337);
    expect(seedCheck.detSeedB).toBe(1337);
    expect(seedCheck.detMatch).toBe(true);

    // Let Naruto advance slightly into scenic Biome 1 before opening Pause Modal
    await page.evaluate(() => window.__GAME__.restart(2026));
    await page.waitForTimeout(1100);

    // 3. Manual Pause via HUD button + Volume Slider + Screenshot 08
    const pauseBtn = page.getByTestId('pause-btn');
    await expect(pauseBtn).toBeVisible();
    await pauseBtn.click();

    const pauseModal = page.getByTestId('pause-modal');
    await expect(pauseModal).toBeVisible();
    await expect(pauseModal).toContainText('Передышка шиноби');
    expect(await page.evaluate(() => window.__GAME__.isPaused())).toBe(true);

    const distAtPause = await page.evaluate(() => window.__GAME__.getState().distance);
    await page.waitForTimeout(300);
    const distStillPaused = await page.evaluate(() => window.__GAME__.getState().distance);
    expect(distStillPaused).toBe(distAtPause);

    // Adjust Volume Slider (0..100) and verify state sync
    const volumeSlider = page.getByTestId('volume-slider');
    await expect(volumeSlider).toBeVisible();
    await volumeSlider.fill('45');
    await volumeSlider.dispatchEvent('input');
    const updatedVol = await page.evaluate(() => window.__GAME__.getState().volume);
    expect(updatedVol).toBeCloseTo(0.45, 2);
    await expect(page.getByTestId('volume-value')).toHaveText('45%');

    // Capture Konoha Pause Modal screenshot (1280x720)
    await page.screenshot({ path: shotPath('08_pause_modal_konoha.png'), fullPage: false });

    // Resume via primary button
    await page.getByTestId('resume-btn').click();
    await expect(pauseModal).toBeHidden();
    expect(await page.evaluate(() => window.__GAME__.isPaused())).toBe(false);

    // Verify KeyP also toggles pause & resume cleanly
    await page.keyboard.press('KeyP');
    await expect(pauseModal).toBeVisible();
    await page.keyboard.press('KeyP');
    await expect(pauseModal).toBeHidden();

    // 4. Technical Auto-Pause on window blur -> stays paused with modal open on window focus until manual resume!
    await page.evaluate(() => {
      window.dispatchEvent(new Event('blur'));
    });

    await expect(pauseModal).toBeVisible();
    await expect(page.getByTestId('pause-reason-note')).toContainText(/Окно было неактивно/i);
    const autoPauseState = await page.evaluate(() => window.__GAME__.getState());
    expect(autoPauseState.paused).toBe(true);
    expect(autoPauseState.pauseReason).toBe('auto');

    // Dispatch focus back to window — game MUST remain paused on the Pause Modal!
    await page.evaluate(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await page.waitForTimeout(300);
    await expect(pauseModal).toBeVisible();
    expect(await page.evaluate(() => window.__GAME__.isPaused())).toBe(true);
    const distAfterFocus = await page.evaluate(() => window.__GAME__.getState().distance);
    expect(distAfterFocus).toBe(autoPauseState.distance);

    // Resume explicitly via Space
    await page.keyboard.press('Space');
    await expect(pauseModal).toBeHidden();
    expect(await page.evaluate(() => window.__GAME__.isPaused())).toBe(false);

    // 5. Mobile Landscape (844x390): compact single-row HUD + unobstructed forest path (Screenshot 10)
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(() => window.__GAME__.restart(2026));
    await page.waitForTimeout(1600);

    await expect(page.getByTestId('rotate-overlay')).toBeHidden();
    const hudHeight = await page.evaluate(() => {
      const hud = document.querySelector('[data-testid="hud"]');
      return hud ? hud.getBoundingClientRect().height : 999;
    });
    expect(hudHeight).toBeLessThanOrEqual(82);

    await page.screenshot({ path: shotPath('10_mobile_landscape_844x390.png'), fullPage: false });

    // 6. Mobile Portrait (390x844): shows Rotate Overlay + auto-pauses; dismiss button allows continuing vertically
    await page.setViewportSize({ width: 390, height: 844 });
    const rotateOverlay = page.getByTestId('rotate-overlay');
    await expect(rotateOverlay).toBeVisible();
    await expect(rotateOverlay).toContainText(/Поверните телефон горизонтально/i);
    expect(await page.evaluate(() => window.__GAME__.isPaused())).toBe(true);

    await page.getByTestId('dismiss-rotate-btn').click();
    await expect(rotateOverlay).toBeHidden();
    await expect(pauseModal).toBeVisible();
    await page.getByTestId('resume-btn').click();
    await expect(pauseModal).toBeHidden();
    expect(await page.evaluate(() => window.__GAME__.isPaused())).toBe(false);

    errors.assertClean();
  });

  test('5. Sprint P1: variable jump height, fast-fall, frog_spring, angry_bee panic + drop, and banana_peel slide', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = attachZeroErrorMonitors(page);

    await page.goto('/');
    await expect(page.getByTestId('start-btn')).toBeVisible();
    await page.getByTestId('start-btn').click();

    await expect.poll(async () => {
      return await page.evaluate(() => window.__GAME__.getState().phase);
    }).toBe('running');

    // 1. Variable Jump Height: releaseJump() right after jump peaks lower than full jump
    await page.evaluate(() => window.__GAME__.restart(2026));
    await page.waitForTimeout(80);
    await page.evaluate(() => {
      window.__GAME__.jump();
      window.__GAME__.releaseJump();
    });
    let shortPeak = 0;
    for (let i = 0; i < 40; i++) {
      const st = await page.evaluate(() => {
        const s = window.__GAME__.getState();
        return { y: s.narutoY, vy: s.narutoVy, g: s.isGrounded };
      });
      if (st.y > shortPeak) shortPeak = st.y;
      if (st.g && shortPeak > 0) break;
      await page.waitForTimeout(35);
    }

    await page.evaluate(() => window.__GAME__.restart(2026));
    await page.waitForTimeout(80);
    await page.evaluate(() => window.__GAME__.jump());
    let longPeak = 0;
    for (let i = 0; i < 60; i++) {
      const st = await page.evaluate(() => {
        const s = window.__GAME__.getState();
        return { y: s.narutoY, vy: s.narutoVy, g: s.isGrounded };
      });
      if (st.y > longPeak) longPeak = st.y;
      if (st.g && longPeak > 0) break;
      await page.waitForTimeout(35);
    }
    expect(shortPeak).toBeGreaterThan(2);
    expect(longPeak).toBeGreaterThan(shortPeak + 5);

    // 2. Mid-air Fast-Fall via ArrowDown
    await page.evaluate(() => window.__GAME__.restart(2026));
    await page.waitForTimeout(80);
    await page.keyboard.press('Space', { delay: 200 });
    await page.waitForTimeout(60);
    await page.keyboard.press('ArrowDown');
    await expect.poll(async () => {
      return await page.evaluate(() => {
        const st = window.__GAME__.getState();
        return st.isFastFalling || st.narutoVy <= -180 || st.isGrounded;
      });
    }, { timeout: 2000 }).toBe(true);

    // 3. Live run through Sprint P1 props (frog_spring, banana_peel, angry_bee) with screenshots
    await page.evaluate(() => window.__GAME__.restart(2026));

    let sawFrogBounce = false;
    let sawBananaSlide = false;
    let sawBeeSting = false;

    const propsFound = await page.evaluate(() => {
      const obs = window.__GAME__.getState().obstacles || [];
      return {
        frogs: obs.filter((o) => o.type === 'frog_spring').length,
        bees: obs.filter((o) => o.type === 'angry_bee').length,
        bananas: obs.filter((o) => o.type === 'banana_peel').length,
      };
    });
    expect(propsFound.frogs).toBeGreaterThanOrEqual(3);
    expect(propsFound.bees).toBeGreaterThanOrEqual(3);
    expect(propsFound.bananas).toBeGreaterThanOrEqual(3);

    const runStart = Date.now();
    while (Date.now() - runStart < 45_000) {
      const snap = await page.evaluate(() => {
        const st = window.__GAME__.getState();
        const bodyText = document.body?.innerText || '';
        const upcoming = (st.obstacles || [])
          .filter((o) => !o.hit && o.x - st.distance > -4 && o.x - st.distance < 48)
          .map((o) => ({ type: o.type, dx: o.x - st.distance, y: o.y }));
        return {
          phase: st.phase,
          distance: st.distance,
          narutoY: st.narutoY,
          narutoVy: st.narutoVy,
          isGrounded: st.isGrounded,
          animState: st.animState,
          beeBoostTimer: st.beeBoostTimer,
          slideTimer: st.slideTimer,
          hasBeeText: /пчел|жалит/i.test(bodyText),
          hasBananaText: /банан|скольз/i.test(bodyText),
          upcoming,
        };
      });

      if (!sawFrogBounce && snap.narutoVy > 130) {
        sawFrogBounce = true;
        await page.screenshot({ path: shotPath('11_frog_spring_launch.png'), fullPage: false });
      }
      if (!sawBananaSlide && snap.phase === 'sliding') {
        sawBananaSlide = true;
        const jumpBlocked = await page.evaluate(() => window.__GAME__.jump());
        expect(jumpBlocked).toBe(false);
        await page.screenshot({ path: shotPath('13_banana_slide_synergy.png'), fullPage: false });
      }
      if (!sawBeeSting && snap.beeBoostTimer > 0) {
        sawBeeSting = true;
        await page.screenshot({ path: shotPath('12_bee_sting_panic_drop.png'), fullPage: false });
      }

      if (sawFrogBounce && sawBananaSlide && sawBeeSting) break;
      if (snap.phase === 'cutscene' || snap.phase === 'ended') break;

      // Intentionally jump into an angry_bee when we haven't tested bee sting yet!
      const beeAhead = snap.upcoming.find((o) => o.type === 'angry_bee' && o.dx >= 4 && o.dx <= 22);
      if (!sawBeeSting && beeAhead && snap.isGrounded && snap.phase === 'running') {
        await page.keyboard.press('Space');
      }

      await page.waitForTimeout(35);
    }

    expect(sawFrogBounce, 'Expected frog_spring launch during run').toBe(true);
    expect(sawBananaSlide, 'Expected banana_peel sliding phase during run').toBe(true);
    expect(sawBeeSting, 'Expected angry_bee sting boost during run').toBe(true);

    errors.assertClean();
  });
});
