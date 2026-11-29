/**
 * KonohaOstSynth.js
 *
 * Authentic Web Audio API procedural soundtrack synthesizer inspired by
 * Toshio Masuda's early Naruto Part 1 Konoha themes ("Konohamaru's Theme",
 * "Afternoon of Konoha", and gentle village romance cues).
 *
 * Features:
 * - Multi-instrument Japanese-folk + playful woodwind palette:
 *   breathy shakuhachi / wooden recorder flute (with chiff & meri/kari grace slides),
 *   crisp plucked tsugaru shamisen, shimmering koto zither, two-tone temple woodblocks,
 *   wooden marimba, warm walking bass, and taiko percussion.
 * - Dynamic biome adaptation:
 *   - 'thicket': mysterious dappled forest bamboo flute, sparse woodblocks & heartbeat taiko
 *   - 'glade': full upbeat Konohamaru's Theme-style bouncy flute, crisp shamisen, playful woodblocks & walking bass
 *   - 'lake': serene water-mirror koto arpeggios, warm legato shakuhachi & crystalline harmonic chimes
 * - 5 distinct Ending Musical Themes via playEndingMusic(endingId):
 *   - 'kiss_clean' & 'mud_knight': tender romantic koto + warm shakuhachi swell
 *   - 'hold_hands': warm nostalgic camaraderie duet
 *   - 'dry_distant': comedic dry hyoshigi woodblock + deflated slide & awkward pizzicato pause
 *   - 'empty_handed': lighthearted sheepish pluck melody warming into gentle acceptance
 */

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// D Major Pentatonic / Japanese Yo-scale MIDI notes across registers:
// D3=50, E3=52, F#3=54, A3=57, B3=59
// D4=62, E4=64, F#4=66, A4=69, B4=71
// D5=74, E5=76, F#5=78, A5=81, B5=83, D6=86

// 64-step (4 bars of 16th notes, repeated with Section A [0..31] + Section B [32..63])
// Upbeat Konohamaru's Theme / Afternoon of Konoha inspired bouncy pentatonic melody
// Each entry: null or { m: midi, len: steps, grace?: semitoneOffset, staccato?: bool }
const GLADE_MELODY = [
  // Bar 1 (quirky bouncy Konohamaru pickup & hop!)
  { m: 74, len: 2, staccato: true }, null,
  { m: 76, len: 2, staccato: true }, null,
  { m: 78, len: 3, grace: -2 }, null, null,
  { m: 81, len: 1, staccato: true },
  { m: 78, len: 2, staccato: true }, null,
  { m: 74, len: 2, staccato: true }, null,
  { m: 71, len: 3 }, null, null, null,

  // Bar 2 (playful answer with cheeky turnaround)
  { m: 69, len: 2, staccato: true }, null,
  { m: 71, len: 2, staccato: true }, null,
  { m: 74, len: 2, grace: -2 }, null,
  { m: 76, len: 2, staccato: true }, null,
  { m: 74, len: 4, grace: 2 }, null, null, null,
  null, null, { m: 71, len: 1, staccato: true }, { m: 74, len: 1, staccato: true },

  // Bar 3 (soaring sunny Konoha village phrase)
  { m: 78, len: 3, grace: -2 }, null, null,
  { m: 81, len: 1, staccato: true },
  { m: 83, len: 4, grace: -2 }, null, null, null,
  { m: 81, len: 2, staccato: true }, null,
  { m: 78, len: 2, staccato: true }, null,
  { m: 76, len: 3 }, null, null, null,

  // Bar 4 (playful cascading cadence back to D)
  { m: 78, len: 2, staccato: true }, null,
  { m: 76, len: 2, staccato: true }, null,
  { m: 74, len: 2, staccato: true }, null,
  { m: 71, len: 2, staccato: true }, null,
  { m: 69, len: 2, staccato: true }, null,
  { m: 71, len: 2, grace: -2 }, null,
  { m: 74, len: 4 }, null, null, null,
];

// Mysterious dappled forest bamboo flute motif for 'thicket' (lower register, breathy pauses)
const THICKET_MELODY = [
  { m: 62, len: 6, grace: -3 }, null, null, null, null, null,
  null, null,
  { m: 64, len: 2 }, null,
  { m: 69, len: 5, grace: -2 }, null, null, null, null, null,

  null, null, null, null,
  { m: 71, len: 3, grace: -2 }, null, null, null,
  { m: 69, len: 4 }, null, null, null,
  { m: 66, len: 4 }, null, null, null,

  { m: 64, len: 6, grace: -2 }, null, null, null, null, null,
  null, null,
  { m: 62, len: 3 }, null, null, null,
  { m: 59, len: 4 }, null, null, null,

  null, null,
  { m: 62, len: 2 }, null,
  { m: 64, len: 3, grace: -2 }, null, null, null,
  { m: 69, len: 6 }, null, null, null, null, null,
  null, null,
];

