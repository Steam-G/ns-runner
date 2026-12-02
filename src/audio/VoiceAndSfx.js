/**
 * VoiceAndSfx.js
 *
 * Hybrid Japanese Anime Voice Player + Expressive Procedural Web Audio SFX Engine:
 * - Plays verified AudioBuffer clips (`dattebayo_1.mp3`, `dattebayo_2.mp3`, `usuratonkachi_1.mp3`)
 *   via AudioBufferSourceNode when available.
 * - Seamlessly falls back to multi-mora Japanese formant synthesis ("da-tte-ba-yo!",
 *   low tired "u-su-ra-ton-ka-chi...", and dry nasal "hn...") when offline or unweighted.
 * - Synthesizes all 12 tactile gameplay & cutscene SFX with zero external dependencies.
 */

// Pentatonic D Yo scale frequencies for rising flower pickup chimes across bouquetStage 0..5
const BOUQUET_STAGE_BASE_HZ = [
  587.33, // Stage 0: D5
  659.25, // Stage 1: E5
  739.99, // Stage 2: F#5
  880.00, // Stage 3: A5
  987.77, // Stage 4: B5
  1174.66, // Stage 5: D6 (Master Bouquet!)
];

export class VoiceAndSfx {
  /**
   * @param {AudioContext} ctx
   * @param {AudioNode} sfxDestination
   * @param {AudioNode} voiceDestination
   * @param {{ onDuckMusic?: (durationSec: number) => void }} [hooks]
   */
  constructor(ctx, sfxDestination, voiceDestination, hooks = {}) {
    this.ctx = ctx;
    this.sfxBus = sfxDestination;
    this.voiceBus = voiceDestination || sfxDestination;
    this.onDuckMusic = hooks.onDuckMusic || null;

    this.noiseBuffer = this._createNoiseBuffer(1.2);
    this.voiceAlternator = {
      'naruto:dattebayo': 0,
      'sasuke:usuratonkachi': 0,
      'sasuke:hmph_dry': 0,
    };
    this.activeVoiceSource = null;
  }

  _createNoiseBuffer(durationSec) {
    const sr = this.ctx.sampleRate || 44100;
    const len = Math.max(1, Math.floor(sr * durationSec));
    const buf = this.ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  // =========================================================================
  // Hybrid Voice Playback (Real Sample -> Procedural Formant Fallback)
  // =========================================================================

  /**
   * Plays character voice line using decoded AudioBuffer if available,
   * or expressive procedural Japanese formant synthesis otherwise.
   *
   * @param {string} character - 'naruto' | 'sasuke'
   * @param {string} lineType - 'dattebayo' | 'usuratonkachi' | 'hmph_dry'
   * @param {Map<string, Array<{ buffer: AudioBuffer, gain: number }>>} voiceBuffers
   */
  playVoice(character, lineType, voiceBuffers) {
    const key = `${character}:${lineType}`;
    const entries = voiceBuffers ? voiceBuffers.get(key) : null;

    // Stop previous overlapping voice clip cleanly so lines never muddy each other
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
      } catch {
        // Ignore if already ended
      }
      this.activeVoiceSource = null;
    }

    if (entries && entries.length > 0) {
      const idx = (this.voiceAlternator[key] || 0) % entries.length;
      this.voiceAlternator[key] = idx + 1;
      const chosen = entries[idx];

      if (chosen && chosen.buffer) {
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = chosen.buffer;

        // Subtle organic micro-variation on repeat plays
        if (character === 'naruto') {
          src.playbackRate.value = 0.99 + (idx % 2) * 0.02;
        } else {
          src.playbackRate.value = 0.99;
        }

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(chosen.gain ?? 1.0, now);

        src.connect(gainNode);
        gainNode.connect(this.voiceBus);
        src.start(now);
        this.activeVoiceSource = src;

        const dur = chosen.buffer.duration || 1.1;
        if (this.onDuckMusic) {
          this.onDuckMusic(Math.min(2.2, dur + 0.15));
        }
        return 'sample';
      }
    }

    // 100% Offline Procedural Anime Formant Fallback
    if (character === 'naruto' && lineType === 'dattebayo') {
      if (this.onDuckMusic) this.onDuckMusic(0.75);
      this._synthDattebayo(this.ctx.currentTime + 0.01);
      return 'synth';
    }
    if (character === 'sasuke' && lineType === 'hmph_dry') {
      if (this.onDuckMusic) this.onDuckMusic(0.55);
      this._synthSasukeHmph(this.ctx.currentTime + 0.01);
      return 'synth';
    }
    if (character === 'sasuke') {
      if (this.onDuckMusic) this.onDuckMusic(1.1);
      this._synthUsuratonkachi(this.ctx.currentTime + 0.01);
      return 'synth';
    }

