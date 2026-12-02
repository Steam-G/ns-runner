export {
  GameplayManager,
  GRAVITY,
  JUMP_VELOCITY,
  DOUBLE_JUMP_VELOCITY,
  JUMP_CUT_MULTIPLIER,
  FAST_FALL_VELOCITY,
  FAST_FALL_GRAVITY_MULT,
  COYOTE_TIME_SEC,
  JUMP_BUFFER_SEC,
  TRIP_START_END,
  TRIP_FACEPLANT_END,
  TRIP_TOTAL_DURATION,
  ROCK_STUMBLE_DURATION,
  ROCK_STUMBLE_SPEED_FACTOR,
  FROG_BOUNCE_VELOCITY,
  BEE_STING_BOOST_DURATION,
  BEE_STING_SPEED_MULTIPLIER,
  BANANA_SLIDE_DURATION,
  BANANA_SLIDE_SPEED_FACTOR,
  LAKE_EXCITEMENT_MAX_MULT,
  getBaseRunSpeedAt,
} from './GameplayManager.js';

export { resolveEnding, ALL_ENDINGS_META } from './EndingResolver.js';

export { EndingsPersistence, ENDINGS_STORAGE_KEY } from './Persistence.js';

export {
  generateTrack,
  createRandomSeed,
  createSeededRng,
  CLEAR_RUNWAY_START,
} from './TrackGenerator.js';
