import {
  GROUND_Y,
  RUN_DISTANCE,
  getBiomeIdAt,
  getBouquetStage,
  getDirtLevel,
} from '../constants.js';
import { resolveEnding } from './EndingResolver.js';
import {
  LAKE_EXCITEMENT_MAX_MULT,
  createRandomSeed,
  generateTrack,
  getBaseRunSpeedAt,
} from './TrackGenerator.js';

export { LAKE_EXCITEMENT_MAX_MULT, getBaseRunSpeedAt };

// Physics & variable-jump constants tuned for ~44-47s dynamic 4800-unit run
export const GRAVITY = -300;
export const JUMP_VELOCITY = 118;
export const DOUBLE_JUMP_VELOCITY = 128;
export const JUMP_CUT_MULTIPLIER = 0.52;
export const FAST_FALL_VELOCITY = -215;
export const FAST_FALL_GRAVITY_MULT = 1.6;
export const COYOTE_TIME_SEC = 0.1;
export const JUMP_BUFFER_SEC = 0.11;

// Root + mud puddle clumsy fall phase windows (~1.15s total)
export const TRIP_START_END = 0.3;
export const TRIP_FACEPLANT_END = 0.8;
export const TRIP_TOTAL_DURATION = 1.15;

// Mossy / volcanic hazard rock brief stumble
export const ROCK_STUMBLE_DURATION = 0.45;
export const ROCK_STUMBLE_SPEED_FACTOR = 0.75;

// Sprint P1 interactive slapstick props
export const FROG_BOUNCE_VELOCITY = 165;
export const BEE_STING_BOOST_DURATION = 1.8;
export const BEE_STING_SPEED_MULTIPLIER = 1.45;
export const BANANA_SLIDE_DURATION = 1.1;
export const BANANA_SLIDE_SPEED_FACTOR = 1.18;

// Naruto collision envelope (relative to (distance, narutoY))
const NARUTO_HALF_BACK = 3.0;
const NARUTO_HALF_FRONT = 3.5;
const NARUTO_BODY_HEIGHT = 13.0;

// Maximum physics substep so large dt calls never tunnel through obstacles/timers
const MAX_SUBSTEP_DT = 1 / 60;

/**
 * Core runner gameplay engine for Naruto & Sasuke: Path to the Heart.
 * Pure, deterministic state machine with zero DOM/WebGL coupling so it runs
 * identically in Three.js main loop and headless Vitest unit suites.
 */
export class GameplayManager {
  constructor({ seed } = {}) {
    this.seed = null;
    this.reset(seed);
  }

  reset(seed) {
    if (seed !== undefined && seed !== null) {
      const normalized = Number(seed);
      this.seed = Number.isFinite(normalized) ? normalized : 2026;
    } else {
      this.seed = createRandomSeed(this.seed);
    }
    const track = generateTrack({ seed: this.seed });

    this.phase = 'idle';
    this.distance = 0;
    this.runElapsed = 0;
    this.biomeId = getBiomeIdAt(0);

    this.narutoY = GROUND_Y;
    this.narutoVy = 0;
    this.isGrounded = true;
    this.jumpCount = 0;
    this.jumpCutAvailable = false;
    this.isFastFalling = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.animState = 'idle';
    this.animFrame = 0;
    this.animTimer = 0;

    this.flowerScore = 0;
    this.bouquetStage = 0;
    this.lastCollectedFlowerType = 'wildflower';
    this.mudHits = 0;
    this.dirtLevel = 0;

    this.tripTimer = 0;
    this.tripFaceplantApplied = false;
    this.tripLungeSpeed = 66;
    this.activeTripObstacleId = null;
    this.postTripGraceTimer = 0;

    this.stumbleTimer = 0;
    this.slideTimer = 0;
    this.beeBoostTimer = 0;

    this.obstacles = track.obstacles;
    this.flowers = track.flowers;
    this.sasukeWorldX = RUN_DISTANCE;

    this.endingId = null;
    this.endingResult = null;
    this._pendingEvents = [];

    return this.getState();
  }

