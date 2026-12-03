#!/usr/bin/env node
/**
 * MARVELVERSE Original Cinematic Audio Mastering Pipeline (v3 — IMAX Blockbuster Score Engine)
 *
 * Generates 100% original, royalty-free, theater-grade cinematic MP3 soundtracks:
 *   - 6 seamless-looping 32-second Universe Background Soundscapes (/public/audio/soundscapes/)
 *   - 16 distinct 12-second IMAX-style Movie Motif Previews (/public/audio/previews/)
 *   - Content-hashed asset manifest (/src/data/audioAssetManifest.json)
 *
 * Zero copyrighted film scores, stems, or third-party recordings.
 * v3 Blockbuster Cinema Engine upgrades:
 *   - IMAX Sub-Drop Cinema Impact Booms & Canyon Slams
 *   - Orchestral Suspended Cymbal Swells, Crashes & Crescendo Timpani Rolls
 *   - Multi-Octave Epic Brass Ensembles (Tuba + 4 French Horns + Lead Trumpet) & Sub-BRAAAMs
 *   - Full-Section Legato Strings + Driving 16th-Note Trailer Spiccato Ostinatos
 *   - Wide-Screen SATB Vocal Formant Choir (aah / ooh / mmh)
 *   - Physical Karplus-Strong Strings (Guzheng, Harpsichord, Harp, Pizzicato) + Cinema Piano
 *   - Retro CS-80/Juno Analog Synths, Reese Sub-Bass, Overdriven Arc-Guitar, 808 Glides,
 *     Talking Drums, Military Snares, War Drum Ensembles, Anvils, Bronze Gongs & Thunder
 *   - Stereo Ping-Pong Delay, Lush Concert-Hall Reverb, Cinema Warmth EQ & Optical Bus Mastering
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const SOUNDSCAPE_DIR = path.resolve('public/audio/soundscapes');
const PREVIEW_DIR = path.resolve('public/audio/previews');
const MANIFEST_PATH = path.resolve('src/data/audioAssetManifest.json');

fs.mkdirSync(SOUNDSCAPE_DIR, { recursive: true });
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

// ─── Utilities ───────────────────────────────────────────────────────────────

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(x) {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

function adsrEnv(relT, dur, attack, decay, sustain, release) {
  if (relT < 0 || relT >= dur) return 0;
  const relStart = Math.max(attack, dur - release);
  let g = sustain;
  if (relT < attack) {
    g = smoothstep(relT / Math.max(0.001, attack));
  } else if (relT < attack + decay) {
    const d = (relT - attack) / Math.max(0.001, decay);
    g = 1 - (1 - sustain) * d;
  }
  if (relT > relStart) {
    const r = (dur - relT) / Math.max(0.001, dur - relStart);
    g *= smoothstep(r);
  }
  return g;
}

function polyBlep(t, dt) {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

function polySaw(phase01, dt) {
  return 2 * phase01 - 1 - polyBlep(phase01, dt);
}

function polyPulse(phase01, dt, pw = 0.5) {
  let v = phase01 < pw ? 1 : -1;
  v += polyBlep(phase01, dt);
  let shifted = phase01 - pw;
  if (shifted < 0) shifted += 1;
  v -= polyBlep(shifted, dt);
  return v;
}

class SVFilter {
  constructor() {
    this.low = 0;
    this.band = 0;
    this.high = 0;
  }
  process(input, cutoffHz, q = 0.9) {
    const fc = clamp(cutoffHz, 28, 13000);
    const f = 2 * Math.sin((Math.PI * fc) / SAMPLE_RATE);
    const damp = 1 / Math.max(0.5, q);
    for (let k = 0; k < 2; k++) {
      this.low += f * this.band * 0.5;
      this.high = input - this.low - damp * this.band;
      this.band += f * this.high * 0.5;
    }
    return this.low;
  }
}

function panGains(pan) {
  const angle = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

// ─── StereoMix Blockbuster Cinema Synthesizer ────────────────────────────────

class StereoMix {
  constructor(seconds) {
    this.seconds = seconds;
    this.frames = Math.floor(seconds * SAMPLE_RATE);
    this.L = new Float32Array(this.frames);
    this.R = new Float32Array(this.frames);
  }

  /**
   * 1. Massive Widescreen Orchestral String Ensemble (dynamic crescendo swell)
   */
  addRichStrings(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.2,
      attack = 0.75,
      release = 1.25,
      cutoffBase = 520,
      cutoffPeak = 3200,
      crescendo = false,
      q = 0.9,
      vibratoHz = 5.3,
      vibratoDepth = 0.0046,
      detuneSpread = 0.006,
      voicesPerNote = 3,
      panCenter = 0,
      panSpread = 0.82,
      rng = createRng(201),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const norm = gain / Math.sqrt(Math.max(1, notesMidi.length * voicesPerNote));

    for (let nIdx = 0; nIdx < notesMidi.length; nIdx++) {
      const baseHz = midiToHz(notesMidi[nIdx]);
      for (let v = 0; v < voicesPerNote; v++) {
        const frac = (nIdx * voicesPerNote + v) / Math.max(1, notesMidi.length * voicesPerNote - 1);
        const [pL, pR] = panGains(panCenter + (frac - 0.5) * 2 * panSpread);
        const detune = 1 + ((v - (voicesPerNote - 1) / 2) / Math.max(1, voicesPerNote)) * detuneSpread + (rng() - 0.5) * 0.002;
        const hz = baseHz * detune;
        const vibRate = vibratoHz + (rng() - 0.5) * 0.55;
        const vibPhase = rng() * Math.PI * 2;
        let phase = rng();
        const svf = new SVFilter();

        for (let i = startIdx; i < endIdx; i++) {
          const relT = i / SAMPLE_RATE - startSec;
          const env = adsrEnv(relT, durSec, attack, 0.2, 0.94, release);
          if (env <= 0.0001) continue;
          const prog = relT / Math.max(0.01, durSec);
          const swell = crescendo ? 0.45 + 0.85 * Math.pow(prog, 1.3) : 1.0;
          const vibOnset = Math.min(1, relT / 0.65);
          const instHz = hz * (1 + Math.sin(2 * Math.PI * vibRate * relT + vibPhase) * vibratoDepth * vibOnset);
          const dt = instHz / SAMPLE_RATE;
          phase += dt;
          if (phase >= 1) phase -= 1;

          const saw = polySaw(phase, dt);
          const warm = Math.sin(2 * Math.PI * phase) * 0.3;
          const cutoff = cutoffBase + (cutoffPeak - cutoffBase) * clamp((0.25 + 0.75 * env) * swell, 0.1, 1.35);
          const out = svf.process(saw * 0.8 + warm, cutoff, q) * env * swell * norm;
          this.L[i] += out * pL;
          this.R[i] += out * pR;
        }
      }
    }
  }

  /**
   * 2. Aggressive Trailer Spiccato / Staccato Bowed String Ostinato
   */
  addSpiccatoNote(midi, startSec, durSec = 0.2, opts = {}) {
    const { gain = 0.17, pan = 0, cutoff = 3100, accent = 1.0, rng = createRng(303) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    let p1 = rng(), p2 = rng(), pSub = rng();
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.009) * Math.exp(-relT * (6.2 / Math.max(0.11, durSec)));
      const rosin = (rng() * 2 - 1) * Math.exp(-relT * 60) * 0.42;
      const dt1 = (hz * 0.9965) / SAMPLE_RATE;
      const dt2 = (hz * 1.0035) / SAMPLE_RATE;
      const dtSub = (hz * 0.5) / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      pSub = (pSub + dtSub) % 1;
      const raw = (polySaw(p1, dt1) + polySaw(p2, dt2)) * 0.48 + polySaw(pSub, dtSub) * 0.22 + rosin;
      const fc = 480 + cutoff * (0.32 + 0.68 * env) * accent;
      const out = svf.process(raw, fc, 1.25) * env * gain * accent;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 3. Expressive Solo Cello / Soaring Violin Melody
   */
  addSoloString(midi, startSec, durSec, opts = {}) {
    const {
      gain = 0.22,
      pan = -0.15,
      attack = 0.14,
      release = 0.35,
      slideFromMidi = null,
      slideSec = 0.11,
      brightness = 3300,
      vibratoHz = 5.7,
      vibratoDepth = 0.0072,
      rng = createRng(404),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const targetHz = midiToHz(midi);
    const startHz = slideFromMidi !== null ? midiToHz(slideFromMidi) : targetHz;
    let phase = rng();
    const svfBody = new SVFilter();
    const svfWood = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, attack, 0.14, 0.9, release);
      if (env <= 0.0001) continue;
      const slideFrac = slideSec > 0 ? smoothstep(relT / slideSec) : 1;
      const curBase = startHz + (targetHz - startHz) * slideFrac;
      const vibAmt = smoothstep((relT - 0.12) / 0.4) * vibratoDepth;
      const instHz = curBase * (1 + Math.sin(2 * Math.PI * vibRateSafe(vibratoHz) * relT) * vibAmt);
      const dt = instHz / SAMPLE_RATE;
      phase = (phase + dt) % 1;

      const saw = polySaw(phase, dt);
      const body = svfBody.process(saw + Math.sin(2 * Math.PI * phase) * 0.26, 420 + brightness * (0.35 + 0.65 * env), 1.4);
      svfWood.process(saw, midi < 60 ? 540 : 1220, 2.3);
      const out = (body * 0.8 + svfWood.band * 0.36) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 4. Wide-Screen Epic SATB Vocal Formant Choir ('aah' | 'ooh' | 'mmh')
   */
  addChoirPad(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.22,
      vowel = 'aah',
      attack = 0.9,
      release = 1.4,
      panSpread = 0.9,
      rng = createRng(505),
    } = opts;

    const formants = {
      aah: [[730, 4.8, 1.0], [1090, 5.8, 0.78], [2440, 7.5, 0.4]],
      ooh: [[320, 4.5, 1.0], [870, 5.2, 0.7], [2240, 7.0, 0.28]],
      mmh: [[300, 4.0, 1.0], [1200, 5.0, 0.48], [2300, 6.5, 0.22]],
    }[vowel] || [[730, 4.8, 1.0], [1090, 5.8, 0.78], [2440, 7.5, 0.4]];

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const voicesPerNote = 2;
    const norm = gain / Math.sqrt(Math.max(1, notesMidi.length * voicesPerNote));

    for (let nIdx = 0; nIdx < notesMidi.length; nIdx++) {
      const baseHz = midiToHz(notesMidi[nIdx]);
      for (let v = 0; v < voicesPerNote; v++) {
        const frac = (nIdx * voicesPerNote + v) / Math.max(1, notesMidi.length * voicesPerNote - 1);
        const [pL, pR] = panGains((frac - 0.5) * 2 * panSpread);
        const hz = baseHz * (1 + (v === 0 ? -0.0034 : 0.0034) + (rng() - 0.5) * 0.0016);
        const vibRate = 5.0 + rng() * 0.75;
        const vibPhase = rng() * Math.PI * 2;
        let phase = rng();
        const f1 = new SVFilter(), f2 = new SVFilter(), f3 = new SVFilter();

        for (let i = startIdx; i < endIdx; i++) {
          const relT = i / SAMPLE_RATE - startSec;
          const env = adsrEnv(relT, durSec, attack, 0.25, 0.94, release);
          if (env <= 0.0001) continue;
          const instHz = hz * (1 + Math.sin(2 * Math.PI * vibRate * relT + vibPhase) * 0.0052);
          const dt = instHz / SAMPLE_RATE;
          phase = (phase + dt) % 1;

          const src = polySaw(phase, dt) + (rng() * 2 - 1) * 0.065;
          f1.process(src, formants[0][0], formants[0][1]);
          f2.process(src, formants[1][0], formants[1][1]);
          f3.process(src, formants[2][0], formants[2][1]);
          const choir = f1.band * formants[0][2] + f2.band * formants[1][2] + f3.band * formants[2][2];
          const out = choir * env * norm * 1.55;
          this.L[i] += out * pL;
          this.R[i] += out * pR;
        }
      }
    }
  }

  /**
   * 5. Heroic Multi-Layer French Horn & Trumpet Brass Section
   */
  addBrassHorn(midi, startSec, durSec, opts = {}) {
    const {
      gain = 0.26,
      attack = 0.14,
      release = 0.42,
      pan = 0,
      bright = 1.15,
      doubleOctave = false,
      trumpetLayer = false,
      drive = 1.9,
      rng = createRng(606),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    let p1 = rng(), p2 = rng(), pSub = rng(), pHi = rng();
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, attack, 0.2, 0.88, release);
      if (env <= 0.0001) continue;
      const scoop = relT < 0.055 ? 1 - 0.014 * (1 - relT / 0.055) : 1;
      const vib = 1 + Math.sin(2 * Math.PI * 5.0 * relT) * 0.0032 * Math.min(1, relT / 0.4);
      const dt1 = (hz * scoop * vib * 0.9975) / SAMPLE_RATE;
      const dt2 = (hz * scoop * vib * 1.0025) / SAMPLE_RATE;
      const dtSub = (hz * 0.5 * scoop) / SAMPLE_RATE;
      const dtHi = (hz * 2.0 * scoop * vib) / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      pSub = (pSub + dtSub) % 1;
      pHi = (pHi + dtHi) % 1;

      const raw =
        (polySaw(p1, dt1) + polySaw(p2, dt2)) * 0.46 +
        (doubleOctave ? polySaw(pSub, dtSub) * 0.4 : 0) +
        (trumpetLayer ? polySaw(pHi, dtHi) * 0.28 : 0) +
        (rng() * 2 - 1) * Math.exp(-relT * 32) * 0.16;
      const brassCut = (320 + 3200 * Math.pow(env, 0.68) * bright) * (midi > 64 ? 1.25 : 1.0);
      const filt = svf.process(raw, brassCut, 1.55);
      const sat = Math.tanh(filt * drive) * (1 / Math.tanh(drive));
      const out = sat * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 6. Epic Widescreen Brass Wall Chord (Tuba + Horns + Trombones crescendo)
   */
  addEpicBrassChord(notesMidi, startSec, durSec, opts = {}) {
    const { gain = 0.26, attack = 0.35, release = 0.7, bright = 1.15, crescendo = true, rng = createRng(656) } = opts;
    const perNote = gain / Math.sqrt(Math.max(1, notesMidi.length));
    for (let idx = 0; idx < notesMidi.length; idx++) {
      const pan = notesMidi.length > 1 ? -0.55 + (idx / (notesMidi.length - 1)) * 1.1 : 0;
      this.addBrassHorn(notesMidi[idx], startSec, durSec, {
        gain: perNote * (crescendo ? 1.08 : 1.0),
        attack,
        release,
        pan,
        bright,
        doubleOctave: idx === 0,
        drive: 2.0,
        rng,
      });
    }
  }

  /**
   * 7. Massive IMAX Sub-Brass "BRAAAM"
   */
  addBraaam(midi, startSec, durSec, opts = {}) {
    const { gain = 0.42, grit = 2.9, cutoffPeak = 2200, rng = createRng(707) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hz = midiToHz(midi);
    let p1 = 0, p2 = 0.27, p3 = 0.58, pSub = 0;
    const svfL = new SVFilter(), svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, 0.055, 0.4, 0.82, Math.min(0.95, durSec * 0.4));
      if (env <= 0.0001) continue;
      const bend = 1 - 0.022 * smoothstep(relT / durSec);
      const dt1 = (hz * bend * 0.992) / SAMPLE_RATE;
      const dt2 = (hz * bend * 1.008) / SAMPLE_RATE;
      const dt3 = (hz * 1.5 * bend) / SAMPLE_RATE;
      const dtSub = (hz * 0.5 * bend) / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      p3 = (p3 + dt3) % 1;
      pSub = (pSub + dtSub) % 1;

      const sL = polySaw(p1, dt1) * 0.52 + polySaw(p3, dt3) * 0.28 + Math.sin(2 * Math.PI * pSub) * 0.62;
      const sR = polySaw(p2, dt2) * 0.52 + polySaw(p3, dt3) * 0.28 + Math.sin(2 * Math.PI * pSub) * 0.62;
      const air = (rng() * 2 - 1) * Math.exp(-relT * 5) * 0.16;
      const cut = 200 + cutoffPeak * Math.pow(env, 0.55) * (0.45 + 0.55 * Math.exp(-relT * 0.8));
      this.L[i] += Math.tanh(svfL.process(sL + air, cut, 1.85) * grit) * env * gain;
      this.R[i] += Math.tanh(svfR.process(sR + air, cut * 1.05, 1.85) * grit) * env * gain;
    }
  }

  /**
   * 8. IMAX Cinema Sub-Drop Impact Boom (chest-thumping theatrical hit!)
   */
  addCinemaBoom(startSec, opts = {}) {
    const { gain = 0.52, startHz = 118, endHz = 31, durSec = 2.6, slam = 0.55, rng = createRng(777) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    let phase = 0;
    const svfL = new SVFilter(), svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const subEnv = Math.min(1, relT / 0.005) * Math.exp(-relT * 1.65);
      const hz = endHz + (startHz - endHz) * Math.exp(-relT * 12.5);
      phase += (2 * Math.PI * hz) / SAMPLE_RATE;
      const sub = Math.tanh(Math.sin(phase) * 2.1) * subEnv;

      // Stereo canyon impact tail & metallic punch transient
      const punch = Math.exp(-relT * 32) * 0.85 + Math.exp(-relT * 2.8) * 0.45;
      const nL = rng() * 2 - 1;
      const nR = rng() * 2 - 1;
      const cut = 260 + 4200 * Math.exp(-relT * 14);
      const tailL = svfL.process(nL, cut, 1.2) * punch * slam;
      const tailR = svfR.process(nR, cut * 1.04, 1.2) * punch * slam;

      this.L[i] += (sub * 0.82 + tailL) * gain;
      this.R[i] += (sub * 0.82 + tailR) * gain;
    }
  }

  /**
   * 9. Orchestral Suspended Cymbal Crescendo Swell
   */
  addCymbalSwell(startSec, durSec = 1.6, opts = {}) {
    const { gain = 0.24, rng = createRng(788) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const svfL = new SVFilter(), svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const p = clamp(relT / Math.max(0.05, durSec), 0, 1);
      const env = Math.pow(p, 2.5) * (p > 0.94 ? (1 - p) / 0.06 : 1);
      // Metallic shimmer from mixed noise + high inharmonic ring modulation
      const ring = Math.sin(2 * Math.PI * 3780 * relT) * Math.sin(2 * Math.PI * 5210 * relT) * 0.35;
      svfL.process((rng() * 2 - 1) + ring, 3200 + 4200 * p, 1.4);
      svfR.process((rng() * 2 - 1) + ring, 3400 + 4200 * p, 1.4);
      this.L[i] += svfL.high * env * gain;
      this.R[i] += svfR.high * env * gain;
    }
  }

  /**
   * 10. Widescreen Orchestral Crash Cymbal
   */
  addCymbalCrash(startSec, opts = {}) {
    const { gain = 0.22, durSec = 3.2, pan = 0, rng = createRng(799) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const svfL = new SVFilter(), svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.008) * Math.exp(-relT * (1.8 / Math.max(0.8, durSec * 0.5)));
      const shimmer = Math.sin(2 * Math.PI * 4120 * relT) * Math.sin(2 * Math.PI * 6310 * relT) * 0.3;
      const cut = 2200 + 4600 * Math.exp(-relT * 1.1);
      svfL.process((rng() * 2 - 1) + shimmer, cut, 1.3);
      svfR.process((rng() * 2 - 1) - shimmer, cut * 1.05, 1.3);
      this.L[i] += svfL.high * env * gain * (0.7 + 0.3 * pL);
      this.R[i] += svfR.high * env * gain * (0.7 + 0.3 * pR);
    }
  }

  /**
   * 11. Crescendo Orchestral Timpani Roll
   */
  addTimpaniRoll(startSec, durSec = 1.4, opts = {}) {
    const { gain = 0.34, pitchHz = 74, rng = createRng(811) } = opts;
    const step = 0.075;
    const hits = Math.max(2, Math.floor(durSec / step));
    for (let h = 0; h < hits; h++) {
      const frac = h / Math.max(1, hits - 1);
      const t = startSec + h * step;
      this.addTaikoHit(t, {
        gain: gain * (0.28 + 0.85 * frac * frac),
        pitchHz: pitchHz * (0.98 + (h % 2) * 0.03),
        decay: 6.5,
        pan: h % 2 === 0 ? -0.22 : 0.22,
        rng,
      });
    }
  }

  /**
   * 12. Acoustic / Felt Cinema Piano
   */
  addPianoNote(midi, startSec, durSec = 2.6, opts = {}) {
    const { gain = 0.2, pan = 0, felt = false, velocity = 0.88, rng = createRng(808) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    const B = 0.00028 * Math.pow(hz / 261.6, 0.85);
    const numPartials = felt ? 5 : 8;
    const phases = new Float64Array(numPartials);
    const freqs = new Float64Array(numPartials);
    const amps = new Float64Array(numPartials);
    const decays = new Float64Array(numPartials);
    for (let k = 0; k < numPartials; k++) {
      const n = k + 1;
      freqs[k] = hz * n * Math.sqrt(1 + B * n * n);
      amps[k] = Math.pow(1 / n, felt ? 1.5 : 1.1) * (k === 0 ? 1.0 : 0.74 + velocity * 0.26);
      decays[k] = (felt ? 1.25 : 0.95) * (0.72 + k * 0.82) * (hz > 500 ? 1.3 : 0.88);
      phases[k] = rng() * 0.15;
    }
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const attack = Math.min(1, relT / (felt ? 0.012 : 0.004));
      const release = relT > durSec - 0.18 ? smoothstep((durSec - relT) / 0.18) : 1;
      let sum = 0;
      for (let k = 0; k < numPartials; k++) {
        phases[k] += (2 * Math.PI * freqs[k]) / SAMPLE_RATE;
        sum += Math.sin(phases[k]) * amps[k] * Math.exp(-relT * decays[k]);
      }
      const hammer = (rng() * 2 - 1) * Math.exp(-relT * (felt ? 90 : 135)) * (felt ? 0.14 : 0.25);
      const out = svf.process((sum * 0.56 + hammer) * attack * release, felt ? 2200 : 5600, 0.78) * gain * velocity;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 13. Karplus-Strong Physical Plucked Strings
   */
  addPluckedString(midi, startSec, durSec = 2.0, opts = {}) {
    const { gain = 0.2, pan = 0, damping = 0.994, brightness = 0.56, pluckStyle = 'harp', rng = createRng(909) } = opts;
    const hz = midiToHz(midi);
    const delayLen = Math.max(8, Math.round(SAMPLE_RATE / hz));
    const ring = new Float32Array(delayLen);
    for (let j = 0; j < delayLen; j++) {
      const noise = rng() * 2 - 1;
      if (pluckStyle === 'harpsichord') {
        ring[j] = noise * 0.55 + ((j / delayLen) * 2 - 1) * 0.68;
      } else if (pluckStyle === 'guzheng') {
        ring[j] = noise * 0.45 + Math.sin((2 * Math.PI * j) / delayLen) * 0.52 + Math.sin((6 * Math.PI * j) / delayLen) * 0.28;
      } else if (pluckStyle === 'pizzicato') {
        ring[j] = Math.sin((2 * Math.PI * j) / delayLen) * 0.82 + noise * 0.25;
      } else {
        ring[j] = noise * 0.65 + Math.sin((2 * Math.PI * j) / delayLen) * 0.42;
      }
    }
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    let ptr = 0, prev = 0;
    const blend = clamp(brightness, 0.08, 0.92);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const tailFade = relT > durSec - 0.12 ? smoothstep((durSec - relT) / 0.12) : 1;
      const cur = ring[ptr];
      const next = ring[(ptr + 1) % delayLen];
      const filtered = (cur * blend + next * (1 - blend) + prev * 0.15) / 1.15;
      prev = cur;
      ring[ptr] = filtered * damping;
      ptr = (ptr + 1) % delayLen;
      const out = cur * gain * tailFade;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 14. Analog CS-80 / Juno Cosmic Synth Pad & Lead
   */
  addAnalogSynth(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.2,
      attack = 0.4,
      release = 0.85,
      cutoffStart = 480,
      cutoffEnd = 3900,
      q = 2.0,
      lfoHz = 0.38,
      lfoDepth = 0.28,
      pulseWidth = 0.36,
      panSpread = 0.82,
      rng = createRng(1111),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const norm = gain / Math.sqrt(Math.max(1, notesMidi.length));

    for (let nIdx = 0; nIdx < notesMidi.length; nIdx++) {
      const hz = midiToHz(notesMidi[nIdx]);
      const frac = notesMidi.length > 1 ? nIdx / (notesMidi.length - 1) : 0.5;
      const [pL, pR] = panGains((frac - 0.5) * 2 * panSpread);
      let p1 = rng(), p2 = rng();
      const svf = new SVFilter();

      for (let i = startIdx; i < endIdx; i++) {
        const relT = i / SAMPLE_RATE - startSec;
        const env = adsrEnv(relT, durSec, attack, 0.22, 0.88, release);
        if (env <= 0.0001) continue;
        const prog = relT / Math.max(0.01, durSec);
        const dt1 = (hz * 0.996) / SAMPLE_RATE;
        const dt2 = (hz * 1.004) / SAMPLE_RATE;
        p1 = (p1 + dt1) % 1;
        p2 = (p2 + dt2) % 1;
        const pw = clamp(pulseWidth + Math.sin(2 * Math.PI * 0.95 * relT) * 0.14, 0.15, 0.85);
        const osc = polySaw(p1, dt1) * 0.58 + polyPulse(p2, dt2, pw) * 0.42;
        const lfo = 1 + Math.sin(2 * Math.PI * lfoHz * relT) * lfoDepth;
        const cut = (cutoffStart + (cutoffEnd - cutoffStart) * (0.3 * prog + 0.7 * env)) * lfo;
        const out = svf.process(osc, cut, q) * env * norm;
        this.L[i] += out * pL;
        this.R[i] += out * pR;
      }
    }
  }

  addSynthArpNote(midi, startSec, durSec = 0.24, opts = {}) {
    const { gain = 0.2, pan = 0, cutoffPeak = 3600, q = 2.4, sub = true, rng = createRng(1212) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    let p1 = rng(), p2 = rng(), pSub = 0;
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const ampEnv = Math.min(1, relT / 0.005) * Math.exp(-relT * (4.5 / Math.max(0.12, durSec)));
      const filtEnv = Math.exp(-relT * 13);
      const dt1 = (hz * 0.9965) / SAMPLE_RATE;
      const dt2 = (hz * 1.0035) / SAMPLE_RATE;
      const dtSub = (hz * 0.5) / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      pSub = (pSub + dtSub) % 1;
      const osc = (polySaw(p1, dt1) + polyPulse(p2, dt2, 0.35)) * 0.5 + (sub ? Math.sin(2 * Math.PI * pSub) * 0.45 : 0);
      const out = svf.process(osc, 240 + cutoffPeak * filtEnv, q) * ampEnv * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addReeseBass(midi, startSec, durSec, opts = {}) {
    const { gain = 0.28, detuneHz = 2.0, cutoffBase = 170, cutoffSweep = 1150, drive = 2.5 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hz = midiToHz(midi);
    let p1 = 0, p2 = 0.33, pSub = 0;
    const svfL = new SVFilter(), svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, 0.2, 0.2, 0.94, Math.min(0.85, durSec * 0.3));
      if (env <= 0.0001) continue;
      const dt1 = (hz - detuneHz * 0.5) / SAMPLE_RATE;
      const dt2 = (hz + detuneHz * 0.5) / SAMPLE_RATE;
      const dtSub = hz / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      pSub = (pSub + dtSub) % 1;
      const rawL = polySaw(p1, dt1) * 0.52 + polySaw(p2, dt2) * 0.36 + Math.sin(2 * Math.PI * pSub) * 0.68;
      const rawR = polySaw(p2, dt2) * 0.52 + polySaw(p1, dt1) * 0.36 + Math.sin(2 * Math.PI * pSub) * 0.68;
      const lfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.45 * relT);
      const cut = cutoffBase + cutoffSweep * lfo * env;
      this.L[i] += Math.tanh(svfL.process(rawL, cut, 2.3) * drive) * env * gain;
      this.R[i] += Math.tanh(svfR.process(rawR, cut * 1.08, 2.3) * drive) * env * gain;
    }
  }

  addArcGuitar(rootMidi, startSec, durSec, opts = {}) {
    const { gain = 0.25, pan = 0, drive = 4.8, palmMute = false } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz1 = midiToHz(rootMidi), hz5 = midiToHz(rootMidi + 7), hz8 = midiToHz(rootMidi + 12);
    let p1 = 0, p5 = 0.2, p8 = 0.5;
    const cab = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = palmMute
        ? Math.min(1, relT / 0.004) * Math.exp(-relT * 10.5)
        : adsrEnv(relT, durSec, 0.007, 0.12, 0.85, Math.min(0.24, durSec * 0.35));
      if (env <= 0.0001) continue;
      const dt1 = hz1 / SAMPLE_RATE, dt5 = hz5 / SAMPLE_RATE, dt8 = hz8 / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p5 = (p5 + dt5) % 1;
      p8 = (p8 + dt8) % 1;
      const raw = polySaw(p1, dt1) * 0.55 + polySaw(p5, dt5) * 0.38 + polySaw(p8, dt8) * 0.22;
      const distorted = Math.tanh(raw * drive);
      const cut = palmMute ? 950 + 1300 * Math.exp(-relT * 17) : 3300;
      const out = cab.process(distorted, cut, 1.45) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addCelestaBell(midi, startSec, durSec = 2.4, opts = {}) {
    const { gain = 0.14, pan = 0, shimmer = 1.1 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.004) * Math.exp(-relT * (2.5 / Math.max(0.6, durSec)));
      const mod = Math.sin(2 * Math.PI * hz * 3.0 * relT) * 2.3 * shimmer * Math.exp(-relT * 7.2);
      const carrier =
        Math.sin(2 * Math.PI * hz * relT + mod) * 0.72 +
        Math.sin(2 * Math.PI * hz * 2.0 * relT) * 0.22 * Math.exp(-relT * 4.0) +
        Math.sin(2 * Math.PI * hz * 4.01 * relT) * 0.12 * Math.exp(-relT * 6.5);
      const out = carrier * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addSubDrone(midi, startSec, durSec, opts = {}) {
    const { gain = 0.2, pulseHz = 0.18, warmth = 0.38 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hz = midiToHz(midi);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, 1.2, 0.2, 0.96, 1.4);
      const breathe = 0.85 + 0.15 * Math.sin(2 * Math.PI * pulseHz * relT);
      const sub =
        Math.sin(2 * Math.PI * hz * relT) * 0.8 +
        Math.sin(2 * Math.PI * hz * 2 * relT) * warmth +
        Math.sin(2 * Math.PI * hz * 1.5 * relT) * (warmth * 0.38);
      const out = sub * env * breathe * gain;
      this.L[i] += out * 0.72;
      this.R[i] += out * 0.72;
    }
  }

  // ─── Blockbuster Percussion Suite ──────────────────────────────────────────

  addTaikoHit(startSec, opts = {}) {
    const { gain = 0.44, pitchHz = 84, decay = 3.8, pan = 0, rng = createRng(1313) } = opts;
    const dur = 1.75;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    let phase = 0;
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.0035) * Math.exp(-relT * decay);
      const instHz = pitchHz * (0.45 + 1.15 * Math.exp(-relT * 22));
      phase += (2 * Math.PI * instHz) / SAMPLE_RATE;
      const drum = Math.tanh(Math.sin(phase) * 1.8) * 0.88;
      const rim = svf.process((rng() * 2 - 1) * Math.exp(-relT * 34), 1250, 1.4) * 0.62;
      const out = (drum + rim) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addTalkingDrum(startSec, opts = {}) {
    const { gain = 0.34, startHz = 165, endHz = 285, decay = 7.2, pan = 0, slap = 0.45, rng = createRng(1414) } = opts;
    const dur = 0.55;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    let phase = 0;
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.003) * Math.exp(-relT * decay);
      const hz = startHz + (endHz - startHz) * smoothstep(relT / 0.13);
      phase += (2 * Math.PI * hz) / SAMPLE_RATE;
      const body = Math.sin(phase) * 0.8 + Math.sin(phase * 1.98) * 0.24 * Math.exp(-relT * 12);
      const slapNoise = svf.process((rng() * 2 - 1) * Math.exp(-relT * 62), 2500, 2.0) * slap;
      const out = (body + slapNoise) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addSnareHit(startSec, opts = {}) {
    const { gain = 0.26, pan = 0, tight = 1.0, rim = false, rng = createRng(1515) } = opts;
    const dur = 0.38;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const svf = new SVFilter();
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const shellHz = (rim ? 310 : 195) * (0.78 + 0.35 * Math.exp(-relT * 40));
      phase += (2 * Math.PI * shellHz) / SAMPLE_RATE;
      const shell = Math.sin(phase) * Math.exp(-relT * (20 * tight)) * (rim ? 0.82 : 0.6);
      svf.process(rng() * 2 - 1, rim ? 3400 : 2100, 1.0);
      const wires = svf.high * Math.exp(-relT * (13 * tight)) * (rim ? 0.48 : 0.88);
      const out = (shell + wires) * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addHiHat(startSec, opts = {}) {
    const { gain = 0.09, open = false, pan = 0.25, rng = createRng(1616) } = opts;
    const dur = open ? 0.34 : 0.085;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.exp(-relT * (open ? 11.5 : 46));
      svf.process(rng() * 2 - 1, 7400, 1.2);
      const out = svf.high * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  add808Slide(startMidi, endMidi, startSec, durSec, opts = {}) {
    const { gain = 0.4, drive = 2.1 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hzA = midiToHz(startMidi), hzB = midiToHz(endMidi);
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.004) * Math.exp(-relT * (2.5 / Math.max(0.25, durSec)));
      const kickPitch = 1 + 1.5 * Math.exp(-relT * 42);
      const glide = hzA + (hzB - hzA) * smoothstep(relT / Math.max(0.12, durSec * 0.7));
      phase += (2 * Math.PI * glide * kickPitch) / SAMPLE_RATE;
      const out = Math.tanh(Math.sin(phase) * drive) * env * gain;
      this.L[i] += out * 0.72;
      this.R[i] += out * 0.72;
    }
  }

  addAnvilStrike(startSec, opts = {}) {
    const { gain = 0.25, pitch = 1.0, pan = 0, rng = createRng(1717) } = opts;
    const dur = 1.2;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const ratios = [1.0, 1.47, 2.09, 2.86, 3.91, 5.14];
    const base = 780 * pitch;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      let metal = 0;
      for (let r = 0; r < ratios.length; r++) {
        metal += Math.sin(2 * Math.PI * base * ratios[r] * relT) * Math.exp(-relT * (4.0 + r * 3.0)) * (1 / (r + 1));
      }
      const clink = (rng() * 2 - 1) * Math.exp(-relT * 115) * 0.5;
      const out = (metal * 0.82 + clink) * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addBronzeGong(startSec, opts = {}) {
    const { gain = 0.32, baseHz = 110, durSec = 4.5, pan = 0, rng = createRng(1818) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const partials = [1.0, 1.52, 2.13, 2.89, 3.68, 4.71, 6.24];
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const bloom = Math.min(1, relT / 0.035) * (0.65 + 0.35 * Math.sin(Math.PI * Math.min(1, relT / 0.85)));
      const decay = Math.exp(-relT * (1.15 / Math.max(1, durSec * 0.45)));
      let sum = 0;
      for (let k = 0; k < partials.length; k++) {
        sum += Math.sin(2 * Math.PI * baseHz * partials[k] * relT) * (1 / Math.pow(k + 1, 0.85)) * Math.exp(-relT * (0.35 + k * 0.22));
      }
      const shimmer = svf.process(rng() * 2 - 1, 950 + 2800 * bloom, 1.5) * 0.16 * decay;
      const out = (sum * 0.68 + shimmer) * bloom * decay * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addReverseRiser(startSec, durSec, opts = {}) {
    const { gain = 0.26, startHz = 320, endHz = 5600, rng = createRng(1919) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const svfL = new SVFilter(), svfR = new SVFilter();
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const p = clamp(relT / Math.max(0.05, durSec), 0, 1);
      const env = Math.pow(p, 2.2) * (p > 0.96 ? (1 - p) / 0.04 : 1);
      const cut = startHz + (endHz - startHz) * (p * p);
      phase += (2 * Math.PI * (150 + 480 * p * p)) / SAMPLE_RATE;
      const tone = Math.sin(phase) * 0.32;
      svfL.process((rng() * 2 - 1) + tone, cut, 2.3);
      svfR.process((rng() * 2 - 1) + tone, cut * 1.06, 2.3);
      this.L[i] += svfL.band * env * gain;
      this.R[i] += svfR.band * env * gain;
    }
  }

  addThunderCrack(startSec, opts = {}) {
    const { gain = 0.42, durSec = 3.0, rng = createRng(2020) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const svfL = new SVFilter(), svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const crack = Math.exp(-relT * 24);
      const rumble = Math.min(1, relT / 0.05) * Math.exp(-relT * 1.35) * (0.75 + 0.25 * Math.sin(relT * 17));
      const cut = 150 + 4200 * crack + 380 * rumble;
      this.L[i] += svfL.process(rng() * 2 - 1, cut, 1.15) * (crack * 0.8 + rumble) * gain;
      this.R[i] += svfR.process(rng() * 2 - 1, cut * 0.96, 1.15) * (crack * 0.8 + rumble) * gain;
    }
  }

  // ─── IMAX Mastering FX Chain ───────────────────────────────────────────────

  applyPingPongDelay(delaySec = 0.375, feedback = 0.32, wet = 0.22) {
    const dL = Math.max(1, Math.floor(delaySec * SAMPLE_RATE));
    const dR = Math.max(1, Math.floor(delaySec * 1.5 * SAMPLE_RATE));
    const bufL = new Float32Array(dL), bufR = new Float32Array(dR);
    let pL = 0, pR = 0, lpL = 0, lpR = 0;

    for (let i = 0; i < this.frames; i++) {
      const inL = this.L[i], inR = this.R[i];
      lpL = lpL * 0.56 + bufL[pL] * 0.44;
      lpR = lpR * 0.56 + bufR[pR] * 0.44;
      bufL[pL] = inL + lpR * feedback;
      bufR[pR] = inR + lpL * feedback;
      this.L[i] = inL + lpL * wet;
      this.R[i] = inR + lpR * wet;
      pL = (pL + 1) % dL;
      pR = (pR + 1) % dR;
    }
  }

  applyStudioReverb(wet = 0.34, decay = 0.76, preDelaySec = 0.032) {
    const combL = [1553, 1747, 1933, 2111, 2297, 2503];
    const combR = [1597, 1789, 1979, 2153, 2341, 2549];
    const preLen = Math.max(1, Math.floor(preDelaySec * SAMPLE_RATE));
    const preL = new Float32Array(preLen), preR = new Float32Array(preLen);
    let preIdx = 0;

    const bufsL = combL.map((n) => new Float32Array(n));
    const bufsR = combR.map((n) => new Float32Array(n));
    const idxL = new Int32Array(combL.length), idxR = new Int32Array(combR.length);
    const dampL = new Float32Array(combL.length), dampR = new Float32Array(combR.length);

    const apLen1 = 347, apLen2 = 113;
    const apL1 = new Float32Array(apLen1), apR1 = new Float32Array(apLen1);
    const apL2 = new Float32Array(apLen2), apR2 = new Float32Array(apLen2);
    let ai1 = 0, ai2 = 0;

    const dry = 1 - wet * 0.32;
    for (let i = 0; i < this.frames; i++) {
      const inL = this.L[i], inR = this.R[i];
      const dInL = preL[preIdx], dInR = preR[preIdx];
      preL[preIdx] = inL;
      preR[preIdx] = inR;
      preIdx = (preIdx + 1) % preLen;

      let sL = 0, sR = 0;
      for (let c = 0; c < combL.length; c++) {
        const iL = idxL[c], iR = idxR[c];
        const oL = bufsL[c][iL], oR = bufsR[c][iR];
        dampL[c] = oL * 0.73 + dampL[c] * 0.27;
        dampR[c] = oR * 0.73 + dampR[c] * 0.27;
        bufsL[c][iL] = dInL + dampL[c] * decay;
        bufsR[c][iR] = dInR + dampR[c] * decay;
        idxL[c] = (iL + 1) % combL[c];
        idxR[c] = (iR + 1) % combR[c];
        sL += oL;
        sR += oR;
      }
      sL /= combL.length;
      sR /= combR.length;

      const a1L = apL1[ai1], a1R = apR1[ai1];
      apL1[ai1] = sL + a1L * 0.5;
      apR1[ai1] = sR + a1R * 0.5;
      sL = a1L - sL * 0.5;
      sR = a1R - sR * 0.5;
      ai1 = (ai1 + 1) % apLen1;

      const a2L = apL2[ai2], a2R = apR2[ai2];
      apL2[ai2] = sL + a2L * 0.5;
      apR2[ai2] = sR + a2R * 0.5;
      sL = a2L - sL * 0.5;
      sR = a2R - sR * 0.5;
      ai2 = (ai2 + 1) % apLen2;

      this.L[i] = inL * dry + (sL * 0.78 + sR * 0.22) * wet;
      this.R[i] = inR * dry + (sR * 0.78 + sL * 0.22) * wet;
    }
  }

  applySeamlessLoop(overlapSec = 2.2) {
    const overlap = Math.min(Math.floor(overlapSec * SAMPLE_RATE), Math.floor(this.frames / 4));
    for (let i = 0; i < overlap; i++) {
      const frac = i / overlap;
      const fadeIn = Math.sin(frac * Math.PI * 0.5);
      const fadeOut = Math.cos(frac * Math.PI * 0.5);
      const tailIdx = this.frames - overlap + i;
      this.L[i] = this.L[i] * fadeIn + this.L[tailIdx] * fadeOut;
      this.R[i] = this.R[i] * fadeIn + this.R[tailIdx] * fadeOut;
    }
    const newFrames = this.frames - overlap;
    this.L = this.L.subarray(0, newFrames);
    this.R = this.R.subarray(0, newFrames);
    this.frames = newFrames;
    this.seconds = newFrames / SAMPLE_RATE;
  }

  applyPreviewEdges(fadeInSec = 0.025, fadeOutSec = 0.55) {
    const fIn = Math.min(Math.floor(fadeInSec * SAMPLE_RATE), this.frames);
    const fOut = Math.min(Math.floor(fadeOutSec * SAMPLE_RATE), this.frames);
    for (let i = 0; i < fIn; i++) {
      const g = smoothstep(i / Math.max(1, fIn));
      this.L[i] *= g;
      this.R[i] *= g;
    }
    for (let i = 0; i < fOut; i++) {
      const idx = this.frames - 1 - i;
      const g = smoothstep(i / Math.max(1, fOut));
      this.L[idx] *= g;
      this.R[idx] *= g;
    }
  }

  /**
   * IMAX Cinema Bus Master:
   * - 26Hz tight sub-HPF
   * - Warm cinematic low-end boost (+2.4 dB @ 85 Hz) + silky presence shelf
   * - Widescreen M/S stereo imaging
   * - Transparent soft-knee cinema bus saturation & normalization (-10.5 dB RMS / -0.5 dBFS peak)
   */
  masterAndNormalize(targetPeak = 0.94, stereoWidth = 1.22) {
    const rc = 1 / (2 * Math.PI * 26);
    const alpha = rc / (rc + 1 / SAMPLE_RATE);
    let prevInL = 0, prevOutL = 0, prevInR = 0, prevOutR = 0;
    const lowL = new SVFilter(), lowR = new SVFilter();

    let sumSq = 0;
    for (let i = 0; i < this.frames; i++) {
      const hpL = alpha * (prevOutL + this.L[i] - prevInL);
      const hpR = alpha * (prevOutR + this.R[i] - prevInR);
      prevInL = this.L[i];
      prevOutL = hpL;
      prevInR = this.R[i];
      prevOutR = hpR;

      // Subtle cinema sub/low-warmth shelf (95Hz) so drums & brass feel huge
      const warmL = hpL + lowL.process(hpL, 95, 0.72) * 0.26;
      const warmR = hpR + lowR.process(hpR, 95, 0.72) * 0.26;

      // Widescreen stereo M/S image
      const mid = (warmL + warmR) * 0.5;
      const side = (warmL - warmR) * 0.5 * stereoWidth;
      const wL = mid + side;
      const wR = mid - side;
      this.L[i] = wL;
      this.R[i] = wR;
      sumSq += wL * wL + wR * wR;
    }

    const rms = Math.sqrt(sumSq / Math.max(1, this.frames * 2));
    // Target punchy, strong theater RMS (~0.31 before gentle bus limiting -> ~ -10.5 dB final mean)
    const preGain = rms > 0.0001 ? clamp(0.32 / rms, 0.5, 4.2) : 1.0;

    let peak = 0.0001;
    for (let i = 0; i < this.frames; i++) {
      const sL = Math.tanh(this.L[i] * preGain * 1.28);
      const sR = Math.tanh(this.R[i] * preGain * 1.28);
      this.L[i] = sL;
      this.R[i] = sR;
      const aL = Math.abs(sL), aR = Math.abs(sR);
      if (aL > peak) peak = aL;
      if (aR > peak) peak = aR;
    }

    const scale = targetPeak / peak;
    for (let i = 0; i < this.frames; i++) {
      this.L[i] *= scale;
      this.R[i] *= scale;
    }
  }
}

function vibRateSafe(hz) {
  return clamp(hz, 2.0, 9.0);
}

function encodeToMp3(mix, outputPath, meta) {
  const pcm = Buffer.allocUnsafe(mix.frames * 4);
  for (let i = 0; i < mix.frames; i++) {
    const l = clamp(Math.round(mix.L[i] * 32767), -32768, 32767);
    const r = clamp(Math.round(mix.R[i] * 32767), -32768, 32767);
    pcm.writeInt16LE(l, i * 4);
    pcm.writeInt16LE(r, i * 4 + 2);
  }

  const args = [
    '-y',
    '-f', 's16le',
    '-ar', String(SAMPLE_RATE),
    '-ac', '2',
    '-i', 'pipe:0',
    '-codec:a', 'libmp3lame',
    '-b:a', '192k',
    '-ar', String(SAMPLE_RATE),
    '-ac', '2',
    '-metadata', `title=${meta.title}`,
    '-metadata', 'artist=MARVELVERSE Original Score',
    '-metadata', `album=${meta.album}`,
    '-metadata', 'comment=MARVELVERSE IMAX Blockbuster Score Engine v3 - 100% Original Composition',
    outputPath,
  ];

  const res = spawnSync('ffmpeg', args, {
    input: pcm,
    stdio: ['pipe', 'ignore', 'pipe'],
    maxBuffer: 128 * 1024 * 1024,
  });

  if (res.status !== 0) {
    throw new Error(`ffmpeg failed for ${outputPath}: ${res.stderr?.toString()}`);
  }

  const fileBytes = fs.readFileSync(outputPath);
  const sha256 = crypto.createHash('sha256').update(fileBytes).digest('hex');
  return {
    sha256,
    shortHash: sha256.slice(0, 12),
    sizeBytes: fileBytes.length,
    durationSeconds: Number(mix.seconds.toFixed(2)),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// PART 1 — SIX 32-SECOND IMAX BLOCKBUSTER UNIVERSE SOUNDSCAPES (v3)
// Full 4-act theatrical title-sequence arc:
//   Act 1 (0–8s):  Atmospheric cinema opening + impact boom
//   Act 2 (8–16s): Rising orchestral ostinato + heroic horn/cello melody
//   Act 3 (16–24s): MASSIVE IMAX CLIMAX (cymbal swell/crash, brass wall, SATB choir, war drums!)
//   Act 4 (24–32s): Emotional resolution smoothly wrapping into the loop
// ═══════════════════════════════════════════════════════════════════════════

function buildMcuHeroicHorizon() {
  const rng = createRng(30101);
  const mix = new StereoMix(34.2);

  const chords = [
    { start: 0, bass: 38, strings: [50, 57, 62, 65], choir: [62, 69, 74], ostinato: [50, 57, 62, 57] }, // Dm
    { start: 4, bass: 34, strings: [46, 53, 58, 62], choir: [58, 65, 70], ostinato: [46, 53, 58, 53] }, // Bb
    { start: 8, bass: 41, strings: [53, 57, 60, 65], choir: [60, 65, 69], ostinato: [53, 57, 60, 57] }, // F
    { start: 12, bass: 36, strings: [48, 55, 60, 64], choir: [60, 64, 67], ostinato: [48, 55, 60, 55] }, // C
    { start: 16, bass: 43, strings: [55, 58, 62, 67, 74], choir: [62, 67, 70, 74], ostinato: [55, 58, 62, 67] }, // Gm CLIMAX
    { start: 20, bass: 38, strings: [50, 57, 62, 65, 74], choir: [65, 69, 74, 77], ostinato: [50, 57, 62, 69] }, // Dm CLIMAX
    { start: 24, bass: 34, strings: [46, 53, 58, 65], choir: [58, 65, 72], ostinato: [46, 53, 58, 62] }, // Bbmaj9
    { start: 28, bass: 33, strings: [45, 52, 57, 61], choir: [61, 64, 69], ostinato: [45, 52, 57, 64] }, // A7
    { start: 32, bass: 38, strings: [50, 57, 62, 65], choir: [62, 69, 74], ostinato: [50, 57, 62, 57] }, // wrap
  ];

  mix.addSubDrone(38, 0, 34.2, { gain: 0.18, pulseHz: 0.125, warmth: 0.35 });
  // Theatrical IMAX Opening Boom & Act 3 Climax Drop
  mix.addCinemaBoom(0.05, { gain: 0.45, startHz: 110, endHz: 32, rng });
  mix.addCymbalSwell(14.2, 1.8, { gain: 0.24, rng });
  mix.addTimpaniRoll(14.6, 1.4, { gain: 0.32, pitchHz: 72, rng });
  mix.addCinemaBoom(16.0, { gain: 0.54, startHz: 120, endHz: 30, rng });
  mix.addCymbalCrash(16.0, { gain: 0.22, durSec: 3.6, rng });
  mix.addCymbalCrash(20.0, { gain: 0.18, durSec: 3.0, pan: -0.2, rng });

  for (const ch of chords) {
    const dur = ch.start === 32 ? 2.2 : 4.5;
    const isClimax = ch.start >= 16 && ch.start < 24;
    mix.addRichStrings(ch.strings, ch.start, dur, {
      gain: isClimax ? 0.25 : 0.19,
      attack: isClimax ? 0.45 : 0.85,
      cutoffBase: 550,
      cutoffPeak: isClimax ? 3800 : 2700,
      crescendo: ch.start === 12,
      rng,
    });
    mix.addChoirPad(ch.choir, ch.start + 0.15, dur, {
      gain: isClimax ? 0.22 : 0.13,
      vowel: ch.start >= 12 ? 'aah' : 'ooh',
      attack: 0.9,
      release: 1.4,
      rng,
    });
    if (ch.start < 32) {
      mix.addEpicBrassChord([ch.bass + 12, ch.bass + 19, ch.bass + 24], ch.start, 3.8, {
        gain: isClimax ? 0.26 : 0.15,
        attack: isClimax ? 0.22 : 0.55,
        bright: isClimax ? 1.25 : 0.92,
        rng,
      });
    }

    // Driving blockbuster spiccato ostinato (8th notes in Act 1-2, fierce 16th-note pulse in Act 3!)
    const step = isClimax ? 0.25 : 0.5;
    const count = Math.floor(Math.min(4.0, 34.0 - ch.start) / step);
    for (let s = 0; s < count; s++) {
      mix.addSpiccatoNote(ch.ostinato[s % ch.ostinato.length], ch.start + s * step, isClimax ? 0.16 : 0.24, {
        gain: isClimax ? 0.14 : 0.095,
        pan: s % 2 === 0 ? -0.4 : 0.4,
        cutoff: isClimax ? 3200 : 2200,
        accent: s % 4 === 0 ? 1.35 : 0.8,
        rng,
      });
    }

    // War drums & timpani cadence
    if (ch.start < 32) {
      mix.addTaikoHit(ch.start, { gain: isClimax ? 0.42 : 0.26, pitchHz: 72, decay: 3.0, rng });
      if (ch.start >= 8) {
        mix.addTaikoHit(ch.start + 2.0, { gain: isClimax ? 0.34 : 0.22, pitchHz: 84, decay: 3.6, pan: 0.25, rng });
      }
      if (isClimax) {
        mix.addTaikoHit(ch.start + 1.0, { gain: 0.28, pitchHz: 94, decay: 4.5, pan: -0.3, rng });
        mix.addTaikoHit(ch.start + 3.0, { gain: 0.3, pitchHz: 88, decay: 4.2, pan: 0.3, rng });
        mix.addTaikoHit(ch.start + 3.5, { gain: 0.35, pitchHz: 78, decay: 3.8, pan: -0.2, rng });
      }
    }
  }

  // Soaring Heroic Brass Anthem (French Horns + Octaved Trumpet in Climax)
  const hornTheme = [
    [62, 1.0, 2.2], [65, 3.2, 0.9], [69, 4.1, 2.6], [67, 6.8, 1.1],
    [65, 8.1, 2.4], [64, 10.6, 1.2], [62, 12.0, 3.4],
    [67, 16.0, 2.4], [70, 18.5, 1.4], [69, 20.0, 2.8], [74, 22.8, 1.2],
    [72, 24.2, 2.2], [69, 26.5, 1.4], [64, 28.2, 3.2],
  ];
  for (const [m, t, d] of hornTheme) {
    const big = t >= 16 && t < 24;
    mix.addBrassHorn(m, t, d, {
      gain: big ? 0.27 : 0.19,
      attack: big ? 0.14 : 0.24,
      pan: 0.08,
      bright: big ? 1.25 : 1.02,
      doubleOctave: big,
      trumpetLayer: big,
      rng,
    });
  }

  // Soaring high violin octaves during Act 3 climax
  const violins = [
    [74, 16.0, 3.9, 69], [77, 20.0, 3.9, 74], [79, 24.0, 3.8, 77], [76, 28.0, 3.8, 79],
  ];
  for (const [m, t, d, from] of violins) {
    mix.addSoloString(m, t, d, { gain: 0.17, pan: -0.22, attack: 0.35, slideFromMidi: from, brightness: 3500, rng });
  }

  mix.applyPingPongDelay(0.5, 0.26, 0.18);
  mix.applyStudioReverb(0.36, 0.78, 0.034);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.94, 1.22);
  return mix;
}

function buildXmenAmberSanctuary() {
  const rng = createRng(30202);
  const mix = new StereoMix(34.2);

  const prog = [
    { start: 0, bass: 36, pad: [48, 55, 60, 63], piano: [60, 63, 67, 72] },
    { start: 4, bass: 32, pad: [44, 51, 56, 63], piano: [56, 60, 63, 70] },
    { start: 8, bass: 39, pad: [51, 55, 58, 63], piano: [58, 63, 67, 70] },
    { start: 12, bass: 34, pad: [46, 53, 58, 62], piano: [58, 62, 65, 70] },
    { start: 16, bass: 41, pad: [48, 53, 56, 60, 68], piano: [56, 60, 65, 68] }, // CLIMAX
    { start: 20, bass: 36, pad: [48, 55, 60, 63, 72], piano: [60, 63, 67, 72] }, // CLIMAX
    { start: 24, bass: 32, pad: [44, 51, 56, 60], piano: [56, 63, 67, 72] },
    { start: 28, bass: 31, pad: [43, 50, 55, 59], piano: [55, 59, 62, 67] },
    { start: 32, bass: 36, pad: [48, 55, 60, 63], piano: [60, 63, 67, 72] },
  ];

  mix.addSubDrone(36, 0, 34.2, { gain: 0.18, pulseHz: 0.1, warmth: 0.34 });
  mix.addCinemaBoom(0.05, { gain: 0.44, startHz: 100, endHz: 30, rng });
  mix.addCymbalSwell(14.0, 2.0, { gain: 0.22, rng });
  mix.addTimpaniRoll(14.5, 1.5, { gain: 0.3, pitchHz: 68, rng });
  mix.addCinemaBoom(16.0, { gain: 0.52, startHz: 112, endHz: 29, rng });
  mix.addCymbalCrash(16.0, { gain: 0.2, durSec: 3.8, rng });

  for (const ch of prog) {
    const dur = ch.start === 32 ? 2.2 : 4.5;
    const big = ch.start >= 16 && ch.start < 24;
    mix.addRichStrings(ch.pad, ch.start, dur, {
      gain: big ? 0.26 : 0.2,
      attack: big ? 0.5 : 1.0,
      cutoffBase: 440,
      cutoffPeak: big ? 3400 : 2200,
      crescendo: ch.start === 12,
      rng,
    });
    const beats = ch.start === 32 ? 3 : 6;
    for (let b = 0; b < beats; b++) {
      mix.addPianoNote(ch.piano[b % ch.piano.length], ch.start + b * 0.667, 2.8, {
        gain: 0.14,
        felt: true,
        pan: -0.25 + (b % 4) * 0.18,
        velocity: b === 0 ? 0.92 : 0.72,
        rng,
      });
    }
    if (ch.start < 32) {
      mix.addEpicBrassChord([ch.bass + 12, ch.bass + 19], ch.start + 0.15, 3.6, {
        gain: big ? 0.27 : 0.15,
        attack: big ? 0.25 : 0.65,
        bright: big ? 1.15 : 0.85,
        rng,
      });
      mix.addTaikoHit(ch.start, { gain: big ? 0.42 : 0.24, pitchHz: 66, decay: 3.2, rng });
      if (big) {
        mix.addTaikoHit(ch.start + 1.33, { gain: 0.28, pitchHz: 78, decay: 4.0, pan: -0.25, rng });
        mix.addTaikoHit(ch.start + 2.66, { gain: 0.34, pitchHz: 72, decay: 3.5, pan: 0.25, rng });
      }
    }
  }

  // Passionate Solo Cello + Climax Violin Octave Duet
  const celloLine = [
    [55, 1.0, 2.5, null], [56, 3.6, 1.2, 55], [60, 4.8, 3.0, 56],
    [58, 8.2, 2.4, 60], [55, 10.7, 1.4, 58], [53, 12.2, 3.3, 55],
    [56, 16.0, 2.6, 53], [60, 18.7, 1.3, 56], [63, 20.0, 2.8, 60],
    [62, 23.0, 1.4, 63], [60, 24.5, 2.6, 62], [59, 27.6, 3.8, 60],
  ];
  for (const [m, t, d, from] of celloLine) {
    mix.addSoloString(m, t, d, { gain: 0.25, pan: -0.18, attack: 0.2, slideFromMidi: from, brightness: 2600, rng });
    if (t >= 16 && t < 24) {
      mix.addSoloString(m + 12, t, d, { gain: 0.17, pan: 0.22, attack: 0.22, slideFromMidi: from ? from + 12 : null, brightness: 3400, rng });
    }
  }
  mix.addChoirPad([60, 63, 68, 72], 16.0, 8.2, { gain: 0.22, vowel: 'aah', attack: 0.9, release: 1.8, rng });
  mix.addChoirPad([59, 62, 67], 24.4, 7.2, { gain: 0.14, vowel: 'ooh', attack: 1.3, release: 2.0, rng });

  mix.applyPingPongDelay(0.667, 0.28, 0.18);
  mix.applyStudioReverb(0.4, 0.8, 0.038);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.93, 1.22);
  return mix;
}

function buildSpidermanMetropolisWeb() {
  const rng = createRng(30303);
  const mix = new StereoMix(34.2);

  const prog = [
    { start: 0, bass: 41, strings: [53, 57, 60, 65], arp: [65, 69, 72, 77, 72, 69, 74, 72] },
    { start: 4, bass: 38, strings: [50, 57, 62, 65], arp: [62, 65, 69, 74, 69, 65, 72, 69] },
    { start: 8, bass: 34, strings: [46, 53, 58, 62], arp: [58, 62, 65, 70, 65, 62, 69, 65] },
    { start: 12, bass: 36, strings: [48, 55, 60, 64], arp: [60, 64, 67, 72, 67, 64, 70, 67] },
    { start: 16, bass: 38, strings: [50, 57, 62, 69, 74], arp: [62, 69, 74, 77, 74, 69, 72, 69] }, // CLIMAX
    { start: 20, bass: 34, strings: [46, 53, 58, 65, 70], arp: [58, 65, 70, 74, 70, 65, 72, 69] }, // CLIMAX
    { start: 24, bass: 41, strings: [53, 60, 65, 69, 77], arp: [65, 69, 72, 77, 81, 77, 72, 69] },
    { start: 28, bass: 36, strings: [48, 55, 60, 67], arp: [60, 67, 72, 76, 72, 67, 64, 60] },
    { start: 32, bass: 41, strings: [53, 57, 60, 65], arp: [65, 69, 72, 77] },
  ];

  mix.addSubDrone(41, 0, 34.2, { gain: 0.14, pulseHz: 0.25, warmth: 0.3 });
  mix.addCinemaBoom(0.05, { gain: 0.4, startHz: 112, endHz: 34, rng });
  mix.addCymbalSwell(14.3, 1.7, { gain: 0.23, rng });
  mix.addTimpaniRoll(14.6, 1.4, { gain: 0.3, pitchHz: 78, rng });
  mix.addCinemaBoom(16.0, { gain: 0.5, startHz: 118, endHz: 32, rng });
  mix.addCymbalCrash(16.0, { gain: 0.22, durSec: 3.4, rng });
  mix.addCymbalCrash(24.0, { gain: 0.18, durSec: 3.0, rng });

  for (const ch of prog) {
    const dur = ch.start === 32 ? 2.2 : 4.4;
    const big = ch.start >= 16 && ch.start < 28;
    mix.addRichStrings(ch.strings, ch.start, dur, {
      gain: big ? 0.24 : 0.18,
      attack: big ? 0.45 : 0.75,
      cutoffBase: 640,
      cutoffPeak: big ? 3900 : 3000,
      crescendo: ch.start === 12,
      rng,
    });
    for (let s = 0; s < ch.arp.length; s++) {
      const t = ch.start + s * 0.5;
      if (t >= 34.0) break;
      mix.addPianoNote(ch.arp[s], t, 2.0, {
        gain: 0.16,
        pan: -0.4 + (s / 7) * 0.8,
        velocity: s % 4 === 0 ? 0.92 : 0.74,
        rng,
      });
    }
    // Kinetic urban orchestral pulse
    const pulses = ch.start === 32 ? 4 : 8;
    for (let p = 0; p < pulses; p++) {
      const t = ch.start + p * 0.5;
      if (big) {
        mix.addSpiccatoNote(ch.bass + 12, t, 0.22, { gain: 0.13, pan: p % 2 === 0 ? -0.35 : 0.35, cutoff: 2800, accent: p % 4 === 0 ? 1.3 : 0.85, rng });
      } else {
        mix.addPluckedString(ch.bass + 12, t, 0.55, { gain: 0.12, pan: -0.2, pluckStyle: 'pizzicato', damping: 0.986, rng });
      }
      if (big && p % 2 === 1 && ch.start < 28) {
        mix.addSnareHit(t, { gain: 0.14, tight: 1.35, pan: 0.25, rng });
      }
    }
    if (ch.start < 32) {
      mix.addTaikoHit(ch.start, { gain: big ? 0.38 : 0.22, pitchHz: 78, decay: 3.4, rng });
      if (big) mix.addTaikoHit(ch.start + 2.0, { gain: 0.3, pitchHz: 86, decay: 4.0, pan: -0.2, rng });
    }
  }

  // Soaring Spider-Man Skyline Violin + Heroic Horn Anthem
  const violinLead = [
    [72, 1.0, 2.0, null], [74, 3.0, 1.0, 72], [77, 4.0, 2.6, 74], [76, 6.7, 1.2, 77],
    [74, 8.0, 2.4, 76], [72, 10.5, 1.3, 74], [72, 12.0, 3.2, 70],
    [77, 16.0, 2.4, 74], [81, 18.5, 1.4, 77], [79, 20.0, 2.6, 81], [77, 22.8, 1.2, 79],
    [77, 24.0, 2.8, 76], [76, 27.0, 1.4, 77], [72, 28.6, 3.0, 74],
  ];
  for (const [m, t, d, from] of violinLead) {
    mix.addSoloString(m, t, d, { gain: t >= 16 ? 0.21 : 0.17, pan: 0.15, attack: 0.16, slideFromMidi: from, brightness: 3600, rng });
  }
  mix.addEpicBrassChord([50, 57, 62, 65], 16.0, 4.0, { gain: 0.24, attack: 0.25, bright: 1.18, rng });
  mix.addEpicBrassChord([46, 53, 58, 62], 20.0, 4.0, { gain: 0.25, attack: 0.25, bright: 1.2, rng });
  mix.addEpicBrassChord([53, 60, 65, 69], 24.0, 4.0, { gain: 0.26, attack: 0.22, bright: 1.24, rng });
  mix.addChoirPad([65, 69, 72, 77], 16.0, 11.5, { gain: 0.18, vowel: 'aah', attack: 1.0, release: 1.6, rng });

  mix.applyPingPongDelay(0.375, 0.26, 0.18);
  mix.applyStudioReverb(0.36, 0.76, 0.03);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.94, 1.22);
  return mix;
}

function buildFantasticFourFrontier() {
  const rng = createRng(30404);
  const mix = new StereoMix(34.2);

  const prog = [
    { start: 0, bass: 39, synth: [51, 55, 58, 63], celesta: [75, 79, 82, 87, 81, 79] },
    { start: 4, bass: 39, synth: [51, 57, 60, 65], celesta: [77, 81, 84, 89, 84, 81] },
    { start: 8, bass: 43, synth: [55, 58, 62, 65], celesta: [74, 79, 82, 86, 82, 79] },
    { start: 12, bass: 34, synth: [46, 53, 58, 62], celesta: [74, 77, 82, 86, 81, 77] },
    { start: 16, bass: 36, synth: [48, 55, 58, 63, 70], celesta: [75, 79, 84, 87, 84, 79] }, // CLIMAX
    { start: 20, bass: 41, synth: [53, 57, 60, 67, 72], celesta: [77, 81, 84, 89, 86, 81] }, // CLIMAX
    { start: 24, bass: 39, synth: [51, 55, 58, 65, 70], celesta: [75, 79, 82, 86, 89, 87] },
    { start: 28, bass: 34, synth: [46, 53, 58, 63], celesta: [74, 79, 82, 87, 82, 79] },
    { start: 32, bass: 39, synth: [51, 55, 58, 63], celesta: [75, 79, 82] },
  ];

  mix.addSubDrone(39, 0, 34.2, { gain: 0.16, pulseHz: 0.16, warmth: 0.36 });
  mix.addCinemaBoom(0.05, { gain: 0.42, startHz: 112, endHz: 32, rng });
  mix.addCymbalSwell(14.2, 1.8, { gain: 0.24, rng });
  mix.addTimpaniRoll(14.6, 1.4, { gain: 0.3, pitchHz: 76, rng });
  mix.addCinemaBoom(16.0, { gain: 0.52, startHz: 118, endHz: 31, rng });
  mix.addCymbalCrash(16.0, { gain: 0.22, durSec: 3.6, rng });
  mix.addCymbalCrash(24.0, { gain: 0.18, durSec: 3.2, rng });

  for (const ch of prog) {
    const dur = ch.start === 32 ? 2.2 : 4.5;
    const big = ch.start >= 16 && ch.start < 28;
    mix.addAnalogSynth(ch.synth, ch.start, dur, {
      gain: big ? 0.23 : 0.19,
      attack: 0.7,
      cutoffStart: 640,
      cutoffEnd: big ? 4200 : 3200,
      q: 1.9,
      rng,
    });
    mix.addRichStrings(ch.synth.map((n) => n + 12), ch.start + 0.2, dur, {
      gain: big ? 0.19 : 0.13,
      attack: 0.8,
      cutoffPeak: 3800,
      crescendo: ch.start === 12,
      rng,
    });
    mix.addChoirPad([ch.synth[1] + 12, ch.synth[2] + 12, ch.synth[3] + 12], ch.start + 0.15, dur, {
      gain: big ? 0.2 : 0.13,
      vowel: big ? 'aah' : 'ooh',
      attack: 1.0,
      rng,
    });
    for (let k = 0; k < ch.celesta.length; k++) {
      const t = ch.start + k * 0.65;
      if (t >= 34.0) break;
      mix.addCelestaBell(ch.celesta[k], t, 2.6, { gain: 0.095, pan: -0.58 + (k / 5) * 1.16, shimmer: 1.25 });
      mix.addPluckedString(ch.celesta[k] - 12, t + 0.12, 1.9, { gain: 0.085, pan: 0.48 - (k / 5) * 0.96, pluckStyle: 'harp', rng });
    }
    if (ch.start < 32) {
      mix.addTaikoHit(ch.start, { gain: big ? 0.36 : 0.22, pitchHz: 78, decay: 3.4, rng });
      if (big) {
        mix.addTaikoHit(ch.start + 2.0, { gain: 0.28, pitchHz: 88, decay: 4.0, pan: 0.22, rng });
        mix.addTaikoHit(ch.start + 3.0, { gain: 0.26, pitchHz: 82, decay: 4.2, pan: -0.22, rng });
      }
    }
  }

  // Grand Retro-Space-Age Exploratory Lydian Brass Anthem
  const spaceHorns = [
    [63, 0.8, 2.2], [69, 3.2, 1.2], [70, 4.4, 3.0],
    [67, 8.2, 2.2], [70, 10.6, 1.4], [74, 12.2, 3.1],
    [72, 16.0, 2.4], [75, 18.5, 1.4], [77, 20.0, 3.2],
    [75, 24.0, 2.6], [74, 26.8, 1.4], [70, 28.4, 3.0],
  ];
  for (const [m, t, d] of spaceHorns) {
    const big = t >= 16 && t < 27;
    mix.addBrassHorn(m, t, d, {
      gain: big ? 0.25 : 0.18,
      attack: big ? 0.18 : 0.3,
      pan: 0.08,
      bright: big ? 1.28 : 1.08,
      doubleOctave: big,
      trumpetLayer: big,
      rng,
    });
  }

  mix.applyPingPongDelay(0.5, 0.34, 0.24);
  mix.applyStudioReverb(0.4, 0.8, 0.036);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.94, 1.24);
  return mix;
}

function buildSonySsuObsidianPulse() {
  const rng = createRng(30505);
  const mix = new StereoMix(34.2);

  const sections = [
    { start: 0, bass: 31, chord: [43, 46, 50, 55], braaam: true },
    { start: 4, bass: 32, chord: [44, 48, 51, 55], braaam: false },
    { start: 8, bass: 31, chord: [43, 46, 50, 54], braaam: true },
    { start: 12, bass: 29, chord: [41, 44, 48, 53], braaam: false },
    { start: 16, bass: 31, chord: [43, 46, 50, 55, 62], braaam: true }, // CLIMAX
    { start: 20, bass: 35, chord: [47, 50, 55, 58, 63], braaam: true }, // CLIMAX
    { start: 24, bass: 32, chord: [44, 48, 51, 56], braaam: true },
    { start: 28, bass: 30, chord: [42, 46, 50, 55], braaam: false },
    { start: 32, bass: 31, chord: [43, 46, 50, 55], braaam: false },
  ];

  mix.addCinemaBoom(0.05, { gain: 0.5, startHz: 105, endHz: 29, rng });
  mix.addReverseRiser(14.0, 2.0, { gain: 0.26, startHz: 280, endHz: 5600, rng });
  mix.addCymbalSwell(14.4, 1.6, { gain: 0.22, rng });
  mix.addCinemaBoom(16.0, { gain: 0.56, startHz: 115, endHz: 28, rng });
  mix.addCymbalCrash(16.0, { gain: 0.2, durSec: 3.4, rng });

  for (const s of sections) {
    const dur = s.start === 32 ? 2.2 : 4.4;
    const big = s.start >= 16 && s.start < 24;
    mix.addReeseBass(s.bass, s.start, dur, {
      gain: big ? 0.3 : 0.24,
      detuneHz: big ? 2.6 : 1.9,
      cutoffBase: 160,
      cutoffSweep: big ? 1300 : 880,
      drive: 2.6,
    });
    mix.addRichStrings(s.chord, s.start, dur, {
      gain: big ? 0.24 : 0.18,
      attack: 0.7,
      cutoffBase: 360,
      cutoffPeak: big ? 2400 : 1550,
      rng,
    });
    if (s.braaam && s.start < 32) {
      mix.addBraaam(s.bass + 12, s.start + 0.05, 2.9, { gain: big ? 0.36 : 0.26, grit: 2.8, cutoffPeak: 1950, rng });
    }
    const steps = s.start === 32 ? 2 : 4;
    for (let k = 0; k < steps; k++) {
      const t = s.start + k * 1.0;
      mix.addTaikoHit(t, { gain: k === 0 ? (big ? 0.44 : 0.32) : 0.2, pitchHz: k === 0 ? 58 : 74, decay: 4.0, pan: k % 2 === 0 ? -0.22 : 0.22, rng });
      if ((k === 2 || big) && s.start < 32) {
        mix.addAnvilStrike(t + 0.5, { gain: big ? 0.14 : 0.09, pitch: 0.56 + (s.start % 3) * 0.08, pan: k % 2 === 0 ? -0.58 : 0.58, rng });
      }
    }
    if (s.start >= 8 && s.start < 32) {
      const step = big ? 0.25 : 0.5;
      const cnt = Math.floor(4.0 / step);
      for (let p = 0; p < cnt; p++) {
        mix.addSpiccatoNote(s.chord[p % 2], s.start + p * step, 0.18, {
          gain: big ? 0.12 : 0.085,
          pan: p % 2 === 0 ? -0.45 : 0.45,
          cutoff: big ? 2000 : 1400,
          accent: p % 4 === 0 ? 1.3 : 0.78,
          rng,
        });
      }
    }
  }

  const shadowCello = [
    [55, 2.0, 2.2, null], [56, 4.4, 2.8, 55], [55, 10.0, 2.5, 56],
    [53, 13.0, 2.6, 55], [58, 16.2, 3.4, 55], [60, 20.2, 3.4, 58], [56, 24.4, 3.0, 60], [54, 28.4, 3.0, 56],
  ];
  for (const [m, t, d, from] of shadowCello) {
    mix.addSoloString(m, t, d, { gain: 0.19, pan: 0.18, attack: 0.28, slideFromMidi: from, brightness: 2100, rng });
  }
  mix.addChoirPad([55, 58, 62], 16.0, 8.2, { gain: 0.16, vowel: 'ooh', attack: 0.8, release: 1.5, rng });

  mix.applyPingPongDelay(0.5, 0.34, 0.22);
  mix.applyStudioReverb(0.38, 0.8, 0.042);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.94, 1.22);
  return mix;
}

function buildCosmicMultiverseNexus() {
  const rng = createRng(30606);
  const mix = new StereoMix(34.2);

  const nebula = [
    { start: 0, bass: 33, choir: [57, 64, 67, 71], synth: [45, 52, 57, 60], stars: [76, 81, 83, 88] },
    { start: 4, bass: 38, choir: [62, 66, 69, 76], synth: [50, 57, 62, 66], stars: [78, 81, 86, 88] },
    { start: 8, bass: 36, choir: [60, 64, 67, 74], synth: [48, 55, 60, 64], stars: [76, 79, 84, 86] },
    { start: 12, bass: 31, choir: [55, 59, 62, 69], synth: [43, 50, 55, 59], stars: [74, 79, 83, 86] },
    { start: 16, bass: 29, choir: [57, 60, 64, 69, 76], synth: [41, 48, 53, 60], stars: [76, 81, 84, 88] }, // CLIMAX
    { start: 20, bass: 33, choir: [57, 62, 64, 71, 76], synth: [45, 52, 59, 64], stars: [76, 83, 88, 91] }, // CLIMAX
    { start: 24, bass: 38, choir: [60, 64, 69, 74], synth: [50, 57, 60, 66], stars: [78, 81, 86, 93] },
    { start: 28, bass: 35, choir: [59, 64, 67, 71], synth: [47, 52, 59, 64], stars: [76, 79, 83, 88] },
    { start: 32, bass: 33, choir: [57, 64, 67, 71], synth: [45, 52, 57, 60], stars: [76, 81] },
  ];

  mix.addSubDrone(33, 0, 34.2, { gain: 0.2, pulseHz: 0.09, warmth: 0.38 });
  mix.addCinemaBoom(0.05, { gain: 0.48, startHz: 102, endHz: 29, rng });
  mix.addReverseRiser(14.0, 2.0, { gain: 0.24, startHz: 320, endHz: 6000, rng });
  mix.addCymbalSwell(14.3, 1.7, { gain: 0.24, rng });
  mix.addCinemaBoom(16.0, { gain: 0.56, startHz: 112, endHz: 28, rng });
  mix.addBronzeGong(16.0, { gain: 0.22, baseHz: 82.4, durSec: 6.0, pan: 0, rng });
  mix.addCymbalCrash(16.0, { gain: 0.2, durSec: 4.0, rng });

  for (const ch of nebula) {
    const dur = ch.start === 32 ? 2.2 : 4.8;
    const big = ch.start >= 16 && ch.start < 24;
    mix.addChoirPad(ch.choir, ch.start, dur, {
      gain: big ? 0.28 : 0.21,
      vowel: big ? 'aah' : 'ooh',
      attack: 1.2,
      release: 1.8,
      panSpread: 0.94,
      rng,
    });
    mix.addAnalogSynth(ch.synth, ch.start, dur, {
      gain: big ? 0.2 : 0.15,
      attack: 1.1,
      cutoffStart: 380,
      cutoffEnd: big ? 3200 : 2400,
      q: 2.2,
      rng,
    });
    mix.addRichStrings(ch.choir, ch.start + 0.25, dur, {
      gain: big ? 0.21 : 0.14,
      attack: 1.1,
      cutoffPeak: big ? 3500 : 2600,
      crescendo: ch.start === 12,
      rng,
    });
    if (big) {
      mix.addEpicBrassChord([ch.bass + 12, ch.bass + 19, ch.bass + 24], ch.start + 0.1, 4.0, {
        gain: 0.24,
        attack: 0.45,
        bright: 1.15,
        rng,
      });
      mix.addTaikoHit(ch.start, { gain: 0.36, pitchHz: 56, decay: 2.5, rng });
      mix.addTaikoHit(ch.start + 2.0, { gain: 0.28, pitchHz: 66, decay: 3.0, pan: 0.25, rng });
    }
    for (let s = 0; s < ch.stars.length; s++) {
      const t = ch.start + 0.25 + s * 0.92;
      if (t >= 34.0) break;
      mix.addCelestaBell(ch.stars[s], t, 3.2, { gain: 0.088, pan: -0.7 + (s / 3) * 1.4, shimmer: 1.45 });
      mix.addPluckedString(ch.stars[s] - 12, t + 0.22, 2.4, { gain: 0.08, pan: 0.65 - (s / 3) * 1.3, pluckStyle: 'harp', damping: 0.996, rng });
    }
  }

  // Soaring cosmic horn call across the Multiverse
  mix.addBrassHorn(69, 8.2, 3.2, { gain: 0.18, attack: 0.45, pan: -0.15, bright: 1.05, rng });
  mix.addBrassHorn(71, 12.2, 3.2, { gain: 0.2, attack: 0.45, pan: 0.15, bright: 1.1, rng });
  mix.addBrassHorn(72, 16.2, 3.8, { gain: 0.26, attack: 0.28, pan: 0.0, bright: 1.25, doubleOctave: true, rng });
  mix.addBrassHorn(76, 20.2, 3.8, { gain: 0.26, attack: 0.28, pan: 0.0, bright: 1.28, doubleOctave: true, rng });

  mix.applyPingPongDelay(0.625, 0.42, 0.3);
  mix.applyStudioReverb(0.46, 0.84, 0.045);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.93, 1.26);
  return mix;
}

// ═══════════════════════════════════════════════════════════════════════════
// PART 2 — SIXTEEN 12-SECOND IMAX BLOCKBUSTER MOVIE MOTIF PREVIEWS (v3)
// Every preview opens with instant theatrical impact, develops an unforgettable
// hero/genre hook, builds via trailer riser + cymbal swell + timpani roll,
// and explodes into a huge widescreen orchestral climax!
// ═══════════════════════════════════════════════════════════════════════════

function buildIronManArcForge() {
  const rng = createRng(40001);
  const mix = new StereoMix(12.0);
  const beat = 60 / 128;

  mix.addCinemaBoom(0.02, { gain: 0.48, startHz: 118, endHz: 32, rng });
  mix.addReeseBass(28, 0, 5.8, { gain: 0.22, detuneHz: 2.3, cutoffBase: 160, cutoffSweep: 780, drive: 2.4 });
  mix.addReeseBass(31, 5.8, 2.8, { gain: 0.25, detuneHz: 2.6, cutoffBase: 200, cutoffSweep: 980, drive: 2.6 });
  mix.addReeseBass(33, 8.6, 3.4, { gain: 0.28, detuneHz: 2.9, cutoffBase: 220, cutoffSweep: 1150, drive: 2.8 });

  const riff = [
    [40, 0, 0.7, false], [40, 1.0, 0.35, true], [43, 1.5, 0.45, false], [45, 2.0, 0.75, false],
    [43, 3.0, 0.4, true], [40, 3.5, 0.45, false], [38, 4.0, 0.8, false], [40, 5.0, 0.8, false],
    [40, 6.0, 0.4, true], [40, 6.5, 0.4, true], [47, 7.0, 0.85, false], [45, 8.0, 0.75, false],
    [43, 9.0, 0.8, false], [45, 10.0, 0.8, false], [47, 11.0, 1.2, false], [40, 12.0, 0.8, false],
    [43, 13.0, 0.8, false], [45, 14.0, 0.8, false], [47, 15.0, 1.2, false],
    [48, 16.0, 1.5, false], [47, 18.0, 1.5, false], [50, 20.0, 1.7, false], [52, 22.0, 2.6, false],
  ];
  for (const [m, b, d, mute] of riff) {
    const t = b * beat;
    if (t < 11.4) {
      mix.addArcGuitar(m, t, d * beat, { gain: 0.27, pan: -0.36, drive: 5.0, palmMute: mute });
      mix.addArcGuitar(m, t + 0.011, d * beat, { gain: 0.25, pan: 0.36, drive: 4.8, palmMute: mute });
    }
  }

  for (let b = 0; b < 24; b++) {
    const t = b * beat;
    if (b % 2 === 0) mix.addTaikoHit(t, { gain: 0.38, pitchHz: 76, decay: 5.0, rng });
    if (b % 2 === 1) mix.addSnareHit(t, { gain: 0.25, tight: 1.25, pan: 0.08, rng });
    mix.addHiHat(t + beat * 0.5, { gain: 0.065, open: b % 4 === 3, pan: 0.32, rng });
    if (b % 4 === 0 && b < 22) mix.addAnvilStrike(t, { gain: 0.22, pitch: 0.92 + (b % 8) * 0.05, pan: b % 8 === 0 ? -0.58 : 0.58, rng });
  }

  // Mid-cue IMAX riser + crash into soaring brass & choir climax
  mix.addReverseRiser(10.0 * beat, 2.0 * beat, { gain: 0.26, startHz: 400, endHz: 6000, rng });
  mix.addCymbalSwell(10.5 * beat, 1.5 * beat, { gain: 0.24, rng });
  mix.addCinemaBoom(12.0 * beat, { gain: 0.54, startHz: 122, endHz: 30, rng });
  mix.addCymbalCrash(12.0 * beat, { gain: 0.25, durSec: 3.2, rng });

  const horns = [
    [64, 4 * beat, 1.8 * beat], [67, 6 * beat, 1.8 * beat], [69, 8 * beat, 2.2 * beat], [71, 10.5 * beat, 1.4 * beat],
    [72, 12 * beat, 2.0 * beat], [71, 14 * beat, 1.8 * beat], [74, 16 * beat, 2.4 * beat], [76, 19 * beat, 4.6 * beat],
  ];
  for (const [m, t, d] of horns) {
    const big = t >= 12 * beat;
    mix.addBrassHorn(m, t, d, { gain: big ? 0.3 : 0.24, attack: 0.07, bright: 1.25, doubleOctave: true, trumpetLayer: big, rng });
  }
  mix.addRichStrings([52, 59, 64, 71, 76], 12 * beat, 6.2, { gain: 0.22, attack: 0.35, cutoffPeak: 3800, rng });
  mix.addChoirPad([64, 71, 76], 16 * beat, 4.2, { gain: 0.2, vowel: 'aah', attack: 0.45, rng });

  mix.applyPingPongDelay(beat * 0.75, 0.24, 0.15);
  mix.applyStudioReverb(0.28, 0.7, 0.024);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.2);
  return mix;
}

function buildAvengersEndgameLegacy() {
  const rng = createRng(40002);
  const mix = new StereoMix(12.0);
  const chords = [
    { t: 0, dur: 3.1, bass: 38, str: [50, 57, 62, 65], choir: [62, 69, 74], spicc: [50, 57, 62, 57] },
    { t: 3, dur: 3.1, bass: 34, str: [46, 53, 58, 62], choir: [58, 65, 70], spicc: [46, 53, 58, 53] },
    { t: 6, dur: 3.1, bass: 36, str: [48, 55, 60, 64, 72], choir: [60, 67, 72, 76], spicc: [48, 55, 60, 67] },
    { t: 9, dur: 3.0, bass: 38, str: [50, 57, 62, 69, 74], choir: [62, 69, 74, 77], spicc: [50, 57, 62, 69] },
  ];

  mix.addCinemaBoom(0.02, { gain: 0.5, startHz: 114, endHz: 30, rng });
  mix.addReverseRiser(4.4, 1.6, { gain: 0.28, startHz: 350, endHz: 5800, rng });
  mix.addCymbalSwell(4.5, 1.5, { gain: 0.26, rng });
  mix.addTimpaniRoll(4.8, 1.2, { gain: 0.36, pitchHz: 70, rng });
  mix.addCinemaBoom(6.0, { gain: 0.58, startHz: 122, endHz: 29, rng });
  mix.addCymbalCrash(6.0, { gain: 0.26, durSec: 3.5, rng });
  mix.addCinemaBoom(9.0, { gain: 0.56, startHz: 118, endHz: 28, rng });
  mix.addCymbalCrash(9.0, { gain: 0.26, durSec: 3.0, pan: -0.2, rng });

  for (const ch of chords) {
    const big = ch.t >= 6;
    mix.addRichStrings(ch.str, ch.t, ch.dur, { gain: big ? 0.26 : 0.2, attack: 0.35, cutoffPeak: 3800, crescendo: ch.t === 3, rng });
    mix.addChoirPad(ch.choir, ch.t, ch.dur, { gain: big ? 0.28 : 0.16, vowel: 'aah', attack: 0.45, rng });
    mix.addBraaam(ch.bass, ch.t, 2.0, { gain: big ? 0.38 : 0.24, grit: 2.3, cutoffPeak: 1850, rng });
    mix.addEpicBrassChord([ch.bass + 12, ch.bass + 19, ch.bass + 24], ch.t, 2.9, { gain: big ? 0.28 : 0.16, attack: 0.18, bright: 1.22, rng });

    const step = 0.1875;
    const count = Math.floor(3.0 / step);
    for (let s = 0; s < count; s++) {
      const time = ch.t + s * step;
      if (time >= 11.4) break;
      mix.addSpiccatoNote(ch.spicc[s % ch.spicc.length], time, 0.16, {
        gain: big ? 0.16 : 0.12,
        pan: (s % 4 - 1.5) * 0.38,
        cutoff: 3200,
        accent: s % 4 === 0 ? 1.4 : 0.8,
        rng,
      });
    }
    mix.addTaikoHit(ch.t, { gain: 0.46, pitchHz: 68, decay: 3.0, rng });
    mix.addTaikoHit(ch.t + 1.5, { gain: 0.34, pitchHz: 82, decay: 3.8, pan: -0.28, rng });
    mix.addTaikoHit(ch.t + 2.25, { gain: 0.32, pitchHz: 88, decay: 4.2, pan: 0.28, rng });
    mix.addTaikoHit(ch.t + 2.625, { gain: 0.38, pitchHz: 76, decay: 3.8, pan: -0.15, rng });
  }

  const melody = [
    [62, 0.2, 1.1], [69, 1.35, 1.35], [67, 2.75, 0.35], [65, 3.1, 1.4],
    [67, 4.55, 0.65], [69, 5.25, 0.75], [72, 6.0, 1.5], [70, 7.55, 0.7],
    [69, 8.28, 0.7], [74, 9.0, 2.8],
  ];
  for (const [m, t, d] of melody) {
    const big = t >= 6;
    mix.addBrassHorn(m, t, d, { gain: big ? 0.31 : 0.26, attack: 0.08, bright: 1.25, doubleOctave: true, trumpetLayer: big, rng });
    if (big) mix.addSoloString(m + 12, t, d, { gain: 0.18, pan: -0.22, attack: 0.1, brightness: 3700, rng });
  }

  mix.applyPingPongDelay(0.375, 0.26, 0.18);
  mix.applyStudioReverb(0.38, 0.78, 0.034);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

function buildDoctorStrangeSanctum() {
  const rng = createRng(40003);
  const mix = new StereoMix(12.0);
  const mandalaA = [54, 61, 65, 66, 70, 73, 70, 66, 65, 61, 58, 61];
  const mandalaB = [55, 62, 66, 67, 71, 74, 71, 67, 66, 62, 59, 62];
  const mandalaC = [54, 61, 66, 67, 70, 73, 74, 73, 70, 67, 66, 61];

  mix.addCinemaBoom(0.03, { gain: 0.48, startHz: 110, endHz: 30, rng });
  for (let i = 0; i < 56; i++) {
    const t = i * 0.2;
    const seq = t < 4.0 ? mandalaA : t < 7.2 ? mandalaB : mandalaC;
    const note = seq[i % seq.length];
    mix.addPluckedString(note, t, 1.4, { gain: 0.22, pan: Math.sin(i * 0.65) * 0.72, pluckStyle: 'harpsichord', damping: 0.992, brightness: 0.65, rng });
    if (i % 6 === 0) mix.addCelestaBell(note + 12, t, 2.2, { gain: 0.11, pan: -Math.sin(i) * 0.65, shimmer: 1.55 });
  }

  mix.addReverseRiser(2.4, 1.6, { gain: 0.24, startHz: 420, endHz: 6200, rng });
  mix.addReverseRiser(5.6, 1.6, { gain: 0.3, startHz: 360, endHz: 6800, rng });
  mix.addCymbalSwell(5.8, 1.4, { gain: 0.25, rng });
  mix.addCinemaBoom(7.2, { gain: 0.56, startHz: 116, endHz: 29, rng });
  mix.addBronzeGong(7.2, { gain: 0.32, baseHz: 92.5, durSec: 4.6, rng });
  mix.addCymbalCrash(7.2, { gain: 0.24, durSec: 3.6, rng });

  mix.addChoirPad([54, 61, 65, 70], 0.2, 4.0, { gain: 0.18, vowel: 'ooh', attack: 0.7, rng });
  mix.addChoirPad([55, 62, 66, 71], 4.0, 3.4, { gain: 0.22, vowel: 'aah', attack: 0.5, rng });
  mix.addChoirPad([54, 61, 67, 70, 78], 7.2, 4.6, { gain: 0.28, vowel: 'aah', attack: 0.35, rng });
  mix.addEpicBrassChord([42, 49, 54, 58], 7.2, 4.4, { gain: 0.28, attack: 0.2, bright: 1.2, rng });
  mix.addBraaam(42, 7.2, 2.8, { gain: 0.34, grit: 2.5, cutoffPeak: 1900, rng });

  for (const dt of [4.0, 7.2, 8.0, 8.8, 9.6, 10.4]) {
    mix.addTaikoHit(dt, { gain: dt >= 7.2 ? 0.42 : 0.28, pitchHz: 68, decay: 3.4, rng });
  }

  const mysticViolin = [
    [66, 0.8, 1.4, null], [67, 2.2, 0.8, 66], [70, 3.0, 1.2, 67],
    [71, 4.2, 1.6, 70], [74, 5.8, 1.4, 71], [73, 7.2, 1.5, 74],
    [70, 8.8, 1.0, 73], [67, 9.8, 0.7, 70], [66, 10.5, 1.4, 67],
  ];
  for (const [m, t, d, from] of mysticViolin) {
    mix.addSoloString(m, t, d, { gain: t >= 7.2 ? 0.22 : 0.18, pan: 0.18, attack: 0.14, slideFromMidi: from, brightness: 3600, rng });
  }
  mix.addSubDrone(30, 0, 12.0, { gain: 0.2, pulseHz: 0.4, warmth: 0.38 });

  mix.applyPingPongDelay(0.3, 0.42, 0.32);
  mix.applyStudioReverb(0.42, 0.82, 0.036);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.95, 1.25);
  return mix;
}

function buildGuardiansCosmicOdyssey() {
  const rng = createRng(40004);
  const mix = new StereoMix(12.0);
  const beat = 60 / 118;
  const eighth = beat * 0.5;

  mix.addCinemaBoom(0.02, { gain: 0.46, startHz: 112, endHz: 33, rng });
  mix.addReverseRiser(10.0 * beat, 2.0 * beat, { gain: 0.26, startHz: 420, endHz: 6200, rng });
  mix.addCymbalSwell(10.5 * beat, 1.5 * beat, { gain: 0.24, rng });
  mix.addCinemaBoom(12.0 * beat, { gain: 0.52, startHz: 118, endHz: 31, rng });
  mix.addCymbalCrash(12.0 * beat, { gain: 0.25, durSec: 3.4, rng });

  const bassProg = [
    { bar: 0, root: 30, chord: [54, 57, 61, 64] },
    { bar: 1, root: 38, chord: [50, 54, 57, 61] },
    { bar: 2, root: 33, chord: [57, 61, 64, 69] },
    { bar: 3, root: 40, chord: [52, 56, 59, 64, 71] }, // CLIMAX
    { bar: 4, root: 30, chord: [54, 57, 61, 64, 73] }, // CLIMAX
    { bar: 5, root: 38, chord: [50, 54, 57, 64, 74] },
  ];

  for (const sec of bassProg) {
    const start = sec.bar * 4 * beat;
    if (start >= 11.6) break;
    const big = sec.bar >= 3;
    mix.addAnalogSynth(sec.chord, start, 4.1 * beat, { gain: big ? 0.24 : 0.2, attack: 0.12, cutoffStart: 780, cutoffEnd: 4300, q: 2.0, rng });
    if (big) {
      mix.addRichStrings(sec.chord.map((n) => n + 12), start, 4.1 * beat, { gain: 0.2, attack: 0.25, cutoffPeak: 3900, rng });
      mix.addChoirPad([sec.chord[0] + 12, sec.chord[2] + 12, sec.chord[3] + 12], start, 4.0 * beat, { gain: 0.18, vowel: 'aah', attack: 0.35, rng });
    }
    for (let e = 0; e < 8; e++) {
      const t = start + e * eighth;
      if (t >= 11.5) break;
      mix.addSynthArpNote(e % 2 === 0 ? sec.root : sec.root + 12, t, 0.24, { gain: 0.24, pan: e % 2 === 0 ? -0.15 : 0.15, cutoffPeak: 3300, q: 2.4, sub: e % 2 === 0, rng });
    }
    for (let b = 0; b < 4; b++) {
      const t = start + b * beat;
      if (t >= 11.5) break;
      if (b === 0 || b === 2) mix.addTaikoHit(t, { gain: big ? 0.38 : 0.3, pitchHz: 72, decay: 6.0, rng });
      if (b === 1 || b === 3) mix.addSnareHit(t, { gain: 0.26, tight: 0.85, pan: 0.05, rng });
      mix.addHiHat(t, { gain: 0.06, open: false, pan: 0.3, rng });
      mix.addHiHat(t + eighth, { gain: 0.07, open: b === 3, pan: -0.3, rng });
    }
  }

  const lead = [
    [69, 0.5, 0.8], [73, 1.5, 0.8], [76, 2.5, 1.3], [73, 4.0, 1.2],
    [71, 5.5, 0.8], [69, 6.5, 1.3], [73, 8.0, 1.6], [76, 10.0, 1.2],
    [78, 11.5, 1.2], [76, 12.0, 2.0], [78, 14.2, 1.5], [81, 16.0, 2.0],
    [83, 18.2, 1.8], [81, 20.2, 2.4],
  ];
  for (const [m, b, d] of lead) {
    const t = b * beat;
    if (t >= 11.4) break;
    const big = b >= 12;
    mix.addBrassHorn(m, t, d * beat, { gain: big ? 0.26 : 0.2, attack: 0.06, bright: 1.3, doubleOctave: big, trumpetLayer: big, rng });
    mix.addCelestaBell(m + 12, t, d * beat + 0.5, { gain: 0.085, pan: -0.38, shimmer: 1.2 });
  }

  mix.applyPingPongDelay(beat * 0.75, 0.34, 0.24);
  mix.applyStudioReverb(0.32, 0.74, 0.026);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

function buildBlackPantherVibranium() {
  const rng = createRng(40005);
  const mix = new StereoMix(12.0);
  const beat = 60 / 112;
  const sixteenth = beat * 0.25;

  mix.addCinemaBoom(0.02, { gain: 0.52, startHz: 108, endHz: 30, rng });
  mix.addCymbalSwell(10.2 * beat, 1.8 * beat, { gain: 0.24, rng });
  mix.addCinemaBoom(12.0 * beat, { gain: 0.58, startHz: 116, endHz: 28, rng });
  mix.addCymbalCrash(12.0 * beat, { gain: 0.24, durSec: 3.4, rng });

  const pattern = [
    [0, 145, 215, -0.38, 0.35], [3, 195, 295, 0.4, 0.28], [6, 165, 130, -0.45, 0.3],
    [8, 155, 255, 0.28, 0.33], [10, 220, 315, 0.5, 0.26], [12, 140, 200, -0.28, 0.35],
    [14, 185, 280, 0.34, 0.29], [15, 210, 300, -0.5, 0.24],
  ];
  for (let bar = 0; bar < 6; bar++) {
    const barStart = bar * 4 * beat;
    if (barStart >= 11.4) break;
    const big = bar >= 3;
    mix.addTaikoHit(barStart, { gain: big ? 0.48 : 0.4, pitchHz: 64, decay: 4.0, rng });
    mix.addTaikoHit(barStart + 2.5 * beat, { gain: big ? 0.4 : 0.32, pitchHz: 74, decay: 4.6, pan: -0.18, rng });
    if (bar % 2 === 1 || big) mix.addTaikoHit(barStart + 3.5 * beat, { gain: 0.36, pitchHz: 82, decay: 5.0, pan: 0.22, rng });
    for (const [s16, h1, h2, pan, g] of pattern) {
      const t = barStart + s16 * sixteenth;
      if (t >= 11.4) break;
      mix.addTalkingDrum(t, { startHz: h1, endHz: h2, pan, gain: g, slap: 0.52, rng });
    }
  }

  mix.addChoirPad([52, 59, 64, 67], 0.4, 4.0, { gain: 0.24, vowel: 'aah', attack: 0.45, rng });
  mix.addChoirPad([50, 57, 62, 66], 4.0, 2.6, { gain: 0.25, vowel: 'ooh', attack: 0.4, rng });
  mix.addChoirPad([52, 59, 64, 71, 76], 6.4, 5.4, { gain: 0.32, vowel: 'aah', attack: 0.3, rng });
  mix.addBraaam(40, 6.4, 3.2, { gain: 0.34, grit: 2.5, cutoffPeak: 1800, rng });
  mix.addRichStrings([52, 59, 64, 71], 6.4, 5.4, { gain: 0.22, attack: 0.35, cutoffPeak: 3500, rng });

  const royalHorns = [
    [64, 2.0 * beat, 1.5 * beat], [67, 3.5 * beat, 0.8 * beat], [71, 4.5 * beat, 2.2 * beat],
    [69, 7.0 * beat, 1.2 * beat], [66, 8.5 * beat, 1.8 * beat], [64, 10.5 * beat, 1.4 * beat],
    [71, 12.0 * beat, 1.8 * beat], [73, 14.0 * beat, 1.4 * beat], [76, 15.5 * beat, 4.2 * beat],
  ];
  for (const [m, t, d] of royalHorns) {
    const big = t >= 12.0 * beat;
    mix.addBrassHorn(m, t, d, { gain: big ? 0.32 : 0.25, attack: 0.08, bright: 1.22, doubleOctave: true, trumpetLayer: big, rng });
  }
  mix.addSubDrone(40, 0, 12.0, { gain: 0.18, pulseHz: 0.5, warmth: 0.35 });

  mix.applyPingPongDelay(beat * 0.75, 0.24, 0.16);
  mix.applyStudioReverb(0.34, 0.76, 0.03);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.22);
  return mix;
}

function buildSpidermanHeart() {
  const rng = createRng(40006);
  const mix = new StereoMix(12.0);

  const pianoNotes = [
    [62, 0.0, 2.0], [69, 0.45, 1.8], [72, 0.9, 1.8], [74, 1.35, 2.2], [72, 2.1, 1.2], [69, 2.55, 1.4],
    [58, 3.0, 2.2], [65, 3.45, 1.8], [70, 3.9, 1.8], [72, 4.35, 2.0], [69, 5.1, 1.5],
    [53, 6.0, 2.4], [60, 6.45, 2.0], [65, 6.9, 2.0], [69, 7.35, 2.2], [72, 7.8, 2.0], [74, 8.3, 1.8],
    [60, 9.0, 2.6], [67, 9.45, 2.2], [72, 9.9, 2.2], [76, 10.35, 1.6], [77, 10.8, 1.2],
  ];
  for (const [m, t, d] of pianoNotes) {
    mix.addPianoNote(m, t, d, { gain: t < 3.0 ? 0.24 : 0.18, pan: -0.24 + ((m - 53) / 28) * 0.48, velocity: t < 3.0 ? 0.82 : 0.94, rng });
  }

  mix.addCymbalSwell(4.5, 1.5, { gain: 0.24, rng });
  mix.addTimpaniRoll(4.8, 1.2, { gain: 0.3, pitchHz: 74, rng });
  mix.addCinemaBoom(6.0, { gain: 0.52, startHz: 116, endHz: 31, rng });
  mix.addCymbalCrash(6.0, { gain: 0.24, durSec: 3.6, rng });
  mix.addCinemaBoom(9.0, { gain: 0.5, startHz: 114, endHz: 30, rng });
  mix.addCymbalCrash(9.0, { gain: 0.22, durSec: 3.0, rng });

  mix.addRichStrings([50, 57, 62, 65], 1.8, 4.2, { gain: 0.2, attack: 0.85, cutoffPeak: 2900, crescendo: true, rng });
  mix.addRichStrings([46, 53, 58, 65, 70], 6.0, 3.2, { gain: 0.26, attack: 0.35, cutoffPeak: 3700, rng });
  mix.addRichStrings([53, 60, 65, 69, 77], 9.0, 3.0, { gain: 0.28, attack: 0.3, cutoffPeak: 4000, rng });
  mix.addChoirPad([65, 69, 72, 77], 6.0, 5.8, { gain: 0.24, vowel: 'aah', attack: 0.5, rng });

  const violin = [
    [69, 2.8, 1.5, null], [74, 4.3, 1.6, 69], [72, 6.0, 1.1, 74],
    [77, 7.1, 1.8, 72], [76, 9.0, 0.9, 77], [77, 9.9, 2.0, 76],
  ];
  for (const [m, t, d, from] of violin) {
    mix.addSoloString(m, t, d, { gain: t >= 6 ? 0.25 : 0.2, pan: -0.16, attack: 0.15, slideFromMidi: from, brightness: 3700, rng });
  }

  mix.addEpicBrassChord([46, 53, 58, 65], 6.0, 3.0, { gain: 0.26, attack: 0.2, bright: 1.18, rng });
  mix.addEpicBrassChord([53, 60, 65, 69], 9.0, 2.9, { gain: 0.3, attack: 0.16, bright: 1.26, rng });
  mix.addBrassHorn(69, 9.0, 2.8, { gain: 0.28, attack: 0.12, pan: 0.16, bright: 1.26, doubleOctave: true, trumpetLayer: true, rng });
  for (const dt of [6.0, 7.5, 9.0, 10.5]) {
    mix.addTaikoHit(dt, { gain: 0.38, pitchHz: 72, decay: 3.2, rng });
  }

  mix.applyPingPongDelay(0.45, 0.26, 0.18);
  mix.applyStudioReverb(0.4, 0.8, 0.034);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.94, 1.22);
  return mix;
}

function buildSpiderverseKinetic() {
  const rng = createRng(40007);
  const mix = new StereoMix(12.0);
  const beat = 60 / 136;
  const sixteenth = beat * 0.25;

  mix.addCinemaBoom(0.02, { gain: 0.48, startHz: 112, endHz: 32, rng });
  mix.add808Slide(36, 36, 0.0, 3.0 * beat, { gain: 0.42, drive: 2.3 });
  mix.add808Slide(36, 43, 3.0 * beat, 1.5 * beat, { gain: 0.4, drive: 2.4 });
  mix.add808Slide(39, 39, 4.5 * beat, 2.5 * beat, { gain: 0.41, drive: 2.3 });
  mix.add808Slide(34, 31, 7.0 * beat, 1.5 * beat, { gain: 0.4, drive: 2.4 });
  mix.add808Slide(36, 36, 8.5 * beat, 3.0 * beat, { gain: 0.42, drive: 2.3 });
  mix.add808Slide(44, 39, 12.0 * beat, 2.5 * beat, { gain: 0.42, drive: 2.4 });
  mix.add808Slide(34, 48, 14.5 * beat, 1.5 * beat, { gain: 0.4, drive: 2.5 });
  mix.add808Slide(36, 36, 16.0 * beat, 3.5 * beat, { gain: 0.44, drive: 2.4 });
  mix.add808Slide(41, 36, 20.0 * beat, 3.5 * beat, { gain: 0.42, drive: 2.4 });

  mix.addReverseRiser(13.2 * beat, 2.8 * beat, { gain: 0.3, startHz: 380, endHz: 6800, rng });
  mix.addCymbalSwell(14.0 * beat, 2.0 * beat, { gain: 0.24, rng });
  mix.addCinemaBoom(16.0 * beat, { gain: 0.56, startHz: 120, endHz: 30, rng });
  mix.addCymbalCrash(16.0 * beat, { gain: 0.24, durSec: 3.0, rng });

  for (let b = 0; b < 26; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    if (b % 4 === 2) mix.addSnareHit(t, { gain: 0.32, tight: 1.4, rng });
    if (b % 8 === 7) mix.addSnareHit(t + beat * 0.5, { gain: 0.22, tight: 1.6, rim: true, pan: -0.32, rng });
    const isRoll = b % 4 === 3;
    const subDiv = isRoll ? 4 : 2;
    for (let s = 0; s < subDiv; s++) {
      const ht = t + (s / subDiv) * beat;
      if (ht < 11.4) mix.addHiHat(ht, { gain: isRoll ? 0.09 : 0.072, open: b % 4 === 1 && s === 1, pan: isRoll ? -0.52 + s * 0.35 : 0.28, rng });
    }
  }

  const stabs = [
    [0.0, [60, 63, 67, 70, 74]], [3.5, [58, 62, 65, 69, 72]], [8.0, [56, 60, 63, 67, 72]],
    [12.0, [58, 63, 67, 70, 74]], [16.0, [60, 63, 67, 70, 77]], [20.0, [56, 60, 63, 67, 74]],
  ];
  for (const [b, notes] of stabs) {
    mix.addAnalogSynth(notes, b * beat, 2.3 * beat, { gain: b >= 16 ? 0.28 : 0.22, attack: 0.02, cutoffStart: 4200, cutoffEnd: 1100, q: 2.8, rng });
  }
  // Hybrid cinema orchestra drop at beat 16!
  mix.addEpicBrassChord([48, 55, 60, 63], 16.0 * beat, 4.2 * beat, { gain: 0.28, attack: 0.08, bright: 1.25, rng });
  mix.addRichStrings([60, 63, 67, 72, 75], 16.0 * beat, 7.8 * beat, { gain: 0.22, attack: 0.2, cutoffPeak: 3900, rng });

  const glitchNotes = [72, 75, 79, 82, 84, 79, 75, 74, 72, 75, 82, 86];
  for (let i = 0; i < 42; i++) {
    const t = i * sixteenth * 2;
    if (t >= 11.4) break;
    if (i % 3 !== 2) mix.addSynthArpNote(glitchNotes[i % glitchNotes.length], t, 0.16, { gain: 0.14, pan: i % 2 === 0 ? -0.58 : 0.58, cutoffPeak: 4400, q: 3.0, sub: false, rng });
  }

  mix.applyPingPongDelay(beat * 0.75, 0.3, 0.2);
  mix.applyStudioReverb(0.28, 0.68, 0.022);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

function buildCaptainAmericaShield() {
  const rng = createRng(40008);
  const mix = new StereoMix(12.0);
  const beat = 60 / 114;

  mix.addCinemaBoom(0.02, { gain: 0.46, startHz: 114, endHz: 32, rng });
  mix.addCymbalSwell(10.0 * beat, 2.0 * beat, { gain: 0.25, rng });
  mix.addCinemaBoom(12.0 * beat, { gain: 0.54, startHz: 120, endHz: 30, rng });
  mix.addCymbalCrash(12.0 * beat, { gain: 0.25, durSec: 3.5, rng });
  mix.addCymbalCrash(19.0 * beat, { gain: 0.25, durSec: 3.0, rng });

  for (let bar = 0; bar < 5; bar++) {
    const s = bar * 4 * beat;
    if (s >= 11.2) break;
    mix.addSnareHit(s, { gain: 0.24, tight: 1.35, pan: -0.26, rng });
    mix.addSnareHit(s + beat, { gain: 0.19, tight: 1.4, pan: -0.26, rng });
    mix.addSnareHit(s + 2 * beat, { gain: 0.26, tight: 1.3, pan: -0.26, rng });
    mix.addSnareHit(s + 2.25 * beat, { gain: 0.17, tight: 1.6, pan: -0.26, rng });
    mix.addSnareHit(s + 2.5 * beat, { gain: 0.22, tight: 1.4, pan: -0.26, rng });
    mix.addSnareHit(s + 3 * beat, { gain: 0.24, tight: 1.35, pan: -0.26, rng });
    for (let r = 0; r < 4; r++) {
      mix.addSnareHit(s + (3.5 + r * 0.12) * beat, { gain: 0.15 + r * 0.035, tight: 1.7, pan: -0.26, rng });
    }
    mix.addTaikoHit(s, { gain: 0.38, pitchHz: 76, decay: 3.4, pan: 0.2, rng });
    mix.addTaikoHit(s + 2 * beat, { gain: 0.28, pitchHz: 88, decay: 4.0, pan: 0.2, rng });
  }

  const harm = [
    [0, 4, [46, 53, 58, 62]], [4, 4, [45, 53, 57, 60]], [8, 4, [43, 50, 55, 58]],
    [12, 4, [51, 55, 58, 63, 70]], [16, 3, [53, 57, 60, 65, 72]], [19, 4, [46, 53, 58, 62, 70, 74]],
  ];
  for (const [b, d, notes] of harm) {
    const big = b >= 12;
    mix.addRichStrings(notes, b * beat, d * beat + 0.35, { gain: big ? 0.25 : 0.2, attack: 0.22, cutoffPeak: 3600, rng });
    if (big) mix.addEpicBrassChord(notes.slice(0, 4), b * beat, d * beat + 0.2, { gain: 0.26, attack: 0.12, bright: 1.24, rng });
    for (let q = 0; q < d; q++) {
      const t = (b + q) * beat;
      if (t < 11.4) mix.addSpiccatoNote(notes[0], t, 0.26, { gain: 0.16, pan: -0.35, cutoff: 2200, rng });
    }
  }
  mix.addChoirPad([58, 62, 65, 70], 12.0 * beat, 5.4, { gain: 0.22, vowel: 'aah', attack: 0.45, rng });

  const fanfare = [
    [65, 0.5, 0.5], [70, 1.0, 1.5], [72, 2.5, 0.5], [74, 3.0, 1.0],
    [72, 4.0, 1.5], [69, 5.5, 1.0], [65, 6.5, 1.3],
    [67, 8.0, 1.5], [70, 9.5, 0.5], [74, 10.0, 1.8],
    [75, 12.0, 1.5], [74, 13.5, 1.0], [72, 14.5, 1.4],
    [77, 16.0, 1.8], [75, 17.8, 0.6], [74, 18.4, 0.6], [70, 19.0, 3.6],
  ];
  for (const [m, b, d] of fanfare) {
    const big = b >= 12;
    mix.addBrassHorn(m, b * beat, d * beat, { gain: big ? 0.3 : 0.25, attack: 0.055, pan: 0.12, bright: 1.28, doubleOctave: big, trumpetLayer: b >= 16, rng });
  }

  mix.applyStudioReverb(0.35, 0.76, 0.03);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.2);
  return mix;
}

function buildThorAsgardThunder() {
  const rng = createRng(40009);
  const mix = new StereoMix(12.0);
  const beat = 60 / 108;

  mix.addThunderCrack(0.03, { gain: 0.45, durSec: 3.2, rng });
  mix.addCinemaBoom(0.05, { gain: 0.52, startHz: 112, endHz: 29, rng });
  mix.addCymbalSwell(4.8, 1.8, { gain: 0.26, rng });
  mix.addTimpaniRoll(5.2, 1.4, { gain: 0.36, pitchHz: 66, rng });
  mix.addThunderCrack(6.6, { gain: 0.44, durSec: 3.0, rng });
  mix.addCinemaBoom(6.6, { gain: 0.58, startHz: 118, endHz: 28, rng });
  mix.addCymbalCrash(6.6, { gain: 0.28, durSec: 3.8, rng });
  mix.addSubDrone(38, 0, 12.0, { gain: 0.22, pulseHz: 0.3, warmth: 0.42 });

  const gallopRoots = [50, 50, 48, 48, 46, 46, 48, 50, 50, 53, 55, 57];
  for (let b = 0; b < 21; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    const root = gallopRoots[Math.floor(b / 2) % gallopRoots.length];
    mix.addSpiccatoNote(root, t, 0.18, { gain: 0.17, pan: -0.38, accent: 1.35, cutoff: 2600, rng });
    mix.addSpiccatoNote(root, t + beat * 0.333, 0.14, { gain: 0.12, pan: 0.34, accent: 0.88, cutoff: 2200, rng });
    mix.addSpiccatoNote(root + 7, t + beat * 0.667, 0.15, { gain: 0.14, pan: -0.15, accent: 1.0, cutoff: 2600, rng });
    if (b % 2 === 0) mix.addTaikoHit(t, { gain: 0.44, pitchHz: 62, decay: 3.2, rng });
  }

  const warHorns = [
    [50, 0.3, 2.5], [57, 0.3, 2.5], [62, 2.8, 1.8], [60, 4.6, 1.0], [57, 5.6, 1.1],
    [65, 6.6, 2.1], [67, 8.7, 1.0], [69, 9.7, 2.2],
  ];
  for (const [m, t, d] of warHorns) {
    const big = t >= 6.6;
    mix.addBrassHorn(m, t, d, { gain: big ? 0.32 : 0.26, attack: 0.12, bright: 1.22, doubleOctave: true, trumpetLayer: big, rng });
  }
  mix.addBraaam(38, 6.6, 3.0, { gain: 0.38, grit: 2.6, cutoffPeak: 2000, rng });
  mix.addChoirPad([62, 69, 74, 77], 2.8, 3.8, { gain: 0.22, vowel: 'aah', attack: 0.6, rng });
  mix.addChoirPad([65, 69, 74, 81], 6.6, 5.2, { gain: 0.3, vowel: 'aah', attack: 0.35, rng });
  for (let k = 0; k < 8; k++) {
    mix.addCelestaBell(74 + (k % 4) * 3, 6.7 + k * 0.45, 2.0, { gain: 0.085, pan: -0.62 + k * 0.18, shimmer: 1.5 });
  }

  mix.applyPingPongDelay(0.42, 0.28, 0.18);
  mix.applyStudioReverb(0.42, 0.82, 0.04);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

function buildHulkGammaColossus() {
  const rng = createRng(40010);
  const mix = new StereoMix(12.0);

  mix.addCinemaBoom(0.02, { gain: 0.58, startHz: 112, endHz: 27, rng });
  mix.addBraaam(37, 0.05, 2.8, { gain: 0.44, grit: 3.1, cutoffPeak: 1950, rng });
  mix.addBraaam(38, 3.0, 2.5, { gain: 0.42, grit: 3.2, cutoffPeak: 2100, rng });
  mix.addBraaam(37, 5.8, 2.2, { gain: 0.46, grit: 3.3, cutoffPeak: 2300, rng });
  mix.addCinemaBoom(8.0, { gain: 0.6, startHz: 118, endHz: 26, rng });
  mix.addCymbalCrash(8.0, { gain: 0.24, durSec: 3.4, rng });
  mix.addBraaam(36, 8.0, 3.8, { gain: 0.48, grit: 3.4, cutoffPeak: 2500, rng });

  let t = 0.0, interval = 0.8, count = 0;
  while (t < 11.2) {
    mix.addTaikoHit(t, { gain: 0.46, pitchHz: 54, decay: 4.4, rng });
    mix.addTaikoHit(t + interval * 0.24, { gain: 0.34, pitchHz: 66, decay: 5.5, pan: 0.18, rng });
    if (count > 4) mix.addAnvilStrike(t + interval * 0.5, { gain: 0.16, pitch: 0.5, pan: count % 2 === 0 ? -0.55 : 0.55, rng });
    t += interval;
    interval = Math.max(0.36, interval * 0.925);
    count++;
  }

  mix.addReeseBass(25, 0.0, 11.8, { gain: 0.3, detuneHz: 3.0, cutoffBase: 140, cutoffSweep: 1350, drive: 3.1 });
  const stabs = [[1.8, [49, 50, 56]], [4.8, [50, 51, 57]], [7.2, [49, 55, 56]], [8.8, [48, 54, 55]], [9.8, [49, 55, 56]]];
  for (const [st, notes] of stabs) {
    mix.addRichStrings(notes, st, 1.0, { gain: 0.28, attack: 0.05, release: 0.45, cutoffPeak: 3500, rng });
  }
  mix.addReverseRiser(6.0, 2.0, { gain: 0.3, startHz: 260, endHz: 5400, rng });
  mix.addCymbalSwell(6.4, 1.6, { gain: 0.24, rng });

  mix.applyStudioReverb(0.36, 0.78, 0.038);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.22);
  return mix;
}

function buildAntmanQuantumClockwork() {
  const rng = createRng(40011);
  const mix = new StereoMix(12.0);
  const beat = 60 / 124;
  const eighth = beat * 0.5;

  mix.addCinemaBoom(0.02, { gain: 0.42, startHz: 118, endHz: 34, rng });
  mix.addReverseRiser(13.0 * beat, 2.0 * beat, { gain: 0.24, startHz: 420, endHz: 6000, rng });
  mix.addCinemaBoom(15.0 * beat, { gain: 0.5, startHz: 118, endHz: 31, rng });
  mix.addCymbalCrash(15.0 * beat, { gain: 0.22, durSec: 3.0, rng });

  const heistBass = [
    43, 46, 48, 49, 50, 48, 46, 43, 43, 46, 48, 50, 53, 50, 48, 46,
    43, 46, 48, 49, 50, 53, 55, 50, 48, 46, 45, 42, 43, 50, 43, 43,
  ];
  for (let i = 0; i < heistBass.length; i++) {
    const t = i * eighth * 1.5;
    if (t >= 11.4) break;
    mix.addPluckedString(heistBass[i], t, 0.5, { gain: 0.3, pan: -0.2, pluckStyle: 'pizzicato', damping: 0.986, brightness: 0.52, rng });
  }
  for (let b = 0; b < 24; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    if (b % 2 === 1) mix.addSnareHit(t, { gain: 0.23, tight: 1.75, rim: b < 15, pan: 0.24, rng });
    if (b % 4 === 0 || (b >= 15 && b % 2 === 0)) mix.addTaikoHit(t, { gain: b >= 15 ? 0.34 : 0.24, pitchHz: 84, decay: 6.5, rng });
    mix.addHiHat(t, { gain: 0.068, open: false, pan: -0.35, rng });
    mix.addHiHat(t + beat * 0.62, { gain: 0.062, open: b % 4 === 3, pan: 0.35, rng });
  }

  const melody = [
    [67, 0.5], [70, 1.0], [72, 1.5], [73, 2.0], [74, 2.5], [70, 3.5],
    [67, 4.5], [74, 5.0], [72, 5.5], [70, 6.0], [67, 7.0],
    [74, 8.5], [77, 9.0], [79, 9.5], [78, 10.0], [77, 10.5], [74, 11.0],
    [72, 12.0], [74, 12.5], [70, 13.0], [67, 14.0],
    [79, 15.0], [77, 15.5], [74, 16.0], [73, 16.5], [72, 17.0], [70, 17.5], [67, 18.5],
  ];
  for (const [m, b] of melody) {
    const t = b * beat;
    if (t >= 11.4) break;
    mix.addCelestaBell(m + 12, t, 0.8, { gain: 0.16, pan: 0.32, shimmer: 1.0 });
    mix.addSynthArpNote(m, t, 0.22, { gain: 0.19, pan: -0.25, cutoffPeak: 3800, q: 2.6, sub: false, rng });
  }

  // Big spy-heist blockbuster brass blasts!
  mix.addEpicBrassChord([55, 62, 67, 70], 7.5 * beat, 0.6, { gain: 0.28, attack: 0.03, bright: 1.3, rng });
  mix.addEpicBrassChord([58, 65, 70, 74], 15.0 * beat, 1.6, { gain: 0.32, attack: 0.04, bright: 1.3, rng });
  mix.addEpicBrassChord([55, 62, 67, 74], 18.5 * beat, 2.8, { gain: 0.34, attack: 0.04, bright: 1.32, rng });
  mix.addRichStrings([55, 58, 62, 67], 15.0 * beat, 4.5, { gain: 0.22, attack: 0.2, cutoffPeak: 3600, rng });

  mix.applyPingPongDelay(beat * 0.5, 0.24, 0.16);
  mix.applyStudioReverb(0.28, 0.68, 0.022);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.94, 1.2);
  return mix;
}