    // Default fallback
    this._synthDattebayo(this.ctx.currentTime + 0.01);
    return 'synth';
  }

  /**
   * Synthesizes energetic/frustrated boyish Japanese "Da-tte-ba-yo!!"
   * with authentic geminate stop (っ) between 'da' and 'te'.
   */
  _synthDattebayo(t0) {
    // Mora schedule: da (0..0.09), [glottal stop 0.09..0.13], te (0.13..0.22), ba (0.23..0.32), yo! (0.33..0.52)
    this._playFormantSyllable({
      startTime: t0,
      duration: 0.09,
      f0Start: 255,
      f0End: 290,
      f1: 780,
      f2: 1380,
      f3: 2650,
      gain: 0.28,
      consonantFreq: 1900,
    });

    this._playFormantSyllable({
      startTime: t0 + 0.135,
      duration: 0.085,
      f0Start: 295,
      f0End: 270,
      f1: 530,
      f2: 1950,
      f3: 2800,
      gain: 0.27,
      consonantFreq: 3400,
    });

    this._playFormantSyllable({
      startTime: t0 + 0.23,
      duration: 0.09,
      f0Start: 265,
      f0End: 305,
      f1: 760,
      f2: 1260,
      f3: 2550,
      gain: 0.29,
      consonantFreq: 1100,
    });

    this._playFormantSyllable({
      startTime: t0 + 0.325,
      duration: 0.19,
      f0Start: 355,
      f0End: 245,
      f1: 490,
      f2: 960,
      f3: 2450,
      gain: 0.32,
      vibrato: 6.5,
    });
  }

  /**
   * Synthesizes Sasuke's low, tired, exasperated "U-su-ra-ton-ka-chi..." with upfront sigh.
   */
  _synthUsuratonkachi(t0) {
    // Tired breath sigh upfront
    this._playFilteredNoise(t0, 0.22, 'bandpass', 950, 1.4, 0.12);

    const base = t0 + 0.16;
    const syllables = [
      // u
      { t: 0.00, d: 0.10, f0a: 138, f0b: 132, f1: 320, f2: 880, g: 0.23 },
      // su (sibilant + devoiced u)
      { t: 0.11, d: 0.10, f0a: 130, f0b: 126, f1: 330, f2: 1250, g: 0.17, cf: 4800 },
      // ra
      { t: 0.22, d: 0.11, f0a: 128, f0b: 124, f1: 680, f2: 1280, g: 0.24, cf: 1600 },
      // to-n
      { t: 0.34, d: 0.17, f0a: 134, f0b: 118, f1: 440, f2: 920, g: 0.25, cf: 2800 },
      // ka
      { t: 0.52, d: 0.11, f0a: 118, f0b: 110, f1: 660, f2: 1240, g: 0.22, cf: 2100 },
      // chi... (trailing off low & tired)
      { t: 0.64, d: 0.22, f0a: 112, f0b: 96, f1: 310, f2: 2050, g: 0.19, cf: 3900 },
    ];

    for (const s of syllables) {
      this._playFormantSyllable({
        startTime: base + s.t,
        duration: s.d,
        f0Start: s.f0a,
        f0End: s.f0b,
        f1: s.f1,
        f2: s.f2,
        f3: 2450,
        gain: s.g,
        consonantFreq: s.cf || 0,
      });
    }
  }

  /**
   * Synthesizes Sasuke's iconic dry closed-mouth baritone "Hn..." / "Hmph."
   */
  _synthSasukeHmph(t0) {
    // Quick nasal exhale puff
    this._playFilteredNoise(t0, 0.14, 'bandpass', 780, 1.8, 0.13);
    // Low dry baritone closed-lip hum dropping in pitch
    this._playFormantSyllable({
      startTime: t0 + 0.02,
      duration: 0.26,
      f0Start: 142,
      f0End: 106,
      f1: 270,
      f2: 860,
      f3: 2100,
      gain: 0.26,
    });
  }

  _playFormantSyllable({
    startTime,
    duration,
    f0Start,
    f0End,
    f1,
    f2,
    f3 = 2500,
    gain = 0.24,
    consonantFreq = 0,
    vibrato = 0,
  }) {
    const end = startTime + duration;

    // Optional consonant burst at onset
    if (consonantFreq > 0) {
      this._playFilteredNoise(startTime, 0.024, 'bandpass', consonantFreq, 2.2, gain * 0.42);
    }

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0Start, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(65, f0End), end);

    if (vibrato > 0) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 6.0;
      lfoGain.gain.value = vibrato;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(startTime);
      lfo.stop(end + 0.02);
    }

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.015);
    env.gain.setValueAtTime(gain * 0.82, Math.max(startTime + 0.02, end - 0.035));
    env.gain.exponentialRampToValueAtTime(0.0001, end + 0.015);

    // Parallel formant resonators F1, F2, F3
    const formants = [
      { freq: f1, q: 5.5, w: 1.0 },
      { freq: f2, q: 7.0, w: 0.62 },
      { freq: f3, q: 8.0, w: 0.25 },
    ];

    for (const fm of formants) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = fm.freq;
      bp.Q.value = fm.q;
      const fg = this.ctx.createGain();
      fg.gain.value = fm.w;
      osc.connect(bp);
      bp.connect(fg);
      fg.connect(env);
    }

    env.connect(this.voiceBus);
    osc.start(startTime);
    osc.stop(end + 0.025);
  }

  // =========================================================================
  // 16 Expressive Procedural SFX
  // =========================================================================

  /**
   * Triggers a named gameplay or cutscene sound effect.
   * @param {string} rawName
   * @param {object} [opts]
   */
  playSfx(rawName, opts = {}) {
    const name = this._normalizeSfxName(rawName);
    const t = this.ctx.currentTime + 0.004;

    switch (name) {
      case 'jump':
        this._sfxJump(t);
        break;
      case 'double_jump':
        this._sfxDoubleJump(t);
        break;
      case 'flower_pickup':
        this._sfxFlowerPickup(t, opts);
        break;
      case 'flower_drop':
        this._sfxFlowerDrop(t);
        break;
      case 'root_trip':
        this._sfxRootTrip(t);
        break;
      case 'mud_splat':
        this._sfxMudSplat(t);
        break;
      case 'rock_hit':
        this._sfxRockHit(t);
        break;
      case 'frog_bounce':
        this._sfxFrogBounce(t);
        break;
      case 'bee_sting':
        this._sfxBeeSting(t);
        break;
      case 'banana_slip':
        this._sfxBananaSlip(t);
        break;
      case 'fast_fall':
        this._sfxFastFall(t);
        break;
      case 'bouquet_give':
        this._sfxBouquetGive(t);
        break;
      case 'wipe_cheek':
        this._sfxWipeCheek(t);
        break;
      case 'kiss':
        this._sfxKiss(t);
        break;
      case 'hand_hold':
        this._sfxHandHold(t);
        break;
      case 'heart':
        this._sfxHeart(t);
        break;
      default:
        // Gentle non-intrusive wooden tap fallback for any unknown custom event
        this._playTone(t, 660, 880, 0.07, 'sine', 0.12);
        break;
    }
  }

  _normalizeSfxName(name) {
    if (!name || typeof name !== 'string') return '';
    const n = name.trim().toLowerCase();
    const aliases = {
      flower_dropped: 'flower_drop',
      flower_collect: 'flower_pickup',
      flower_collected: 'flower_pickup',
      trip_start: 'root_trip',
      mud_faceplant: 'mud_splat',
      faceplant: 'mud_splat',
      rock_stumble: 'rock_hit',
      frog_spring: 'frog_bounce',
      angry_bee: 'bee_sting',
      bee_panic: 'bee_sting',
      banana_peel: 'banana_slip',
      banana_slide: 'banana_slip',
      take_bouquet: 'bouquet_give',
      bouquet_handoff: 'bouquet_give',
      kiss_cheek: 'kiss',
      hold_hands: 'hand_hold',
      hearts: 'heart',
      sparkle: 'heart',
    };
    return aliases[n] || n;
  }

  _sfxJump(t) {
    // Crisp shinobi sandal grass push-off + agile upward chirp
    this._playFilteredNoise(t, 0.085, 'bandpass', 1400, 1.5, 0.14);
    this._playTone(t, 230, 540, 0.13, 'triangle', 0.22);
  }

  _sfxDoubleJump(t) {
    // Iconic Naruto Chakra Smoke Poof + twin harmonic chakra chime!
    // 1. Hand-seal crisp snap ("ka!")
    this._playTone(t, 1350, 920, 0.035, 'triangle', 0.18);
    // 2. Pressurized chakra smoke puff ("POOF!")
    this._playFilteredNoise(t + 0.015, 0.19, 'bandpass', 920, 0.9, 0.26);
    this._playTone(t + 0.01, 165, 72, 0.13, 'sine', 0.22);
    // 3. Ascending blue-chakra shimmer
    this._playTone(t + 0.02, 587.33, 880.0, 0.16, 'sine', 0.16);
    this._playTone(t + 0.07, 880.0, 1174.66, 0.20, 'sine', 0.15);
  }

  _sfxFlowerPickup(t, opts = {}) {
    // Pitch rises musically with opts.bouquetStage (0..5)!
    const rawStage = Number.isFinite(opts.bouquetStage) ? opts.bouquetStage : 1;
    const stage = Math.max(0, Math.min(5, Math.round(rawStage)));
    const baseHz = BOUQUET_STAGE_BASE_HZ[stage];
    const rareBonus = opts.value && opts.value >= 2 ? 1.12246 : 1.0; // +2 semitones shimmer on rare sakura/iris

    const f1 = baseHz * rareBonus;
    const f2 = f1 * 1.2599; // Major 3rd / pentatonic step
    const f3 = f1 * 1.4983; // Perfect 5th

    this._playTone(t, f1, f1 * 1.01, 0.16, 'sine', 0.20);
    this._playTone(t + 0.055, f2, f2 * 1.01, 0.18, 'sine', 0.19);
    this._playTone(t + 0.11, f3, f3 * 1.015, 0.26, 'triangle', 0.17);

    // Master stage-5 bouquet gets a magical octave sakura sparkle!
    if (stage >= 5) {
      this._playTone(t + 0.17, f1 * 2, f1 * 2.02, 0.34, 'sine', 0.15);
    }
  }

  _sfxFlowerDrop(t) {
    // Sad gentle descending petal plop
    this._playTone(t, 659.25, 493.88, 0.14, 'triangle', 0.18);
    this._playTone(t + 0.10, 440.0, 311.13, 0.22, 'sine', 0.17);
    this._playFilteredNoise(t, 0.09, 'bandpass', 1800, 2.0, 0.08);
  }

  _sfxRootTrip(t) {
    // Wooden root snag ("thwack!") + comical anime off-balance slip whistle!
    this._playTone(t, 320, 145, 0.07, 'triangle', 0.25);
    this._playFilteredNoise(t, 0.05, 'bandpass', 1100, 2.5, 0.20);
    // Cartoon airborne flail zip!
    this._playTone(t + 0.045, 390, 980, 0.13, 'sine', 0.20);
    this._playTone(t + 0.175, 980, 340, 0.12, 'sine', 0.18);
  }

  _sfxMudSplat(t) {
    // Juicy, comical wet mud squelch + belly thud + bubbling mud droplets!
    // 1. Heavy belly thud
    this._playTone(t, 118, 42, 0.22, 'sine', 0.34);

    // 2. Wet resonant squelch (LFO-wobbled high-Q bandpass over noise)
    const dur = 0.36;
    const end = t + dur;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(780, t);
    bp.frequency.exponentialRampToValueAtTime(240, t + 0.16);
    bp.frequency.exponentialRampToValueAtTime(620, end);
    bp.Q.value = 5.5;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 26;
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.36, t + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.sfxBus);

    src.start(t);
    lfo.start(t);
    src.stop(end + 0.02);
    lfo.stop(end + 0.02);

    // 3. Three wet mud bubble pops ("blup-blop-plip!")
    this._playTone(t + 0.05, 190, 440, 0.065, 'sine', 0.22);
    this._playTone(t + 0.13, 240, 560, 0.06, 'sine', 0.19);
    this._playTone(t + 0.22, 310, 680, 0.055, 'sine', 0.15);
  }

  _sfxRockHit(t) {
    // Stony boulder knock + stubbed-toe hop boing
    this._playTone(t, 165, 62, 0.12, 'triangle', 0.30);
    this._playFilteredNoise(t, 0.07, 'lowpass', 950, 1.8, 0.24);
    this._playTone(t + 0.05, 280, 420, 0.11, 'sine', 0.16);
  }

  _sfxFrogBounce(t) {
    // Rubbery Mount Myoboku "Boing-Kero!" (resonant spring sweep + throat-sac croak burst)
    const springDur = 0.28;
    const springEnd = t + springDur;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.19);
    osc.frequency.exponentialRampToValueAtTime(520, springEnd);

    // Rubbery coil wobble on the spring pitch
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 24;
    lfoGain.gain.setValueAtTime(42, t);
    lfoGain.gain.exponentialRampToValueAtTime(4, springEnd);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.28, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, springEnd);

    osc.connect(env);
    env.connect(this.sfxBus);
    osc.start(t);
    lfo.start(t);
    osc.stop(springEnd + 0.02);
    lfo.stop(springEnd + 0.02);

    // Throat-sac croak burst ("Ke-ro!")
    const croakStart = t + 0.03;
    const croakEnd = croakStart + 0.14;
    const croakOsc = this.ctx.createOscillator();
    croakOsc.type = 'sawtooth';
    croakOsc.frequency.setValueAtTime(125, croakStart);
    croakOsc.frequency.exponentialRampToValueAtTime(195, croakStart + 0.06);
    croakOsc.frequency.exponentialRampToValueAtTime(140, croakEnd);

    const croakBp = this.ctx.createBiquadFilter();
    croakBp.type = 'bandpass';
    croakBp.frequency.setValueAtTime(680, croakStart);
    croakBp.frequency.exponentialRampToValueAtTime(1250, croakEnd);
    croakBp.Q.value = 4.2;

    const croakEnv = this.ctx.createGain();
    croakEnv.gain.setValueAtTime(0.0001, croakStart);
    croakEnv.gain.linearRampToValueAtTime(0.22, croakStart + 0.015);
    croakEnv.gain.exponentialRampToValueAtTime(0.0001, croakEnd);

    croakOsc.connect(croakBp);
    croakBp.connect(croakEnv);
    croakEnv.connect(this.sfxBus);
    croakOsc.start(croakStart);
    croakOsc.stop(croakEnd + 0.02);
  }

  _sfxBeeSting(t) {
    // Angry bumblebee sawtooth buzz zip + sharp comic zap sting pop!
    const buzzDur = 0.16;
    const buzzEnd = t + buzzDur;

    const buzzOsc = this.ctx.createOscillator();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.setValueAtTime(190, t);
    buzzOsc.frequency.exponentialRampToValueAtTime(350, t + 0.09);
    buzzOsc.frequency.exponentialRampToValueAtTime(220, buzzEnd);

    const wingLfo = this.ctx.createOscillator();
    const wingGain = this.ctx.createGain();
    wingLfo.frequency.value = 46;
    wingGain.gain.value = 28;
    wingLfo.connect(wingGain);
    wingGain.connect(buzzOsc.frequency);

    const buzzBp = this.ctx.createBiquadFilter();
    buzzBp.type = 'bandpass';
    buzzBp.frequency.value = 1150;
    buzzBp.Q.value = 2.4;

    const buzzEnv = this.ctx.createGain();
    buzzEnv.gain.setValueAtTime(0.0001, t);
    buzzEnv.gain.linearRampToValueAtTime(0.24, t + 0.012);
    buzzEnv.gain.exponentialRampToValueAtTime(0.0001, buzzEnd);

    buzzOsc.connect(buzzBp);
    buzzBp.connect(buzzEnv);
    buzzEnv.connect(this.sfxBus);

    buzzOsc.start(t);
    wingLfo.start(t);
    buzzOsc.stop(buzzEnd + 0.02);
    wingLfo.stop(buzzEnd + 0.02);

    // Sharp comic sting zap + startled high pop!
    this._playTone(t + 0.085, 2100, 620, 0.065, 'triangle', 0.27);
    this._playFilteredNoise(t + 0.085, 0.045, 'bandpass', 2800, 3.0, 0.20);
    this._playTone(t + 0.13, 780, 1320, 0.09, 'sine', 0.20);
  }

  _sfxBananaSlip(t) {
    // Classic cartoon slide whistle "wheee-woop!" + sandal skid noise
    this._playFilteredNoise(t, 0.11, 'bandpass', 2050, 2.2, 0.18);

    const dur = 0.30;
    const end = t + dur;
    const whistle1 = this.ctx.createOscillator();
    whistle1.type = 'sine';
    whistle1.frequency.setValueAtTime(370, t);
    whistle1.frequency.exponentialRampToValueAtTime(1260, t + 0.14);
    whistle1.frequency.exponentialRampToValueAtTime(490, t + 0.23);
    whistle1.frequency.exponentialRampToValueAtTime(980, end);

    const whistle2 = this.ctx.createOscillator();
    whistle2.type = 'triangle';
    whistle2.frequency.setValueAtTime(740, t);
    whistle2.frequency.exponentialRampToValueAtTime(2520, t + 0.14);
    whistle2.frequency.exponentialRampToValueAtTime(980, t + 0.23);
    whistle2.frequency.exponentialRampToValueAtTime(1960, end);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.22;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.24, t + 0.018);
    env.gain.setValueAtTime(0.21, t + 0.20);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    whistle1.connect(env);
    whistle2.connect(g2);
    g2.connect(env);
    env.connect(this.sfxBus);

    whistle1.start(t);
    whistle2.start(t);
    whistle1.stop(end + 0.02);
    whistle2.stop(end + 0.02);
  }

  _sfxFastFall(t) {
    // Crisp downward air dive whoosh
    const dur = 0.16;
    const end = t + dur;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2300, t);
    bp.frequency.exponentialRampToValueAtTime(520, end);
    bp.Q.value = 1.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.22, t + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.sfxBus);
    src.start(t);
    src.stop(end + 0.02);

    this._playTone(t, 620, 165, 0.14, 'triangle', 0.19);
  }

  _sfxBouquetGive(t) {
    // Rustling kraft paper & leaves + warm presentation triad
    this._playFilteredNoise(t, 0.18, 'bandpass', 2400, 1.3, 0.12);
    this._playTone(t + 0.03, 587.33, 587.33, 0.28, 'triangle', 0.15);
    this._playTone(t + 0.09, 739.99, 739.99, 0.32, 'triangle', 0.15);
    this._playTone(t + 0.15, 880.0, 880.0, 0.42, 'sine', 0.17);
  }

  _sfxWipeCheek(t) {
    // Two gentle, warm thumb/cloth brushes wiping mud off Naruto's cheek
    this._playFilteredNoise(t, 0.16, 'bandpass', 820, 1.6, 0.15);
    this._playFilteredNoise(t + 0.20, 0.18, 'bandpass', 980, 1.6, 0.14);
    this._playTone(t + 0.24, 739.99, 880.0, 0.24, 'sine', 0.10);
  }

  _sfxKiss(t) {
    // Soft tender anime cheek kiss ('chu~') + rosy harmonic bloom
    this._playFilteredNoise(t, 0.045, 'bandpass', 1650, 3.2, 0.15);
    this._playTone(t + 0.01, 520, 780, 0.075, 'sine', 0.16);
    // Warm rosy sparkle chord
    this._playTone(t + 0.08, 739.99, 742, 0.38, 'sine', 0.14);
    this._playTone(t + 0.14, 880.0, 882, 0.42, 'sine', 0.14);
    this._playTone(t + 0.20, 1174.66, 1178, 0.52, 'sine', 0.15);
  }

  _sfxHandHold(t) {
    // Soft warm palm clasp + reassuring fifth interval glow
    this._playFilteredNoise(t, 0.06, 'lowpass', 720, 1.2, 0.14);
    this._playTone(t, 195, 140, 0.07, 'sine', 0.16);
    this._playTone(t + 0.05, 440.0, 440.0, 0.45, 'triangle', 0.14);
    this._playTone(t + 0.09, 659.25, 659.25, 0.50, 'sine', 0.14);
  }

  _sfxHeart(t) {
    // Cute pixel heart pop + twinkling ascending arpeggio
    this._playTone(t, 480, 960, 0.065, 'sine', 0.16);
    this._playTone(t + 0.06, 1174.66, 1174.66, 0.18, 'sine', 0.13);
    this._playTone(t + 0.12, 1479.98, 1479.98, 0.24, 'sine', 0.13);
  }

  // =========================================================================
  // Low-level Synth Primitives
  // =========================================================================

  _playTone(startTime, startHz, endHz, duration, type = 'sine', gain = 0.18) {
    const end = startTime + Math.max(0.02, duration);
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startHz), startTime);
    if (Math.abs(endHz - startHz) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), end);
    }

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + Math.min(0.01, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(env);
    env.connect(this.sfxBus);

    osc.start(startTime);
    osc.stop(end + 0.015);
  }

  _playFilteredNoise(startTime, duration, filterType, freq, q, gain) {
    const end = startTime + Math.max(0.02, duration);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    filter.Q.value = q;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + Math.min(0.015, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxBus);

    src.start(startTime);
    src.stop(end + 0.015);
  }
}