  start() {
    if (this.phase === 'ended' || this.phase === 'cutscene') {
      this.reset(this.seed);
    }
    this.phase = 'running';
    this.animState = this.isGrounded ? 'run' : 'jump';
    this.animFrame = 0;
    this.animTimer = 0;
    return this.getState();
  }

  /**
   * Triggers ground jump (with ~100ms coyote time & jump buffer) or mid-air Chakra Double Jump.
   * Locked while sliding on a banana peel (`phase === 'sliding'`).
   */
  jump() {
    if (this.phase === 'idle' || this.phase === 'cutscene' || this.phase === 'ended') {
      return false;
    }

    // During clumsy mud fall, only buffer a jump near the end of mud_recover
    if (this.phase === 'tripping') {
      if (this.tripTimer >= TRIP_TOTAL_DURATION - JUMP_BUFFER_SEC) {
        this.jumpBufferTimer = JUMP_BUFFER_SEC;
      }
      return false;
    }

    // During banana peel slide, jumping is locked (buffer only at tail end of slide)
    if (this.phase === 'sliding') {
      if (this.slideTimer <= JUMP_BUFFER_SEC) {
        this.jumpBufferTimer = JUMP_BUFFER_SEC;
      }
      return false;
    }

    // 1. Ground jump or Coyote-time jump
    if ((this.isGrounded || this.coyoteTimer > 0) && this.jumpCount === 0) {
      this._performSingleJump();
      return true;
    }

    // 2. Mid-air Chakra Double Jump (also available after a frog_spring launch where jumpCount === 1)
    if (!this.isGrounded && this.jumpCount === 1) {
      this._performDoubleJump();
      return true;
    }

    // 3. Already used double jump: buffer jump input (~100ms) for crisp landing re-jump
    if (!this.isGrounded && this.jumpCount >= 2) {
      this.jumpBufferTimer = JUMP_BUFFER_SEC;
    }

    return false;
  }

  /**
   * Variable jump height: releasing jump early while ascending cuts upward velocity
   * for crisp low hops (ignored on involuntary frog_spring launches).
   */
  releaseJump() {
    if (
      this.phase === 'idle' ||
      this.phase === 'cutscene' ||
      this.phase === 'ended' ||
      this.phase === 'tripping' ||
      this.phase === 'sliding'
    ) {
      return false;
    }

    if (!this.isGrounded && this.narutoVy > 0 && this.jumpCutAvailable) {
      this.narutoVy *= JUMP_CUT_MULTIPLIER;
      this.jumpCutAvailable = false;
      this._pendingEvents.push({
        type: 'jump_cut',
        vy: this.narutoVy,
        x: this.distance,
        y: this.narutoY,
      });
      return true;
    }

    return false;
  }

  /**
   * Mid-air downward dive (`ArrowDown` / `KeyS` / swipe down) for snapping quickly to ground
   * or diving down onto a blossom from a high frog_spring arc.
   */
  fastFall() {
    if (
      this.phase === 'idle' ||
      this.phase === 'cutscene' ||
      this.phase === 'ended' ||
      this.phase === 'tripping'
    ) {
      return false;
    }

    if (!this.isGrounded) {
      this.isFastFalling = true;
      this.jumpCutAvailable = false;
      this.narutoVy = Math.min(this.narutoVy, FAST_FALL_VELOCITY);
      this._pendingEvents.push({
        type: 'fast_fall',
        x: this.distance,
        y: this.narutoY,
      });
      return true;
    }

    return false;
  }

  _performSingleJump() {
    if (this.phase === 'stumbling') {
      this.phase = 'running';
      this.stumbleTimer = 0;
    }
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.narutoVy = JUMP_VELOCITY;
    this.jumpCount = 1;
    this.jumpCutAvailable = true;
    this.isFastFalling = false;
    this.animState = 'jump';
    this.animFrame = 0;
    this.animTimer = 0;
    this._pendingEvents.push({
      type: 'jump',
      jumpCount: 1,
      x: this.distance,
      y: this.narutoY,
    });
  }

  _performDoubleJump() {
    if (this.phase === 'stumbling') {
      this.phase = 'running';
      this.stumbleTimer = 0;
    }
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.narutoVy = DOUBLE_JUMP_VELOCITY;
    this.jumpCount = 2;
    this.jumpCutAvailable = true;
    this.isFastFalling = false;
    this.animState = 'double_jump';
    this.animFrame = 0;
    this.animTimer = 0;
    this._pendingEvents.push({
      type: 'double_jump',
      jumpCount: 2,
      x: this.distance,
      y: this.narutoY,
    });
  }

