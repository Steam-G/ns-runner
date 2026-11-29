import { FLOWER_TYPES, GROUND_Y, RUN_DISTANCE, getBiomeIdAt } from '../constants.js';

export const CLEAR_RUNWAY_START = 4500;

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

function jitter(rng, maxDelta) {
  return Math.round((rng() * 2 - 1) * maxDelta * 10) / 10;
}

/**
 * Generates the scenic 3-biome forest track (0..4800) with:
 * - 6 gnarled root + mud puddle pairs (with high-branch sakura / Uchiha irises above)
 * - 6 mossy forest rocks (brief toe-stub stumble, never Game Over)
 * - 24 collectible flowers across ground, low single-jump arcs, and high chakra double-jump branches
 * - Guaranteed clear lakeside runway from 4500..4800 where Sasuke waits at 4800.
 *
 * Balances flower score so players can intentionally splash into >= 3 mud puddles
 * (dirtLevel === 3) and still collect >= 12 flower points (bouquetStage === 5) for 'mud_knight'.
 */
export function generateTrack({ seed = 2026 } = {}) {
  const rng = createSeededRng(seed);
  const obstacles = [];
  const flowers = [];

  let obsSeq = 0;
  let flowerSeq = 0;

  const addObstacle = ({ type, x, width, height, pairId = null }) => {
    const clampedX = Math.min(CLEAR_RUNWAY_START - 60, Math.max(180, Math.round(x * 10) / 10));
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
    const clampedX = Math.min(CLEAR_RUNWAY_START - 60, Math.max(160, Math.round(x * 10) / 10));
    const flower = {
      id: `flower_${flowerSeq++}`,
      type: spec.id,
      value: spec.value,
      highBranch: Boolean(spec.highBranch || y >= 34),
      x: clampedX,
      y: Math.round(y * 10) / 10,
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

  // 1. Six gnarled root + mud puddle hazard combos across all 3 biomes,
  //    each crowned by a high tree-branch rare flower (+2) reachable via Chakra Double Jump.
  const rootPuddleSpecs = [
    { baseX: 460, spread: 14, branchFlower: 'sakura', branchY: 40 },
    { baseX: 1180, spread: 16, branchFlower: 'uchiha_iris', branchY: 40.5 },
    { baseX: 1940, spread: 16, branchFlower: 'sakura', branchY: 41 },
    { baseX: 2760, spread: 16, branchFlower: 'uchiha_iris', branchY: 41 },
    { baseX: 3680, spread: 14, branchFlower: 'sakura', branchY: 40 },
    { baseX: 4210, spread: 10, branchFlower: 'uchiha_iris', branchY: 40 },
  ];

  rootPuddleSpecs.forEach((combo, idx) => {
    const pairId = `mud_pair_${idx}`;
    const rootX = combo.baseX + jitter(rng, combo.spread);
    const puddleX = rootX + 18;

    addObstacle({
      type: 'root',
      x: rootX,
      width: 8,
      height: 7.5,
      pairId,
    });

    addObstacle({
      type: 'puddle',
      x: puddleX,
      width: 22,
      height: 2.2,
      pairId,
    });

    // High tree-branch rare blossom right above the mud puddle
    addFlower({
      type: combo.branchFlower,
      x: puddleX,
      y: combo.branchY,
    });
  });

  // 2. Six mossy rocks placed cleanly between root+puddle combos (never overlapping recovery).
  const rockSpecs = [
    { baseX: 810, spread: 14, arcFlower: 'sunflower' },
    { baseX: 1500, spread: 14, arcFlower: 'wildflower' },
    { baseX: 2340, spread: 14, arcFlower: 'sunflower' },
    { baseX: 3160, spread: 14, arcFlower: null },
    { baseX: 3950, spread: 12, arcFlower: null },
    { baseX: 4400, spread: 8, arcFlower: null },
  ];

  rockSpecs.forEach((rockSpec) => {
    const rockX = rockSpec.baseX + jitter(rng, rockSpec.spread);
    addObstacle({
      type: 'rock',
      x: rockX,
      width: 9,
      height: 8,
      pairId: null,
    });

    if (rockSpec.arcFlower) {
      addFlower({
        type: rockSpec.arcFlower,
        x: rockX + 2,
        y: 20.5,
      });
    }
  });

  // 3. Two standalone scenic high-branch rare flowers (not over mud puddles)
  const scenicHighBranches = [
    { baseX: 1630, spread: 10, type: 'sakura', y: 39.5 },
    { baseX: 3380, spread: 12, type: 'uchiha_iris', y: 39.5 },
  ];

  scenicHighBranches.forEach((spec) => {
    addFlower({
      type: spec.type,
      x: spec.baseX + jitter(rng, spec.spread),
      y: spec.y,
    });
  });

  // 4. Thirteen meadow ground & gentle low-arc flowers across the 3 biomes
  //    (6 combo high + 3 rock-arc + 2 scenic high + 13 meadow = 24 flowers total!)
  const meadowSpecs = [
    { baseX: 235, spread: 10, type: 'wildflower', y: 4.5 },
    { baseX: 340, spread: 10, type: 'sunflower', y: 18.5 },
    { baseX: 650, spread: 12, type: 'wildflower', y: 4.5 },
    { baseX: 1010, spread: 12, type: 'wildflower', y: 4.5 },
    { baseX: 1360, spread: 12, type: 'sunflower', y: 4.5 },
    { baseX: 1780, spread: 12, type: 'sunflower', y: 4.5 },
    { baseX: 2150, spread: 12, type: 'wildflower', y: 18.5 },
    { baseX: 2560, spread: 12, type: 'sunflower', y: 4.5 },
    { baseX: 2980, spread: 12, type: 'wildflower', y: 4.5 },
    { baseX: 3280, spread: 10, type: 'sunflower', y: 4.5 },
    { baseX: 3540, spread: 10, type: 'wildflower', y: 4.5 },
    { baseX: 3830, spread: 10, type: 'sunflower', y: 18.5 },
    { baseX: 4100, spread: 8, type: 'sunflower', y: 4.5 },
  ];

  meadowSpecs.forEach((spec) => {
    addFlower({
      type: spec.type,
      x: spec.baseX + jitter(rng, spec.spread),
      y: spec.y,
    });
  });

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