function buildShangChiTenRings() {
  const rng = createRng(40012);
  const mix = new StereoMix(12.0);
  const penta = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77];

  mix.addCinemaBoom(0.02, { gain: 0.5, startHz: 112, endHz: 30, rng });
  mix.addBronzeGong(0.04, { gain: 0.32, baseHz: 73.4, durSec: 4.5, rng });
  for (let k = 0; k < penta.length; k++) {
    mix.addPluckedString(penta[k], 0.08 + k * 0.075, 2.6, { gain: 0.2, pan: -0.68 + (k / 11) * 1.36, pluckStyle: 'guzheng', damping: 0.995, brightness: 0.64, rng });
  }
  const guzhengSeq = [62, 65, 69, 67, 65, 62, 60, 62, 69, 72, 74, 69, 67, 65, 62, 60];
  for (let i = 0; i < 42; i++) {
    const t = 1.2 + i * 0.24;
    if (t >= 11.4) break;
    mix.addPluckedString(guzhengSeq[i % guzhengSeq.length], t, 1.6, { gain: 0.18, pan: Math.cos(i * 0.7) * 0.58, pluckStyle: 'guzheng', damping: 0.993, brightness: 0.6, rng });
  }

  mix.addCymbalSwell(4.5, 1.5, { gain: 0.25, rng });
  mix.addTimpaniRoll(4.8, 1.2, { gain: 0.34, pitchHz: 72, rng });
  mix.addCinemaBoom(6.0, { gain: 0.56, startHz: 118, endHz: 29, rng });
  mix.addBronzeGong(6.0, { gain: 0.34, baseHz: 110.0, durSec: 5.2, rng });
  mix.addCymbalCrash(6.0, { gain: 0.25, durSec: 3.6, rng });

  for (const rt of [2.4, 4.8, 7.2, 9.6]) {
    mix.addAnvilStrike(rt, { gain: 0.17, pitch: 1.25, pan: rt % 4.8 === 0 ? -0.48 : 0.48, rng });
  }
  const taikoTimes = [1.2, 2.4, 3.6, 4.8, 5.4, 6.0, 6.48, 6.96, 7.44, 7.92, 8.4, 8.88, 9.36, 9.84, 10.32];
  for (let i = 0; i < taikoTimes.length; i++) {
    const t = taikoTimes[i];
    mix.addTaikoHit(t, { gain: t >= 6.0 ? 0.44 : 0.3, pitchHz: i % 3 === 0 ? 70 : 88, decay: 3.6, pan: i % 2 === 0 ? -0.24 : 0.24, rng });
  }

  const erhu = [
    [69, 1.4, 1.6, 67], [74, 3.0, 1.5, 69], [72, 4.6, 1.3, 74],
    [69, 6.0, 1.8, 67], [77, 7.8, 1.5, 74], [74, 9.4, 2.4, 72],
  ];
  for (const [m, t, d, from] of erhu) {
    mix.addSoloString(m, t, d, { gain: t >= 6 ? 0.25 : 0.21, pan: 0.12, attack: 0.12, slideFromMidi: from, slideSec: 0.18, vibratoHz: 6.1, vibratoDepth: 0.0095, brightness: 3700, rng });
  }
  mix.addRichStrings([50, 57, 62, 65, 74], 6.0, 5.8, { gain: 0.24, attack: 0.35, cutoffPeak: 3600, rng });
  mix.addEpicBrassChord([50, 57, 62, 69], 6.0, 5.6, { gain: 0.26, attack: 0.22, bright: 1.2, rng });
  mix.addChoirPad([62, 65, 69, 74], 6.0, 5.6, { gain: 0.22, vowel: 'aah', attack: 0.45, rng });

  mix.applyPingPongDelay(0.48, 0.28, 0.2);
  mix.applyStudioReverb(0.4, 0.8, 0.036);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

