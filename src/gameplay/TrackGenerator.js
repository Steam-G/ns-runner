import { FLOWER_TYPES, GROUND_Y, RUN_DISTANCE, getBiomeIdAt } from '../constants.js';

export const CLEAR_RUNWAY_START = 4500;

let randomSeedCounter = 0;

/**
 * Generates a fresh non-zero unsigned 32-bit seed for unseeded runs/restarts.
 */
export function createRandomSeed( avoidSeed = null ) {
  randomSeedCounter = (randomSeedCounter + 1) >>> 0;
  let next =
    ((Date.now() ^
      Math.floor(Math.random() * 0xffffffff) ^
      Math.imul(randomSeedCounter, 0x9e3779b9)) >>>
      0) || 1;
  if (avoidSeed !== null && avoidSeed !== undefined && next === (Number(avoidSeed) >>> 0)) {
    next = ((next + 0x85ebca6b) >>> 0) || 1;
  }
  return next;
}

/**
 * Deterministic 32-bit PRNG (Mulberry32) so seeded runs are 100% reproducible.
 */
export function createSeededRng(seed = 2026) {
  let state = (Number(seed) || 2026) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng, min, max) {
  return Math.round((min + rng() * (max - min)) * 10) / 10;
}

/**
 * Generates the scenic 3-biome forest track (0..4800) across 6 varied biome zones:
 * - Shuffles hazard order (root+puddle vs rock) and horizontal offsets (±45..65) per seed
 * - Raises all low/meadow flowers to y = 17.2..20.5 (> NARUTO_BODY_HEIGHT = 13.0) so a
 *   grounded zero-jump run NEVER auto-collects flowers (honest 0-flower 'empty_handed' route),
 *   while a single jump easily collects them
 * - Places high tree-branch rare blossoms (+2 sakura / Uchiha iris at y = 40.0..41.2) above
 *   each mud puddle plus scenic canopy branches (>= 6 high-branch flowers)
 * - Strictly preserves clear lakeside runway from 4500..4800 where Sasuke waits at 4800.
 */