  /**
   * Advances simulation by dt seconds, returning { stateSnapshot, events }.
   */
  update(dt) {
    const events = this._pendingEvents.splice(0, this._pendingEvents.length);
    const totalDt = Math.min(Math.max(0, Number(dt) || 0), 5);

    if (
      totalDt <= 0 ||
      this.phase === 'idle' ||
      this.phase === 'cutscene' ||
      this.phase === 'ended'
    ) {
      if (this.phase === 'idle' && totalDt > 0) {
        this._advanceAnimFrame(totalDt, 4, 2);
      }
      return {
        stateSnapshot: this.getState(),
        events,
      };
    }

    const steps = Math.max(1, Math.ceil(totalDt / MAX_SUBSTEP_DT));
    const stepDt = totalDt / steps;

    for (let i = 0; i < steps; i++) {
      this._step(stepDt, events);
      if (this.phase === 'cutscene' || this.phase === 'ended') {
        break;
      }
    }

    return {
      stateSnapshot: this.getState(),
      events,
    };
  }

  _step(dt, events) {
    this.runElapsed += dt;

    if (this.postTripGraceTimer > 0) {
      this.postTripGraceTimer = Math.max(0, this.postTripGraceTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.beeBoostTimer > 0) {
      this.beeBoostTimer = Math.max(0, this.beeBoostTimer - dt);
    }

    // Update patrolling angry_bee vertical hover waves before collision checks
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.type === 'angry_bee' && !obs.hit) {
        const baseY = obs.baseY ?? obs.y;
        const ampY = obs.patrolAmpY ?? 2.6;
        const freq = obs.patrolFreq ?? 3.8;
        const phase = obs.phaseOffset ?? 0;
        obs.y = baseY + Math.sin(this.runElapsed * freq + phase) * ampY;
      }
    }

    const prevBiomeId = this.biomeId;

    if (this.phase === 'tripping') {
      this._stepTripping(dt, events);
    } else {
      this._stepActiveMovement(dt, events);
    }

    // Track biome transitions across the 3 forest zones
    const nextBiomeId = getBiomeIdAt(this.distance);
    if (nextBiomeId !== prevBiomeId) {
      this.biomeId = nextBiomeId;
      events.push({
        type: 'biome_change',
        biomeId: nextBiomeId,
        prevBiomeId,
        distance: this.distance,
      });
    }

    // Check flower pickups at current position
    this._checkFlowerCollisions(events);