function buildXmenMutantElegy() {
  const rng = createRng(40013);
  const mix = new StereoMix(12.0);
  const pianoBars = [
    [0.0, [48, 60, 63, 67]], [3.0, [44, 56, 60, 63]], [6.0, [41, 53, 56, 60, 68]], [9.0, [43, 55, 59, 62, 71]],
  ];

  mix.addCinemaBoom(0.02, { gain: 0.46, startHz: 105, endHz: 30, rng });
  mix.addCymbalSwell(4.5, 1.5, { gain: 0.24, rng });
  mix.addTimpaniRoll(4.8, 1.2, { gain: 0.32, pitchHz: 68, rng });
  mix.addCinemaBoom(6.0, { gain: 0.56, startHz: 114, endHz: 29, rng });
  mix.addCymbalCrash(6.0, { gain: 0.24, durSec: 3.6, rng });
  mix.addCinemaBoom(9.0, { gain: 0.52, startHz: 110, endHz: 29, rng });

  for (const [start, notes] of pianoBars) {
    const big = start >= 6;
    for (let k = 0; k < 6; k++) {
      const t = start + k * 0.5;
      if (t >= 11.4) break;
      mix.addPianoNote(notes[k % 4], t, 2.2, { gain: 0.18, felt: true, pan: -0.28 + (k % 4) * 0.18, velocity: k === 0 ? 0.92 : 0.74, rng });
    }
    mix.addRichStrings(notes, start, 3.4, { gain: big ? 0.26 : 0.2, attack: big ? 0.35 : 0.6, cutoffPeak: big ? 3500 : 2500, crescendo: start === 3, rng });
  }

  const cello = [
    [55, 0.3, 2.2, null], [56, 2.6, 1.0, 55], [60, 3.6, 2.2, 56],
    [58, 6.0, 1.8, 60], [56, 7.9, 1.1, 58], [55, 9.0, 2.8, 56],
  ];
  for (const [m, t, d, from] of cello) {
    mix.addSoloString(m, t, d, { gain: 0.26, pan: -0.22, attack: 0.18, slideFromMidi: from, brightness: 2600, rng });
  }
  const violin = [[68, 6.0, 1.8, 67], [72, 7.9, 1.2, 68], [71, 9.1, 2.7, 72]];
  for (const [m, t, d, from] of violin) {
    mix.addSoloString(m, t, d, { gain: 0.22, pan: 0.24, attack: 0.18, slideFromMidi: from, brightness: 3500, rng });
  }

  mix.addEpicBrassChord([48, 55, 60], 3.0, 3.0, { gain: 0.2, attack: 0.35, bright: 0.95, rng });
  mix.addEpicBrassChord([41, 48, 53, 56], 6.0, 3.0, { gain: 0.28, attack: 0.2, bright: 1.15, rng });
  mix.addEpicBrassChord([43, 50, 55, 59], 9.0, 2.8, { gain: 0.3, attack: 0.18, bright: 1.22, rng });
  mix.addChoirPad([60, 63, 68, 72], 6.0, 5.8, { gain: 0.24, vowel: 'aah', attack: 0.45, rng });
  for (const dt of [6.0, 7.5, 9.0, 10.5]) mix.addTaikoHit(dt, { gain: 0.38, pitchHz: 66, decay: 3.2, rng });

  mix.applyPingPongDelay(0.5, 0.26, 0.18);
  mix.applyStudioReverb(0.42, 0.82, 0.038);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.94, 1.22);
  return mix;
}

