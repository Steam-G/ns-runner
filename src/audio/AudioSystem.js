/**
 * AudioSystem.js
 *
 * Master Audio Engine for "Наруто и Саске: Путь к Сердцу 🌸".
 * Combines verified Japanese anime voice clips (`public/audio/*.mp3`) and optional
 * custom OST MP3 drop-ins with 100% offline procedural Web Audio synthesis
 * (`KonohaOstSynth` + `VoiceAndSfx`).
 *
 * Safe in headless Chromium (Playwright), desktop/mobile browsers with strict autoplay
 * policies, and Node/Vitest unit-test environments without Web Audio APIs.
 */

import { KonohaOstSynth } from './KonohaOstSynth.js';
import { VoiceAndSfx } from './VoiceAndSfx.js';

/**
 * Verifies binary buffer (> 2 KB) starts with a genuine MP3, WAV, or OGG header
 * so SPA HTML fallbacks are never passed into decodeAudioData().
 * @param {ArrayBuffer} arrayBuffer
 * @returns {boolean}
 */
export function hasValidAudioHeader(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength < 2048) return false;
  const bytes = new Uint8Array(arrayBuffer, 0, 12);
  // "ID3" tag
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return true;
  // Raw MPEG frame sync (0xFF followed by 0xE0..0xFF)
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return true;
  // "RIFF".... "WAVE"
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return true;
  // "OggS"
  if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) return true;
  return false;
}

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.musicDuckGain = null;
    this.sfxGain = null;
    this.voiceGain = null;

    this.ostSynth = null;
    this.voiceAndSfx = null;

    /** @type {Map<string, Array<{ buffer: AudioBuffer, gain: number, file: string }>>} */
    this.voiceBuffers = new Map();
    /** @type {{ buffer: AudioBuffer, gain: number, loop: boolean } | null} */
    this.customBgm = null;
    this.customBgmSource = null;

    this.muted = false;
    this.systemSuspended = false;
    this.pausedDuck = false;
    this.volume = 0.85;
    this.currentBiome = 'thicket';
    this.musicMode = 'stopped'; // 'stopped' | 'run' | 'ending'
    this.currentEndingId = null;

    this._initPromise = null;
    this._initialized = false;
    this._unlockBound = false;
  }

  /**
   * Idempotent initialization: creates Web Audio graph, attaches user-gesture
   * resume listeners, and loads verified audio buffers listed in public/audio/manifest.json.
   * Never blocks if AudioContext starts suspended in headless Chromium.
   */
  async init() {
    if (this._initialized) return;
    if (this._initPromise) return this._initPromise;

    this._initPromise = this._performInit();
    return this._initPromise;
  }

  async _performInit() {
    this._ensureAudioGraph();
    this._installGestureUnlock();
    this._tryResumeNonBlocking();

    if (this.ctx && typeof fetch === 'function') {
      await this._loadManifestSamples();
    }

    this._initialized = true;
  }

  _ensureAudioGraph() {
    if (this.ctx) return true;
    const g = typeof globalThis !== 'undefined' ? globalThis : {};
    const AudioCtx = g.AudioContext || g.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      this.ctx = new AudioCtx();

      // Master compressor prevents clipping when taiko + flute + voice overlap
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this._computeTargetMasterGain();

      // Dedicated sub-buses for music (with automatic voice ducking), SFX, and Voice
      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1.0;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.92;

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = 1.05;

      this.musicDuckGain.connect(this.compressor);
      this.sfxGain.connect(this.compressor);
      this.voiceGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.ostSynth = new KonohaOstSynth(this.ctx, this.musicDuckGain);
      this.voiceAndSfx = new VoiceAndSfx(this.ctx, this.sfxGain, this.voiceGain, {
        onDuckMusic: (durSec) => this._duckMusic(durSec),
      });
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  _installGestureUnlock() {
    if (this._unlockBound) return;
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    this._unlockBound = true;

    const unlock = () => {
      if (!this.muted && !this.systemSuspended) {
        this._tryResumeNonBlocking();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  _tryResumeNonBlocking() {
    if (this.systemSuspended) return;
    if (!this.ctx || this.ctx.state !== 'suspended') return;
    try {
      const p = this.ctx.resume();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Safe no-op in restricted headless contexts
    }
  }

  _duckMusic(durationSec = 1.0) {
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    this.musicDuckGain.gain.cancelScheduledValues(now);
    this.musicDuckGain.gain.setTargetAtTime(0.48, now, 0.04);
    this.musicDuckGain.gain.setTargetAtTime(1.0, now + Math.max(0.2, durationSec * 0.75), 0.22);
  }

  _resolveAudioUrl(fileName) {
    let base = '/';
    try {
      if (import.meta && import.meta.env && typeof import.meta.env.BASE_URL === 'string') {
        base = import.meta.env.BASE_URL;
      }
    } catch {
      base = '/';
    }
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    return `${cleanBase}audio/${fileName}`;
  }

  async _fetchWithTimeout(url, timeoutMs = 2500) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      return await fetch(url, controller ? { signal: controller.signal } : undefined);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async _decodeSafe(arrayBuffer) {
    if (!this.ctx || !hasValidAudioHeader(arrayBuffer)) return null;
    try {
      // Clone slice so detached buffers never cause issues across browsers
      const copy = arrayBuffer.slice(0);
      const decodePromise = this.ctx.decodeAudioData(copy);
      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 2000));
      return await Promise.race([decodePromise, timeoutPromise]);
    } catch {
      return null;
    }
  }

  async _loadManifestSamples() {
    try {
      const manifestUrl = this._resolveAudioUrl('manifest.json');
      const res = await this._fetchWithTimeout(manifestUrl, 2000);
      if (!res || !res.ok) return;

      const contentType = res.headers?.get?.('content-type') || '';
      if (contentType.includes('text/html')) return;

      const manifest = await res.json();
      const tasks = [];

      // Decode present voice clips
      if (manifest && manifest.voices && typeof manifest.voices === 'object') {
        for (const [voiceKey, items] of Object.entries(manifest.voices)) {
          if (!Array.isArray(items)) continue;
          for (const item of items) {
            if (!item || item.present !== true || !item.file) continue;
            tasks.push(
              (async () => {
                try {
                  const audioRes = await this._fetchWithTimeout(this._resolveAudioUrl(item.file), 2500);
                  if (!audioRes || !audioRes.ok) return;
                  const buf = await audioRes.arrayBuffer();
                  const decoded = await this._decodeSafe(buf);
                  if (decoded) {
                    const list = this.voiceBuffers.get(voiceKey) || [];
                    list.push({
                      buffer: decoded,
                      gain: typeof item.gain === 'number' ? item.gain : 1.0,
                      file: item.file,
                    });
                    this.voiceBuffers.set(voiceKey, list);
                  }
                } catch {
                  // Fallback to procedural formant synth
                }
              })()
            );
          }
        }
      }

      // Decode optional custom BGM drop-in if marked present
      const bgmEntry = manifest?.bgm?.konoha_run;
      if (bgmEntry && bgmEntry.present === true && bgmEntry.file) {
        tasks.push(
          (async () => {
            try {
              const bgmRes = await this._fetchWithTimeout(this._resolveAudioUrl(bgmEntry.file), 3000);
              if (!bgmRes || !bgmRes.ok) return;
              const buf = await bgmRes.arrayBuffer();
              const decoded = await this._decodeSafe(buf);
              if (decoded) {
                this.customBgm = {
                  buffer: decoded,
                  gain: typeof bgmEntry.gain === 'number' ? bgmEntry.gain : 0.65,
                  loop: bgmEntry.loop !== false,
                };
              }
            } catch {
              // Fallback to KonohaOstSynth
            }
          })()
        );
      }

      await Promise.all(tasks);
    } catch {
      // Offline / missing manifest cleanly falls back to 100% procedural Web Audio
    }
  }

  // =========================================================================
  // Public Music Control API
  // =========================================================================

  /**
   * Starts the Konoha forest run music in the specified biome.
   * @param {string} [biomeId='thicket']
   */
  startRunMusic(biomeId = 'thicket') {
    this.currentBiome = biomeId || 'thicket';
    this.musicMode = 'run';
    this.currentEndingId = null;

    if (!this._ensureAudioGraph()) return;
    this._tryResumeNonBlocking();
    this._stopCustomBgmSource();

    if (this.customBgm && this.customBgm.buffer) {
      this.ostSynth.stop();
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.customBgm.buffer;
      src.loop = this.customBgm.loop;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(this.customBgm.gain, now + 0.25);

      src.connect(g);
      g.connect(this.musicDuckGain);
      src.start(now);
      this.customBgmSource = { src, gainNode: g };
      return;
    }

    this.ostSynth.startRunMusic(this.currentBiome);
  }

  /**
   * Adapts run music arrangement dynamically across 'thicket' -> 'glade' -> 'lake'.
   * @param {string} biomeId
   */
  setBiome(biomeId) {
    if (!biomeId) return;
    this.currentBiome = biomeId;
    if (this.ostSynth) {
      this.ostSynth.setBiome(biomeId);
    }
  }

  /**
   * Transitions from run music into one of the 5 bespoke ending themes.
   * @param {string} endingId - 'kiss_clean' | 'mud_knight' | 'hold_hands' | 'dry_distant' | 'empty_handed'
   */
  playEndingMusic(endingId = 'kiss_clean') {
    this.musicMode = 'ending';
    this.currentEndingId = endingId;

    if (!this._ensureAudioGraph()) return;
    this._tryResumeNonBlocking();
    this._stopCustomBgmSource();

    this.ostSynth.playEndingMusic(endingId);
  }

  /**
   * Stops all active background/ending music cleanly.
   */
  stopMusic() {
    this.musicMode = 'stopped';
    this.currentEndingId = null;
    this._stopCustomBgmSource();
    if (this.ostSynth) {
      this.ostSynth.stop();
    }
  }

  _stopCustomBgmSource() {
    if (!this.customBgmSource) return;
    try {
      const { src, gainNode } = this.customBgmSource;
      if (this.ctx && gainNode) {
        const now = this.ctx.currentTime;
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setTargetAtTime(0.0001, now, 0.03);
      }
      src.stop(this.ctx ? this.ctx.currentTime + 0.12 : 0);
    } catch {
      // Ignore if already stopped
    }
    this.customBgmSource = null;
  }

  // =========================================================================
  // Public SFX & Voice Control API
  // =========================================================================

  /**
   * Plays a procedural SFX cue.
   * Supported names: 'jump', 'double_jump', 'flower_pickup', 'flower_drop',
   * 'root_trip', 'mud_splat', 'rock_hit', 'frog_bounce', 'bee_sting',
   * 'banana_slip', 'fast_fall', 'bouquet_give', 'wipe_cheek',
   * 'kiss', 'hand_hold', 'heart'.
   *
   * @param {string} name
   * @param {object} [opts={}]
   */
  playSfx(name, opts = {}) {
    if (this.muted || this.systemSuspended || !name) return;
    if (!this._ensureAudioGraph()) return;
    this._tryResumeNonBlocking();
    this.voiceAndSfx.playSfx(name, opts);
  }

  /**
   * Plays a character voice clip (hybrid real sample + procedural formant fallback).
   * Supports ('naruto', 'dattebayo'), ('sasuke', 'usuratonkachi'), ('sasuke', 'hmph_dry'),
   * as well as single-string shorthand ('dattebayo', 'usuratonkachi', 'hmph_dry') or
   * event objects ({ character, lineType }).
   *
   * @param {string | object} character
   * @param {string} [lineType]
   */
  playVoice(character, lineType) {
    if (this.muted || this.systemSuspended || !character) return;
    if (!this._ensureAudioGraph()) return;
    this._tryResumeNonBlocking();

    const normalized = this._normalizeVoiceArgs(character, lineType);
    if (!normalized) return;
    return this.voiceAndSfx.playVoice(normalized.character, normalized.lineType, this.voiceBuffers);
  }

  _normalizeVoiceArgs(character, lineType) {
    let char = character;
    let line = lineType;

    if (typeof character === 'object' && character !== null) {
      char = character.character || character.speaker || '';
      line = character.lineType || character.line || character.type || '';
    }

    const cStr = String(char || '').trim().toLowerCase();
    const lStr = String(line || '').trim().toLowerCase();

    // Support single-argument shorthand if emitted directly by cutscene director
    if (!lStr) {
      if (cStr === 'dattebayo' || cStr === 'naruto') {
        return { character: 'naruto', lineType: 'dattebayo' };
      }
      if (cStr === 'hmph_dry' || cStr === 'hmph') {
        return { character: 'sasuke', lineType: 'hmph_dry' };
      }
      if (cStr === 'usuratonkachi' || cStr === 'sasuke') {
        return { character: 'sasuke', lineType: 'usuratonkachi' };
      }
      if (cStr.includes(':')) {
        const [p1, p2] = cStr.split(':');
        return { character: p1, lineType: p2 };
      }
      return null;
    }

    return { character: cStr, lineType: lStr };
  }

  // =========================================================================
  // Mute & Master Volume Controls
  // =========================================================================

  /**
   * @param {boolean} muted
   * @returns {boolean}
   */
  setMuted(muted) {
    this.muted = Boolean(muted);
    this._applyMasterVolume();
    return this.muted;
  }

  /**
   * @returns {boolean} New muted state
   */
  toggleMute() {
    return this.setMuted(!this.muted);
  }

  /**
   * @returns {boolean}
   */
  isMuted() {
    return this.muted;
  }

  /**
   * @param {number} v - Master volume in [0, 1]
   * @returns {number}
   */
  setVolume(v) {
    const num = Number(v);
    if (Number.isFinite(num)) {
      this.volume = Math.max(0, Math.min(1, num));
      this._applyMasterVolume();
    }
    return this.volume;
  }

  /**
   * @returns {number} Master volume in [0, 1]
   */
  getVolume() {
    return this.volume;
  }

  /**
   * Suspends/resumes audio output for technical auto-pause (window blur, hidden tab,
   * mobile portrait warning) completely separate from user `this.muted`.
   * @param {boolean} suspended
   * @returns {boolean}
   */
  setSystemSuspended(suspended) {
    this.systemSuspended = Boolean(suspended);
    this._applyMasterVolume();

    if (this.systemSuspended) {
      if (this.ctx?.state === 'running' && typeof this.ctx.suspend === 'function') {
        try {
          const p = this.ctx.suspend();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        } catch {
          // Safe no-op in restricted headless contexts
        }
      }
    } else if (!this.muted) {
      this._tryResumeNonBlocking();
    }

    return this.systemSuspended;
  }

  /**
   * Gently ducks master gain (0.45x) during manual pause and restores 1.0x on resume.
   * @param {boolean} isPaused
   * @returns {boolean}
   */
  setPausedDuck(isPaused) {
    this.pausedDuck = Boolean(isPaused);
    this._applyMasterVolume();
    return this.pausedDuck;
  }

  _computeTargetMasterGain() {
    if (this.muted || this.systemSuspended) return 0;
    return this.volume * (this.pausedDuck ? 0.45 : 1.0);
  }

  _applyMasterVolume() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this._computeTargetMasterGain();
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.02);
  }
}