    // Check arrival at Sasuke by the Mirror Lake (RUN_DISTANCE = 4800)
    if (this.distance >= RUN_DISTANCE) {
      this._finishAtLake(events);
    }
  }

  _computeCurrentSpeedMultiplier() {
    if (this.phase === 'idle' || this.phase === 'cutscene' || this.phase === 'ended') {
      return 0;
    }
    if (this.phase === 'tripping') {
      if (this.tripTimer < TRIP_START_END) {
        return this.tripLungeSpeed / getBaseRunSpeedAt(this.distance);
      }
      if (this.tripTimer < TRIP_FACEPLANT_END) return 0;
      return 0.35;
    }

    let phaseFactor = 1.0;
    if (this.phase === 'stumbling') {
      phaseFactor = ROCK_STUMBLE_SPEED_FACTOR;
    } else if (this.phase === 'sliding') {
      phaseFactor = BANANA_SLIDE_SPEED_FACTOR;
    }

    const boostFactor = this.beeBoostTimer > 0 ? BEE_STING_SPEED_MULTIPLIER : 1.0;
    return Math.round(phaseFactor * boostFactor * 1000) / 1000;
  }

  _stepActiveMovement(dt, events) {
    // Handle rock stumble timer
    if (this.phase === 'stumbling') {
      this.stumbleTimer -= dt;
      if (this.stumbleTimer <= 0) {
        this.stumbleTimer = 0;
        this.phase = 'running';
      }
    }

    // Handle banana peel slide timer
    if (this.phase === 'sliding') {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.slideTimer = 0;
        this.phase = 'running';
        if (this.jumpBufferTimer > 0) {
          this._performSingleJump();
          events.push(...this._pendingEvents.splice(0, this._pendingEvents.length));
        }
      }
    }

    const baseSpeed = getBaseRunSpeedAt(this.distance);
    const speedMultiplier = this._computeCurrentSpeedMultiplier();
    this.distance = Math.min(RUN_DISTANCE, this.distance + baseSpeed * speedMultiplier * dt);

    // Coyote time & airborne vertical integration
    const wasGrounded = this.isGrounded;
    if (!this.isGrounded) {
      if (this.coyoteTimer > 0) {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      const effectiveGravity = GRAVITY * (this.isFastFalling ? FAST_FALL_GRAVITY_MULT : 1);
      this.narutoVy += effectiveGravity * dt;
      this.narutoY += this.narutoVy * dt;

      if (this.narutoY <= GROUND_Y) {
        this.narutoY = GROUND_Y;
        this.narutoVy = 0;
        this.isGrounded = true;
        this.jumpCount = 0;
        this.jumpCutAvailable = false;
        this.isFastFalling = false;
        this.coyoteTimer = 0;

        events.push({
          type: 'land',
          x: this.distance,
        });

        // Consume buffered jump immediately upon landing
        if (this.jumpBufferTimer > 0 && this.phase !== 'sliding') {
          this._performSingleJump();
          events.push(...this._pendingEvents.splice(0, this._pendingEvents.length));
        }
      }
    } else if (wasGrounded && this.narutoY > GROUND_Y) {
      // Ledge / ungrounded transition grants ~100ms coyote window
      this.isGrounded = false;
      this.coyoteTimer = COYOTE_TIME_SEC;
    }

    // Check obstacle collisions (active during running, stumbling, AND sliding for chain synergies!)
    if (this.postTripGraceTimer <= 0) {
      this._checkObstacleCollisions(events);
    }

    // Update animation state & frame if still in running/stumbling/sliding phase
    if (this.phase === 'running' || this.phase === 'stumbling' || this.phase === 'sliding') {
      if (!this.isGrounded) {
        this.animState = this.jumpCount >= 2 ? 'double_jump' : 'jump';
        this._advanceAnimFrame(dt, 10, 4);
      } else if (this.phase === 'sliding') {
        this.animState = 'banana_slide';
        this._advanceAnimFrame(dt, 12, 4);
      } else if (this.phase === 'stumbling') {
        this.animState = 'rock_stumble';
        this._advanceAnimFrame(dt, 12, 4);
      } else if (this.beeBoostTimer > 0) {
        this.animState = 'bee_panic';
        this._advanceAnimFrame(dt, 16, 4);
      } else {
        this.animState = 'run';
        this._advanceAnimFrame(dt, 9, 6);
      }
    }
  }

  _stepTripping(dt, events) {
    this.tripTimer += dt;

    if (this.tripTimer < TRIP_START_END) {
      // Phase 1 (0.00..0.30s): 'trip_start' airborne clumsy lunge forward toward puddle
      this.animState = 'trip_start';
      const tNorm = this.tripTimer / TRIP_START_END;
      this.narutoY = GROUND_Y + Math.sin(tNorm * Math.PI) * 6.5;
      this.narutoVy = 0;
      this.isGrounded = false;
      this.distance = Math.min(RUN_DISTANCE, this.distance + this.tripLungeSpeed * dt);
      this._advanceAnimFrame(dt, 10, 3);
    } else if (this.tripTimer < TRIP_FACEPLANT_END) {
      // Phase 2 (0.30..0.80s): 'faceplant' flat in mud puddle holding bouquet straight up!
      this.animState = 'faceplant';
      this.narutoY = GROUND_Y;
      this.narutoVy = 0;
      this.isGrounded = true;
      this.jumpCount = 0;

      if (!this.tripFaceplantApplied) {
        this.tripFaceplantApplied = true;
        this.mudHits += 1;
        this.dirtLevel = getDirtLevel(this.mudHits);
        events.push({
          type: 'mud_faceplant',
          obstacleId: this.activeTripObstacleId,
          x: this.distance,
          mudHits: this.mudHits,
          dirtLevel: this.dirtLevel,
          flowerScore: this.flowerScore,
          bouquetStage: this.bouquetStage,
        });
      }
      this._advanceAnimFrame(dt, 6, 2);
    } else if (this.tripTimer < TRIP_TOTAL_DURATION) {
      // Phase 3 (0.80..1.15s): 'mud_recover' pushing back up & shaking off mud
      if (!this.tripFaceplantApplied) {
        this.tripFaceplantApplied = true;
        this.mudHits += 1;
        this.dirtLevel = getDirtLevel(this.mudHits);
        events.push({
          type: 'mud_faceplant',
          obstacleId: this.activeTripObstacleId,
          x: this.distance,
          mudHits: this.mudHits,
          dirtLevel: this.dirtLevel,
          flowerScore: this.flowerScore,
          bouquetStage: this.bouquetStage,
        });
      }
      this.animState = 'mud_recover';
      this.narutoY = GROUND_Y;
      this.narutoVy = 0;
      this.isGrounded = true;
      this.jumpCount = 0;
      const baseSpeed = getBaseRunSpeedAt(this.distance);
      this.distance = Math.min(RUN_DISTANCE, this.distance + baseSpeed * 0.35 * dt);
      this._advanceAnimFrame(dt, 8, 3);
    } else {
      // Finished clumsy fall (~1.15s): resume running cleanly!
      if (!this.tripFaceplantApplied) {
        this.tripFaceplantApplied = true;
        this.mudHits += 1;
        this.dirtLevel = getDirtLevel(this.mudHits);
        events.push({
          type: 'mud_faceplant',
          obstacleId: this.activeTripObstacleId,
          x: this.distance,
          mudHits: this.mudHits,
          dirtLevel: this.dirtLevel,
          flowerScore: this.flowerScore,
          bouquetStage: this.bouquetStage,
        });
      }

      this.phase = 'running';
      this.tripTimer = 0;
      this.activeTripObstacleId = null;
      this.narutoY = GROUND_Y;
      this.narutoVy = 0;
      this.isGrounded = true;
      this.jumpCount = 0;
      this.jumpCutAvailable = false;
      this.isFastFalling = false;
      this.postTripGraceTimer = 0.2;
      this.animState = this.beeBoostTimer > 0 ? 'bee_panic' : 'run';
      this.animFrame = 0;
      this.animTimer = 0;

      if (this.jumpBufferTimer > 0) {
        this._performSingleJump();
        events.push(...this._pendingEvents.splice(0, this._pendingEvents.length));
      }
    }
  }

  _checkObstacleCollisions(events) {
    const narutoLeft = this.distance - NARUTO_HALF_BACK;
    const narutoRight = this.distance + NARUTO_HALF_FRONT;
    const narutoBottom = this.narutoY;
    const narutoTop = this.narutoY + NARUTO_BODY_HEIGHT;

    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.hit) continue;

      // Wide ±35 scan window ensures patrolling angry_bees & props are never skipped prematurely
      if (obs.x + obs.width < narutoLeft - 35) continue;
      if (obs.x - obs.width > narutoRight + 35) break;

      if (obs.type === 'frog_spring') {
        const obsLeft = obs.x - obs.width * 0.48;
        const obsRight = obs.x + obs.width * 0.48;
        if (
          narutoRight >= obsLeft &&
          narutoLeft <= obsRight &&
          narutoBottom <= obs.y + obs.height + 1.5
        ) {
          this._triggerFrogBounce(obs, events);
          return;
        }
      } else if (obs.type === 'angry_bee') {
        const obsLeft = obs.x - obs.width * 0.45;
        const obsRight = obs.x + obs.width * 0.45;
        const obsBottom = obs.y - obs.height * 0.45;
        const obsTop = obs.y + obs.height * 0.45;

        if (
          narutoRight >= obsLeft &&
          narutoLeft <= obsRight &&
          narutoTop >= obsBottom &&
          narutoBottom <= obsTop
        ) {
          this._triggerBeeSting(obs, events);
        }
      } else if (obs.type === 'banana_peel') {
        const obsLeft = obs.x - obs.width * 0.46;
        const obsRight = obs.x + obs.width * 0.46;
        if (
          narutoRight >= obsLeft &&
          narutoLeft <= obsRight &&
          narutoBottom <= GROUND_Y + 3.5
        ) {
          this._triggerBananaSlip(obs, events);
        }
      } else if (obs.type === 'root') {
        const obsLeft = obs.x - obs.width * 0.45;
        const obsRight = obs.x + obs.width * 0.45;
        const obsTop = obs.y + obs.height * 0.9;

        if (narutoRight >= obsLeft && narutoLeft <= obsRight && narutoBottom < obsTop) {
          this._triggerMudTrip(obs, 66, events);
          return;
        }
      } else if (obs.type === 'puddle') {
        const obsLeft = obs.x - obs.width * 0.38;
        const obsRight = obs.x + obs.width * 0.38;
        const onMudSurface = narutoBottom <= GROUND_Y + 1.5 && this.narutoVy <= 0;

        if (onMudSurface && narutoRight >= obsLeft && narutoLeft <= obsRight) {
          this._triggerMudTrip(obs, 16, events);
          return;
        }
      } else if (obs.type === 'rock') {
        const obsLeft = obs.x - obs.width * 0.42;
        const obsRight = obs.x + obs.width * 0.42;
        const obsTop = obs.y + obs.height * 0.9;

        if (narutoRight >= obsLeft && narutoLeft <= obsRight && narutoBottom < obsTop) {
          obs.hit = true;
          this._triggerRockStumble(obs, events);
        }
      }
    }
  }

  _triggerFrogBounce(obs, events) {
    obs.hit = true;
    this.phase = 'running';
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.narutoY = Math.max(this.narutoY, 1.0);
    this.narutoVy = FROG_BOUNCE_VELOCITY;
    // Keep 1 mid-air Chakra Double Jump available (jumpCount = 1 -> jump() gives jumpCount = 2!)
    this.jumpCount = 1;
    this.jumpCutAvailable = false;
    this.isFastFalling = false;
    this.animState = 'jump';
    this.animFrame = 0;
    this.animTimer = 0;

    events.push({
      type: 'frog_bounce',
      obstacleId: obs.id,
      x: obs.x,
      y: this.narutoY,
      speedBoostActive: this.beeBoostTimer > 0,
    });
  }

  _triggerBeeSting(obs, events) {
    obs.hit = true;
    const prevFlowerScore = this.flowerScore;
    this.flowerScore = Math.max(0, this.flowerScore - 1);
    this.bouquetStage = getBouquetStage(this.flowerScore);
    this.beeBoostTimer = BEE_STING_BOOST_DURATION;

    if (this.phase === 'stumbling') {
      this.phase = 'running';
      this.stumbleTimer = 0;
    }

    // CRITICAL: never push Naruto upward on a ground sting so zero-input runs stay grounded
    if (this.phase === 'running' && this.isGrounded) {
      this.animState = 'bee_panic';
      this.animFrame = 0;
      this.animTimer = 0;
    }

    events.push({
      type: 'bee_sting',
      obstacleId: obs.id,
      x: this.distance,
      y: this.narutoY,
      flowerScore: this.flowerScore,
      bouquetStage: this.bouquetStage,
      boostDuration: BEE_STING_BOOST_DURATION,
    });

    if (prevFlowerScore > 0) {
      events.push({
        type: 'flower_dropped',
        reason: 'bee_sting',
        flowerType: this.lastCollectedFlowerType || 'wildflower',
        prevFlowerScore,
        flowerScore: this.flowerScore,
        bouquetStage: this.bouquetStage,
        x: this.distance,
        y: this.narutoY,
      });
    }
  }

  _triggerBananaSlip(obs, events) {
    obs.hit = true;
    this.phase = 'sliding';
    this.slideTimer = BANANA_SLIDE_DURATION;
    this.stumbleTimer = 0;
    this.narutoY = GROUND_Y;
    this.narutoVy = 0;
    this.isGrounded = true;
    this.jumpCount = 0;
    this.jumpCutAvailable = false;
    this.isFastFalling = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.animState = 'banana_slide';
    this.animFrame = 0;
    this.animTimer = 0;

    events.push({
      type: 'banana_slip',
      obstacleId: obs.id,
      x: this.distance,
      y: this.narutoY,
      duration: BANANA_SLIDE_DURATION,
    });
  }

  _triggerMudTrip(obs, lungeSpeed, events) {
    obs.hit = true;
    if (obs.pairId) {
      for (let j = 0; j < this.obstacles.length; j++) {
        if (this.obstacles[j].pairId === obs.pairId) {
          this.obstacles[j].hit = true;
        }
      }
    }

    this.phase = 'tripping';
    this.slideTimer = 0;
    this.stumbleTimer = 0;
    this.tripTimer = 0;
    this.tripFaceplantApplied = false;
    this.tripLungeSpeed = lungeSpeed;
    this.activeTripObstacleId = obs.id;
    this.jumpCutAvailable = false;
    this.isFastFalling = false;
    this.animState = 'trip_start';
    this.animFrame = 0;
    this.animTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    events.push({
      type: 'root_trip',
      obstacleId: obs.id,
      obstacleType: obs.type,
      x: this.distance,
      mudHits: this.mudHits,
      dirtLevel: this.dirtLevel,
    });
  }

  _triggerRockStumble(obs, events) {
    const prevFlowerScore = this.flowerScore;
    this.flowerScore = Math.max(0, this.flowerScore - 1);
    this.bouquetStage = getBouquetStage(this.flowerScore);

    if (this.isGrounded) {
      this.phase = 'stumbling';
      this.slideTimer = 0;
      this.stumbleTimer = ROCK_STUMBLE_DURATION;
      this.animState = 'rock_stumble';
      this.animFrame = 0;
      this.animTimer = 0;
    }

    events.push({
      type: 'rock_stumble',
      obstacleId: obs.id,
      x: this.distance,
      flowerScore: this.flowerScore,
      bouquetStage: this.bouquetStage,
    });

    if (prevFlowerScore > 0) {
      events.push({
        type: 'flower_dropped',
        reason: 'rock_stumble',
        flowerType: this.lastCollectedFlowerType || 'wildflower',
        prevFlowerScore,
        flowerScore: this.flowerScore,
        bouquetStage: this.bouquetStage,
        x: this.distance,
        y: this.narutoY,
      });
    }
  }

  _checkFlowerCollisions(events) {
    if (this.phase === 'tripping') return;

    const narutoTop = this.narutoY + NARUTO_BODY_HEIGHT;
    const narutoBottom = this.narutoY;

    for (let i = 0; i < this.flowers.length; i++) {
      const flower = this.flowers[i];
      if (flower.collected) continue;

      const dx = Math.abs(this.distance - flower.x);
      if (dx > 5.5) continue;

      const flowerBottom = flower.y - 3.5;
      const flowerTop = flower.y + 3.5;

      if (narutoTop >= flowerBottom && narutoBottom <= flowerTop) {
        flower.collected = true;
        this.lastCollectedFlowerType = flower.type;
        const prevBouquetStage = this.bouquetStage;
        this.flowerScore += flower.value;
        this.bouquetStage = getBouquetStage(this.flowerScore);

        events.push({
          type: 'flower_collected',
          flowerId: flower.id,
          flowerType: flower.type,
          value: flower.value,
          flowerScore: this.flowerScore,
          bouquetStage: this.bouquetStage,
          prevBouquetStage,
          stageUp: this.bouquetStage > prevBouquetStage,
          x: flower.x,
          y: flower.y,
        });

        if (this.bouquetStage > prevBouquetStage) {
          events.push({
            type: 'bouquet_stage_up',
            bouquetStage: this.bouquetStage,
            prevBouquetStage,
            flowerScore: this.flowerScore,
          });
        }
      }
    }
  }

  _finishAtLake(events) {
    this.distance = RUN_DISTANCE;
    this.biomeId = getBiomeIdAt(RUN_DISTANCE);
    this.narutoY = GROUND_Y;
    this.narutoVy = 0;
    this.isGrounded = true;
    this.jumpCount = 0;
    this.jumpCutAvailable = false;
    this.isFastFalling = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.tripTimer = 0;
    this.stumbleTimer = 0;
    this.slideTimer = 0;
    this.beeBoostTimer = 0;

    this.endingResult = resolveEnding({
      dirtLevel: this.dirtLevel,
      bouquetStage: this.bouquetStage,
      flowerScore: this.flowerScore,
      mudHits: this.mudHits,
    });
    this.endingId = this.endingResult.id;
    this.phase = 'cutscene';
    this.animState = 'idle';
    this.animFrame = 0;
    this.animTimer = 0;

    events.push({
      type: 'reach_sasuke',
      endingId: this.endingId,
      endingResult: this.endingResult,
      flowerScore: this.flowerScore,
      bouquetStage: this.bouquetStage,
      mudHits: this.mudHits,
      dirtLevel: this.dirtLevel,
    });
  }

  markEnded() {
    if (this.phase === 'cutscene') {
      this.phase = 'ended';
    }
    return this.getState();
  }

  /**
   * Deterministic QA / debug jump-to-lake helper:
   * Places Naruto at RUN_DISTANCE - 12 in 'running' phase with active boosts/hazards cleared.
   */
  forceFinishWith({ flowerScore = 0, mudHits = 0 } = {}) {
    this.flowerScore = Math.max(0, Math.floor(Number(flowerScore) || 0));
    this.mudHits = Math.max(0, Math.floor(Number(mudHits) || 0));
    this.bouquetStage = getBouquetStage(this.flowerScore);
    this.dirtLevel = getDirtLevel(this.mudHits);

    this.distance = RUN_DISTANCE - 12;
    this.biomeId = getBiomeIdAt(this.distance);
    this.narutoY = GROUND_Y;
    this.narutoVy = 0;
    this.isGrounded = true;
    this.jumpCount = 0;
    this.jumpCutAvailable = false;
    this.isFastFalling = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.tripTimer = 0;
    this.tripFaceplantApplied = false;
    this.stumbleTimer = 0;
    this.slideTimer = 0;
    this.beeBoostTimer = 0;
    this.postTripGraceTimer = 0;

    this.phase = 'running';
    this.animState = 'run';
    this.animFrame = 0;
    this.animTimer = 0;
    this.endingId = null;
    this.endingResult = null;
    this._pendingEvents = [];

    for (let i = 0; i < this.obstacles.length; i++) {
      if (this.obstacles[i].x >= this.distance - 30) {
        this.obstacles[i].hit = true;
      }
    }
    for (let i = 0; i < this.flowers.length; i++) {
      if (this.flowers[i].x >= this.distance - 30) {
        this.flowers[i].collected = true;
      }
    }

    return this.getState();
  }

  notifySteppedOffLedge(height = 2) {
    if (this.isGrounded && this.jumpCount === 0) {
      this.isGrounded = false;
      this.narutoY = Math.max(0.5, height);
      this.narutoVy = 0;
      this.coyoteTimer = COYOTE_TIME_SEC;
    }
  }

  _advanceAnimFrame(dt, fps, frameCount) {
    this.animTimer += dt;
    const frameDuration = 1 / fps;
    while (this.animTimer >= frameDuration) {
      this.animTimer -= frameDuration;
      this.animFrame = (this.animFrame + 1) % frameCount;
    }
  }

  getState() {
    return {
      seed: this.seed,
      phase: this.phase,
      distance: this.distance,
      progress: Math.min(1, Math.max(0, this.distance / RUN_DISTANCE)),
      biomeId: this.biomeId,
      narutoY: this.narutoY,
      narutoVy: this.narutoVy,
      isGrounded: this.isGrounded,
      jumpCount: this.jumpCount,
      isFastFalling: this.isFastFalling,
      beeBoostTimer: this.beeBoostTimer,
      slideTimer: this.slideTimer,
      speedMultiplier: this._computeCurrentSpeedMultiplier(),
      animState: this.animState,
      animFrame: this.animFrame,
      flowerScore: this.flowerScore,
      bouquetStage: this.bouquetStage,
      mudHits: this.mudHits,
      dirtLevel: this.dirtLevel,
      obstacles: this.obstacles,
      flowers: this.flowers,
      sasukeWorldX: this.sasukeWorldX,
      endingId: this.endingId,
      endingResult: this.endingResult,
    };
  }
}