export function generateTrack({ seed = 2026 } = {}) {
  const rng = createSeededRng(seed);
  const obstacles = [];
  const flowers = [];

  let obsSeq = 0;
  let flowerSeq = 0;
  let mudPairIdx = 0;

  const addObstacle = ({ type, x, width, height, pairId = null }) => {
    const maxAllowedX = CLEAR_RUNWAY_START - width - 35;
    const clampedX = Math.min(maxAllowedX, Math.max(210, Math.round(x * 10) / 10));
    const obs = {
      id: `${type}_${obsSeq++}`,
      type,
      x: clampedX,
      y: GROUND_Y,
      width,
      height,
      w: width,
      h: height,
      hit: false,
      pairId,
      biomeId: getBiomeIdAt(clampedX),
    };
    obstacles.push(obs);
    return obs;
  };

  const addFlower = ({ type, x, y }) => {
    const spec = FLOWER_TYPES[type] || FLOWER_TYPES.wildflower;
    const clampedX = Math.min(CLEAR_RUNWAY_START - 45, Math.max(190, Math.round(x * 10) / 10));
    // Guarantee every flower sits above standing/running Naruto height (13.0) + 3.5 pickup half-height
    const safeY = Math.max(17.2, Math.round(y * 10) / 10);
    const flower = {
      id: `flower_${flowerSeq++}`,
      type: spec.id,
      value: spec.value,
      highBranch: Boolean(spec.highBranch || safeY >= 34),
      x: clampedX,
      y: safeY,
      width: 6,
      height: 6,
      w: 6,
      h: 6,
      radius: 4.5,
      collected: false,
      biomeId: getBiomeIdAt(clampedX),
    };
    flowers.push(flower);
    return flower;
  };

  const pickLowSpecies = () => (rng() < 0.5 ? 'wildflower' : 'sunflower');
  const pickHighSpecies = () => (rng() < 0.5 ? 'sakura' : 'uchiha_iris');

  const placeMudCombo = (baseRootX) => {
    const pairId = `mud_pair_${mudPairIdx++}`;
    const rootObs = addObstacle({
      type: 'root',
      x: baseRootX,
      width: 8,
      height: 7.5,
      pairId,
    });
    const puddleX = rootObs.x + 18;
    addObstacle({
      type: 'puddle',
      x: puddleX,
      width: 22,
      height: 2.2,
      pairId,
    });
    addFlower({
      type: pickHighSpecies(),
      x: puddleX,
      y: randRange(rng, 40.0, 41.2),
    });
  };

  const placeRock = (rockX, withArcFlower = false) => {
    const rockObs = addObstacle({
      type: 'rock',
      x: rockX,
      width: 9,
      height: 8,
      pairId: null,
    });
    if (withArcFlower) {
      addFlower({
        type: pickLowSpecies(),
        x: rockObs.x + 2,
        y: randRange(rng, 19.8, 20.5),
      });
    }
  };

  // Six distinct biome zones spanning Thicket (0..1680), Glade (1680..3456), and Lake (3456..4450).
  // Each zone shuffles hazard order (mud combo vs rock) and shifts coordinates within ±45..65 bounds
  // while keeping wide runway buffers so jumping for a meadow flower never lands on a hazard.
  const zones = [
    // Zone 0 — Thicket opening (warm-up low flowers, then shuffled slotA & slotB)
    {
      preFlowers: [
        { min: 235, max: 270 },
        { min: 345, max: 390 },
      ],
      slotA: { base: 545, spread: 48 },
      midFlower: null,
      slotB: { base: 815, spread: 48 },
      rockArcFlower: true,
    },
    // Zone 1 — Deep Thicket
    {
      preFlowers: [{ min: 985, max: 1035 }],
      slotA: { base: 1190, spread: 52 },
      midFlower: null,
      slotB: { base: 1455, spread: 45 },
      rockArcFlower: true,
    },
    // Zone 2 — Sunny Glade entry
    {
      preFlowers: [{ min: 1735, max: 1795 }],
      slotA: { base: 1975, spread: 60 },
      midFlower: { min: 2180, max: 2230 },
      slotB: { base: 2415, spread: 55 },
      rockArcFlower: true,
    },
    // Zone 3 — Sunny Glade heart
    {
      preFlowers: [{ min: 2610, max: 2670 }],
      slotA: { base: 2855, spread: 62 },
      midFlower: { min: 3060, max: 3110 },
      slotB: { base: 3275, spread: 48 },
      rockArcFlower: false,
    },
    // Zone 4 — Mirror Lake approach
    {
      preFlowers: [{ min: 3505, max: 3555 }],
      slotA: { base: 3715, spread: 46 },
      midFlower: null,
      slotB: { base: 3935, spread: 36 },
      rockArcFlower: false,
    },
    // Zone 5 — Mirror Lake shore (ends well before 4500 clear runway)
    {
      preFlowers: [{ min: 4050, max: 4090 }],
      slotA: { base: 4215, spread: 28 },
      midFlower: null,
      slotB: { base: 4395, spread: 18 },
      rockArcFlower: false,
    },
  ];

  zones.forEach((zone) => {
    for (const pf of zone.preFlowers) {
      addFlower({
        type: pickLowSpecies(),
        x: randRange(rng, pf.min, pf.max),
        y: randRange(rng, 17.2, 19.6),
      });
    }

    const xA = zone.slotA.base + randRange(rng, -zone.slotA.spread, zone.slotA.spread);
    const xB = Math.max(
      xA + 185,
      zone.slotB.base + randRange(rng, -zone.slotB.spread, zone.slotB.spread),
    );

    const mudFirst = rng() < 0.5;
    if (mudFirst) {
      placeMudCombo(xA);
      if (zone.midFlower) {
        const midX = Math.max(xA + 115, Math.min(xB - 105, randRange(rng, zone.midFlower.min, zone.midFlower.max)));
        addFlower({
          type: pickLowSpecies(),
          x: midX,
          y: randRange(rng, 17.4, 19.8),
        });
      }
      placeRock(xB, zone.rockArcFlower);
    } else {
      placeRock(xA, zone.rockArcFlower);
      if (zone.midFlower) {
        const midX = Math.max(xA + 100, Math.min(xB - 105, randRange(rng, zone.midFlower.min, zone.midFlower.max)));
        addFlower({
          type: pickLowSpecies(),
          x: midX,
          y: randRange(rng, 17.4, 19.8),
        });
      }
      placeMudCombo(xB);
    }
  });

  // Two standalone scenic high-branch rare flowers (+2) in canopy transitions,
  // plus extra low-jump blossoms so total flower count sits cleanly in 21..24.
  const canopyExtras = [
    { min: 1615, max: 1660, high: true },
    { min: 3395, max: 3440, high: true },
    { min: 665, max: 705, high: false },
    { min: 1315, max: 1350, high: false },
    { min: 3820, max: 3855, high: false },
  ];

  // Helper to verify candidate X doesn't collide with any mud combo's tripping zone
  const isClearOfHazards = (candX, minClearance = 68) =>
    obstacles.every((o) => Math.abs(candX - o.x) >= minClearance);

  for (const extra of canopyExtras) {
    if (flowers.length >= 24) break;
    const candX = randRange(rng, extra.min, extra.max);
    if (extra.high) {
      addFlower({
        type: pickHighSpecies(),
        x: candX,
        y: randRange(rng, 39.8, 41.0),
      });
    } else if (isClearOfHazards(candX, 68)) {
      addFlower({
        type: pickLowSpecies(),
        x: candX,
        y: randRange(rng, 17.4, 19.8),
      });
    }
  }

  // Ensure at least 20 flowers even if a random gap check skipped an optional meadow slot
  const fallbackSafeLowXs = [295, 1695, 2535, 3465];
  for (const fx of fallbackSafeLowXs) {
    if (flowers.length >= 21) break;
    if (isClearOfHazards(fx, 55)) {
      addFlower({
        type: pickLowSpecies(),
        x: fx,
        y: randRange(rng, 17.5, 19.5),
      });
    }
  }

  obstacles.sort((a, b) => a.x - b.x);
  flowers.sort((a, b) => a.x - b.x);

  return {
    seed,
    runDistance: RUN_DISTANCE,
    clearRunwayStart: CLEAR_RUNWAY_START,
    sasukeWorldX: RUN_DISTANCE,
    obstacles,
    flowers,
  };
}