// Serene lyrical shakuhachi melody over reflective water for 'lake'
const LAKE_MELODY = [
  { m: 74, len: 6, grace: -2 }, null, null, null, null, null,
  { m: 76, len: 2 }, null,
  { m: 78, len: 6, grace: -2 }, null, null, null, null, null,
  null, null,

  { m: 81, len: 4, grace: -3 }, null, null, null,
  { m: 78, len: 4 }, null, null, null,
  { m: 76, len: 6 }, null, null, null, null, null,
  null, null,

  { m: 74, len: 4, grace: -2 }, null, null, null,
  { m: 71, len: 4 }, null, null, null,
  { m: 69, len: 6, grace: 2 }, null, null, null, null, null,
  null, null,

  { m: 71, len: 4, grace: -2 }, null, null, null,
  { m: 74, len: 8, grace: -2 }, null, null, null, null, null, null, null,
  null, null, null, null,
];

// Cascading koto arpeggio pattern (16-step bar cycled across chord roots)
const KOTO_ARPEGGIOS = [
  // Bar 1: Dadd9 (D4, F#4, A4, E5, F#5, A5, E5, A4)
  [62, null, 66, null, 69, null, 76, null, 78, null, 81, null, 76, null, 69, null],
  // Bar 2: Bm7 (B3, D4, F#4, A4, D5, F#5, D5, A4)
  [59, null, 62, null, 66, null, 69, null, 74, null, 78, null, 74, null, 69, null],
  // Bar 3: Gadd9 (G3, B3, D4, A4, B4, D5, A4, D4)
  [55, null, 59, null, 62, null, 69, null, 71, null, 74, null, 69, null, 62, null],
  // Bar 4: Asus4 -> A (A3, D4, E4, A4, B4, C#5, E5, A4)
  [57, null, 62, null, 64, null, 69, null, 71, null, 73, null, 76, null, 69, null],
];

// Walking / bouncy bassline (4 bars x 16 steps)
const GLADE_BASS = [
  50, null, null, null, 57, null, 54, null, 50, null, null, 52, 54, null, 57, null,
  47, null, null, null, 54, null, 50, null, 47, null, null, 50, 52, null, 54, null,
  43, null, null, null, 50, null, 47, null, 45, null, null, null, 52, null, 49, null,
  50, null, null, 50, 57, null, 54, null, 50, null, 52, null, 54, null, 57, null,
];

// Crisp shamisen rhythmic plucks for 'glade'
const SHAMISEN_STEPS = [
  null, null, 62, null, null, null, 66, 69, null, null, 62, null, null, 69, 74, null,
  null, null, 59, null, null, null, 66, 69, null, null, 62, null, 66, null, 69, 71,
  null, null, 67, null, null, null, 71, 74, null, null, 69, null, null, 69, 73, null,
  null, null, 62, null, 66, null, 69, null, 74, null, null, 69, 71, null, 74, null,
];

export class KonohaOstSynth {
  /**
   * @param {AudioContext} ctx
   * @param {AudioNode} destination
   */
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.destination = destination;

    // Master music bus (allows smooth fade-outs between run & ending music)
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.82;
    this.musicBus.connect(destination);

    // Subtle stereo/echo ambience bus for bamboo flute & koto warmth
    this.echoDelay = ctx.createDelay(1.0);
    this.echoDelay.delayTime.value = 0.21;
    this.echoFilter = ctx.createBiquadFilter();
    this.echoFilter.type = 'lowpass';
    this.echoFilter.frequency.value = 2100;
    this.echoFeedback = ctx.createGain();
    this.echoFeedback.gain.value = 0.24;
    this.echoWet = ctx.createGain();
    this.echoWet.gain.value = 0.18;

    this.echoDelay.connect(this.echoFilter);
    this.echoFilter.connect(this.echoFeedback);
    this.echoFeedback.connect(this.echoDelay);
    this.echoFilter.connect(this.echoWet);
    this.echoWet.connect(this.musicBus);

    // Shared short noise buffer for flute breath chiff & shamisen plectrum snap
    this.noiseBuffer = this._createNoiseBuffer(1.0);