function buildDeadpoolChaosOverture() {
  const rng = createRng(40014);
  const mix = new StereoMix(12.0);
  const beat = 60 / 134;

  mix.addCinemaBoom(0.02, { gain: 0.48, startHz: 116, endHz: 32, rng });
  mix.addReverseRiser(14.0 * beat, 2.0 * beat, { gain: 0.28, startHz: 420, endHz: 6400, rng });
  mix.addCinemaBoom(16.0 * beat, { gain: 0.56, startHz: 120, endHz: 30, rng });
  mix.addCymbalCrash(16.0 * beat, { gain: 0.26, durSec: 3.2, rng });

  for (let b = 0; b < 26; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    if (b % 4 === 0 || b % 4 === 2) mix.addTaikoHit(t, { gain: 0.42, pitchHz: 72, decay: 6.5, rng });
    if (b % 4 === 1 || b % 4 === 3) mix.addSnareHit(t, { gain: 0.32, tight: 1.05, pan: 0.05, rng });
    if (b % 4 === 1) mix.addTaikoHit(t + beat * 0.5, { gain: 0.32, pitchHz: 72, decay: 7.0, rng });
    mix.addHiHat(t, { gain: 0.072, open: false, pan: 0.32, rng });
    mix.addHiHat(t + beat * 0.5, { gain: 0.08, open: b % 4 === 3, pan: -0.32, rng });
  }

  const bassLine = [
    [40, 0], [40, 0.5], [43, 1.0], [45, 1.5], [46, 2.0], [45, 2.5], [43, 3.0], [40, 3.5],
    [40, 4], [43, 4.5], [45, 5.0], [47, 5.5], [45, 6.0], [43, 6.5], [38, 7.0], [40, 7.5],
  ];
  for (let rep = 0; rep < 3; rep++) {
    for (const [m, b] of bassLine) {
      const t = (rep * 8 + b) * beat;
      if (t >= 11.4) break;
      mix.addSynthArpNote(m, t, 0.22, { gain: 0.28, pan: -0.1, cutoffPeak: 3500, q: 2.8, sub: true, rng });
      if (b % 2 === 0) mix.addArcGuitar(m, t, 0.3, { gain: 0.26, pan: b % 4 === 0 ? -0.48 : 0.48, drive: 5.2, palmMute: b % 4 !== 0 });
    }
  }

  const brassStabs = [
    [64, 0.0, 0.35], [67, 0.75, 0.35], [70, 1.5, 0.5], [69, 2.5, 0.4], [64, 3.5, 0.4],
    [71, 8.0, 0.5], [70, 8.75, 0.4], [69, 9.5, 0.5], [67, 10.5, 0.4], [64, 11.25, 0.8],
    [76, 16.0, 0.6], [75, 16.75, 0.5], [74, 17.5, 0.6], [71, 18.5, 0.8], [76, 20.0, 2.6],
  ];
  for (const [m, b, d] of brassStabs) {
    const t = b * beat;
    if (t >= 11.4) break;
    const big = b >= 16;
    mix.addBrassHorn(m, t, d * beat, { gain: big ? 0.32 : 0.26, attack: 0.025, pan: 0.14, bright: 1.32, doubleOctave: true, trumpetLayer: big, rng });
  }
  mix.addEpicBrassChord([52, 59, 64, 67], 16.0 * beat, 4.5 * beat, { gain: 0.26, attack: 0.05, bright: 1.3, rng });

  mix.applyPingPongDelay(beat * 0.5, 0.22, 0.15);
  mix.applyStudioReverb(0.26, 0.66, 0.022);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.22);
  return mix;
}

