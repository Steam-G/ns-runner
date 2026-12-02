import { describe, expect, it, beforeEach } from 'vitest';
import {
  ALL_ENDINGS_META,
  BANANA_SLIDE_DURATION,
  BEE_STING_BOOST_DURATION,
  BEE_STING_SPEED_MULTIPLIER,
  CLEAR_RUNWAY_START,
  ENDINGS_STORAGE_KEY,
  EndingsPersistence,
  FAST_FALL_VELOCITY,
  FROG_BOUNCE_VELOCITY,
  GameplayManager,
  ROCK_STUMBLE_DURATION,
  TRIP_FACEPLANT_END,
  TRIP_START_END,
  TRIP_TOTAL_DURATION,
  generateTrack,
  resolveEnding,
} from '../src/gameplay/index.js';
import { ENDINGS, RUN_DISTANCE, getBouquetStage, getDirtLevel } from '../src/constants.js';

describe('Gameplay Module — Naruto & Sasuke: Path to the Heart', () => {
  describe('Bouquet & Dirtiness Thresholds', () => {
    it('maps flowerScore accurately to bouquetStage 0..5', () => {
      expect(getBouquetStage(0)).toBe(0);
      expect(getBouquetStage(1)).toBe(1);
      expect(getBouquetStage(2)).toBe(1);
      expect(getBouquetStage(3)).toBe(2);
      expect(getBouquetStage(5)).toBe(2);
      expect(getBouquetStage(6)).toBe(3);
      expect(getBouquetStage(8)).toBe(3);
      expect(getBouquetStage(9)).toBe(4);
      expect(getBouquetStage(11)).toBe(4);
      expect(getBouquetStage(12)).toBe(5);
      expect(getBouquetStage(24)).toBe(5);
    });

    it('maps mudHits accurately to dirtLevel 0..3 capped at 3', () => {
      expect(getDirtLevel(0)).toBe(0);
      expect(getDirtLevel(1)).toBe(1);
      expect(getDirtLevel(2)).toBe(2);
      expect(getDirtLevel(3)).toBe(3);
      expect(getDirtLevel(6)).toBe(3);
    });
  });

  describe('TrackGenerator', () => {
    it('generates deterministic seeded track with 20..24 flowers, >=5 root+puddle pairs, and clear runway after 4500', () => {
      const t1 = generateTrack({ seed: 1337 });
      const t2 = generateTrack({ seed: 1337 });
      expect(t1).toEqual(t2);

      expect(t1.sasukeWorldX).toBe(RUN_DISTANCE);
      expect(t1.flowers.length).toBeGreaterThanOrEqual(20);
      expect(t1.flowers.length).toBeLessThanOrEqual(24);

      const roots = t1.obstacles.filter((o) => o.type === 'root');
      const puddles = t1.obstacles.filter((o) => o.type === 'puddle');
      const rocks = t1.obstacles.filter((o) => o.type === 'rock');

      expect(roots.length).toBeGreaterThanOrEqual(5);
      expect(puddles.length).toBe(roots.length);
      expect(rocks.length).toBeGreaterThanOrEqual(4);

      // Every root sits right before its paired mud puddle
      for (const root of roots) {
        const pairedPuddle = puddles.find((p) => p.pairId === root.pairId);
        expect(pairedPuddle).toBeDefined();
        expect(pairedPuddle.x).toBeGreaterThan(root.x);
        expect(pairedPuddle.x - root.x).toBeLessThanOrEqual(25);
      }

      // Clear lakeside runway after 4500
      for (const obs of t1.obstacles) {
        expect(obs.x + obs.width).toBeLessThan(CLEAR_RUNWAY_START);
      }
      for (const flower of t1.flowers) {
        expect(flower.x).toBeLessThan(CLEAR_RUNWAY_START);
      }

      // Spans all 3 biomes and includes high-branch +2 rare flowers
      const biomes = new Set(t1.flowers.map((f) => f.biomeId));
      expect(biomes.has('thicket')).toBe(true);
      expect(biomes.has('glade')).toBe(true);
      expect(biomes.has('lake')).toBe(true);

      const highFlowers = t1.flowers.filter((f) => f.highBranch);
      expect(highFlowers.length).toBeGreaterThanOrEqual(6);
      expect(highFlowers.every((f) => f.value === 2)).toBe(true);

      // All flowers sit above standing Naruto height (13.0) so grounded run never auto-collects
      expect(t1.flowers.every((f) => f.y >= 16)).toBe(true);
    });

    it('reset() without args picks a fresh seed & changes obstacle layout, while reset(1337) stays 100% deterministic', () => {
      const gm = new GameplayManager();
      const firstSeed = gm.getState().seed;
      expect(typeof firstSeed).toBe('number');
      expect(firstSeed).toBeGreaterThan(0);

      // Collect layouts across several unseeded resets to verify genuine track variety
      const seenSeeds = new Set([firstSeed]);
      const seenObstacleSignatures = new Set([
        gm.getState().obstacles.map((o) => `${o.type}@${o.x}`).join('|'),
      ]);

      for (let i = 0; i < 5; i++) {
        const snap = gm.reset();
        seenSeeds.add(snap.seed);
        seenObstacleSignatures.add(
          snap.obstacles.map((o) => `${o.type}@${o.x}`).join('|'),
        );
      }
      expect(seenSeeds.size).toBe(6);
      expect(seenObstacleSignatures.size).toBeGreaterThan(1);

      // Explicit reset(1337) restores exact deterministic layout every time
      const detA = gm.reset(1337);
      const detB = gm.reset(1337);
      expect(detA.seed).toBe(1337);
      expect(detB.seed).toBe(1337);
      expect(detA.obstacles).toEqual(detB.obstacles);
      expect(detA.flowers).toEqual(detB.flowers);

      // Verify all track invariants hold across 20 diverse seeds
      for (let s = 1; s <= 20; s++) {
        const track = generateTrack({ seed: s * 7919 });
        expect(track.flowers.length).toBeGreaterThanOrEqual(20);
        expect(track.flowers.length).toBeLessThanOrEqual(24);
        expect(track.flowers.every((f) => f.y >= 16 && f.x < CLEAR_RUNWAY_START)).toBe(true);
        expect(track.obstacles.every((o) => o.x + o.width < CLEAR_RUNWAY_START)).toBe(true);
      }
    });
  });

  describe('Single Jump, Chakra Double Jump, Coyote Time & Jump Buffer', () => {
    it('performs ground jump (jumpCount=1) and mid-air Chakra Double Jump (jumpCount=2), blocking triple jump', () => {
      const gm = new GameplayManager({ seed: 42 });
      gm.start();

      // Ground single jump
      expect(gm.jump()).toBe(true);
      expect(gm.getState().jumpCount).toBe(1);
      expect(gm.getState().isGrounded).toBe(false);
      expect(gm.getState().animState).toBe('jump');

      const step1 = gm.update(0.15);
      expect(step1.events.some((e) => e.type === 'jump')).toBe(true);
      const singleJumpMidY = step1.stateSnapshot.narutoY;
      expect(singleJumpMidY).toBeGreaterThan(10);

      // Mid-air Chakra Double Jump
      expect(gm.jump()).toBe(true);
      expect(gm.getState().jumpCount).toBe(2);
      expect(gm.getState().animState).toBe('double_jump');

      // Triple jump is disallowed while airborne
      expect(gm.jump()).toBe(false);
      expect(gm.getState().jumpCount).toBe(2);

      const step2 = gm.update(0.35);
      expect(step2.events.some((e) => e.type === 'double_jump')).toBe(true);
      expect(step2.stateSnapshot.narutoY).toBeGreaterThan(38);

      // Eventually lands cleanly back on ground
      const step3 = gm.update(1.2);
      expect(step3.stateSnapshot.isGrounded).toBe(true);
      expect(step3.stateSnapshot.narutoY).toBe(0);
      expect(step3.stateSnapshot.jumpCount).toBe(0);
    });

    it('supports ~100ms coyote time and ~100ms landing jump buffer', () => {
      const gm = new GameplayManager({ seed: 42 });
      gm.start();

      // Coyote time: step off ledge without jumping, jump within 80ms -> valid single jump
      gm.notifySteppedOffLedge(3);
      gm.update(0.06);
      expect(gm.getState().isGrounded).toBe(false);
      expect(gm.jump()).toBe(true);
      expect(gm.getState().jumpCount).toBe(1);

      // Consume double jump, fall almost to ground, press jump ~60ms before landing -> buffered jump fires on landing!
      gm.update(0.1);
      expect(gm.jump()).toBe(true); // double jump
      expect(gm.getState().jumpCount).toBe(2);

      // Advance until falling close to ground (narutoY < 6, narutoVy < 0)
      while (gm.getState().narutoY > 5 || gm.getState().narutoVy >= 0) {
        gm.update(1 / 60);
      }
      expect(gm.getState().isGrounded).toBe(false);

      // Press jump slightly early while jumpCount === 2 -> buffered!
      expect(gm.jump()).toBe(false);

      // Step forward ~0.08s through landing -> buffered single jump automatically triggers!
      const afterLand = gm.update(0.08);
      expect(afterLand.events.some((e) => e.type === 'land')).toBe(true);
      expect(afterLand.events.some((e) => e.type === 'jump')).toBe(true);
      expect(afterLand.stateSnapshot.jumpCount).toBe(1);
      expect(afterLand.stateSnapshot.isGrounded).toBe(false);
    });

    it('requires Chakra Double Jump to reach high tree-branch rare flowers (+2)', () => {
      // Pick a root+puddle combo without a frog_spring trampoline right in front of it
      const gmSingle = new GameplayManager({ seed: 2026 });
      gmSingle.start();
      const frogs = gmSingle.getState().obstacles.filter((o) => o.type === 'frog_spring');
      const firstRoot = gmSingle
        .getState()
        .obstacles.find(
          (o) => o.type === 'root' && !frogs.some((fr) => Math.abs(fr.x - o.x) < 75),
        );
      expect(firstRoot).toBeDefined();
      const overheadFlower = gmSingle
        .getState()
        .flowers.find((f) => f.highBranch && Math.abs(f.x - (firstRoot.x + 18)) < 5);
      expect(overheadFlower).toBeDefined();

      // Place Naruto just before root and perform ONLY a single jump
      gmSingle.distance = firstRoot.x - 16;
      gmSingle.jump();
      gmSingle.update(0.8);
      expect(overheadFlower.collected).toBe(false);

      // Now repeat with Chakra Double Jump -> collects the +2 high-branch flower AND clears mud!
      const gmDouble = new GameplayManager({ seed: 2026 });
      gmDouble.start();
      const frogs2 = gmDouble.getState().obstacles.filter((o) => o.type === 'frog_spring');
      const root2 = gmDouble
        .getState()
        .obstacles.find(
          (o) => o.type === 'root' && !frogs2.some((fr) => Math.abs(fr.x - o.x) < 75),
        );
      const highFlower2 = gmDouble
        .getState()
        .flowers.find((f) => f.highBranch && Math.abs(f.x - (root2.x + 18)) < 5);

      gmDouble.distance = root2.x - 16;
      gmDouble.jump();
      gmDouble.update(0.16);
      gmDouble.jump(); // Chakra Double Jump!
      gmDouble.update(0.9);

      expect(highFlower2.collected).toBe(true);
      expect(gmDouble.getState().mudHits).toBe(0);
      expect(gmDouble.getState().flowerScore).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Root + Mud Puddle Clumsy Fall Sequence & Dirtiness Progression', () => {
    it('transitions through trip_start -> faceplant -> mud_recover -> running, increments dirtLevel 0..3, and NEVER loses bouquet', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();

      // Give Naruto a lush stage-4 bouquet beforehand
      gm.flowerScore = 10;
      gm.bouquetStage = getBouquetStage(10);

      const roots = gm.getState().obstacles.filter((o) => o.type === 'root');
      expect(roots.length).toBeGreaterThanOrEqual(4);

      // Hit 4 roots sequentially to verify dirtLevel rises 0 -> 1 -> 2 -> 3 -> 3 (clamped)
      const expectedDirtLevels = [1, 2, 3, 3];

      for (let i = 0; i < 4; i++) {
        const root = roots[i];
        // Clear flowers near this test slice so flowerScore stays purely controlled
        gm.flowers.forEach((f) => {
          if (Math.abs(f.x - root.x) < 60) f.collected = true;
        });

        gm.distance = root.x - 6;
        gm.narutoY = 0;
        gm.isGrounded = true;

        // Step into the root -> triggers 'tripping' + 'root_trip'
        const hitStep = gm.update(0.05);
        expect(hitStep.events.some((e) => e.type === 'root_trip')).toBe(true);
        expect(hitStep.stateSnapshot.phase).toBe('tripping');
        expect(hitStep.stateSnapshot.animState).toBe('trip_start');

        // Advance into faceplant window (0.30..0.80s) -> emits 'mud_faceplant' & increments mudHits
        const faceplantStep = gm.update(TRIP_START_END + 0.1);
        expect(faceplantStep.events.some((e) => e.type === 'mud_faceplant')).toBe(true);
        expect(faceplantStep.stateSnapshot.phase).toBe('tripping');
        expect(faceplantStep.stateSnapshot.animState).toBe('faceplant');
        expect(faceplantStep.stateSnapshot.mudHits).toBe(i + 1);
        expect(faceplantStep.stateSnapshot.dirtLevel).toBe(expectedDirtLevels[i]);

        // Bouquet is held straight up above the mud — zero flower loss!
        expect(faceplantStep.stateSnapshot.flowerScore).toBe(10);
        expect(faceplantStep.stateSnapshot.bouquetStage).toBe(4);

        // Advance into mud_recover window (0.80..1.15s)
        const recoverStep = gm.update(TRIP_FACEPLANT_END - TRIP_START_END);
        expect(recoverStep.stateSnapshot.phase).toBe('tripping');
        expect(recoverStep.stateSnapshot.animState).toBe('mud_recover');

        // Advance past 1.15s total -> back to 'running'!
        const resumeStep = gm.update(TRIP_TOTAL_DURATION - TRIP_FACEPLANT_END + 0.1);
        expect(resumeStep.stateSnapshot.phase).toBe('running');
        expect(resumeStep.stateSnapshot.animState).toBe('run');
        expect(resumeStep.stateSnapshot.flowerScore).toBe(10);
      }
    });

    it('also triggers clumsy mud fall if Naruto jumps over the root early and lands directly inside an unhit puddle', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();

      const puddle = gm.getState().obstacles.find((o) => o.type === 'puddle');
      const pairedRoot = gm.getState().obstacles.find((o) => o.pairId === puddle.pairId && o.type === 'root');
      pairedRoot.hit = true; // Pretend root was cleared, landing right in puddle

      gm.distance = puddle.x - 2;
      gm.narutoY = 0.5;
      gm.narutoVy = -20;
      gm.isGrounded = false;

      const slipStep = gm.update(0.05);
      expect(slipStep.events.some((e) => e.type === 'root_trip')).toBe(true);
      expect(slipStep.stateSnapshot.phase).toBe('tripping');

      const splatStep = gm.update(0.4);
      expect(splatStep.events.some((e) => e.type === 'mud_faceplant')).toBe(true);
      expect(splatStep.stateSnapshot.mudHits).toBe(1);
      expect(splatStep.stateSnapshot.dirtLevel).toBe(1);
    });
  });

  describe('Mossy Rock Stumble (No Game Over)', () => {
    it('stumbles briefly for 0.45s, drops 1 flower point (clamped at 0), and keeps running', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();

      const rocks = gm.getState().obstacles.filter((o) => o.type === 'rock');
      gm.flowers.forEach((f) => {
        f.collected = true;
      });

      // Case 1: With flowerScore = 3 (stage 2) -> drops to 2 (stage 1) and emits 'flower_dropped'
      gm.flowerScore = 3;
      gm.bouquetStage = getBouquetStage(3);
      gm.distance = rocks[0].x - 5;

      const hit1 = gm.update(0.06);
      expect(hit1.events.some((e) => e.type === 'rock_stumble')).toBe(true);
      expect(hit1.events.some((e) => e.type === 'flower_dropped')).toBe(true);
      expect(hit1.stateSnapshot.flowerScore).toBe(2);
      expect(hit1.stateSnapshot.bouquetStage).toBe(1);
      expect(hit1.stateSnapshot.animState).toBe('rock_stumble');

      // Recovers after 0.45s while still advancing forward
      const distDuringStumble = hit1.stateSnapshot.distance;
      const afterStumble = gm.update(ROCK_STUMBLE_DURATION + 0.05);
      expect(afterStumble.stateSnapshot.distance).toBeGreaterThan(distDuringStumble + 18);
      expect(afterStumble.stateSnapshot.phase).toBe('running');
      expect(afterStumble.stateSnapshot.animState).toBe('run');

      // Case 2: With flowerScore = 0 -> stays 0, does NOT emit 'flower_dropped', never Game Over
      gm.flowerScore = 0;
      gm.bouquetStage = 0;
      gm.distance = rocks[1].x - 5;

      const hit2 = gm.update(0.06);
      expect(hit2.events.some((e) => e.type === 'rock_stumble')).toBe(true);
      expect(hit2.events.some((e) => e.type === 'flower_dropped')).toBe(false);
      expect(hit2.stateSnapshot.flowerScore).toBe(0);
    });
  });

  describe('Full Run Guarantees & Secret Mud Knight Track Feasibility', () => {
    it('always reaches Sasuke at RUN_DISTANCE = 4800 with flowerScore === 0 on a zero-input grounded run (No Game Over!)', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();

      let safetySeconds = 0;
      while (gm.getState().phase !== 'cutscene' && safetySeconds < 90) {
        gm.update(0.1);
        safetySeconds += 0.1;
      }

      const finalState = gm.getState();
      expect(finalState.phase).toBe('cutscene');
      expect(finalState.distance).toBe(RUN_DISTANCE);
      expect(finalState.progress).toBe(1);
      expect(finalState.biomeId).toBe('lake');
      expect(finalState.flowerScore).toBe(0);
      expect(finalState.bouquetStage).toBe(0);
      expect(finalState.endingId).toBeTruthy();

      // Also verify single jump easily collects a raised low-arc meadow flower (y = 17..20.5)
      const gmJump = new GameplayManager({ seed: 2026 });
      gmJump.start();
      const firstLowFlower = gmJump.getState().flowers.find((f) => !f.highBranch);
      expect(firstLowFlower).toBeDefined();
      gmJump.distance = firstLowFlower.x - 16;
      gmJump.jump();
      gmJump.update(0.5);
      expect(firstLowFlower.collected).toBe(true);
      expect(gmJump.getState().flowerScore).toBeGreaterThanOrEqual(1);
    });

    it('allows collecting >=3 mud puddles AND >=12 flowerScore on the real generated track for secret mud_knight ending', () => {
      const gm = new GameplayManager({ seed: 2026 });
      const { flowers, obstacles } = gm.getState();

      // Count flower points NOT sitting above the first 3 mud puddles (since player faceplants into those 3 puddles)
      const mudPairRoots = obstacles.filter((o) => o.type === 'root').slice(0, 3);
      const skippedPuddleXs = mudPairRoots.map((r) => r.x + 18);

      const reachableFlowerPoints = flowers
        .filter((f) => !skippedPuddleXs.some((px) => Math.abs(f.x - px) < 12 && f.highBranch))
        .reduce((sum, f) => sum + f.value, 0);

      expect(reachableFlowerPoints).toBeGreaterThanOrEqual(16);

      const ending = resolveEnding({
        mudHits: 3,
        flowerScore: reachableFlowerPoints,
      });
      expect(ending.id).toBe(ENDINGS.MUD_KNIGHT);
    });
  });

  describe('Exact 5-Ending Resolver Matrix (All 24 dirtLevel × bouquetStage Combinations)', () => {
    it('exports ALL_ENDINGS_META with all 5 endings and marks only mud_knight as secret', () => {
      expect(ALL_ENDINGS_META).toHaveLength(5);
      const ids = ALL_ENDINGS_META.map((e) => e.id);
      expect(ids).toEqual([
        'kiss_clean',
        'mud_knight',
        'hold_hands',
        'dry_distant',
        'empty_handed',
      ]);

      for (const meta of ALL_ENDINGS_META) {
        expect(typeof meta.title).toBe('string');
        expect(meta.title.length).toBeGreaterThan(3);
        expect(typeof meta.hint).toBe('string');
        expect(typeof meta.icon).toBe('string');
        expect(meta.secret).toBe(meta.id === 'mud_knight');
      }
    });

    it('resolves every single one of the 24 (dirtLevel 0..3 × bouquetStage 0..5) combinations accurately', () => {
      const expectedMatrix = {
        // dirtLevel = 0
        '0_0': 'empty_handed',
        '0_1': 'hold_hands',
        '0_2': 'hold_hands',
        '0_3': 'hold_hands',
        '0_4': 'hold_hands',
        '0_5': 'kiss_clean',
        // dirtLevel = 1
        '1_0': 'empty_handed',
        '1_1': 'hold_hands',
        '1_2': 'hold_hands',
        '1_3': 'hold_hands',
        '1_4': 'hold_hands',
        '1_5': 'kiss_clean',
        // dirtLevel = 2
        '2_0': 'empty_handed',
        '2_1': 'hold_hands',
        '2_2': 'hold_hands',
        '2_3': 'hold_hands',
        '2_4': 'hold_hands',
        '2_5': 'hold_hands',
        // dirtLevel = 3
        '3_0': 'dry_distant',
        '3_1': 'dry_distant',
        '3_2': 'dry_distant',
        '3_3': 'dry_distant',
        '3_4': 'dry_distant',
        '3_5': 'mud_knight',
      };

      const testedPairs = [];
      for (let dirtLevel = 0; dirtLevel <= 3; dirtLevel++) {
        for (let bouquetStage = 0; bouquetStage <= 5; bouquetStage++) {
          const key = `${dirtLevel}_${bouquetStage}`;
          const res = resolveEnding({ dirtLevel, bouquetStage });
          expect(res.id, `Mismatch at dirtLevel=${dirtLevel}, bouquetStage=${bouquetStage}`).toBe(
            expectedMatrix[key],
          );
          testedPairs.push(key);
        }
      }
      expect(testedPairs).toHaveLength(24);
    });
  });

  describe('forceFinishWith({ flowerScore, mudHits })', () => {
    it.each([
      { flowerScore: 14, mudHits: 0, expectedEnding: 'kiss_clean', expectedStage: 5, expectedDirt: 0 },
      { flowerScore: 14, mudHits: 4, expectedEnding: 'mud_knight', expectedStage: 5, expectedDirt: 3 },
      { flowerScore: 6, mudHits: 1, expectedEnding: 'hold_hands', expectedStage: 3, expectedDirt: 1 },
      { flowerScore: 3, mudHits: 4, expectedEnding: 'dry_distant', expectedStage: 2, expectedDirt: 3 },
      { flowerScore: 0, mudHits: 0, expectedEnding: 'empty_handed', expectedStage: 0, expectedDirt: 0 },
    ])(
      'smoothly finishes into $expectedEnding within ~0.2s for flowerScore=$flowerScore, mudHits=$mudHits',
      ({ flowerScore, mudHits, expectedEnding, expectedStage, expectedDirt }) => {
        const gm = new GameplayManager({ seed: 99 });
        const snapBefore = gm.forceFinishWith({ flowerScore, mudHits });

        expect(snapBefore.phase).toBe('running');
        expect(snapBefore.distance).toBe(RUN_DISTANCE - 12);
        expect(snapBefore.bouquetStage).toBe(expectedStage);
        expect(snapBefore.dirtLevel).toBe(expectedDirt);

        const { stateSnapshot, events } = gm.update(0.2);
        expect(stateSnapshot.phase).toBe('cutscene');
        expect(stateSnapshot.distance).toBe(RUN_DISTANCE);
        expect(stateSnapshot.endingId).toBe(expectedEnding);
        expect(events.some((e) => e.type === 'reach_sasuke' && e.endingId === expectedEnding)).toBe(
          true,
        );
      },
    );
  });

  describe('EndingsPersistence (localStorage & Node In-Memory Fallback)', () => {
    beforeEach(() => {
      EndingsPersistence.reset();
    });

    it('persists, deduplicates, lists meta, and resets unlocked endings in Node without window.localStorage', () => {
      const persistence = new EndingsPersistence();
      expect(persistence.getUnlocked()).toEqual([]);

      expect(persistence.unlock('kiss_clean')).toEqual(['kiss_clean']);
      expect(persistence.unlock('kiss_clean')).toEqual(['kiss_clean']); // deduplicated
      expect(persistence.unlock('mud_knight')).toEqual(['kiss_clean', 'mud_knight']);
      expect(persistence.unlock('non_existent_id')).toEqual(['kiss_clean', 'mud_knight']);

      expect(persistence.isUnlocked('mud_knight')).toBe(true);
      expect(persistence.isUnlocked('dry_distant')).toBe(false);
      expect(persistence.getAllEndingsMeta()).toHaveLength(5);

      persistence.reset();
      expect(persistence.getUnlocked()).toEqual([]);
    });

    it('reads/writes JSON under naruto_sasuke_endings_v1 with custom storage and handles corrupt data safely', () => {
      const store = new Map();
      const mockLocalStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
      };

      const p = new EndingsPersistence({ storage: mockLocalStorage });
      p.unlock('hold_hands');
      p.unlock('empty_handed');

      expect(store.get(ENDINGS_STORAGE_KEY)).toBe(JSON.stringify(['hold_hands', 'empty_handed']));

      // Second instance reading same storage sees persisted unlocks
      const p2 = new EndingsPersistence({ storage: mockLocalStorage });
      expect(p2.getUnlocked()).toEqual(['hold_hands', 'empty_handed']);

      // Corrupt JSON in storage gracefully returns [] instead of throwing
      p2.reset();
      store.set(ENDINGS_STORAGE_KEY, '{corrupt_json');
      expect(p2.getUnlocked()).toEqual([]);
    });
  });

  describe('Sprint P1: Interactive Props, Variable Jump, Fast-Fall & Dynamic Pacing', () => {
    it('generates at least 3 frog_spring, 3 angry_bee, and 3 banana_peel props across the chunked track', () => {
      const track = generateTrack({ seed: 2026 });
      const frogs = track.obstacles.filter((o) => o.type === 'frog_spring');
      const bees = track.obstacles.filter((o) => o.type === 'angry_bee');
      const bananas = track.obstacles.filter((o) => o.type === 'banana_peel');

      expect(frogs.length).toBeGreaterThanOrEqual(3);
      expect(bees.length).toBeGreaterThanOrEqual(3);
      expect(bananas.length).toBeGreaterThanOrEqual(3);
    });

    it('launches Naruto high off frog_spring (vy=165) while keeping 1 mid-air Chakra Double Jump available', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();
      const frog = gm.getState().obstacles.find((o) => o.type === 'frog_spring');
      expect(frog).toBeDefined();

      gm.distance = frog.x - 4;
      gm.narutoY = 0;
      gm.isGrounded = true;

      const bounceStep = gm.update(0.05);
      expect(bounceStep.events.some((e) => e.type === 'frog_bounce')).toBe(true);
      expect(bounceStep.stateSnapshot.isGrounded).toBe(false);
      expect(bounceStep.stateSnapshot.narutoVy).toBeGreaterThan(FROG_BOUNCE_VELOCITY - 25);
      expect(bounceStep.stateSnapshot.jumpCount).toBe(1);

      // Mid-air Chakra Double Jump is still available after frog launch!
      expect(gm.jump()).toBe(true);
      expect(gm.getState().jumpCount).toBe(2);
    });

    it('triggers angry_bee sting: -1 flower, flower_dropped event, and 1.45x panic speed boost for 1.8s', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();
      const bee = gm.getState().obstacles.find((o) => o.type === 'angry_bee');
      expect(bee).toBeDefined();

      gm.flowers.forEach((f) => {
        f.collected = true;
      });
      gm.flowerScore = 4;
      gm.bouquetStage = getBouquetStage(4);
      gm.distance = bee.x - 3;
      gm.narutoY = Math.max(0, bee.baseY - 6);
      gm.isGrounded = false;
      gm.narutoVy = 0;

      const stingStep = gm.update(0.05);
      expect(stingStep.events.some((e) => e.type === 'bee_sting')).toBe(true);
      expect(stingStep.events.some((e) => e.type === 'flower_dropped' && e.reason === 'bee_sting')).toBe(true);
      expect(stingStep.stateSnapshot.flowerScore).toBe(3);
      expect(stingStep.stateSnapshot.beeBoostTimer).toBeGreaterThan(BEE_STING_BOOST_DURATION - 0.15);
      expect(stingStep.stateSnapshot.speedMultiplier).toBeGreaterThanOrEqual(BEE_STING_SPEED_MULTIPLIER);
    });

    it('triggers banana_peel sliding phase (1.1s, jump locked) and chains into mud trip when sliding into root/puddle', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();
      const peel = gm.getState().obstacles.find((o) => o.type === 'banana_peel');
      expect(peel).toBeDefined();

      gm.distance = peel.x - 4;
      gm.narutoY = 0;
      gm.isGrounded = true;

      const slipStep = gm.update(0.05);
      expect(slipStep.events.some((e) => e.type === 'banana_slip')).toBe(true);
      expect(slipStep.stateSnapshot.phase).toBe('sliding');
      expect(slipStep.stateSnapshot.animState).toBe('banana_slide');
      expect(slipStep.stateSnapshot.slideTimer).toBeGreaterThan(BANANA_SLIDE_DURATION - 0.15);

      // Jumping is locked during banana slide!
      expect(gm.jump()).toBe(false);
    });

    it('supports variable jump height via releaseJump() and rapid descent via fastFall()', () => {
      // Short hop via releaseJump()
      const gmShort = new GameplayManager({ seed: 42 });
      gmShort.start();
      gmShort.jump();
      gmShort.update(0.06);
      expect(gmShort.releaseJump()).toBe(true);
      let shortPeak = 0;
      for (let i = 0; i < 40; i++) {
        gmShort.update(1 / 60);
        shortPeak = Math.max(shortPeak, gmShort.getState().narutoY);
      }

      // Full hold jump without releaseJump()
      const gmFull = new GameplayManager({ seed: 42 });
      gmFull.start();
      gmFull.jump();
      let fullPeak = 0;
      for (let i = 0; i < 50; i++) {
        gmFull.update(1 / 60);
        fullPeak = Math.max(fullPeak, gmFull.getState().narutoY);
      }

      expect(shortPeak).toBeLessThan(fullPeak - 4);

      // Fast-fall mid-air
      const gmFall = new GameplayManager({ seed: 42 });
      gmFall.start();
      gmFall.jump();
      gmFall.update(0.2);
      expect(gmFall.fastFall()).toBe(true);
      expect(gmFall.getState().narutoVy).toBeLessThanOrEqual(FAST_FALL_VELOCITY);
      expect(gmFall.getState().isFastFalling).toBe(true);
    });

    it('completes an uninterrupted run across RUN_DISTANCE in ~40..49 seconds', () => {
      const gm = new GameplayManager({ seed: 2026 });
      gm.start();
      // Clear obstacles so we measure pure uninterrupted pacing curve
      gm.obstacles.forEach((o) => {
        o.hit = true;
      });
      let elapsed = 0;
      while (gm.getState().phase !== 'cutscene' && elapsed < 70) {
        gm.update(0.1);
        elapsed += 0.1;
      }
      expect(gm.getState().phase).toBe('cutscene');
      expect(elapsed).toBeGreaterThanOrEqual(40);
      expect(elapsed).toBeLessThanOrEqual(49);
    });
  });
});