    this.biomeId = 'thicket';
    this.mode = 'stopped'; // 'stopped' | 'run' | 'ending'
    this.currentEndingId = null;

    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.schedulerTimer = null;
    this.endingLoopTimer = null;
    this.activeGeneration = 0;
  }

  _createNoiseBuffer(durationSec) {
    const sampleRate = this.ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Gentle pink-tinted noise so breath & percussion sound organic, not harsh
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 0.1052691;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 0.35));
    }
    return buffer;
  }

  _getStepDurationSec() {
    // 16th-note duration based on current biome
    let bpm = 112;
    if (this.biomeId === 'thicket') bpm = 108;
    else if (this.biomeId === 'glade') bpm = 128;
    else if (this.biomeId === 'lake') bpm = 102;
    return 60 / bpm / 4;
  }

  /**
   * Starts dynamic biome-reactive run music.
   * @param {string} biomeId
   */
  startRunMusic(biomeId = 'thicket') {
    this.stop();
    this.biomeId = this._normalizeBiome(biomeId);
    this.mode = 'run';
    this.currentEndingId = null;
    this._applyBiomeAmbience(this.biomeId);

    const gen = ++this.activeGeneration;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(0.001, now);
    this.musicBus.gain.linearRampToValueAtTime(0.82, now + 0.18);

    this.stepIndex = 0;
    this.nextStepTime = now + 0.04;

    this.schedulerTimer = setInterval(() => {
      if (this.mode !== 'run' || this.activeGeneration !== gen) return;
      this._scheduleRunLookahead();
    }, 38);
    this._scheduleRunLookahead();
  }

  /**
   * Smoothly adapts instrument layers, tempo, and echo depth by biome.
   * @param {string} biomeId
   */
  setBiome(biomeId) {
    const normalized = this._normalizeBiome(biomeId);
    if (normalized === this.biomeId) return;
    this.biomeId = normalized;
    this._applyBiomeAmbience(normalized);
  }

  _normalizeBiome(biomeId) {
    if (biomeId === 'glade' || biomeId === 'lake' || biomeId === 'thicket') {
      return biomeId;
    }
    return 'thicket';
  }

  _applyBiomeAmbience(biomeId) {
    const now = this.ctx.currentTime;
    const wetTarget = biomeId === 'lake' ? 0.30 : biomeId === 'thicket' ? 0.24 : 0.15;
    const fbTarget = biomeId === 'lake' ? 0.32 : 0.22;
    this.echoWet.gain.cancelScheduledValues(now);
    this.echoWet.gain.setTargetAtTime(wetTarget, now, 0.25);
    this.echoFeedback.gain.cancelScheduledValues(now);
    this.echoFeedback.gain.setTargetAtTime(fbTarget, now, 0.25);
  }

  _scheduleRunLookahead() {
    const lookaheadSec = 0.15;
    const now = this.ctx.currentTime;
    // Guard against large timer jumps when tab was backgrounded
    if (this.nextStepTime < now - 0.2) {
      this.nextStepTime = now + 0.02;
    }

    while (this.nextStepTime < now + lookaheadSec) {
      const stepDur = this._getStepDurationSec();
      this._triggerRunStep(this.stepIndex, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  }

  _triggerRunStep(step, t, stepDur) {
    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;

    if (this.biomeId === 'thicket') {
      // Mysterious dappled bamboo forest: low shakuhachi, soft woodblocks, deep sparse taiko
      const mel = THICKET_MELODY[step];
      if (mel) {
        this.playFluteNote(MIDI_TO_HZ(mel.m), t, mel.len * stepDur * 0.94, {
          gain: 0.20,
          graceSemitones: mel.grace || 0,
          breath: 0.065,
          vibratoDepth: 4.5,
          sendEcho: true,
        });
      }
      // Sparse deep root bass on bar downbeats
      if (stepInBar === 0 || stepInBar === 10) {
        const rootMidi = [50, 47, 43, 45][bar];
        this.playBassNote(MIDI_TO_HZ(rootMidi), t, stepDur * 4.5, 0.15);
      }
      // Mysterious hollow woodblocks & soft taiko heartbeat
      if (stepInBar === 0) {
        this.playTaiko(t, 'don', 0.17);
      } else if (stepInBar === 6 || stepInBar === 14) {
        this.playWoodblock(t, stepInBar === 6 ? 760 : 1040, 0.08);
      } else if (stepInBar === 12 && bar % 2 === 1) {
        this.playShamisenNote(MIDI_TO_HZ(62), t, stepDur * 2.2, 0.09);
      }
    } else if (this.biomeId === 'glade') {
      // Full upbeat Konohamaru's Theme / Afternoon of Konoha groove!
      const mel = GLADE_MELODY[step];
      if (mel) {
        const dur = mel.staccato ? mel.len * stepDur * 0.66 : mel.len * stepDur * 0.92;
        this.playFluteNote(MIDI_TO_HZ(mel.m), t, dur, {
          gain: 0.22,
          graceSemitones: mel.grace || 0,
          breath: 0.05,
          vibratoDepth: mel.len >= 3 ? 5.0 : 1.5,
          sendEcho: true,
        });
        // Playful marimba doubling on accented upbeat notes
        if (mel.staccato && stepInBar % 4 === 0) {
          this.playMarimba(MIDI_TO_HZ(mel.m - 12), t, stepDur * 1.4, 0.09);
        }
      }

      // Crisp plucked Tsugaru shamisen
      const shamMidi = SHAMISEN_STEPS[step];
      if (shamMidi) {
        this.playShamisenNote(MIDI_TO_HZ(shamMidi), t, stepDur * 1.8, 0.135);
      }

      // Bouncy walking bass
      const bassMidi = GLADE_BASS[step];
      if (bassMidi) {
        this.playBassNote(MIDI_TO_HZ(bassMidi), t, stepDur * 2.1, 0.19);
      }

      // Playful Konohamaru percussion: taiko don/ka + quirky two-tone woodblocks
      if (stepInBar === 0 || stepInBar === 8) {
        this.playTaiko(t, 'don', 0.19);
      } else if (stepInBar === 4 || stepInBar === 12) {
        this.playWoodblock(t, 1140, 0.11);
      } else if (stepInBar === 7 || (stepInBar === 15 && bar % 2 === 1)) {
        this.playWoodblock(t, 820, 0.095);
      } else if (stepInBar === 14 && bar === 3) {
        this.playTaiko(t, 'ka', 0.13);
      }
    } else {
      // 'lake': Serene water clearing where Sasuke waits — cascading koto + soaring shakuhachi
      const kotoMidi = KOTO_ARPEGGIOS[bar][stepInBar];
      if (kotoMidi) {
        this.playKotoNote(MIDI_TO_HZ(kotoMidi), t, stepDur * 4.5, 0.145, true);
      }

      const mel = LAKE_MELODY[step];
      if (mel) {
        this.playFluteNote(MIDI_TO_HZ(mel.m), t, mel.len * stepDur * 0.96, {
          gain: 0.19,
          graceSemitones: mel.grace || 0,
          breath: 0.055,
          vibratoDepth: 5.5,
          sendEcho: true,
        });
      }

      // Warm sustained sub-bass pedal on bar changes
      if (stepInBar === 0) {
        const lakeRoot = [50, 47, 43, 45][bar];
        this.playBassNote(MIDI_TO_HZ(lakeRoot), t, stepDur * 12, 0.14);
      }
      // Delicate water-droplet harmonic chime on bar 2/4
      if (stepInBar === 12 && bar % 2 === 1) {
        this.playBellChime(MIDI_TO_HZ(86), t, 1.1, 0.06);
      }
    }
  }

  /**
   * Plays one of the 5 bespoke Ending Musical Themes and transitions into a gentle loop.
   * @param {string} endingId
   */
  playEndingMusic(endingId = 'kiss_clean') {
    this.stop();
    this.mode = 'ending';
    this.currentEndingId = endingId;
    const gen = ++this.activeGeneration;

    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(0.001, now);
    this.musicBus.gain.linearRampToValueAtTime(0.86, now + 0.12);

    this.echoWet.gain.setTargetAtTime(endingId === 'dry_distant' ? 0.10 : 0.30, now, 0.15);
    this.echoFeedback.gain.setTargetAtTime(endingId === 'dry_distant' ? 0.15 : 0.34, now, 0.15);

    const t0 = now + 0.05;

    if (endingId === 'kiss_clean' || endingId === 'mud_knight') {
      this._scheduleRomanticEnding(t0, endingId === 'mud_knight', gen);
    } else if (endingId === 'hold_hands') {
      this._scheduleHoldHandsEnding(t0, gen);
    } else if (endingId === 'dry_distant') {
      this._scheduleDryDistantEnding(t0, gen);
    } else {
      this._scheduleEmptyHandedEnding(t0, gen);
    }
  }

  _scheduleRomanticEnding(t0, isMudKnight, gen) {
    // Tender romantic koto + warm shakuhachi swell (Afternoon of Konoha sunset romance)
    const chords = [
      [62, 66, 69, 76, 78], // Dmaj9
      [59, 66, 69, 74, 78], // Bm9
      [55, 59, 62, 69, 74], // Gadd9
      [57, 64, 69, 73, 76], // A6
      [62, 66, 69, 74, 81], // Dmaj7 high glow
    ];

    // Warm string/pad harmonic swell underneath
    this.playWarmPad([MIDI_TO_HZ(50), MIDI_TO_HZ(57), MIDI_TO_HZ(66)], t0 + 0.1, 6.2, 0.10);

    chords.forEach((chord, idx) => {
      const ct = t0 + idx * 1.25;
      this.playBassNote(MIDI_TO_HZ(chord[0] - 12), ct, 1.35, 0.13);
      chord.forEach((m, nIdx) => {
        this.playKotoNote(MIDI_TO_HZ(m), ct + nIdx * 0.14, 1.8, 0.135, true);
      });
    });

    // Expressive romantic shakuhachi solo line
    const fluteNotes = isMudKnight
      ? [
          // Gentle sigh pause while Sasuke wipes mud -> soaring tender kiss melody!
          { m: 69, t: 0.35, d: 0.9, g: -2 },
          { m: 66, t: 1.35, d: 0.85, g: 0 },
          { m: 74, t: 2.50, d: 1.05, g: -2 },
          { m: 78, t: 3.60, d: 0.95, g: -2 },
          { m: 81, t: 4.65, d: 1.85, g: -3 },
        ]
      : [
          { m: 74, t: 0.30, d: 0.95, g: -2 },
          { m: 76, t: 1.30, d: 0.55, g: 0 },
          { m: 78, t: 1.90, d: 1.10, g: -2 },
          { m: 81, t: 3.10, d: 1.15, g: -3 },
          { m: 78, t: 4.35, d: 0.65, g: 0 },
          { m: 74, t: 5.05, d: 1.65, g: -2 },
        ];

    for (const fn of fluteNotes) {
      this.playFluteNote(MIDI_TO_HZ(fn.m), t0 + fn.t, fn.d, {
        gain: 0.21,
        graceSemitones: fn.g,
        breath: 0.045,
        vibratoDepth: 6.0,
        sendEcho: true,
      });
    }

    // Sparkling chime flourish at kiss peak
    [81, 86, 90].forEach((m, i) => {
      this.playBellChime(MIDI_TO_HZ(m), t0 + 4.5 + i * 0.16, 1.4, 0.065);
    });

    // Gentle looping afterglow while viewing the Ending Album
    this._startEndingAfterglowLoop(gen, 6600, () => {
      if (this.mode !== 'ending' || this.activeGeneration !== gen) return;
      const base = this.ctx.currentTime + 0.05;
      const loopChords = [
        [62, 66, 69, 76],
        [59, 62, 66, 74],
        [55, 59, 62, 71],
        [57, 62, 64, 69],
      ];
      loopChords.forEach((ch, idx) => {
        const ct = base + idx * 1.55;
        ch.forEach((m, ni) => this.playKotoNote(MIDI_TO_HZ(m), ct + ni * 0.22, 1.7, 0.10, true));
      });
      this.playFluteNote(MIDI_TO_HZ(74), base + 0.4, 1.4, { gain: 0.13, graceSemitones: -2, sendEcho: true });
      this.playFluteNote(MIDI_TO_HZ(78), base + 3.4, 1.8, { gain: 0.13, graceSemitones: -2, sendEcho: true });
    });
  }

  _scheduleHoldHandsEnding(t0, gen) {
    // Warm nostalgic bond melody (earnest shamisen + koto + warm flute harmony)
    this.playWarmPad([MIDI_TO_HZ(50), MIDI_TO_HZ(57), MIDI_TO_HZ(62)], t0 + 0.1, 5.6, 0.09);

    const prog = [
      { bass: 50, notes: [62, 66, 69, 74] },
      { bass: 45, notes: [57, 64, 69, 73] },
      { bass: 47, notes: [59, 66, 69, 74] },
      { bass: 43, notes: [55, 59, 62, 71] },
      { bass: 50, notes: [62, 69, 74, 78] },
    ];

    prog.forEach((bar, i) => {
      const bt = t0 + i * 1.15;
      this.playBassNote(MIDI_TO_HZ(bar.bass), bt, 1.1, 0.14);
      bar.notes.forEach((m, ni) => {
        this.playKotoNote(MIDI_TO_HZ(m), bt + ni * 0.18, 1.4, 0.12, true);
      });
    });

    const bondMelody = [
      { m: 69, t: 0.25, d: 0.75, g: -2 },
      { m: 71, t: 1.05, d: 0.55, g: 0 },
      { m: 74, t: 1.65, d: 1.00, g: -2 },
      { m: 76, t: 2.75, d: 0.65, g: 0 },
      { m: 74, t: 3.45, d: 0.80, g: 0 },
      { m: 69, t: 4.30, d: 0.50, g: 0 },
      { m: 74, t: 4.85, d: 1.55, g: -2 },
    ];
    for (const fn of bondMelody) {
      this.playFluteNote(MIDI_TO_HZ(fn.m), t0 + fn.t, fn.d, {
        gain: 0.19,
        graceSemitones: fn.g,
        vibratoDepth: 4.5,
        sendEcho: true,
      });
    }

    this._startEndingAfterglowLoop(gen, 6400, () => {
      if (this.mode !== 'ending' || this.activeGeneration !== gen) return;
      const base = this.ctx.currentTime + 0.05;
      [62, 66, 69, 74, 69, 66].forEach((m, idx) => {
        this.playKotoNote(MIDI_TO_HZ(m), base + idx * 0.45, 1.3, 0.095, true);
      });
      this.playFluteNote(MIDI_TO_HZ(69), base + 2.9, 1.6, { gain: 0.12, graceSemitones: 2, sendEcho: true });
    });
  }

  _scheduleDryDistantEnding(t0, gen) {
    // Comedic dry woodblock + deflated slide + awkward pizzicato pause!
    // 1. Crisp dry hyoshigi woodblock clacks ("pok... pok... CLACK!")
    this.playWoodblock(t0 + 0.05, 860, 0.16);
    this.playWoodblock(t0 + 0.35, 860, 0.16);
    this.playWoodblock(t0 + 0.68, 1280, 0.22);

    // 2. Awkward tiptoe pizzicato plucks stopping abruptly when Sasuke holds up palm
    this.playShamisenNote(MIDI_TO_HZ(62), t0 + 1.05, 0.18, 0.14);
    this.playShamisenNote(MIDI_TO_HZ(64), t0 + 1.32, 0.18, 0.14);
    this.playShamisenNote(MIDI_TO_HZ(66), t0 + 1.58, 0.14, 0.15);

    // 3. Deflated comical downward flute/trombone slide ("bwaa-waa-waaah...")
    this._playDeflatedSlide(t0 + 1.95, 293.66, 196.0, 0.42, 0.17);
    this._playDeflatedSlide(t0 + 2.42, 196.0, 138.59, 0.85, 0.18);

    // 4. Awkward silent pause... then a single dry woodblock "tok" & lonely bass pizzicato
    this.playWoodblock(t0 + 3.85, 740, 0.13);
    this.playBassNote(MIDI_TO_HZ(45), t0 + 4.15, 0.28, 0.15);
    this.playShamisenNote(MIDI_TO_HZ(57), t0 + 4.55, 0.22, 0.11);

    this._startEndingAfterglowLoop(gen, 5600, () => {
      if (this.mode !== 'ending' || this.activeGeneration !== gen) return;
      const base = this.ctx.currentTime + 0.05;
      // Quirky minimalist comedic tiptoe pizzicato
      const notes = [57, null, 60, null, 57, null, null, 52];
      notes.forEach((m, i) => {
        if (m) this.playShamisenNote(MIDI_TO_HZ(m), base + i * 0.48, 0.20, 0.09);
      });
      this.playWoodblock(base + 2.2, 820, 0.09);
    });
  }

  _scheduleEmptyHandedEnding(t0, gen) {
    // Lighthearted sheepish pluck melody -> warming up when Sasuke takes his hand anyway!
    const sheepishPlucks = [
      { m: 62, t: 0.10 },
      { m: 64, t: 0.36 },
      { m: 66, t: 0.62 },
      { m: 71, t: 0.92 },
      { m: 65, t: 1.32 }, // sheepish chromatic slip!
      { m: 66, t: 1.60 },
    ];
    for (const p of sheepishPlucks) {
      this.playShamisenNote(MIDI_TO_HZ(p.m), t0 + p.t, 0.26, 0.14);
    }
    this.playWoodblock(t0 + 1.32, 960, 0.10);

    // Cute questioning flute shrug ("eh-heh...?")
    this.playFluteNote(MIDI_TO_HZ(69), t0 + 1.95, 0.45, {
      gain: 0.16,
      graceSemitones: -3,
      sendEcho: true,
    });

    // Warm forgiving koto & flute resolution as Sasuke sighs and takes Naruto's hand
    const warmChord = [62, 66, 69, 74, 78];
    warmChord.forEach((m, i) => {
      this.playKotoNote(MIDI_TO_HZ(m), t0 + 2.75 + i * 0.16, 1.8, 0.125, true);
    });
    this.playBassNote(MIDI_TO_HZ(50), t0 + 2.75, 2.0, 0.14);
    this.playFluteNote(MIDI_TO_HZ(74), t0 + 3.15, 0.85, { gain: 0.17, graceSemitones: -2, sendEcho: true });
    this.playFluteNote(MIDI_TO_HZ(78), t0 + 4.05, 1.45, { gain: 0.18, graceSemitones: -2, vibratoDepth: 5, sendEcho: true });

    this._startEndingAfterglowLoop(gen, 6000, () => {
      if (this.mode !== 'ending' || this.activeGeneration !== gen) return;
      const base = this.ctx.currentTime + 0.05;
      [62, 69, 66, 74, 71, 69].forEach((m, i) => {
        this.playKotoNote(MIDI_TO_HZ(m), base + i * 0.46, 1.2, 0.09, true);
      });
    });
  }

  _startEndingAfterglowLoop(gen, intervalMs, callback) {
    if (this.endingLoopTimer) {
      clearInterval(this.endingLoopTimer);
      this.endingLoopTimer = null;
    }
    this.endingLoopTimer = setInterval(() => {
      if (this.activeGeneration !== gen || this.mode !== 'ending') {
        clearInterval(this.endingLoopTimer);
        this.endingLoopTimer = null;
        return;
      }
      callback();
    }, intervalMs);
  }

  /**
   * Stops any active run scheduler or ending loop cleanly.
   */
  stop() {
    this.activeGeneration++;
    this.mode = 'stopped';
    this.currentEndingId = null;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.endingLoopTimer) {
      clearInterval(this.endingLoopTimer);
      this.endingLoopTimer = null;
    }
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(0.0001, now, 0.03);
  }

  // =========================================================================
  // Instrument Voice Synthesizers
  // =========================================================================

  /**
   * Breathy Japanese Shakuhachi / Wooden Konoha Recorder Flute
   */
  playFluteNote(freq, startTime, duration, opts = {}) {
    const {
      gain = 0.20,
      graceSemitones = 0,
      breath = 0.05,
      vibratoDepth = 4.0,
      sendEcho = true,
    } = opts;

    const end = startTime + Math.max(0.08, duration);
    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0.0001, startTime);
    out.gain.linearRampToValueAtTime(gain, startTime + 0.032);
    out.gain.setValueAtTime(gain * 0.88, Math.max(startTime + 0.04, end - 0.055));
    out.gain.exponentialRampToValueAtTime(0.0001, end + 0.03);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, freq * 3.6), startTime);
    filter.Q.value = 1.2;

    // Main woody tube oscillator (triangle) + warm 2nd harmonic (sine)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.28;

    if (graceSemitones !== 0) {
      const startFreq = freq * Math.pow(2, graceSemitones / 12);
      osc1.frequency.setValueAtTime(startFreq, startTime);
      osc1.frequency.exponentialRampToValueAtTime(freq, startTime + 0.045);
      osc2.frequency.setValueAtTime(startFreq * 2, startTime);
      osc2.frequency.exponentialRampToValueAtTime(freq * 2, startTime + 0.045);
    } else {
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.frequency.setValueAtTime(freq * 2, startTime);
    }

    // Natural delayed breath vibrato on sustained notes
    let lfo = null;
    if (duration > 0.22 && vibratoDepth > 0) {
      lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 5.4;
      lfoGain.gain.setValueAtTime(0, startTime);
      lfoGain.gain.linearRampToValueAtTime(vibratoDepth, startTime + Math.min(0.18, duration * 0.5));
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfo.start(startTime);
      lfo.stop(end + 0.04);
    }

    // Bamboo air chiff transient at attack + soft breath undertone
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;
    const breathBand = this.ctx.createBiquadFilter();
    breathBand.type = 'bandpass';
    breathBand.frequency.value = Math.min(2800, Math.max(900, freq * 2.1));
    breathBand.Q.value = 2.6;
    const breathGain = this.ctx.createGain();
    breathGain.gain.setValueAtTime(breath * 1.9, startTime);
    breathGain.gain.exponentialRampToValueAtTime(Math.max(0.001, breath * 0.35), startTime + 0.045);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, end + 0.02);

    noise.connect(breathBand);
    breathBand.connect(breathGain);
    breathGain.connect(filter);

    osc1.connect(filter);
    osc2.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(out);

    out.connect(this.musicBus);
    if (sendEcho) out.connect(this.echoDelay);

    osc1.start(startTime);
    osc2.start(startTime);
    noise.start(startTime);

    osc1.stop(end + 0.04);
    osc2.stop(end + 0.04);
    noise.stop(end + 0.04);
  }

  /**
   * Crisp Plucked Tsugaru Shamisen (sawtooth + skin resonance + bachi plectrum snap)
   */
  playShamisenNote(freq, startTime, duration, gain = 0.14) {
    const dur = Math.max(0.12, duration);
    const end = startTime + dur;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.005);
    env.gain.exponentialRampToValueAtTime(gain * 0.25, startTime + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    // Shamisen body resonance + sharp pluck brightness decay
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(4200, startTime);
    lpf.frequency.exponentialRampToValueAtTime(780, startTime + 0.11);
    lpf.Q.value = 2.4;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 1.008, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.025);

    // Bachi skin-snap noise click
    const snap = this.ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const snapFilter = this.ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.value = 1750;
    snapFilter.Q.value = 1.8;
    const snapGain = this.ctx.createGain();
    snapGain.gain.setValueAtTime(gain * 0.9, startTime);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.018);

    snap.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(this.musicBus);

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(this.musicBus);

    osc.start(startTime);
    snap.start(startTime);
    osc.stop(end + 0.02);
    snap.stop(startTime + 0.025);
  }

  /**
   * Shimmering Plucked Japanese Koto Zither
   */
  playKotoNote(freq, startTime, duration, gain = 0.14, sendEcho = true) {
    const dur = Math.max(0.25, duration);
    const end = startTime + dur;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(gain * 0.35, startTime + dur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(Math.min(5000, freq * 6), startTime);
    lpf.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.8), end);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 1.005, startTime);
    osc1.frequency.exponentialRampToValueAtTime(freq, startTime + 0.03);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    osc2.detune.value = 3.5;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.32;

    osc1.connect(lpf);
    osc2.connect(g2);
    g2.connect(lpf);
    lpf.connect(env);

    env.connect(this.musicBus);
    if (sendEcho) env.connect(this.echoDelay);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(end + 0.02);
    osc2.stop(end + 0.02);
  }

  /**
   * Playful Wooden Marimba Bar
   */
  playMarimba(freq, startTime, duration, gain = 0.10) {
    const end = startTime + Math.max(0.08, duration);
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = freq;

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 4;
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.35, startTime);
    g2.gain.exponentialRampToValueAtTime(0.001, startTime + 0.035);

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(this.musicBus);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(end + 0.02);
    osc2.stop(end + 0.02);
  }

  /**
   * Two-tone Japanese Temple Woodblock / Hyoshigi
   */
  playWoodblock(startTime, pitchHz = 920, gain = 0.11) {
    const end = startTime + 0.075;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchHz * 1.12, startTime);
    osc.frequency.exponentialRampToValueAtTime(pitchHz, startTime + 0.015);

    const over = this.ctx.createOscillator();
    over.type = 'triangle';
    over.frequency.value = pitchHz * 2.42;
    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.35, startTime);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.02);

    osc.connect(env);
    over.connect(overGain);
    overGain.connect(env);
    env.connect(this.musicBus);

    osc.start(startTime);
    over.start(startTime);
    osc.stop(end + 0.01);
    over.stop(end + 0.01);
  }

  /**
   * Warm Walking / Pedal Bass
   */
  playBassNote(freq, startTime, duration, gain = 0.18) {
    const dur = Math.max(0.1, duration);
    const end = startTime + dur;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(gain * 0.55, startTime + dur * 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(freq * 3.5, startTime);
    lpf.frequency.exponentialRampToValueAtTime(freq * 1.6, end);

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = freq;
    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.55;

    osc.connect(lpf);
    sub.connect(subGain);
    subGain.connect(lpf);
    lpf.connect(env);
    env.connect(this.musicBus);

    osc.start(startTime);
    sub.start(startTime);
    osc.stop(end + 0.02);
    sub.stop(end + 0.02);
  }

  /**
   * Taiko Drum ('don' deep drumhead & 'ka' wooden rim)
   */
  playTaiko(startTime, variant = 'don', gain = 0.18) {
    if (variant === 'ka') {
      this.playWoodblock(startTime, 1380, gain * 0.85);
      return;
    }
    const end = startTime + 0.26;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, startTime);
    osc.frequency.exponentialRampToValueAtTime(54, startTime + 0.14);

    const thump = this.ctx.createBufferSource();
    thump.buffer = this.noiseBuffer;
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 260;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(gain * 0.45, startTime);
    nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.05);

    thump.connect(lpf);
    lpf.connect(nGain);
    nGain.connect(this.musicBus);

    osc.connect(env);
    env.connect(this.musicBus);

    osc.start(startTime);
    thump.start(startTime);
    osc.stop(end + 0.02);
    thump.stop(startTime + 0.06);
  }

  /**
   * Crystalline Bell / Wind-Chime Harmonic
   */
  playBellChime(freq, startTime, duration = 1.2, gain = 0.07) {
    const end = startTime + duration;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = freq;
    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 2.01;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;

    o1.connect(env);
    o2.connect(g2);
    g2.connect(env);
    env.connect(this.musicBus);
    env.connect(this.echoDelay);

    o1.start(startTime);
    o2.start(startTime);
    o1.stop(end + 0.02);
    o2.stop(end + 0.02);
  }

  /**
   * Warm Sustaining Harmonic Pad for Romantic & Bond Endings
   */
  playWarmPad(freqs, startTime, duration, gain = 0.09) {
    const end = startTime + duration;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + Math.min(1.2, duration * 0.3));
    env.gain.setValueAtTime(gain * 0.85, Math.max(startTime + 1.3, end - 1.2));
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 1100;

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (Math.random() - 0.5) * 8;
      osc.connect(lpf);
      osc.start(startTime);
      osc.stop(end + 0.04);
    }

    lpf.connect(env);
    env.connect(this.musicBus);
  }

  /**
   * Comedic Deflated Slide for 'dry_distant' Ending
   */
  _playDeflatedSlide(startTime, startHz, endHz, duration, gain = 0.17) {
    const end = startTime + duration;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gain, startTime + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(950, startTime);
    lpf.frequency.exponentialRampToValueAtTime(360, end);
    lpf.Q.value = 3.0;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startHz, startTime);
    osc.frequency.exponentialRampToValueAtTime(endHz, end);

    // Slight comical warble
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 7.5;
    lfoGain.gain.value = 5.5;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(this.musicBus);

    osc.start(startTime);
    lfo.start(startTime);
    osc.stop(end + 0.02);
    lfo.stop(end + 0.02);
  }
}