function buildFantasticFourWonder() {
  const rng = createRng(40015);
  const mix = new StereoMix(12.0);
  const beat = 60 / 110;
  const prog = [
    { start: 0, dur: 3.1, chord: [51, 55, 58, 63], sparkle: [75, 79, 82, 87, 81, 79] },
    { start: 3, dur: 3.1, chord: [51, 57, 60, 65], sparkle: [77, 81, 84, 89, 84, 81] },
    { start: 6, dur: 3.1, chord: [55, 58, 62, 65, 70], sparkle: [74, 79, 82, 86, 82, 79] },
    { start: 9, dur: 3.0, chord: [51, 55, 58, 65, 70, 75], sparkle: [75, 79, 82, 87, 91, 94] },
  ];

  mix.addCinemaBoom(0.02, { gain: 0.44, startHz: 114, endHz: 32, rng });
  mix.addCymbalSwell(4.5, 1.5, { gain: 0.25, rng });
  mix.addTimpaniRoll(4.8, 1.2, { gain: 0.32, pitchHz: 78, rng });
  mix.addCinemaBoom(6.0, { gain: 0.54, startHz: 118, endHz: 30, rng });
  mix.addCymbalCrash(6.0, { gain: 0.25, durSec: 3.5, rng });
  mix.addCinemaBoom(9.0, { gain: 0.52, startHz: 116, endHz: 30, rng });
  mix.addCymbalCrash(9.0, { gain: 0.24, durSec: 3.0, rng });

  for (const ch of prog) {
    const big = ch.start >= 6;
    mix.addAnalogSynth(ch.chord, ch.start, ch.dur, { gain: big ? 0.25 : 0.2, attack: 0.24, cutoffStart: 900, cutoffEnd: 4300, q: 1.9, rng });
    mix.addRichStrings(ch.chord.map((n) => n + 12), ch.start + 0.08, ch.dur, { gain: big ? 0.24 : 0.17, attack: 0.35, cutoffPeak: 3900, crescendo: ch.start === 3, rng });
    for (let k = 0; k < ch.sparkle.length; k++) {
      const t = ch.start + k * 0.45;
      if (t >= 11.4) break;
      mix.addCelestaBell(ch.sparkle[k], t, 2.0, { gain: 0.13, pan: -0.58 + k * 0.22, shimmer: 1.25 });
      mix.addPianoNote(ch.sparkle[k] - 12, t, 1.5, { gain: 0.12, pan: 0.48 - k * 0.18, velocity: 0.84, rng });
    }
    mix.addTaikoHit(ch.start, { gain: big ? 0.38 : 0.26, pitchHz: 80, decay: 3.4, rng });
    if (big) mix.addTaikoHit(ch.start + 1.5, { gain: 0.28, pitchHz: 88, decay: 4.0, pan: 0.22, rng });
  }

  const fanfare = [
    [63, 0.3, 1.1], [69, 1.4, 0.8], [70, 2.2, 1.0], [72, 3.2, 1.4], [74, 4.6, 1.3],
    [75, 6.0, 1.6], [74, 7.6, 0.7], [77, 8.3, 0.7], [79, 9.0, 2.9],
  ];
  for (const [m, t, d] of fanfare) {
    const big = t >= 6;
    mix.addBrassHorn(m, t, d, { gain: big ? 0.3 : 0.24, attack: 0.08, pan: 0.08, bright: 1.26, doubleOctave: big, trumpetLayer: t >= 9, rng });
  }
  mix.addChoirPad([63, 67, 70, 75, 79], 6.0, 5.8, { gain: 0.25, vowel: 'aah', attack: 0.45, rng });

  mix.applyPingPongDelay(beat * 0.75, 0.34, 0.22);
  mix.applyStudioReverb(0.4, 0.8, 0.034);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

function buildVenomNocturnalSymbiote() {
  const rng = createRng(40016);
  const mix = new StereoMix(12.0);

  mix.addCinemaBoom(0.02, { gain: 0.56, startHz: 108, endHz: 27, rng });
  mix.addReeseBass(31, 0.0, 4.2, { gain: 0.32, detuneHz: 2.6, cutoffBase: 160, cutoffSweep: 1250, drive: 3.0 });
  mix.addReeseBass(32, 4.0, 3.2, { gain: 0.34, detuneHz: 3.2, cutoffBase: 180, cutoffSweep: 1450, drive: 3.2 });
  mix.addReeseBass(31, 7.0, 4.9, { gain: 0.36, detuneHz: 3.6, cutoffBase: 200, cutoffSweep: 1650, drive: 3.4 });

  mix.addBraaam(43, 0.15, 2.7, { gain: 0.4, grit: 3.0, cutoffPeak: 2000, rng });
  mix.addBraaam(44, 4.0, 2.5, { gain: 0.42, grit: 3.2, cutoffPeak: 2200, rng });
  mix.addReverseRiser(5.2, 1.8, { gain: 0.32, startHz: 280, endHz: 6400, rng });
  mix.addCymbalSwell(5.5, 1.5, { gain: 0.26, rng });
  mix.addCinemaBoom(7.0, { gain: 0.6, startHz: 118, endHz: 26, rng });
  mix.addCymbalCrash(7.0, { gain: 0.24, durSec: 3.6, rng });
  mix.addBraaam(43, 7.0, 4.2, { gain: 0.46, grit: 3.4, cutoffPeak: 2450, rng });

  const creep = [55, 56, 55, 54, 55, 58, 56, 55];
  for (let i = 0; i < 48; i++) {
    const t = 1.6 + i * 0.2;
    if (t >= 11.4) break;
    mix.addSpiccatoNote(creep[i % creep.length], t, 0.16, { gain: t >= 7.0 ? 0.18 : 0.13, pan: (i % 2 === 0 ? -1 : 1) * 0.5, cutoff: 2200, accent: i % 4 === 0 ? 1.35 : 0.8, rng });
  }
  for (const hitT of [0.2, 2.2, 4.0, 7.0, 8.0, 9.0, 10.0]) {
    mix.addTaikoHit(hitT, { gain: hitT >= 7.0 ? 0.46 : 0.38, pitchHz: 56, decay: 3.8, rng });
  }
  for (const mT of [1.2, 3.2, 5.2, 8.5, 9.5]) {
    mix.addAnvilStrike(mT, { gain: 0.2, pitch: 0.55 + (mT % 3) * 0.1, pan: mT % 2 < 1 ? -0.62 : 0.62, rng });
  }
  mix.addChoirPad([55, 56, 62], 7.0, 4.8, { gain: 0.2, vowel: 'ooh', attack: 0.4, rng });
  mix.addSoloString(56, 7.1, 2.3, { gain: 0.22, pan: -0.22, slideFromMidi: 55, brightness: 2300, rng });
  mix.addSoloString(55, 9.5, 2.3, { gain: 0.23, pan: 0.22, slideFromMidi: 56, brightness: 2200, rng });

  mix.applyPingPongDelay(0.4, 0.34, 0.22);
  mix.applyStudioReverb(0.38, 0.82, 0.042);
  mix.applyPreviewEdges(0.02, 0.55);
  mix.masterAndNormalize(0.95, 1.24);
  return mix;
}

// ═══════════════════════════════════════════════════════════════════════════
// RUNNER — ALWAYS REGENERATES ALL 22 MP3s AND UPDATES MANIFEST
// ═══════════════════════════════════════════════════════════════════════════

const SOUNDSCAPE_JOBS = [
  { id: 'mcu', file: 'mcu-heroic-horizon.mp3', title: 'Heroic Horizon (MCU Soundscape)', build: buildMcuHeroicHorizon },
  { id: 'xmen', file: 'xmen-amber-sanctuary.mp3', title: 'Amber Sanctuary (X-Men Soundscape)', build: buildXmenAmberSanctuary },
  { id: 'spiderman', file: 'spiderman-metropolis-web.mp3', title: 'Metropolis Web (Spider-Man Soundscape)', build: buildSpidermanMetropolisWeb },
  { id: 'fantastic-four', file: 'fantastic-four-cosmic-frontier.mp3', title: 'Cosmic Frontier (Fantastic Four Soundscape)', build: buildFantasticFourFrontier },
  { id: 'sony-ssu', file: 'sony-ssu-obsidian-pulse.mp3', title: 'Obsidian Pulse (Sony SSU Soundscape)', build: buildSonySsuObsidianPulse },
  { id: 'cosmic-multiverse', file: 'cosmic-multiverse-nexus.mp3', title: 'Multiverse Nexus (Cosmic Soundscape)', build: buildCosmicMultiverseNexus },
];

const PREVIEW_JOBS = [
  { id: 'iron-man-arc-forge', file: 'iron-man-arc-forge.mp3', title: 'Arc Forge Overture', build: buildIronManArcForge },
  { id: 'avengers-endgame-legacy', file: 'avengers-endgame-legacy.mp3', title: 'Assembled Legacy Elegy', build: buildAvengersEndgameLegacy },
  { id: 'doctor-strange-sanctum-prism', file: 'doctor-strange-sanctum-prism.mp3', title: 'Sanctum Dimensional Prism', build: buildDoctorStrangeSanctum },
  { id: 'guardians-cosmic-odyssey', file: 'guardians-cosmic-odyssey.mp3', title: 'Starlight Cosmic Odyssey', build: buildGuardiansCosmicOdyssey },
  { id: 'black-panther-vibranium-drums', file: 'black-panther-vibranium-drums.mp3', title: 'Vibranium Citadel Drums', build: buildBlackPantherVibranium },
  { id: 'spiderman-no-way-home-heart', file: 'spiderman-no-way-home-heart.mp3', title: 'Skyline Heart & Responsibility', build: buildSpidermanHeart },
  { id: 'spiderverse-kinetic-dimension', file: 'spiderverse-kinetic-dimension.mp3', title: 'Kinetic Dimension Leap', build: buildSpiderverseKinetic },
  { id: 'captain-america-shield-honor', file: 'captain-america-shield-honor.mp3', title: 'Vanguard Shield Fanfare', build: buildCaptainAmericaShield },
  { id: 'thor-asgard-thunder', file: 'thor-asgard-thunder.mp3', title: 'Bifrost Thunder Hymn', build: buildThorAsgardThunder },
  { id: 'hulk-gamma-colossus', file: 'hulk-gamma-colossus.mp3', title: 'Gamma Colossus Pulse', build: buildHulkGammaColossus },
  { id: 'antman-quantum-clockwork', file: 'antman-quantum-clockwork.mp3', title: 'Quantum Clockwork Heist', build: buildAntmanQuantumClockwork },
  { id: 'shang-chi-ten-rings-resonance', file: 'shang-chi-ten-rings-resonance.mp3', title: 'Ten Rings Resonance', build: buildShangChiTenRings },
  { id: 'xmen-mutant-elegy', file: 'xmen-mutant-elegy.mp3', title: 'Mutant Sanctuary Elegy', build: buildXmenMutantElegy },
  { id: 'deadpool-chaos-overture', file: 'deadpool-chaos-overture.mp3', title: 'Crimson Chaos Overture', build: buildDeadpoolChaosOverture },
  { id: 'fantastic-four-first-steps-wonder', file: 'fantastic-four-first-steps-wonder.mp3', title: 'First Steps Celestial Wonder', build: buildFantasticFourWonder },
  { id: 'venom-nocturnal-symbiote', file: 'venom-nocturnal-symbiote.mp3', title: 'Nocturnal Symbiote Tension', build: buildVenomNocturnalSymbiote },
];

function main() {
  const t0 = Date.now();
  const manifest = {
    engineVersion: '3.0.0',
    generatedAt: new Date().toISOString(),
    soundscapes: {},
    previews: {},
  };

  console.log('=== MARVELVERSE IMAX Blockbuster Score Engine v3 ===');
  console.log(`Rendering ${SOUNDSCAPE_JOBS.length} epic 32s Universe Soundscapes...`);
  for (const job of SOUNDSCAPE_JOBS) {
    const outPath = path.join(SOUNDSCAPE_DIR, job.file);
    const start = Date.now();
    const mix = job.build();
    const info = encodeToMp3(mix, outPath, {
      title: job.title,
      album: 'MARVELVERSE IMAX Universe Soundscapes v3',
    });
    manifest.soundscapes[job.id] = {
      file: job.file,
      url: `/audio/soundscapes/${job.file}?v=${info.shortHash}`,
      sha256: info.sha256,
      shortHash: info.shortHash,
      sizeBytes: info.sizeBytes,
      durationSeconds: info.durationSeconds,
    };
    console.log(
      `  [soundscape] ${job.file.padEnd(40)} ${info.durationSeconds.toFixed(1)}s | ${(info.sizeBytes / 1024).toFixed(1)} KB | sha256:${info.shortHash} (${((Date.now() - start) / 1000).toFixed(1)}s)`,
    );
  }

  console.log(`\nRendering ${PREVIEW_JOBS.length} blockbuster 12s Movie Motif Previews...`);
  for (const job of PREVIEW_JOBS) {
    const outPath = path.join(PREVIEW_DIR, job.file);
    const start = Date.now();
    const mix = job.build();
    const info = encodeToMp3(mix, outPath, {
      title: job.title,
      album: 'MARVELVERSE IMAX Movie Motif Previews v3',
    });
    manifest.previews[job.id] = {
      file: job.file,
      url: `/audio/previews/${job.file}?v=${info.shortHash}`,
      sha256: info.sha256,
      shortHash: info.shortHash,
      sizeBytes: info.sizeBytes,
      durationSeconds: info.durationSeconds,
    };
    console.log(
      `  [preview]    ${job.file.padEnd(40)} ${info.durationSeconds.toFixed(1)}s | ${(info.sizeBytes / 1024).toFixed(1)} KB | sha256:${info.shortHash} (${((Date.now() - start) / 1000).toFixed(1)}s)`,
    );
  }

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`\nWrote content-hashed manifest -> ${MANIFEST_PATH}`);
  console.log(`All 22 IMAX blockbuster MP3 tracks mastered in ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
}

main();
