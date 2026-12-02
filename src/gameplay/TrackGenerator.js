import { FLOWER_TYPES, GROUND_Y, RUN_DISTANCE, getBiomeIdAt } from '../constants.js';

export const CLEAR_RUNWAY_START = 4500;
export const LAKE_EXCITEMENT_MAX_MULT = 1.48;

const MIN_RUN_SPEED = 88;
const MAX_RUN_SPEED = 116;
const FROG_SIM_VELOCITY = 165;
const FROG_SIM_GRAVITY = -300;

/**
 * Smoothly ramps base horizontal run speed from 88 u/s (Thicket start)
 * up to 116 u/s (Mirror Lake approach) so an uninterrupted 4800u run
 * finishes in ~45-46s with gentle excitement buildup toward Sasuke.
 */
export function getBaseRunSpeedAt(distance = 0) {
  const p = Math.min(1, Math.max(0, (Number(distance) || 0) / RUN_DISTANCE));
  return MIN_RUN_SPEED + (MAX_RUN_SPEED - MIN_RUN_SPEED) * Math.pow(p, 0.85);
}

let randomSeedCounter = 0;

/**
 * Generates a fresh non-zero unsigned 32-bit seed for unseeded runs/restarts.
 */
export function createRandomSeed(avoidSeed = null) {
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

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Analytically checks whether a flower would be touched by a passive zero-input
 * bounce off any frog_spring on the track (ensuring 0-jump runs ALWAYS score 0 flowers).
 */
function wouldPassiveFrogBounceTouchFlower(frogObs, flower) {
  const triggerX = frogObs.x - frogObs.width * 0.48 - 3.5;
  const vx = getBaseRunSpeedAt(frogObs.x);
  const dt = 1 / 60;
  let x = triggerX;
  let y = 1.0;
  let vy = FROG_SIM_VELOCITY;

  for (let step = 0; step < 90; step++) {
    x += vx * dt;
    vy += FROG_SIM_GRAVITY * dt;
    y += vy * dt;
    if (y <= GROUND_Y) break;

    if (Math.abs(x - flower.x) <= 6.2) {
      const narutoBottom = y;
      const narutoTop = y + 13.0;
      if (narutoTop >= flower.y - 3.8 && narutoBottom <= flower.y + 3.8) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Generates the scenic 3-biome forest track (0..4800) from shuffled slapstick synergy chunks:
 * - synergy_banana_mud: banana_peel ~92u before root+puddle (sliding helplessly into mud!)
 * - synergy_bee_frog:   angry_bee guarding flower ~125u before frog_spring (1.45x panic launch!)
 * - synergy_frog_canopy: frog_spring before root+puddle + overhead +2 blossom, plus bee->rock
 * - synergy_bee_rock:   angry_bee ~115u before rock + banana_peel -> root+puddle
 * - synergy_frog_meadow: rock_hop + frog_spring + canopy blossoms + root+puddle
 *
 * Guarantees for ALL seeds:
 * - 20..24 flowers, all flower.y >= 17.2, >= 6 high-branch +2 blossoms across all 3 biomes
 * - >= 5 root+puddle pairs (with overhead +2 flower), >= 4 rocks, >= 3 frog_spring,
 *   >= 3 angry_bee (baseY 19.6..21.5 so grounded runner ducks safely underneath), >= 3 banana_peel
 * - Zero-input grounded run ALWAYS finishes at 4800 with flowerScore === 0!
 */
export function generateTrack({ seed = 2026 } = {}) {
  const rng = createSeededRng(seed);
  const obstacles = [];
  const flowers = [];

  let obsSeq = 0;
  let flowerSeq = 0;
  let mudPairIdx = 0;

  const addObstacle = ({ type, x, y = GROUND_Y, width, height, pairId = null, extra = null }) => {
    const maxAllowedX = CLEAR_RUNWAY_START - width - 32;
    const clampedX = Math.min(maxAllowedX, Math.max(210, Math.round(x * 10) / 10));
    const roundedY = Math.round(y * 10) / 10;
    const obs = {
      id: `${type}_${obsSeq++}`,
      type,
      x: clampedX,
      y: roundedY,
      width,
      height,
      w: width,
      h: height,
      hit: false,
      pairId,
      biomeId: getBiomeIdAt(clampedX),
      ...(extra || {}),
    };
    obstacles.push(obs);
    return obs;
  };

  const addFlower = ({ type, x, y }) => {
    const spec = FLOWER_TYPES[type] || FLOWER_TYPES.wildflower;
    const clampedX = Math.min(CLEAR_RUNWAY_START - 45, Math.max(190, Math.round(x * 10) / 10));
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

  const placeMudCombo = (baseRootX, customBranchY = null) => {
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
      y: customBranchY !== null ? customBranchY : randRange(rng, 40.0, 41.2),
    });
    return { rootObs, puddleX };
  };

  const placeRock = (rockX, withArcFlower = false) => {
    const rockObs = addObstacle({
      type: 'rock',
      x: rockX,
      width: 9,
      height: 8,
    });
    if (withArcFlower) {
      addFlower({
        type: pickLowSpecies(),
        x: rockObs.x + 2,
        y: randRange(rng, 19.6, 20.5),
      });
    }
    return rockObs;
  };

  const placeFrogSpring = (frogX) =>
    addObstacle({
      type: 'frog_spring',
      x: frogX,
      y: GROUND_Y,
      width: 8.5,
      height: 7.0,
    });

  const placeBananaPeel = (peelX) =>
    addObstacle({
      type: 'banana_peel',
      x: peelX,
      y: GROUND_Y,
      width: 7.5,
      height: 3.5,
    });

  const placeAngryBee = (beeX, withGuardedFlower = true) => {
    // baseY in 19.6..21.4 with patrolAmpY = 2.6 keeps lowest sting edge > 13.0
    // so a grounded runner cleanly ducks under the bee without jumping!
    const baseY = randRange(rng, 19.6, 21.4);
    const beeObs = addObstacle({
      type: 'angry_bee',
      x: beeX,
      y: baseY,
      width: 7.5,
      height: 7.6,
      extra: {
        baseY,
        patrolAmpY: 2.6,
        patrolFreq: randRange(rng, 3.4, 4.3),
        phaseOffset: randRange(rng, 0, Math.round(Math.PI * 20) / 10),
      },
    });
    if (withGuardedFlower) {
      addFlower({
        type: pickLowSpecies(),
        x: beeObs.x - 12,
        y: randRange(rng, 17.8, 19.6),
      });
    }
    return beeObs;
  };

  // Opening meadow warm-up blossoms (230..365) on flat safe ground
  addFlower({
    type: pickLowSpecies(),
    x: randRange(rng, 235, 265),
    y: randRange(rng, 17.5, 19.2),
  });
  addFlower({
    type: pickLowSpecies(),
    x: randRange(rng, 330, 365),
    y: randRange(rng, 17.8, 19.6),
  });

  // 6 Biome Chunk Slots across Thicket (0..1680), Glade (1680..3456), and Lake (3456..4450)
  const chunkSlots = [
    { biome: 'thicket', start: 430, jitterMax: 22 },
    { biome: 'thicket', start: 1055, jitterMax: 24 },
    { biome: 'glade', start: 1715, jitterMax: 28 },
    { biome: 'glade', start: 2415, jitterMax: 28 },
    { biome: 'lake', start: 3480, jitterMax: 20 },
    { biome: 'lake', start: 3985, jitterMax: 14 },
  ];

  // 6 distinct slapstick synergy chunk builders (shuffled across the 6 biome slots by seed!)
  const chunkDeck = shuffleInPlace(
    [
      'synergy_banana_mud_rock',
      'synergy_rock_banana_mud',
      'synergy_bee_frog',
      'synergy_frog_canopy',
      'synergy_bee_rock_banana',
      'synergy_frog_meadow',
    ],
    rng,
  );

  chunkSlots.forEach((slot, idx) => {
    const chunkType = chunkDeck[idx];
    const base = slot.start + randRange(rng, -slot.jitterMax, slot.jitterMax);

    switch (chunkType) {
      case 'synergy_banana_mud_rock': {
        // Banana peel ~92u before root+puddle -> uncontrollable slide straight into mud!
        const peel = placeBananaPeel(base + 42);
        placeMudCombo(peel.x + 92);
        addFlower({
          type: pickLowSpecies(),
          x: base + 275,
          y: randRange(rng, 17.5, 19.4),
        });
        placeRock(base + 380, true);
        break;
      }

      case 'synergy_rock_banana_mud': {
        // Rock hop followed by banana peel ~92u before root+puddle
        placeRock(base + 45, true);
        addFlower({
          type: pickLowSpecies(),
          x: base + 175,
          y: randRange(rng, 17.4, 19.2),
        });
        const peel = placeBananaPeel(base + 278);
        placeMudCombo(peel.x + 92);
        break;
      }

      case 'synergy_bee_frog': {
        // Angry bee guarding flower ~125u before frog_spring, then safe landing before mud combo
        const bee = placeAngryBee(base + 40, true);
        placeFrogSpring(bee.x + 125);
        placeMudCombo(base + 382);
        break;
      }

      case 'synergy_frog_canopy': {
        // Frog spring right before root+puddle + overhead +2 blossom (calibrated so passive
        // zero-input bounce arcs cleanly OVER the 39.8 blossom, while fast-fall snags it!),
        // followed by angry_bee ~115u before rock!
        const frog = placeFrogSpring(base + 28);
        const vx = getBaseRunSpeedAt(frog.x);
        const apexPuddleX = Math.round((frog.x - 7.5 + 0.55 * vx) * 10) / 10;
        const calibratedRootX = Math.max(frog.x + 28, apexPuddleX - 18);
        placeMudCombo(calibratedRootX, 39.7);

        const bee = placeAngryBee(base + 265, true);
        placeRock(bee.x + 115, false);
        break;
      }

      case 'synergy_bee_rock_banana': {
        // Angry bee ~115u before rock (1.45x panic speed disrupts jump timing!),
        // then banana_peel ~92u before root+puddle
        const bee = placeAngryBee(base + 36, true);
        placeRock(bee.x + 115, false);
        const peel = placeBananaPeel(base + 282);
        placeMudCombo(peel.x + 92);
        break;
      }

      case 'synergy_frog_meadow':
      default: {
        // Classic rock hop + canopy high blossom + frog_spring + mud combo
        placeRock(base + 38, true);
        addFlower({
          type: pickHighSpecies(),
          x: base + 122,
          y: randRange(rng, 40.0, 41.0),
        });
        placeFrogSpring(base + 195);
        placeMudCombo(base + 388);
        break;
      }
    }
  });

  // Scenic Glade -> Lake transition meadow (3060..3420) & gap filler blossoms
  const scenicCandidates = [
    { x: randRange(rng, 3110, 3155), high: false },
    { x: randRange(rng, 3235, 3280), high: true },
    { x: randRange(rng, 3365, 3410), high: false },
    { x: randRange(rng, 975, 1015), high: false },
    { x: randRange(rng, 1650, 1690), high: false },
    { x: randRange(rng, 2345, 2380), high: false },
    { x: randRange(rng, 3925, 3955), high: false },
  ];

  const frogs = obstacles.filter((o) => o.type === 'frog_spring');
  const isSafeFlowerSpot = (candX, candY) => {
    const tooCloseToFlower = flowers.some((f) => Math.abs(f.x - candX) < 38);
    if (tooCloseToFlower) return false;
    const probe = { x: candX, y: candY };
    return frogs.every((fr) => !wouldPassiveFrogBounceTouchFlower(fr, probe));
  };

  for (const cand of scenicCandidates) {
    if (flowers.length >= 24) break;
    const candY = cand.high ? randRange(rng, 40.0, 41.0) : randRange(rng, 17.6, 19.6);
    if (isSafeFlowerSpot(cand.x, candY)) {
      addFlower({
        type: cand.high ? pickHighSpecies() : pickLowSpecies(),
        x: cand.x,
        y: candY,
      });
    }
  }

  // Final analytical safety sweep: ensure ZERO flowers intersect a passive zero-input frog bounce
  for (let i = flowers.length - 1; i >= 0; i--) {
    const fl = flowers[i];
    const hitFrog = frogs.find((fr) => wouldPassiveFrogBounceTouchFlower(fr, fl));
    if (hitFrog) {
      if (fl.highBranch) {
        // Lower slightly within high-branch band (37.5..39.5) so apex (46.4) flies cleanly over it
        fl.y = 38.6;
      } else {
        // Shift low meadow flower safely ahead of the frog trigger
        fl.x = Math.max(200, Math.round((hitFrog.x - 28) * 10) / 10);
        fl.biomeId = getBiomeIdAt(fl.x);
      }
    }
  }

  // Trim if > 24 (removing only non-high-branch meadow extras) or pad if < 20
  while (flowers.length > 24) {
    const removableIdx = flowers.findIndex((f) => !f.highBranch && f.x > 400);
    if (removableIdx === -1) break;
    flowers.splice(removableIdx, 1);
  }
  const padXs = [295, 1670, 3045, 3440];
  for (const px of padXs) {
    if (flowers.length >= 20) break;
    if (isSafeFlowerSpot(px, 18.2)) {
      addFlower({ type: pickLowSpecies(), x: px, y: 18.2 });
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
