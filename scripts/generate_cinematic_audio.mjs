#!/usr/bin/env node
/**
 * MARVELVERSE Original Cinematic Audio Mastering Pipeline (v2 — Studio Score Engine)
 *
 * Generates 100% original, studio-mastered cinematic MP3 soundtracks:
 *   - 6 seamless-looping 32-second Universe Background Soundscapes (/public/audio/soundscapes/)
 *   - 16 distinct 12-second Movie Genre & Character Motif Previews (/public/audio/previews/)
 *   - Content-hashed asset manifest (/src/data/audioAssetManifest.json)
 *
 * Zero copyrighted melodies, stems, or studio recordings.
 * Synthesis engine features:
 *   - PolyBLEP saw/pulse oscillators + resonant State-Variable Filters (LP/BP/HP)
 *   - 3-bandpass vocal choir formant synthesizer (aah / ooh / mmh)
 *   - Physical Karplus-Strong plucked strings (guzheng, harpsichord, harp, pizzicato)
 *   - Inharmonic acoustic/felt cinema piano with hammer strike transient
 *   - Bowed legato & spiccato orchestral string ensembles
 *   - Dynamic French horns, noble trumpets, and cinematic sub-brass BRAAAMs
 *   - Analog CS-80/Juno synth leads, Reese sub-bass, overdriven metallic synth-guitar
 *   - Multi-genre percussion (taiko, talking drum, military/trap snare, 808 glides,
 *     metallic anvils, bronze gong, hi-hats, thunder storm, cinematic risers)
 *   - Stereo ping-pong delay, lush concert-hall reverb, M/S mastering, ffmpeg 192kbps MP3.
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

// Band-limited PolyBLEP correction for alias-free sawtooth & pulse oscillators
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

// Fast Chamberlin-improved State-Variable Filter (stable up to ~11kHz at 44.1kHz)
class SVFilter {
  constructor() {
    this.low = 0;
    this.band = 0;
    this.high = 0;
  }
  reset() {
    this.low = 0;
    this.band = 0;
    this.high = 0;
  }
  process(input, cutoffHz, q = 0.9) {
    const fc = clamp(cutoffHz, 28, 12500);
    const f = 2 * Math.sin((Math.PI * fc) / SAMPLE_RATE);
    const damp = 1 / Math.max(0.5, q);
    // 2x oversampled step for rock-solid resonance stability
    let x = input;
    for (let k = 0; k < 2; k++) {
      this.low += f * this.band * 0.5;
      this.high = x - this.low - damp * this.band;
      this.band += f * this.high * 0.5;
    }
    return this.low;
  }
}

function panGains(pan) {
  const angle = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

// ─── StereoMix Studio Synthesizer ────────────────────────────────────────────

class StereoMix {
  constructor(seconds) {
    this.seconds = seconds;
    this.frames = Math.floor(seconds * SAMPLE_RATE);
    this.L = new Float32Array(this.frames);
    this.R = new Float32Array(this.frames);
  }

  addSample(i, left, right) {
    if (i >= 0 && i < this.frames) {
      this.L[i] += left;
      this.R[i] += right;
    }
  }

  /**
   * 1. Lush Bowed Legato Orchestral Strings (PolyBLEP saw ensemble + dynamic SVF LP)
   */
  addRichStrings(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.16,
      attack = 0.9,
      release = 1.4,
      cutoffBase = 480,
      cutoffPeak = 2400,
      q = 0.85,
      vibratoHz = 5.2,
      vibratoDepth = 0.0042,
      detuneSpread = 0.0052,
      voicesPerNote = 3,
      panCenter = 0,
      panSpread = 0.72,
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
        const detune = 1 + ((v - (voicesPerNote - 1) / 2) / Math.max(1, voicesPerNote)) * detuneSpread + (rng() - 0.5) * 0.0018;
        const hz = baseHz * detune;
        const vibRate = vibratoHz + (rng() - 0.5) * 0.55;
        const vibPhase = rng() * Math.PI * 2;
        let phase = rng();
        const svf = new SVFilter();

        for (let i = startIdx; i < endIdx; i++) {
          const relT = i / SAMPLE_RATE - startSec;
          const env = adsrEnv(relT, durSec, attack, 0.25, 0.92, release);
          if (env <= 0.0001) continue;
          const vibOnset = Math.min(1, relT / 0.75);
          const instHz = hz * (1 + Math.sin(2 * Math.PI * vibRate * relT + vibPhase) * vibratoDepth * vibOnset);
          const dt = instHz / SAMPLE_RATE;
          phase += dt;
          if (phase >= 1) phase -= 1;

          // Warm string waveform: saw + subtle sub-harmonic warmth + bow rosin air
          const saw = polySaw(phase, dt);
          const warm = Math.sin(2 * Math.PI * phase) * 0.28;
          const raw = saw * 0.78 + warm;
          const cutoff = cutoffBase + (cutoffPeak - cutoffBase) * (0.25 + 0.75 * env);
          const filtered = svf.process(raw, cutoff, q);
          const out = filtered * env * norm;
          this.L[i] += out * pL;
          this.R[i] += out * pR;
        }
      }
    }
  }

  /**
   * 2. Rhythmic Spiccato / Staccato Bowed String Ostinato
   */
  addSpiccatoNote(midi, startSec, durSec = 0.22, opts = {}) {
    const {
      gain = 0.14,
      pan = 0,
      cutoff = 2600,
      accent = 1.0,
      rng = createRng(303),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    let p1 = rng();
    let p2 = rng();
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.012) * Math.exp(-relT * (5.8 / Math.max(0.12, durSec)));
      const rosin = (rng() * 2 - 1) * Math.exp(-relT * 55) * 0.35;
      const dt1 = (hz * 0.997) / SAMPLE_RATE;
      const dt2 = (hz * 1.003) / SAMPLE_RATE;
      p1 += dt1;
      if (p1 >= 1) p1 -= 1;
      p2 += dt2;
      if (p2 >= 1) p2 -= 1;
      const raw = (polySaw(p1, dt1) + polySaw(p2, dt2)) * 0.5 + rosin;
      const fc = 420 + cutoff * (0.3 + 0.7 * env) * accent;
      const out = svf.process(raw, fc, 1.15) * env * gain * accent;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 3. Expressive Solo Cello / Violin Melody (with subtle portamento & rich vibrato)
   */
  addSoloString(midi, startSec, durSec, opts = {}) {
    const {
      gain = 0.19,
      pan = -0.15,
      attack = 0.18,
      release = 0.35,
      slideFromMidi = null,
      slideSec = 0.12,
      brightness = 2800,
      vibratoHz = 5.6,
      vibratoDepth = 0.0068,
      rng = createRng(404),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const targetHz = midiToHz(midi);
    const startHz = slideFromMidi !== null ? midiToHz(slideFromMidi) : targetHz;
    let phase = rng();
    const svfBody = new SVFilter();
    const svfAir = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, attack, 0.15, 0.88, release);
      if (env <= 0.0001) continue;
      const slideFrac = slideSec > 0 ? smoothstep(relT / slideSec) : 1;
      const curBase = startHz + (targetHz - startHz) * slideFrac;
      const vibAmt = smoothstep((relT - 0.15) / 0.45) * vibratoDepth;
      const instHz = curBase * (1 + Math.sin(2 * Math.PI * vibratoHz * relT) * vibAmt);
      const dt = instHz / SAMPLE_RATE;
      phase += dt;
      if (phase >= 1) phase -= 1;

      const saw = polySaw(phase, dt);
      const body = svfBody.process(saw + Math.sin(2 * Math.PI * phase) * 0.25, 380 + brightness * (0.35 + 0.65 * env), 1.35);
      // Resonant cello/violin wood body formant
      svfAir.process(saw, midi < 60 ? 520 : 1150, 2.2);
      const out = (body * 0.78 + svfAir.band * 0.34) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 4. Vocal Choir Formant Pad (3 parallel resonant bandpass formants: 'aah' | 'ooh' | 'mmh')
   */
  addChoirPad(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.16,
      vowel = 'aah',
      attack = 1.4,
      release = 1.8,
      panSpread = 0.85,
      rng = createRng(505),
    } = opts;

    const formants = {
      aah: [
        [730, 5.0, 1.0],
        [1090, 6.0, 0.7],
        [2440, 8.0, 0.32],
      ],
      ooh: [
        [320, 4.5, 1.0],
        [870, 5.5, 0.65],
        [2240, 7.0, 0.25],
      ],
      mmh: [
        [300, 4.0, 1.0],
        [1200, 5.0, 0.45],
        [2300, 6.5, 0.2],
      ],
    }[vowel] || [
      [730, 5.0, 1.0],
      [1090, 6.0, 0.7],
      [2440, 8.0, 0.32],
    ];

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const voicesPerNote = 2;
    const norm = gain / Math.sqrt(Math.max(1, notesMidi.length * voicesPerNote));

    for (let nIdx = 0; nIdx < notesMidi.length; nIdx++) {
      const baseHz = midiToHz(notesMidi[nIdx]);
      for (let v = 0; v < voicesPerNote; v++) {
        const frac = (nIdx * voicesPerNote + v) / Math.max(1, notesMidi.length * voicesPerNote - 1);
        const [pL, pR] = panGains((frac - 0.5) * 2 * panSpread);
        const hz = baseHz * (1 + (v === 0 ? -0.0028 : 0.0028) + (rng() - 0.5) * 0.0014);
        const vibRate = 4.9 + rng() * 0.7;
        const vibPhase = rng() * Math.PI * 2;
        let phase = rng();
        const f1 = new SVFilter();
        const f2 = new SVFilter();
        const f3 = new SVFilter();

        for (let i = startIdx; i < endIdx; i++) {
          const relT = i / SAMPLE_RATE - startSec;
          const env = adsrEnv(relT, durSec, attack, 0.3, 0.92, release);
          if (env <= 0.0001) continue;
          const instHz = hz * (1 + Math.sin(2 * Math.PI * vibRate * relT + vibPhase) * 0.0048);
          const dt = instHz / SAMPLE_RATE;
          phase += dt;
          if (phase >= 1) phase -= 1;

          // Breath + glottal saw source
          const breath = (rng() * 2 - 1) * 0.06;
          const src = polySaw(phase, dt) + breath;
          f1.process(src, formants[0][0], formants[0][1]);
          f2.process(src, formants[1][0], formants[1][1]);
          f3.process(src, formants[2][0], formants[2][1]);

          const choir = f1.band * formants[0][2] + f2.band * formants[1][2] + f3.band * formants[2][2];
          const out = choir * env * norm * 1.45;
          this.L[i] += out * pL;
          this.R[i] += out * pR;
        }
      }
    }
  }

  /**
   * 5. Heroic French Horn / Noble Trumpet Brass (saturated saw + opening resonant brass filter)
   */
  addBrassHorn(midi, startSec, durSec, opts = {}) {
    const {
      gain = 0.22,
      attack = 0.22,
      release = 0.48,
      pan = 0,
      bright = 1.0,
      doubleOctave = false,
      drive = 1.65,
      rng = createRng(606),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    let p1 = rng();
    let p2 = rng();
    let pSub = rng();
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, attack, 0.22, 0.86, release);
      if (env <= 0.0001) continue;
      // Slight lip-buzz pitch scoop on attack
      const scoop = relT < 0.06 ? 1 - 0.012 * (1 - relT / 0.06) : 1;
      const vib = 1 + Math.sin(2 * Math.PI * 4.8 * relT) * 0.0028 * Math.min(1, relT / 0.5);
      const dt1 = (hz * scoop * vib * 0.9985) / SAMPLE_RATE;
      const dt2 = (hz * scoop * vib * 1.0015) / SAMPLE_RATE;
      const dtSub = (hz * 0.5 * scoop) / SAMPLE_RATE;
      p1 += dt1;
      if (p1 >= 1) p1 -= 1;
      p2 += dt2;
      if (p2 >= 1) p2 -= 1;
      pSub += dtSub;
      if (pSub >= 1) pSub -= 1;

      const raw =
        (polySaw(p1, dt1) + polySaw(p2, dt2)) * 0.45 +
        (doubleOctave ? polySaw(pSub, dtSub) * 0.35 : 0) +
        (rng() * 2 - 1) * Math.exp(-relT * 28) * 0.14;
      const brassCut = (260 + 2600 * Math.pow(env, 0.72) * bright) * (midi > 64 ? 1.25 : 1.0);
      const filt = svf.process(raw, brassCut, 1.45);
      const sat = Math.tanh(filt * drive) * (1 / Math.tanh(drive));
      const out = sat * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 6. Cinematic Sub-Brass "BRAAAM" (huge low brass + sub-octave growl + metallic air)
   */
  addBraaam(midi, startSec, durSec, opts = {}) {
    const { gain = 0.34, grit = 2.6, cutoffPeak = 1800, rng = createRng(707) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hz = midiToHz(midi);
    let p1 = 0, p2 = 0.25, p3 = 0.6, pSub = 0;
    const svfL = new SVFilter();
    const svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, 0.08, 0.45, 0.78, Math.min(1.0, durSec * 0.42));
      if (env <= 0.0001) continue;
      // Dramatic slight downward weight bend
      const bend = 1 - 0.018 * smoothstep(relT / durSec);
      const dt1 = (hz * bend * 0.994) / SAMPLE_RATE;
      const dt2 = (hz * bend * 1.006) / SAMPLE_RATE;
      const dt3 = (hz * 1.5 * bend) / SAMPLE_RATE;
      const dtSub = (hz * 0.5 * bend) / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      p3 = (p3 + dt3) % 1;
      pSub = (pSub + dtSub) % 1;

      const sL = polySaw(p1, dt1) * 0.5 + polySaw(p3, dt3) * 0.25 + Math.sin(2 * Math.PI * pSub) * 0.55;
      const sR = polySaw(p2, dt2) * 0.5 + polySaw(p3, dt3) * 0.25 + Math.sin(2 * Math.PI * pSub) * 0.55;
      const air = (rng() * 2 - 1) * Math.exp(-relT * 6) * 0.12;
      const cut = 180 + cutoffPeak * Math.pow(env, 0.6) * (0.4 + 0.6 * Math.exp(-relT * 0.9));
      const outL = Math.tanh(svfL.process(sL + air, cut, 1.7) * grit) * env * gain;
      const outR = Math.tanh(svfR.process(sR + air, cut * 1.04, 1.7) * grit) * env * gain;
      this.L[i] += outL;
      this.R[i] += outR;
    }
  }

  /**
   * 7. Acoustic / Felt Cinema Piano (inharmonic partials + hammer thump + warm wood decay)
   */
  addPianoNote(midi, startSec, durSec = 2.6, opts = {}) {
    const { gain = 0.18, pan = 0, felt = false, velocity = 0.85, rng = createRng(808) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    // Real piano string inharmonicity coefficient
    const B = 0.00028 * Math.pow(hz / 261.6, 0.85);
    const numPartials = felt ? 5 : 8;
    const phases = new Float64Array(numPartials);
    const freqs = new Float64Array(numPartials);
    const amps = new Float64Array(numPartials);
    const decays = new Float64Array(numPartials);
    for (let k = 0; k < numPartials; k++) {
      const n = k + 1;
      freqs[k] = hz * n * Math.sqrt(1 + B * n * n);
      amps[k] = Math.pow(1 / n, felt ? 1.55 : 1.15) * (k === 0 ? 1.0 : 0.72 + velocity * 0.28);
      decays[k] = (felt ? 1.3 : 1.0) * (0.75 + k * 0.85) * (hz > 500 ? 1.35 : 0.9);
      phases[k] = rng() * 0.15;
    }
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const attack = Math.min(1, relT / (felt ? 0.014 : 0.0045));
      const release = relT > durSec - 0.18 ? smoothstep((durSec - relT) / 0.18) : 1;
      let sum = 0;
      for (let k = 0; k < numPartials; k++) {
        phases[k] += (2 * Math.PI * freqs[k]) / SAMPLE_RATE;
        sum += Math.sin(phases[k]) * amps[k] * Math.exp(-relT * decays[k]);
      }
      // Subtle wooden hammer thump transient
      const hammer = (rng() * 2 - 1) * Math.exp(-relT * (felt ? 95 : 140)) * (felt ? 0.12 : 0.22);
      const raw = (sum * 0.55 + hammer) * attack * release;
      const out = svf.process(raw, felt ? 1900 : 5200, 0.75) * gain * velocity;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 8. Karplus-Strong Physical Plucked String (Harpsichord, Guzheng, Harp, Pizzicato Bass)
   */
  addPluckedString(midi, startSec, durSec = 2.0, opts = {}) {
    const {
      gain = 0.18,
      pan = 0,
      damping = 0.994,
      brightness = 0.55,
      pluckStyle = 'harp', // 'harp' | 'harpsichord' | 'guzheng' | 'pizzicato'
      rng = createRng(909),
    } = opts;

    const hz = midiToHz(midi);
    const delayLen = Math.max(8, Math.round(SAMPLE_RATE / hz));
    const ring = new Float32Array(delayLen);

    // Initialize excitation burst tailored to instrument
    for (let j = 0; j < delayLen; j++) {
      const noise = rng() * 2 - 1;
      if (pluckStyle === 'harpsichord') {
        // Sharp plectrum saw+noise excitation
        ring[j] = noise * 0.55 + ((j / delayLen) * 2 - 1) * 0.65;
      } else if (pluckStyle === 'guzheng') {
        // Resonant pentatonic silk-string snap
        ring[j] = noise * 0.45 + Math.sin((2 * Math.PI * j) / delayLen) * 0.5 + Math.sin((6 * Math.PI * j) / delayLen) * 0.25;
      } else if (pluckStyle === 'pizzicato') {
        // Warm finger-plucked sine + soft noise
        ring[j] = Math.sin((2 * Math.PI * j) / delayLen) * 0.8 + noise * 0.25;
      } else {
        ring[j] = noise * 0.65 + Math.sin((2 * Math.PI * j) / delayLen) * 0.4;
      }
    }

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    let ptr = 0;
    let prev = 0;
    const blend = clamp(brightness, 0.08, 0.92);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const tailFade = relT > durSec - 0.12 ? smoothstep((durSec - relT) / 0.12) : 1;
      const cur = ring[ptr];
      const next = ring[(ptr + 1) % delayLen];
      // Low-pass averaging filter inside feedback loop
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
   * 9. Analog CS-80 / Juno Cosmic Synth Pad & Lead (dual detuned saw/pulse + LFO filter sweep)
   */
  addAnalogSynth(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.16,
      attack = 0.45,
      release = 0.9,
      cutoffStart = 420,
      cutoffEnd = 3400,
      q = 2.0,
      lfoHz = 0.35,
      lfoDepth = 0.3,
      pulseWidth = 0.36,
      panSpread = 0.78,
      rng = createRng(1111),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const norm = gain / Math.sqrt(Math.max(1, notesMidi.length));

    for (let nIdx = 0; nIdx < notesMidi.length; nIdx++) {
      const hz = midiToHz(notesMidi[nIdx]);
      const frac = notesMidi.length > 1 ? nIdx / (notesMidi.length - 1) : 0.5;
      const [pL, pR] = panGains((frac - 0.5) * 2 * panSpread);
      let p1 = rng();
      let p2 = rng();
      const svf = new SVFilter();

      for (let i = startIdx; i < endIdx; i++) {
        const relT = i / SAMPLE_RATE - startSec;
        const env = adsrEnv(relT, durSec, attack, 0.25, 0.85, release);
        if (env <= 0.0001) continue;
        const prog = relT / Math.max(0.01, durSec);
        const dt1 = (hz * 0.9965) / SAMPLE_RATE;
        const dt2 = (hz * 1.0035) / SAMPLE_RATE;
        p1 = (p1 + dt1) % 1;
        p2 = (p2 + dt2) % 1;

        const pw = clamp(pulseWidth + Math.sin(2 * Math.PI * 0.9 * relT) * 0.14, 0.15, 0.85);
        const osc = polySaw(p1, dt1) * 0.55 + polyPulse(p2, dt2, pw) * 0.45;
        const lfo = 1 + Math.sin(2 * Math.PI * lfoHz * relT) * lfoDepth;
        const cut = (cutoffStart + (cutoffEnd - cutoffStart) * (0.3 * prog + 0.7 * env)) * lfo;
        const out = svf.process(osc, cut, q) * env * norm;
        this.L[i] += out * pL;
        this.R[i] += out * pR;
      }
    }
  }

  /**
   * 10. Punchy Synthwave / Plucky Bass Arpeggio Note
   */
  addSynthArpNote(midi, startSec, durSec = 0.24, opts = {}) {
    const { gain = 0.16, pan = 0, cutoffPeak = 3200, q = 2.4, sub = true, rng = createRng(1212) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);
    let p1 = rng(), p2 = rng(), pSub = 0;
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const ampEnv = Math.min(1, relT / 0.006) * Math.exp(-relT * (4.6 / Math.max(0.12, durSec)));
      const filtEnv = Math.exp(-relT * 14);
      const dt1 = (hz * 0.997) / SAMPLE_RATE;
      const dt2 = (hz * 1.003) / SAMPLE_RATE;
      const dtSub = (hz * 0.5) / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      pSub = (pSub + dtSub) % 1;

      const osc = (polySaw(p1, dt1) + polyPulse(p2, dt2, 0.35)) * 0.5 + (sub ? Math.sin(2 * Math.PI * pSub) * 0.4 : 0);
      const cut = 220 + cutoffPeak * filtEnv;
      const out = svf.process(osc, cut, q) * ampEnv * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 11. Growling Modulated Reese Sub-Bass (Sony SSU / Venom / Dark Multiverse)
   */
  addReeseBass(midi, startSec, durSec, opts = {}) {
    const { gain = 0.24, detuneHz = 1.6, cutoffBase = 160, cutoffSweep = 950, drive = 2.2 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hz = midiToHz(midi);
    let p1 = 0, p2 = 0.33, pSub = 0;
    const svfL = new SVFilter();
    const svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, 0.25, 0.2, 0.92, Math.min(0.9, durSec * 0.3));
      if (env <= 0.0001) continue;
      const dt1 = (hz - detuneHz * 0.5) / SAMPLE_RATE;
      const dt2 = (hz + detuneHz * 0.5) / SAMPLE_RATE;
      const dtSub = hz / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p2 = (p2 + dt2) % 1;
      pSub = (pSub + dtSub) % 1;

      const rawL = polySaw(p1, dt1) * 0.5 + polySaw(p2, dt2) * 0.35 + Math.sin(2 * Math.PI * pSub) * 0.65;
      const rawR = polySaw(p2, dt2) * 0.5 + polySaw(p1, dt1) * 0.35 + Math.sin(2 * Math.PI * pSub) * 0.65;
      const lfo = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.42 * relT);
      const cut = cutoffBase + cutoffSweep * lfo * env;
      this.L[i] += Math.tanh(svfL.process(rawL, cut, 2.2) * drive) * env * gain;
      this.R[i] += Math.tanh(svfR.process(rawR, cut * 1.08, 2.2) * drive) * env * gain;
    }
  }

  /**
   * 12. Overdriven Metallic Synth-Guitar Power Riff (Iron Man / Deadpool)
   */
  addArcGuitar(rootMidi, startSec, durSec, opts = {}) {
    const { gain = 0.2, pan = 0, drive = 4.2, palmMute = false } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz1 = midiToHz(rootMidi);
    const hz5 = midiToHz(rootMidi + 7); // Power chord fifth
    const hz8 = midiToHz(rootMidi + 12);
    let p1 = 0, p5 = 0.2, p8 = 0.5;
    const cab = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = palmMute
        ? Math.min(1, relT / 0.005) * Math.exp(-relT * 11)
        : adsrEnv(relT, durSec, 0.008, 0.12, 0.82, Math.min(0.25, durSec * 0.35));
      if (env <= 0.0001) continue;
      const dt1 = hz1 / SAMPLE_RATE;
      const dt5 = hz5 / SAMPLE_RATE;
      const dt8 = hz8 / SAMPLE_RATE;
      p1 = (p1 + dt1) % 1;
      p5 = (p5 + dt5) % 1;
      p8 = (p8 + dt8) % 1;

      const raw = polySaw(p1, dt1) * 0.55 + polySaw(p5, dt5) * 0.35 + polySaw(p8, dt8) * 0.2;
      const distorted = Math.tanh(raw * drive);
      const cut = palmMute ? 850 + 1100 * Math.exp(-relT * 18) : 2900;
      const out = cab.process(distorted, cut, 1.35) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 13. Celesta / Crystalline Bell / Cosmic Chime (FM harmonic bell with stereo shimmer)
   */
  addCelestaBell(midi, startSec, durSec = 2.4, opts = {}) {
    const { gain = 0.13, pan = 0, shimmer = 1.0 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const hz = midiToHz(midi);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.004) * Math.exp(-relT * (2.6 / Math.max(0.6, durSec)));
      const modIdx = 2.2 * shimmer * Math.exp(-relT * 7.5);
      const mod = Math.sin(2 * Math.PI * hz * 3.0 * relT) * modIdx;
      const carrier =
        Math.sin(2 * Math.PI * hz * relT + mod) * 0.72 +
        Math.sin(2 * Math.PI * hz * 2.0 * relT) * 0.22 * Math.exp(-relT * 4.0) +
        Math.sin(2 * Math.PI * hz * 4.01 * relT) * 0.12 * Math.exp(-relT * 6.5);
      const out = carrier * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  /**
   * 14. Warm Deep Cinematic Pedal Sub-Drone
   */
  addSubDrone(midi, startSec, durSec, opts = {}) {
    const { gain = 0.18, pulseHz = 0.18, warmth = 0.35 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hz = midiToHz(midi);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = adsrEnv(relT, durSec, 1.5, 0.2, 0.95, 1.6);
      const breathe = 0.84 + 0.16 * Math.sin(2 * Math.PI * pulseHz * relT);
      const sub =
        Math.sin(2 * Math.PI * hz * relT) * 0.78 +
        Math.sin(2 * Math.PI * hz * 2 * relT) * warmth +
        Math.sin(2 * Math.PI * hz * 1.5 * relT) * (warmth * 0.35);
      const out = sub * env * breathe * gain;
      this.L[i] += out * 0.72;
      this.R[i] += out * 0.72;
    }
  }

  // ─── Multi-Genre Cinematic Percussion ──────────────────────────────────────

  addTaikoHit(startSec, opts = {}) {
    const { gain = 0.36, pitchHz = 92, decay = 4.2, pan = 0, rng = createRng(1313) } = opts;
    const dur = 1.6;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    let phase = 0;
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.004) * Math.exp(-relT * decay);
      const instHz = pitchHz * (0.48 + 1.05 * Math.exp(-relT * 24));
      phase += (2 * Math.PI * instHz) / SAMPLE_RATE;
      const drum = Math.tanh(Math.sin(phase) * 1.55) * 0.85;
      const rim = svf.process((rng() * 2 - 1) * Math.exp(-relT * 38), 1100, 1.4) * 0.55;
      const out = (drum + rim) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addTalkingDrum(startSec, opts = {}) {
    const { gain = 0.28, startHz = 165, endHz = 275, decay = 7.5, pan = 0, slap = 0.4, rng = createRng(1414) } = opts;
    const dur = 0.55;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    let phase = 0;
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.003) * Math.exp(-relT * decay);
      // Expressive pitch bend characteristic of talking drum
      const bend = smoothstep(relT / 0.14);
      const hz = startHz + (endHz - startHz) * bend;
      phase += (2 * Math.PI * hz) / SAMPLE_RATE;
      const body = Math.sin(phase) * 0.78 + Math.sin(phase * 1.98) * 0.22 * Math.exp(-relT * 12);
      const slapNoise = svf.process((rng() * 2 - 1) * Math.exp(-relT * 65), 2400, 2.0) * slap;
      const out = (body + slapNoise) * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addSnareHit(startSec, opts = {}) {
    const { gain = 0.22, pan = 0, tight = 1.0, rim = false, rng = createRng(1515) } = opts;
    const dur = 0.36;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const svf = new SVFilter();
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const shellHz = (rim ? 310 : 195) * (0.78 + 0.35 * Math.exp(-relT * 40));
      phase += (2 * Math.PI * shellHz) / SAMPLE_RATE;
      const shell = Math.sin(phase) * Math.exp(-relT * (22 * tight)) * (rim ? 0.8 : 0.55);
      svf.process(rng() * 2 - 1, rim ? 3400 : 2200, 1.0);
      const wires = svf.high * Math.exp(-relT * (14 * tight)) * (rim ? 0.45 : 0.82);
      const out = (shell + wires) * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addHiHat(startSec, opts = {}) {
    const { gain = 0.08, open = false, pan = 0.25, rng = createRng(1616) } = opts;
    const dur = open ? 0.32 : 0.085;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.exp(-relT * (open ? 12 : 48));
      svf.process(rng() * 2 - 1, 7400, 1.2);
      const out = svf.high * env * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  add808Slide(startMidi, endMidi, startSec, durSec, opts = {}) {
    const { gain = 0.34, drive = 1.85 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const hzA = midiToHz(startMidi);
    const hzB = midiToHz(endMidi);
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const env = Math.min(1, relT / 0.005) * Math.exp(-relT * (2.6 / Math.max(0.25, durSec)));
      const kickPitch = 1 + 1.4 * Math.exp(-relT * 42);
      const glide = hzA + (hzB - hzA) * smoothstep(relT / Math.max(0.12, durSec * 0.7));
      phase += (2 * Math.PI * glide * kickPitch) / SAMPLE_RATE;
      const out = Math.tanh(Math.sin(phase) * drive) * env * gain;
      this.L[i] += out * 0.72;
      this.R[i] += out * 0.72;
    }
  }

  addAnvilStrike(startSec, opts = {}) {
    const { gain = 0.22, pitch = 1.0, pan = 0, rng = createRng(1717) } = opts;
    const dur = 1.1;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + dur) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const ratios = [1.0, 1.47, 2.09, 2.86, 3.91, 5.14];
    const base = 780 * pitch;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      let metal = 0;
      for (let r = 0; r < ratios.length; r++) {
        metal += Math.sin(2 * Math.PI * base * ratios[r] * relT) * Math.exp(-relT * (4.2 + r * 3.1)) * (1 / (r + 1));
      }
      const clink = (rng() * 2 - 1) * Math.exp(-relT * 120) * 0.45;
      const out = (metal * 0.8 + clink) * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addBronzeGong(startSec, opts = {}) {
    const { gain = 0.26, baseHz = 110, durSec = 4.2, pan = 0, rng = createRng(1818) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const [pL, pR] = panGains(pan);
    const partials = [1.0, 1.52, 2.13, 2.89, 3.68, 4.71, 6.24];
    const svf = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const bloom = Math.min(1, relT / 0.04) * (0.65 + 0.35 * Math.sin(Math.PI * Math.min(1, relT / 0.85)));
      const decay = Math.exp(-relT * (1.2 / Math.max(1, durSec * 0.45)));
      let sum = 0;
      for (let k = 0; k < partials.length; k++) {
        sum += Math.sin(2 * Math.PI * baseHz * partials[k] * relT) * (1 / Math.pow(k + 1, 0.85)) * Math.exp(-relT * (0.35 + k * 0.22));
      }
      const shimmer = svf.process(rng() * 2 - 1, 900 + 2600 * bloom, 1.5) * 0.14 * decay;
      const out = (sum * 0.65 + shimmer) * bloom * decay * gain;
      this.L[i] += out * pL;
      this.R[i] += out * pR;
    }
  }

  addReverseRiser(startSec, durSec, opts = {}) {
    const { gain = 0.2, startHz = 320, endHz = 4800, rng = createRng(1919) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const svfL = new SVFilter();
    const svfR = new SVFilter();
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const p = clamp(relT / Math.max(0.05, durSec), 0, 1);
      const env = Math.pow(p, 2.3) * (p > 0.96 ? (1 - p) / 0.04 : 1);
      const cut = startHz + (endHz - startHz) * (p * p);
      phase += (2 * Math.PI * (140 + 420 * p * p)) / SAMPLE_RATE;
      const tone = Math.sin(phase) * 0.28;
      svfL.process((rng() * 2 - 1) + tone, cut, 2.2);
      svfR.process((rng() * 2 - 1) + tone, cut * 1.06, 2.2);
      this.L[i] += svfL.band * env * gain;
      this.R[i] += svfR.band * env * gain;
    }
  }

  addThunderCrack(startSec, opts = {}) {
    const { gain = 0.34, durSec = 2.8, rng = createRng(2020) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const svfL = new SVFilter();
    const svfR = new SVFilter();

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const crack = Math.exp(-relT * 26);
      const rumble = Math.min(1, relT / 0.06) * Math.exp(-relT * 1.45) * (0.75 + 0.25 * Math.sin(relT * 17));
      const cut = 140 + 3800 * crack + 340 * rumble;
      const nL = rng() * 2 - 1;
      const nR = rng() * 2 - 1;
      this.L[i] += svfL.process(nL, cut, 1.1) * (crack * 0.75 + rumble) * gain;
      this.R[i] += svfR.process(nR, cut * 0.96, 1.1) * (crack * 0.75 + rumble) * gain;
    }
  }

  // ─── Studio Mastering FX ───────────────────────────────────────────────────

  applyPingPongDelay(delaySec = 0.375, feedback = 0.32, wet = 0.22) {
    const dL = Math.max(1, Math.floor(delaySec * SAMPLE_RATE));
    const dR = Math.max(1, Math.floor(delaySec * 1.5 * SAMPLE_RATE));
    const bufL = new Float32Array(dL);
    const bufR = new Float32Array(dR);
    let pL = 0, pR = 0;
    let lpL = 0, lpR = 0;

    for (let i = 0; i < this.frames; i++) {
      const inL = this.L[i];
      const inR = this.R[i];
      const tapL = bufL[pL];
      const tapR = bufR[pR];
      // Warm analog tape damping in feedback path
      lpL = lpL * 0.58 + tapL * 0.42;
      lpR = lpR * 0.58 + tapR * 0.42;
      bufL[pL] = inL + lpR * feedback;
      bufR[pR] = inR + lpL * feedback;
      this.L[i] = inL + lpL * wet;
      this.R[i] = inR + lpR * wet;
      pL = (pL + 1) % dL;
      pR = (pR + 1) % dR;
    }
  }

  applyStudioReverb(wet = 0.3, decay = 0.72, preDelaySec = 0.028) {
    // 6 prime-length stereo comb filters + 2 series allpass diffusers with HF damping
    const combL = [1553, 1747, 1933, 2111, 2297, 2503];
    const combR = [1597, 1789, 1979, 2153, 2341, 2549];
    const preLen = Math.max(1, Math.floor(preDelaySec * SAMPLE_RATE));
    const preL = new Float32Array(preLen);
    const preR = new Float32Array(preLen);
    let preIdx = 0;

    const bufsL = combL.map((n) => new Float32Array(n));
    const bufsR = combR.map((n) => new Float32Array(n));
    const idxL = new Int32Array(combL.length);
    const idxR = new Int32Array(combR.length);
    const dampL = new Float32Array(combL.length);
    const dampR = new Float32Array(combR.length);

    const apLen1 = 347, apLen2 = 113;
    const apL1 = new Float32Array(apLen1), apR1 = new Float32Array(apLen1);
    const apL2 = new Float32Array(apLen2), apR2 = new Float32Array(apLen2);
    let ai1 = 0, ai2 = 0;

    const dry = 1 - wet * 0.35;
    for (let i = 0; i < this.frames; i++) {
      const inL = this.L[i];
      const inR = this.R[i];
      const dInL = preL[preIdx];
      const dInR = preR[preIdx];
      preL[preIdx] = inL;
      preR[preIdx] = inR;
      preIdx = (preIdx + 1) % preLen;

      let sL = 0, sR = 0;
      for (let c = 0; c < combL.length; c++) {
        const iL = idxL[c];
        const iR = idxR[c];
        const oL = bufsL[c][iL];
        const oR = bufsR[c][iR];
        dampL[c] = oL * 0.72 + dampL[c] * 0.28;
        dampR[c] = oR * 0.72 + dampR[c] * 0.28;
        bufsL[c][iL] = dInL + dampL[c] * decay;
        bufsR[c][iR] = dInR + dampR[c] * decay;
        idxL[c] = (iL + 1) % combL[c];
        idxR[c] = (iR + 1) % combR[c];
        sL += oL;
        sR += oR;
      }
      sL /= combL.length;
      sR /= combR.length;

      // Allpass diffusion stage 1
      const a1L = apL1[ai1];
      const a1R = apR1[ai1];
      apL1[ai1] = sL + a1L * 0.5;
      apR1[ai1] = sR + a1R * 0.5;
      sL = a1L - sL * 0.5;
      sR = a1R - sR * 0.5;
      ai1 = (ai1 + 1) % apLen1;

      // Allpass diffusion stage 2
      const a2L = apL2[ai2];
      const a2R = apR2[ai2];
      apL2[ai2] = sL + a2L * 0.5;
      apR2[ai2] = sR + a2R * 0.5;
      sL = a2L - sL * 0.5;
      sR = a2R - sR * 0.5;
      ai2 = (ai2 + 1) % apLen2;

      // Subtle cross-feed for lush cinema stereo hall image
      this.L[i] = inL * dry + (sL * 0.8 + sR * 0.2) * wet;
      this.R[i] = inR * dry + (sR * 0.8 + sL * 0.2) * wet;
    }
  }

  /**
   * Equal-power wrap-around loop stitching so soundscapes loop forever with zero seam/click.
   */
  applySeamlessLoop(overlapSec = 2.2) {
    const overlap = Math.min(Math.floor(overlapSec * SAMPLE_RATE), Math.floor(this.frames / 4));
    for (let i = 0; i < overlap; i++) {
      const frac = i / overlap;
      const fadeIn = Math.sin(frac * Math.PI * 0.5);
      const fadeOut = Math.cos(frac * Math.PI * 0.5);
      const tailIdx = this.frames - overlap + i;
      const mixedL = this.L[i] * fadeIn + this.L[tailIdx] * fadeOut;
      const mixedR = this.R[i] * fadeIn + this.R[tailIdx] * fadeOut;
      this.L[i] = mixedL;
      this.R[i] = mixedR;
      this.L[tailIdx] = mixedL * fadeOut + this.L[tailIdx] * (1 - fadeOut) * 0.15;
      this.R[tailIdx] = mixedR * fadeOut + this.R[tailIdx] * (1 - fadeOut) * 0.15;
    }
    // Trim the wrapped tail so the final loop length is exact and clicks are impossible
    const newFrames = this.frames - overlap;
    this.L = this.L.subarray(0, newFrames);
    this.R = this.R.subarray(0, newFrames);
    this.frames = newFrames;
    this.seconds = newFrames / SAMPLE_RATE;
  }

  applyPreviewEdges(fadeInSec = 0.04, fadeOutSec = 0.65) {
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
   * Studio Mastering Bus: DC/Sub-30Hz HPF + M/S stereo width + warm bus saturation + peak/RMS norm
   */
  masterAndNormalize(targetPeak = 0.89, stereoWidth = 1.14) {
    // 1. Clean 28Hz DC-blocking HPF
    const rc = 1 / (2 * Math.PI * 28);
    const alpha = rc / (rc + 1 / SAMPLE_RATE);
    let prevInL = 0, prevOutL = 0;
    let prevInR = 0, prevOutR = 0;

    let sumSq = 0;
    for (let i = 0; i < this.frames; i++) {
      const oL = alpha * (prevOutL + this.L[i] - prevInL);
      const oR = alpha * (prevOutR + this.R[i] - prevInR);
      prevInL = this.L[i];
      prevOutL = oL;
      prevInR = this.R[i];
      prevOutR = oR;

      // Subtle Mid/Side cinema widening
      const mid = (oL + oR) * 0.5;
      const side = (oL - oR) * 0.5 * stereoWidth;
      const wL = mid + side;
      const wR = mid - side;
      this.L[i] = wL;
      this.R[i] = wR;
      sumSq += wL * wL + wR * wR;
    }

    // 2. Drive gently into soft-knee tape saturator targeting rich cinema RMS (-13.5 dBFS)
    const rms = Math.sqrt(sumSq / Math.max(1, this.frames * 2));
    const preGain = rms > 0.0001 ? clamp(0.24 / rms, 0.4, 3.8) : 1.0;

    let peak = 0.0001;
    for (let i = 0; i < this.frames; i++) {
      const sL = Math.tanh(this.L[i] * preGain * 1.15);
      const sR = Math.tanh(this.R[i] * preGain * 1.15);
      this.L[i] = sL;
      this.R[i] = sR;
      const aL = Math.abs(sL);
      const aR = Math.abs(sR);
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
    '-metadata', 'comment=MARVELVERSE Studio Score Engine v2 - 100% Original Composition',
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
// PART 1 — SIX 32-SECOND SEAMLESS UNIVERSE BACKGROUND SOUNDSCAPES (v2)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * 1. MCU — Heroic Horizon (32s loop, D Minor -> Bb -> F -> C -> Gm -> Dm -> A7 -> Dm)
 * Rich cinematic orchestration: driving spiccato cello ostinato, sweeping violins,
 * noble French horn counter-melody, warm vocal choir bloom, deep timpani swells.
 */
function buildMcuHeroicHorizon() {
  const rng = createRng(9101);
  // Render 34.2s and wrap 2.2s for exact 32.0s seamless loop
  const mix = new StereoMix(34.2);

  // 8 chords x 4.0s = 32.0s (+2.2s wrap echo of chord 0)
  const chords = [
    { start: 0, dur: 4.4, bass: 38, strings: [50, 57, 62, 65], choir: [62, 69, 74], ostinato: [50, 57, 62, 57] }, // Dm
    { start: 4, dur: 4.4, bass: 34, strings: [46, 53, 58, 62], choir: [58, 65, 70], ostinato: [46, 53, 58, 53] }, // Bb
    { start: 8, dur: 4.4, bass: 41, strings: [53, 57, 60, 65], choir: [60, 65, 69], ostinato: [53, 57, 60, 57] }, // F
    { start: 12, dur: 4.4, bass: 36, strings: [48, 55, 60, 64], choir: [60, 64, 67], ostinato: [48, 55, 60, 55] }, // C
    { start: 16, dur: 4.4, bass: 43, strings: [55, 58, 62, 67], choir: [62, 67, 70], ostinato: [55, 58, 62, 58] }, // Gm
    { start: 20, dur: 4.4, bass: 38, strings: [50, 57, 62, 65], choir: [65, 69, 74], ostinato: [50, 57, 62, 57] }, // Dm
    { start: 24, dur: 4.4, bass: 34, strings: [46, 53, 58, 65], choir: [58, 65, 72], ostinato: [46, 53, 58, 62] }, // Bbmaj9
    { start: 28, dur: 4.4, bass: 33, strings: [45, 52, 57, 61], choir: [61, 64, 69], ostinato: [45, 52, 57, 64] }, // A7
    { start: 32, dur: 2.2, bass: 38, strings: [50, 57, 62, 65], choir: [62, 69, 74], ostinato: [50, 57, 62, 57] }, // wrap
  ];

  mix.addSubDrone(38, 0, 34.2, { gain: 0.14, pulseHz: 0.125, warmth: 0.3 });

  for (const ch of chords) {
    mix.addRichStrings(ch.strings, ch.start, ch.dur, {
      gain: 0.17,
      attack: 0.9,
      release: 1.3,
      cutoffBase: 520,
      cutoffPeak: 2500,
      rng,
    });
    mix.addChoirPad(ch.choir, ch.start + 0.3, ch.dur - 0.1, {
      gain: 0.11,
      vowel: ch.start >= 16 ? 'aah' : 'ooh',
      attack: 1.1,
      release: 1.4,
      rng,
    });
    mix.addBrassHorn(ch.bass + 12, ch.start + 0.1, ch.dur - 0.3, {
      gain: 0.13,
      attack: 0.55,
      release: 0.9,
      pan: -0.25,
      bright: 0.82,
      rng,
    });

    // Subtle heroic 8th-note spiccato string engine (0.5s pulse)
    const steps = Math.floor(Math.min(4.0, 34.0 - ch.start) / 0.5);
    for (let s = 0; s < steps; s++) {
      const t = ch.start + s * 0.5;
      const note = ch.ostinato[s % ch.ostinato.length];
      mix.addSpiccatoNote(note, t, 0.24, {
        gain: 0.075,
        pan: s % 2 === 0 ? -0.35 : 0.35,
        cutoff: 1900,
        accent: s % 4 === 0 ? 1.25 : 0.82,
        rng,
      });
    }

    if (ch.start < 32) {
      mix.addTaikoHit(ch.start, { gain: 0.2, pitchHz: 78, decay: 3.2, pan: -0.15, rng });
      if (ch.start === 12 || ch.start === 28) {
        mix.addTaikoHit(ch.start + 3.0, { gain: 0.15, pitchHz: 88, decay: 4.5, pan: 0.2, rng });
        mix.addTaikoHit(ch.start + 3.5, { gain: 0.18, pitchHz: 82, decay: 4.0, pan: -0.2, rng });
      }
    }
  }

  // Original soaring noble French horn theme (two lyrical phrases across 32s)
  const hornTheme = [
    [62, 1.0, 2.2], [65, 3.2, 0.9], [69, 4.1, 2.6], [67, 6.8, 1.1],
    [65, 8.1, 2.4], [64, 10.6, 1.2], [62, 12.0, 3.2],
    [67, 16.5, 2.2], [70, 18.8, 1.1], [69, 20.1, 2.8], [65, 23.0, 1.0],
    [67, 24.2, 2.2], [65, 26.5, 1.4], [64, 28.2, 3.1],
  ];
  for (const [m, t, d] of hornTheme) {
    mix.addBrassHorn(m, t, d, { gain: 0.16, attack: 0.28, release: 0.55, pan: 0.12, bright: 0.96, rng });
  }

  // High violin counter-soar in second half
  const violinSoar = [
    [74, 16.0, 3.8], [77, 20.0, 3.8], [79, 24.0, 3.8], [76, 28.0, 3.8],
  ];
  for (const [m, t, d] of violinSoar) {
    mix.addSoloString(m, t, d, { gain: 0.11, pan: -0.22, attack: 0.5, release: 0.8, brightness: 2600, rng });
  }

  mix.applyPingPongDelay(0.5, 0.24, 0.16);
  mix.applyStudioReverb(0.34, 0.76, 0.032);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.88, 1.16);
  return mix;
}

/**
 * 2. X-Men — Amber Sanctuary (32s loop, C Minor)
 * Expressive solo cello melody, intimate felt cinema piano chords, warm amber strings,
 * melancholic French horn swells, subtle atmospheric nocturnal depth.
 */
function buildXmenAmberSanctuary() {
  const rng = createRng(9202);
  const mix = new StereoMix(34.2);

  const prog = [
    { start: 0, bass: 36, pad: [48, 55, 60, 63], piano: [60, 63, 67, 72] }, // Cm
    { start: 4, bass: 32, pad: [44, 51, 56, 63], piano: [56, 60, 63, 70] }, // Abmaj7
    { start: 8, bass: 39, pad: [51, 55, 58, 63], piano: [58, 63, 67, 70] }, // Eb
    { start: 12, bass: 34, pad: [46, 53, 58, 62], piano: [58, 62, 65, 70] }, // Bb
    { start: 16, bass: 41, pad: [48, 53, 56, 60], piano: [56, 60, 65, 68] }, // Fm
    { start: 20, bass: 36, pad: [48, 55, 60, 62], piano: [60, 62, 67, 72] }, // Cmadd9
    { start: 24, bass: 32, pad: [44, 51, 56, 60], piano: [56, 63, 67, 72] }, // Abmaj7
    { start: 28, bass: 31, pad: [43, 50, 55, 59], piano: [55, 59, 62, 67] }, // G
    { start: 32, bass: 36, pad: [48, 55, 60, 63], piano: [60, 63, 67, 72] }, // wrap
  ];

  mix.addSubDrone(36, 0, 34.2, { gain: 0.15, pulseHz: 0.1, warmth: 0.28 });

  for (const ch of prog) {
    const dur = ch.start === 32 ? 2.2 : 4.5;
    mix.addRichStrings(ch.pad, ch.start, dur, {
      gain: 0.17,
      attack: 1.1,
      release: 1.5,
      cutoffBase: 400,
      cutoffPeak: 1950,
      rng,
    });
    mix.addAnalogSynth([ch.bass + 12, ch.bass + 19], ch.start, dur, {
      gain: 0.08,
      attack: 1.0,
      release: 1.2,
      cutoffStart: 260,
      cutoffEnd: 1100,
      q: 1.5,
      rng,
    });
    // Felt cinema piano broken chord pattern
    const beats = ch.start === 32 ? 3 : 6;
    for (let b = 0; b < beats; b++) {
      const note = ch.piano[b % ch.piano.length];
      mix.addPianoNote(note, ch.start + b * 0.667, 2.8, {
        gain: 0.125,
        felt: true,
        pan: -0.25 + (b % 4) * 0.18,
        velocity: b === 0 ? 0.88 : 0.65,
        rng,
      });
    }
    if (ch.start < 32) {
      mix.addBrassHorn(ch.bass + 12, ch.start + 0.4, 3.4, {
        gain: 0.12,
        attack: 0.7,
        release: 1.0,
        pan: 0.25,
        bright: 0.72,
        rng,
      });
    }
  }

  // Expressive poignant solo cello melody
  const celloLine = [
    [55, 1.2, 2.4, null], [56, 3.6, 1.2, 55], [60, 4.8, 3.0, 56],
    [58, 8.2, 2.4, 60], [55, 10.7, 1.4, 58], [53, 12.2, 3.2, 55],
    [56, 16.2, 2.6, 53], [60, 18.9, 1.2, 56], [62, 20.2, 2.8, 60],
    [63, 23.1, 1.4, 62], [60, 24.6, 2.6, 63], [59, 27.6, 3.8, 60],
  ];
  for (const [m, t, d, from] of celloLine) {
    mix.addSoloString(m, t, d, {
      gain: 0.2,
      pan: -0.18,
      attack: 0.25,
      release: 0.5,
      slideFromMidi: from,
      brightness: 2100,
      rng,
    });
  }

  // Subtle choir sigh at peak (bars 5-7)
  mix.addChoirPad([60, 63, 68], 16.5, 7.5, { gain: 0.11, vowel: 'mmh', attack: 1.6, release: 2.0, rng });
  mix.addChoirPad([59, 62, 67], 24.5, 7.0, { gain: 0.1, vowel: 'ooh', attack: 1.5, release: 2.0, rng });

  mix.applyPingPongDelay(0.667, 0.26, 0.18);
  mix.applyStudioReverb(0.38, 0.78, 0.036);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.87, 1.15);
  return mix;
}

/**
 * 3. Spider-Man — Metropolis Web (32s loop, F Major / D Minor)
 * Sparkling bright acoustic piano arpeggios, uplifting urban skyline strings,
 * soaring emotional violin lead, hopeful rising French horns & gentle kinetic pulse.
 */
function buildSpidermanMetropolisWeb() {
  const rng = createRng(9303);
  const mix = new StereoMix(34.2);

  const prog = [
    { start: 0, bass: 41, strings: [53, 57, 60, 65], arp: [65, 69, 72, 77, 72, 69, 74, 72] }, // Fmaj
    { start: 4, bass: 38, strings: [50, 57, 62, 65], arp: [62, 65, 69, 74, 69, 65, 72, 69] }, // Dm
    { start: 8, bass: 34, strings: [46, 53, 58, 62], arp: [58, 62, 65, 70, 65, 62, 69, 65] }, // Bb
    { start: 12, bass: 36, strings: [48, 55, 60, 64], arp: [60, 64, 67, 72, 67, 64, 70, 67] }, // C
    { start: 16, bass: 38, strings: [50, 57, 62, 69], arp: [62, 69, 74, 77, 74, 69, 72, 69] }, // Dm9
    { start: 20, bass: 34, strings: [46, 53, 58, 65], arp: [58, 65, 70, 74, 70, 65, 72, 69] }, // Bbmaj9
    { start: 24, bass: 41, strings: [53, 60, 65, 69], arp: [65, 69, 72, 77, 81, 77, 72, 69] }, // F
    { start: 28, bass: 36, strings: [48, 55, 60, 67], arp: [60, 67, 72, 76, 72, 67, 64, 60] }, // Csus/C
    { start: 32, bass: 41, strings: [53, 57, 60, 65], arp: [65, 69, 72, 77] }, // wrap
  ];

  mix.addSubDrone(41, 0, 34.2, { gain: 0.11, pulseHz: 0.25, warmth: 0.25 });

  for (const ch of prog) {
    const dur = ch.start === 32 ? 2.2 : 4.4;
    mix.addRichStrings(ch.strings, ch.start, dur, {
      gain: 0.16,
      attack: 0.75,
      release: 1.25,
      cutoffBase: 620,
      cutoffPeak: 2900,
      rng,
    });

    // Crisp shimmering skyline acoustic piano arpeggios
    for (let s = 0; s < ch.arp.length; s++) {
      const t = ch.start + s * 0.5;
      if (t >= 34.0) break;
      mix.addPianoNote(ch.arp[s], t, 1.9, {
        gain: 0.14,
        felt: false,
        pan: -0.38 + (s / 7) * 0.76,
        velocity: s % 4 === 0 ? 0.88 : 0.68,
        rng,
      });
    }

    // Light agile skyline pulse (soft pizzicato + delicate hi-hat tick)
    const pulses = ch.start === 32 ? 4 : 8;
    for (let p = 0; p < pulses; p++) {
      const t = ch.start + p * 0.5;
      mix.addPluckedString(ch.bass + 12, t, 0.55, {
        gain: 0.1,
        pan: -0.2,
        pluckStyle: 'pizzicato',
        damping: 0.985,
        rng,
      });
      if (p % 2 === 1 && ch.start >= 8 && ch.start < 32) {
        mix.addHiHat(t, { gain: 0.035, open: false, pan: 0.35, rng });
      }
    }
  }

  // Soaring emotional Spider-Man skyline violin + horn duet
  const violinLead = [
    [72, 1.0, 2.0, null], [74, 3.0, 1.0, 72], [77, 4.0, 2.6, 74], [76, 6.7, 1.2, 77],
    [74, 8.0, 2.4, 76], [72, 10.5, 1.3, 74], [72, 12.0, 3.2, 70],
    [77, 16.0, 2.4, 74], [81, 18.5, 1.4, 77], [79, 20.0, 2.6, 81], [77, 22.8, 1.2, 79],
    [77, 24.1, 2.8, 76], [76, 27.2, 1.4, 77], [72, 28.8, 3.0, 74],
  ];
  for (const [m, t, d, from] of violinLead) {
    mix.addSoloString(m, t, d, {
      gain: 0.15,
      pan: 0.16,
      attack: 0.2,
      release: 0.45,
      slideFromMidi: from,
      brightness: 3200,
      rng,
    });
  }
  mix.addBrassHorn(65, 16.2, 3.5, { gain: 0.13, attack: 0.5, pan: -0.28, bright: 0.9, rng });
  mix.addBrassHorn(62, 20.2, 3.5, { gain: 0.13, attack: 0.5, pan: -0.28, bright: 0.9, rng });
  mix.addBrassHorn(65, 24.2, 3.6, { gain: 0.15, attack: 0.45, pan: -0.22, bright: 1.0, rng });
  mix.addBrassHorn(67, 28.2, 3.4, { gain: 0.14, attack: 0.45, pan: -0.22, bright: 0.95, rng });

  mix.applyPingPongDelay(0.375, 0.25, 0.17);
  mix.applyStudioReverb(0.34, 0.74, 0.028);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.88, 1.15);
  return mix;
}

/**
 * 4. Fantastic Four — Cosmic Frontier (32s loop, Eb Lydian — Eb -> F/Eb -> Gm7 -> Bbmaj7)
 * Wondrous retro-futuristic 1960s optimism: warm analog CS-80/Juno pads, sparkling celesta
 * & harp constellations, airy wonder choir, exploratory ascending brass.
 */
function buildFantasticFourFrontier() {
  const rng = createRng(9404);
  const mix = new StereoMix(34.2);

  const prog = [
    { start: 0, bass: 39, synth: [51, 55, 58, 63], celesta: [75, 79, 82, 87, 81, 79] }, // Eb maj7 (Lydian A=81!)
    { start: 4, bass: 39, synth: [51, 57, 60, 65], celesta: [77, 81, 84, 89, 84, 81] }, // F/Eb (pure Lydian wonder!)
    { start: 8, bass: 43, synth: [55, 58, 62, 65], celesta: [74, 79, 82, 86, 82, 79] }, // Gm7
    { start: 12, bass: 34, synth: [46, 53, 58, 62], celesta: [74, 77, 82, 86, 81, 77] }, // Bbmaj7
    { start: 16, bass: 36, synth: [48, 55, 58, 63], celesta: [75, 79, 84, 87, 84, 79] }, // Cm9
    { start: 20, bass: 41, synth: [53, 57, 60, 67], celesta: [77, 81, 84, 89, 86, 81] }, // F9
    { start: 24, bass: 39, synth: [51, 55, 58, 65], celesta: [75, 79, 82, 86, 89, 87] }, // Ebmaj9
    { start: 28, bass: 34, synth: [46, 53, 58, 63], celesta: [74, 79, 82, 87, 82, 79] }, // Bbsus4
    { start: 32, bass: 39, synth: [51, 55, 58, 63], celesta: [75, 79, 82] }, // wrap
  ];

  mix.addSubDrone(39, 0, 34.2, { gain: 0.12, pulseHz: 0.16, warmth: 0.32 });

  for (const ch of prog) {
    const dur = ch.start === 32 ? 2.2 : 4.5;
    // Lush retro-futuristic analog CS-80 pad
    mix.addAnalogSynth(ch.synth, ch.start, dur, {
      gain: 0.17,
      attack: 0.85,
      release: 1.3,
      cutoffStart: 580,
      cutoffEnd: 3200,
      q: 1.8,
      lfoHz: 0.4,
      lfoDepth: 0.25,
      rng,
    });
    mix.addRichStrings(ch.synth.map((n) => n + 12), ch.start + 0.3, dur - 0.1, {
      gain: 0.11,
      attack: 1.0,
      release: 1.4,
      cutoffBase: 700,
      cutoffPeak: 3100,
      rng,
    });
    // Ethereal starlight choir
    mix.addChoirPad([ch.synth[1] + 12, ch.synth[2] + 12, ch.synth[3] + 12], ch.start + 0.2, dur, {
      gain: 0.11,
      vowel: 'ooh',
      attack: 1.2,
      release: 1.6,
      rng,
    });
    // Sparkling celesta + cosmic harp arpeggio
    for (let k = 0; k < ch.celesta.length; k++) {
      const t = ch.start + k * 0.65;
      if (t >= 34.0) break;
      mix.addCelestaBell(ch.celesta[k], t, 2.6, {
        gain: 0.085,
        pan: -0.55 + (k / 5) * 1.1,
        shimmer: 1.15,
      });
      mix.addPluckedString(ch.celesta[k] - 12, t + 0.12, 1.8, {
        gain: 0.075,
        pan: 0.45 - (k / 5) * 0.9,
        pluckStyle: 'harp',
        damping: 0.994,
        rng,
      });
    }
  }

  // Exploratory retro-space-age horn fanfare melody (Lydian #4 leap Eb -> A -> Bb!)
  const spaceHorns = [
    [63, 0.8, 2.2], [69, 3.2, 1.2], [70, 4.4, 3.0],
    [67, 8.2, 2.2], [70, 10.6, 1.4], [74, 12.2, 3.1],
    [72, 16.4, 2.2], [75, 18.8, 1.2], [77, 20.2, 3.0],
    [75, 24.2, 2.4], [74, 26.8, 1.4], [70, 28.4, 3.0],
  ];
  for (const [m, t, d] of spaceHorns) {
    mix.addBrassHorn(m, t, d, { gain: 0.145, attack: 0.32, release: 0.6, pan: 0.1, bright: 1.05, rng });
  }

  mix.applyPingPongDelay(0.5, 0.34, 0.24);
  mix.applyStudioReverb(0.4, 0.8, 0.035);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.88, 1.2);
  return mix;
}

/**
 * 5. Sony SSU — Obsidian Pulse (32s loop, G Phrygian / G Minor)
 * Dark brooding nocturnal anti-hero score: growling modulated Reese sub-bass,
 * menacing low brass BRAAAM swells, industrial metallic echoes, tense low tremolo strings.
 */
function buildSonySsuObsidianPulse() {
  const rng = createRng(9505);
  const mix = new StereoMix(34.2);

  const sections = [
    { start: 0, bass: 31, chord: [43, 46, 50, 55], braaam: true },  // Gm
    { start: 4, bass: 32, chord: [44, 48, 51, 55], braaam: false }, // Ab (Phrygian b2!)
    { start: 8, bass: 31, chord: [43, 46, 50, 54], braaam: true },  // Gm(maj7)
    { start: 12, bass: 29, chord: [41, 44, 48, 53], braaam: false }, // Fm
    { start: 16, bass: 31, chord: [43, 46, 50, 55], braaam: true },  // Gm
    { start: 20, bass: 35, chord: [47, 50, 55, 58], braaam: false }, // dark diminished tension
    { start: 24, bass: 32, chord: [44, 48, 51, 56], braaam: true },  // Ab
    { start: 28, bass: 30, chord: [42, 46, 50, 55], braaam: false }, // F#dim/G tension
    { start: 32, bass: 31, chord: [43, 46, 50, 55], braaam: false }, // wrap
  ];

  for (const s of sections) {
    const dur = s.start === 32 ? 2.2 : 4.4;
    // Growling Reese sub-bass
    mix.addReeseBass(s.bass, s.start, dur, {
      gain: 0.22,
      detuneHz: 1.9,
      cutoffBase: 140,
      cutoffSweep: 820,
      drive: 2.3,
    });
    // Dark low brooding strings
    mix.addRichStrings(s.chord, s.start, dur, {
      gain: 0.16,
      attack: 0.85,
      release: 1.2,
      cutoffBase: 320,
      cutoffPeak: 1450,
      rng,
    });
    if (s.braaam && s.start < 32) {
      mix.addBraaam(s.bass + 12, s.start + 0.1, 2.6, {
        gain: 0.22,
        grit: 2.3,
        cutoffPeak: 1300,
        rng,
      });
    }

    // Nocturnal pulse percussion + industrial metallic hits
    const steps = s.start === 32 ? 2 : 4;
    for (let k = 0; k < steps; k++) {
      const t = s.start + k * 1.0;
      mix.addTaikoHit(t, { gain: k === 0 ? 0.26 : 0.14, pitchHz: k === 0 ? 62 : 76, decay: 4.5, pan: k % 2 === 0 ? -0.2 : 0.2, rng });
      if (k === 2 && s.start < 32) {
        mix.addAnvilStrike(t + 0.5, { gain: 0.08, pitch: 0.58 + (s.start % 3) * 0.08, pan: s.start % 8 === 0 ? -0.55 : 0.55, rng });
      }
    }

    // Sinister tense 8th-note low-string pulse
    if (s.start >= 8 && s.start < 32) {
      for (let p = 0; p < 8; p++) {
        mix.addSpiccatoNote(s.chord[p % 2], s.start + p * 0.5, 0.2, {
          gain: 0.075,
          pan: p % 2 === 0 ? -0.45 : 0.45,
          cutoff: 1300,
          accent: p % 4 === 0 ? 1.2 : 0.75,
          rng,
        });
      }
    }
  }

  // Haunting nocturnal cello shadow motif
  const shadowCello = [
    [55, 2.0, 2.2, null], [56, 4.4, 2.8, 55], [55, 10.0, 2.5, 56],
    [53, 13.0, 2.6, 55], [58, 18.0, 2.4, 55], [56, 24.4, 3.0, 58], [54, 28.4, 3.0, 56],
  ];
  for (const [m, t, d, from] of shadowCello) {
    mix.addSoloString(m, t, d, { gain: 0.14, pan: 0.2, attack: 0.35, slideFromMidi: from, brightness: 1650, rng });
  }

  mix.applyPingPongDelay(0.5, 0.34, 0.22);
  mix.applyStudioReverb(0.36, 0.78, 0.04);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.89, 1.18);
  return mix;
}

/**
 * 6. Cosmic Multiverse — Multiverse Nexus (32s loop, A Dorian / Mystical Polychords)
 * Vast awe-inspiring celestial ambience: lush vocal nebula choir, shimmering stereo harp
 * & celesta constellations, slow-evolving cosmic synth swells, deep celestial pedal bass.
 */
function buildCosmicMultiverseNexus() {
  const rng = createRng(9606);
  const mix = new StereoMix(34.2);

  const nebula = [
    { start: 0, bass: 33, choir: [57, 64, 67, 71], synth: [45, 52, 57, 60], stars: [76, 81, 83, 88] }, // Am9
    { start: 4, bass: 38, choir: [62, 66, 69, 76], synth: [50, 57, 62, 66], stars: [78, 81, 86, 88] }, // Dmaj9 (Dorian!)
    { start: 8, bass: 36, choir: [60, 64, 67, 74], synth: [48, 55, 60, 64], stars: [76, 79, 84, 86] }, // Cmaj9
    { start: 12, bass: 31, choir: [55, 59, 62, 69], synth: [43, 50, 55, 59], stars: [74, 79, 83, 86] }, // Gmaj9
    { start: 16, bass: 29, choir: [57, 60, 64, 69], synth: [41, 48, 53, 60], stars: [76, 81, 84, 88] }, // Fmaj7
    { start: 20, bass: 33, choir: [57, 62, 64, 71], synth: [45, 52, 59, 64], stars: [76, 83, 88, 91] }, // Asus2/9
    { start: 24, bass: 38, choir: [60, 64, 69, 74], synth: [50, 57, 60, 66], stars: [78, 81, 86, 93] }, // D9
    { start: 28, bass: 35, choir: [59, 64, 67, 71], synth: [47, 52, 59, 64], stars: [76, 79, 83, 88] }, // Em/B
    { start: 32, bass: 33, choir: [57, 64, 67, 71], synth: [45, 52, 57, 60], stars: [76, 81] }, // wrap
  ];

  mix.addSubDrone(33, 0, 34.2, { gain: 0.16, pulseHz: 0.09, warmth: 0.35 });

  for (const ch of nebula) {
    const dur = ch.start === 32 ? 2.2 : 4.8;
    // Vast ethereal nebula vocal choir
    mix.addChoirPad(ch.choir, ch.start, dur, {
      gain: 0.19,
      vowel: ch.start % 8 === 0 ? 'ooh' : 'aah',
      attack: 1.5,
      release: 1.9,
      panSpread: 0.92,
      rng,
    });
    // Slow-sweeping cosmic space synthesizer
    mix.addAnalogSynth(ch.synth, ch.start, dur, {
      gain: 0.14,
      attack: 1.3,
      release: 1.6,
      cutoffStart: 320,
      cutoffEnd: 2400,
      q: 2.3,
      lfoHz: 0.22,
      lfoDepth: 0.35,
      rng,
    });
    // Celestial strings shimmer
    mix.addRichStrings(ch.choir, ch.start + 0.4, dur - 0.2, {
      gain: 0.11,
      attack: 1.4,
      release: 1.8,
      cutoffBase: 550,
      cutoffPeak: 2600,
      rng,
    });
    // Crystalline astral harp & celesta droplets
    for (let s = 0; s < ch.stars.length; s++) {
      const t = ch.start + 0.3 + s * 0.92;
      if (t >= 34.0) break;
      mix.addCelestaBell(ch.stars[s], t, 3.2, {
        gain: 0.08,
        pan: -0.7 + (s / 3) * 1.4,
        shimmer: 1.4,
      });
      mix.addPluckedString(ch.stars[s] - 12, t + 0.22, 2.4, {
        gain: 0.07,
        pan: 0.65 - (s / 3) * 1.3,
        pluckStyle: 'harp',
        damping: 0.996,
        rng,
      });
    }
  }

  // Deep distant cosmic pulse every 8 seconds
  mix.addTaikoHit(0.1, { gain: 0.16, pitchHz: 54, decay: 2.4, rng });
  mix.addTaikoHit(16.1, { gain: 0.18, pitchHz: 52, decay: 2.2, rng });
  mix.addBronzeGong(15.8, { gain: 0.11, baseHz: 82.4, durSec: 5.5, pan: 0.15, rng });

  mix.applyPingPongDelay(0.625, 0.42, 0.3);
  mix.applyStudioReverb(0.46, 0.84, 0.045);
  mix.applySeamlessLoop(2.2);
  mix.masterAndNormalize(0.87, 1.24);
  return mix;
}

// ═══════════════════════════════════════════════════════════════════════════
// PART 2 — SIXTEEN DISTINCT 12-SECOND MOVIE MOTIF PREVIEWS (v2)
// Every single motif has its own unmistakable tempo, genre, instrument palette,
// melody hook, rhythm section, and dramatic arc.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * 1. Iron Man — Arc Forge Overture (12s, E Minor, 128 BPM Industrial-Heroic Rock Orchestra)
 * Overdriven metallic synth-guitar power riffs, turbine sub-pulse, forging anvil clangs,
 * driving snare/taiko beat, triumphant soaring brass hook.
 */
function buildIronManArcForge() {
  const rng = createRng(8001);
  const mix = new StereoMix(12.0);
  const beat = 60 / 128; // 0.46875s

  // High-tech turbine Reese sub-pulse
  mix.addReeseBass(28, 0, 6.0, { gain: 0.16, detuneHz: 2.2, cutoffBase: 140, cutoffSweep: 620, drive: 2.0 });
  mix.addReeseBass(31, 6.0, 2.8, { gain: 0.18, detuneHz: 2.4, cutoffBase: 180, cutoffSweep: 800, drive: 2.2 });
  mix.addReeseBass(33, 8.8, 3.2, { gain: 0.2, detuneHz: 2.6, cutoffBase: 200, cutoffSweep: 950, drive: 2.4 });

  // Signature overdriven metallic Arc-Guitar power riff (syncopated heroic rock pattern)
  const riff = [
    [40, 0, 0.7, false], [40, 1.0, 0.35, true], [43, 1.5, 0.45, false], [45, 2.0, 0.75, false],
    [43, 3.0, 0.4, true], [40, 3.5, 0.45, false], [38, 4.0, 0.8, false], [40, 5.0, 0.8, false],
    [40, 6.0, 0.4, true], [40, 6.5, 0.4, true], [47, 7.0, 0.85, false], [45, 8.0, 0.75, false],
    [43, 9.0, 0.8, false], [45, 10.0, 0.8, false], [47, 11.0, 1.2, false], [40, 12.0, 0.8, false],
    [43, 13.0, 0.8, false], [45, 14.0, 0.8, false], [47, 15.0, 1.2, false],
    [48, 16.0, 1.4, false], [47, 18.0, 1.4, false], [50, 20.0, 1.6, false], [52, 22.0, 2.6, false],
  ];
  for (const [m, b, d, mute] of riff) {
    const t = b * beat;
    if (t < 11.4) {
      mix.addArcGuitar(m, t, d * beat, { gain: 0.22, pan: -0.32, drive: 4.5, palmMute: mute });
      mix.addArcGuitar(m, t + 0.012, d * beat, { gain: 0.2, pan: 0.32, drive: 4.2, palmMute: mute });
    }
  }

  // Industrial forge anvil strikes + driving rock/orchestral drums
  for (let b = 0; b < 24; b++) {
    const t = b * beat;
    if (b % 2 === 0) mix.addTaikoHit(t, { gain: 0.3, pitchHz: 78, decay: 5.5, rng });
    if (b % 2 === 1) mix.addSnareHit(t, { gain: 0.2, tight: 1.25, pan: 0.1, rng });
    mix.addHiHat(t + beat * 0.5, { gain: 0.055, open: b % 4 === 3, pan: 0.3, rng });
    if (b % 4 === 0 && b < 22) {
      mix.addAnvilStrike(t, { gain: 0.18, pitch: 0.92 + (b % 8) * 0.05, pan: b % 8 === 0 ? -0.55 : 0.55, rng });
    }
  }

  // Soaring futuristic brass heroic fanfare entering at bar 3
  const horns = [
    [64, 4 * beat, 1.8 * beat], [67, 6 * beat, 1.8 * beat], [69, 8 * beat, 2.2 * beat], [71, 10.5 * beat, 1.4 * beat],
    [72, 12 * beat, 2.0 * beat], [71, 14 * beat, 1.8 * beat], [74, 16 * beat, 2.4 * beat], [76, 19 * beat, 4.5 * beat],
  ];
  for (const [m, t, d] of horns) {
    mix.addBrassHorn(m, t, d, { gain: 0.22, attack: 0.08, release: 0.35, bright: 1.18, doubleOctave: true, rng });
  }
  mix.addRichStrings([52, 59, 64, 71], 6.0, 5.8, { gain: 0.15, attack: 0.5, cutoffPeak: 3000, rng });

  mix.applyPingPongDelay(beat * 0.75, 0.22, 0.14);
  mix.applyStudioReverb(0.24, 0.65, 0.02);
  mix.applyPreviewEdges(0.03, 0.65);
  mix.masterAndNormalize(0.9, 1.15);
  return mix;
}

/**
 * 2. Avengers — Assembled Legacy Elegy (12s, D Minor, 120 BPM Monumental Epic Orchestra)
 * Rapid 16th-note spiccato string engine, soaring heroic 8-note horn theme, full vocal choir,
 * cinematic riser into colossal timpani & brass climax!
 */
function buildAvengersEndgameLegacy() {
  const rng = createRng(8002);
  const mix = new StereoMix(12.0);
  const chords = [
    { t: 0, dur: 3.1, bass: 38, str: [50, 57, 62, 65], choir: [62, 69, 74], spicc: [50, 57, 62, 57] }, // Dm
    { t: 3, dur: 3.1, bass: 34, str: [46, 53, 58, 62], choir: [58, 65, 70], spicc: [46, 53, 58, 53] }, // Bb
    { t: 6, dur: 3.1, bass: 36, str: [48, 55, 60, 64], choir: [60, 67, 72], spicc: [48, 55, 60, 55] }, // C
    { t: 9, dur: 3.0, bass: 38, str: [50, 57, 62, 69], choir: [62, 69, 74, 77], spicc: [50, 57, 62, 69] }, // Dm heroic
  ];

  mix.addReverseRiser(4.6, 1.4, { gain: 0.22, startHz: 350, endHz: 5200, rng });

  for (const ch of chords) {
    mix.addRichStrings(ch.str, ch.t, ch.dur, { gain: 0.18, attack: 0.45, release: 0.7, cutoffPeak: 3100, rng });
    mix.addChoirPad(ch.choir, ch.t, ch.dur, { gain: ch.t >= 6 ? 0.2 : 0.13, vowel: 'aah', attack: 0.55, release: 0.85, rng });
    mix.addBraaam(ch.bass, ch.t, 1.8, { gain: ch.t >= 6 ? 0.28 : 0.18, grit: 2.0, cutoffPeak: 1400, rng });

    // Driving 16th-note (0.1875s) heroic orchestral spiccato ostinato!
    const step = 0.1875;
    const count = Math.floor(3.0 / step);
    for (let s = 0; s < count; s++) {
      const time = ch.t + s * step;
      if (time >= 11.4) break;
      mix.addSpiccatoNote(ch.spicc[s % ch.spicc.length], time, 0.16, {
        gain: ch.t >= 6 ? 0.13 : 0.1,
        pan: (s % 4 - 1.5) * 0.35,
        cutoff: 2700,
        accent: s % 4 === 0 ? 1.35 : 0.78,
        rng,
      });
    }

    // Epic orchestral timpani & taiko rolls
    mix.addTaikoHit(ch.t, { gain: 0.38, pitchHz: 72, decay: 3.2, rng });
    mix.addTaikoHit(ch.t + 1.5, { gain: 0.26, pitchHz: 84, decay: 4.0, pan: -0.25, rng });
    mix.addTaikoHit(ch.t + 2.25, { gain: 0.24, pitchHz: 90, decay: 4.5, pan: 0.25, rng });
    mix.addTaikoHit(ch.t + 2.625, { gain: 0.3, pitchHz: 78, decay: 4.0, pan: -0.15, rng });
  }

  // Unforgettable original heroic horn anthem melody
  const melody = [
    [62, 0.2, 1.1], [69, 1.35, 1.35], [67, 2.75, 0.35], [65, 3.1, 1.4],
    [67, 4.55, 0.65], [69, 5.25, 0.75], [72, 6.0, 1.5], [70, 7.55, 0.7],
    [69, 8.28, 0.7], [74, 9.0, 2.7],
  ];
  for (const [m, t, d] of melody) {
    mix.addBrassHorn(m, t, d, { gain: 0.25, attack: 0.1, release: 0.38, pan: 0.05, bright: 1.15, doubleOctave: t >= 6, rng });
    if (t >= 6) {
      mix.addSoloString(m + 12, t, d, { gain: 0.12, pan: -0.2, attack: 0.12, brightness: 3400, rng });
    }
  }

  mix.applyPingPongDelay(0.375, 0.25, 0.16);
  mix.applyStudioReverb(0.36, 0.76, 0.032);
  mix.applyPreviewEdges(0.03, 0.7);
  mix.masterAndNormalize(0.9, 1.18);
  return mix;
}

/**
 * 3. Doctor Strange — Sanctum Dimensional Prism (12s, F# Harmonic Minor / Phrygian)
 * Intricate Karplus-Strong harpsichord/sitar mandala arpeggios, mystical reverse-swell choir,
 * exotic augmented-second violin solo, shimmering dimensional bells.
 */
function buildDoctorStrangeSanctum() {
  const rng = createRng(8003);
  const mix = new StereoMix(12.0);

  // Exotic F# Phrygian Dominant / Harmonic minor mandala arpeggio (0.2s = hypnotic 150 BPM triplets)
  const mandalaA = [54, 61, 65, 66, 70, 73, 70, 66, 65, 61, 58, 61]; // F# - C# - E# - F# - A# - C#
  const mandalaB = [55, 62, 66, 67, 71, 74, 71, 67, 66, 62, 59, 62]; // Gmaj7 (mystic bII shift!)
  const mandalaC = [54, 61, 66, 67, 70, 73, 74, 73, 70, 67, 66, 61]; // F# Phrygian Dominant!

  const step = 0.2;
  for (let i = 0; i < 56; i++) {
    const t = i * step;
    const seq = t < 4.0 ? mandalaA : t < 7.6 ? mandalaB : mandalaC;
    const note = seq[i % seq.length];
    mix.addPluckedString(note, t, 1.35, {
      gain: 0.19,
      pan: Math.sin(i * 0.65) * 0.68,
      pluckStyle: 'harpsichord',
      damping: 0.992,
      brightness: 0.62,
      rng,
    });
    if (i % 6 === 0) {
      mix.addCelestaBell(note + 12, t, 2.2, { gain: 0.095, pan: -Math.sin(i) * 0.6, shimmer: 1.5 });
    }
  }

  // Mystical swirling reverse risers & dimensional gong
  mix.addReverseRiser(2.4, 1.6, { gain: 0.19, startHz: 420, endHz: 6000, rng });
  mix.addReverseRiser(6.2, 1.4, { gain: 0.22, startHz: 380, endHz: 6400, rng });
  mix.addBronzeGong(7.6, { gain: 0.2, baseHz: 92.5, durSec: 4.2, pan: 0, rng });

  // Arcane vocal choir & mystic strings
  mix.addChoirPad([54, 61, 65, 70], 0.2, 4.0, { gain: 0.15, vowel: 'ooh', attack: 0.8, release: 1.0, rng });
  mix.addChoirPad([55, 62, 66, 71], 4.0, 3.8, { gain: 0.17, vowel: 'aah', attack: 0.6, release: 1.0, rng });
  mix.addChoirPad([54, 61, 67, 70], 7.6, 4.3, { gain: 0.2, vowel: 'aah', attack: 0.5, release: 1.1, rng });

  // Exotic solo mystic violin weaving augmented-second intervals (F# -> G -> A# -> B -> C#)
  const mysticViolin = [
    [66, 0.8, 1.4, null], [67, 2.2, 0.8, 66], [70, 3.0, 1.2, 67],
    [71, 4.2, 1.8, 70], [74, 6.0, 1.5, 71], [73, 7.6, 1.4, 74],
    [70, 9.0, 1.0, 73], [67, 10.0, 0.6, 70], [66, 10.6, 1.4, 67],
  ];
  for (const [m, t, d, from] of mysticViolin) {
    mix.addSoloString(m, t, d, { gain: 0.16, pan: 0.18, attack: 0.16, slideFromMidi: from, brightness: 3300, rng });
  }
  mix.addSubDrone(30, 0, 12.0, { gain: 0.16, pulseHz: 0.4, warmth: 0.35 });

  mix.applyPingPongDelay(0.3, 0.42, 0.32);
  mix.applyStudioReverb(0.42, 0.82, 0.036);
  mix.applyPreviewEdges(0.04, 0.7);
  mix.masterAndNormalize(0.89, 1.24);
  return mix;
}

/**
 * 4. Guardians of the Galaxy — Starlight Cosmic Odyssey (12s, A Major / F#m, 118 BPM)
 * Upbeat 1980s retro-cosmic synthwave! Punchy analog 16th-note bassline, warm Juno brass-synth
 * chords, sparkling starlight lead melody, upbeat snare + tom cosmic adventure groove.
 */
function buildGuardiansCosmicOdyssey() {
  const rng = createRng(8004);
  const mix = new StereoMix(12.0);
  const beat = 60 / 118; // ~0.508s
  const eighth = beat * 0.5;

  // Driving 80s analog synthwave octave bassline (F#m -> D -> A -> E)
  const bassProg = [
    { bar: 0, root: 30, chord: [54, 57, 61, 64] }, // F#m7
    { bar: 1, root: 38, chord: [50, 54, 57, 61] }, // Dmaj7
    { bar: 2, root: 33, chord: [57, 61, 64, 69] }, // A
    { bar: 3, root: 40, chord: [52, 56, 59, 64] }, // E
    { bar: 4, root: 30, chord: [54, 57, 61, 64] }, // F#m7
    { bar: 5, root: 38, chord: [50, 54, 57, 64] }, // Dadd9
  ];

  for (const sec of bassProg) {
    const start = sec.bar * 4 * beat;
    if (start >= 11.6) break;
    // Warm lush Juno analog synth chords
    mix.addAnalogSynth(sec.chord, start, 4.1 * beat, {
      gain: 0.18,
      attack: 0.14,
      release: 0.5,
      cutoffStart: 700,
      cutoffEnd: 3800,
      q: 1.9,
      lfoHz: 1.2,
      lfoDepth: 0.22,
      rng,
    });
    // Pumping 8th-note synthwave octave bass
    for (let e = 0; e < 8; e++) {
      const t = start + e * eighth;
      if (t >= 11.5) break;
      const m = e % 2 === 0 ? sec.root : sec.root + 12;
      mix.addSynthArpNote(m, t, 0.24, {
        gain: 0.2,
        pan: e % 2 === 0 ? -0.12 : 0.12,
        cutoffPeak: 2800,
        q: 2.3,
        sub: e % 2 === 0,
        rng,
      });
    }
    // Upbeat 80s kick, gated snare & bright hi-hat groove
    for (let b = 0; b < 4; b++) {
      const t = start + b * beat;
      if (t >= 11.5) break;
      if (b === 0 || b === 2) mix.addTaikoHit(t, { gain: 0.28, pitchHz: 74, decay: 7.0, rng });
      if (b === 1 || b === 3) mix.addSnareHit(t, { gain: 0.22, tight: 0.85, pan: 0.05, rng });
      mix.addHiHat(t, { gain: 0.055, open: false, pan: 0.28, rng });
      mix.addHiHat(t + eighth, { gain: 0.065, open: b === 3, pan: -0.28, rng });
    }
  }

  // Joyful soaring cosmic synth-brass adventure melody
  const lead = [
    [69, 0.5, 0.8], [73, 1.5, 0.8], [76, 2.5, 1.3], [73, 4.0, 1.2],
    [71, 5.5, 0.8], [69, 6.5, 1.3], [73, 8.0, 1.6], [76, 10.0, 1.2],
    [78, 11.5, 1.2], [76, 13.0, 1.8], [73, 15.0, 1.0], [76, 16.0, 1.6],
    [81, 18.0, 2.0], [80, 20.2, 2.2],
  ];
  for (const [m, b, d] of lead) {
    const t = b * beat;
    if (t >= 11.4) break;
    mix.addBrassHorn(m, t, d * beat, { gain: 0.17, attack: 0.07, release: 0.28, pan: 0.12, bright: 1.22, rng });
    mix.addCelestaBell(m + 12, t, d * beat + 0.5, { gain: 0.075, pan: -0.35, shimmer: 1.1 });
  }

  mix.applyPingPongDelay(beat * 0.75, 0.34, 0.24);
  mix.applyStudioReverb(0.3, 0.72, 0.025);
  mix.applyPreviewEdges(0.03, 0.65);
  mix.masterAndNormalize(0.9, 1.2);
  return mix;
}

/**
 * 5. Black Panther — Vibranium Citadel Drums (12s, E Minor / Dorian, 112 BPM)
 * Intricate polyrhythmic West African talking drums & deep ceremonial drums,
 * warm ancestral vocal formant chant choir, regal Wakandan brass fanfare!
 */
function buildBlackPantherVibranium() {
  const rng = createRng(8005);
  const mix = new StereoMix(12.0);
  const beat = 60 / 112; // ~0.5357s
  const sixteenth = beat * 0.25;

  // Polyrhythmic talking drum & djembe groove across 22 beats
  const pattern = [
    // [offset16th, startHz, endHz, pan, gain]
    [0, 145, 215, -0.35, 0.3],
    [3, 195, 290, 0.38, 0.24],
    [6, 165, 130, -0.42, 0.26],
    [8, 155, 250, 0.25, 0.28],
    [10, 220, 310, 0.48, 0.22],
    [12, 140, 195, -0.25, 0.3],
    [14, 185, 275, 0.32, 0.25],
    [15, 210, 295, -0.48, 0.2],
  ];

  for (let bar = 0; bar < 6; bar++) {
    const barStart = bar * 4 * beat;
    if (barStart >= 11.4) break;
    // Deep ceremonial bass drum anchors
    mix.addTaikoHit(barStart, { gain: 0.36, pitchHz: 68, decay: 4.5, rng });
    mix.addTaikoHit(barStart + 2.5 * beat, { gain: 0.3, pitchHz: 76, decay: 5.0, pan: -0.15, rng });
    if (bar % 2 === 1) {
      mix.addTaikoHit(barStart + 3.5 * beat, { gain: 0.28, pitchHz: 84, decay: 5.5, pan: 0.2, rng });
    }
    for (const [s16, h1, h2, pan, g] of pattern) {
      const t = barStart + s16 * sixteenth;
      if (t >= 11.4) break;
      mix.addTalkingDrum(t, { startHz: h1, endHz: h2, pan, gain: g, slap: 0.5, rng });
    }
  }

  // Ancestral vocal formant chant harmonies (rich warm 'aah'/'ooh' choir)
  mix.addChoirPad([52, 59, 64, 67], 0.5, 4.0, { gain: 0.2, vowel: 'aah', attack: 0.5, release: 0.8, rng });
  mix.addChoirPad([50, 57, 62, 66], 4.2, 3.6, { gain: 0.2, vowel: 'ooh', attack: 0.45, release: 0.8, rng });
  mix.addChoirPad([52, 59, 64, 71], 7.6, 4.2, { gain: 0.23, vowel: 'aah', attack: 0.4, release: 1.0, rng });

  // Regal Wakandan brass fanfare (noble open fifths & Dorian 6th C#)
  const royalHorns = [
    [64, 2.0 * beat, 1.5 * beat], [67, 3.5 * beat, 0.8 * beat], [71, 4.5 * beat, 2.2 * beat],
    [69, 7.0 * beat, 1.2 * beat], [66, 8.5 * beat, 1.8 * beat], [64, 10.5 * beat, 1.5 * beat],
    [71, 12.5 * beat, 1.6 * beat], [73, 14.2 * beat, 1.2 * beat], [76, 15.5 * beat, 3.8 * beat],
  ];
  for (const [m, t, d] of royalHorns) {
    mix.addBrassHorn(m, t, d, { gain: 0.23, attack: 0.1, release: 0.4, bright: 1.08, doubleOctave: t > 6, rng });
  }
  mix.addSubDrone(40, 0, 12.0, { gain: 0.14, pulseHz: 0.5, warmth: 0.3 });

  mix.applyPingPongDelay(beat * 0.75, 0.24, 0.15);
  mix.applyStudioReverb(0.32, 0.74, 0.028);
  mix.applyPreviewEdges(0.03, 0.65);
  mix.masterAndNormalize(0.9, 1.18);
  return mix;
}

/**
 * 6. Spider-Man: No Way Home — Skyline Heart & Responsibility (12s, F Major / D Minor)
 * Intimate emotional solo acoustic piano opening -> sweeping heart-tugging violin & cello
 * strings -> triumphant hopeful orchestral French horn climax.
 */
function buildSpidermanHeart() {
  const rng = createRng(8006);
  const mix = new StereoMix(12.0);

  // Intimate heartfelt piano opening (bars 1-2) continuing into full orchestra
  const pianoNotes = [
    // Dm9 -> Bbmaj7 -> F -> Csus4 -> F
    [62, 0.0, 2.0], [69, 0.45, 1.8], [72, 0.9, 1.8], [74, 1.35, 2.2], [72, 2.1, 1.2], [69, 2.55, 1.4],
    [58, 3.0, 2.2], [65, 3.45, 1.8], [70, 3.9, 1.8], [72, 4.35, 2.0], [69, 5.1, 1.5],
    [53, 6.0, 2.4], [60, 6.45, 2.0], [65, 6.9, 2.0], [69, 7.35, 2.2], [72, 7.8, 2.0], [74, 8.3, 1.8],
    [60, 9.0, 2.6], [67, 9.45, 2.2], [72, 9.9, 2.2], [76, 10.35, 1.6], [77, 10.8, 1.2],
  ];
  for (const [m, t, d] of pianoNotes) {
    mix.addPianoNote(m, t, d, {
      gain: t < 3.0 ? 0.22 : 0.17,
      felt: false,
      pan: -0.22 + ((m - 53) / 28) * 0.44,
      velocity: t < 3.0 ? 0.78 : 0.92,
      rng,
    });
  }

  // Swelling emotional orchestra entering smoothly at 2.4s
  mix.addRichStrings([50, 57, 62, 65], 2.2, 3.8, { gain: 0.15, attack: 1.0, cutoffPeak: 2600, rng });
  mix.addRichStrings([46, 53, 58, 65], 5.4, 3.6, { gain: 0.19, attack: 0.65, cutoffPeak: 3100, rng });
  mix.addRichStrings([53, 60, 65, 69, 72], 8.4, 3.6, { gain: 0.22, attack: 0.55, cutoffPeak: 3500, rng });

  // Heartfelt soaring violin melody (emotional leap of a 6th & octave!)
  const violin = [
    [69, 3.0, 1.4, null], [74, 4.4, 1.5, 69], [72, 5.9, 1.1, 74],
    [77, 7.0, 1.9, 72], [76, 8.95, 0.95, 77], [77, 9.9, 2.0, 76],
  ];
  for (const [m, t, d, from] of violin) {
    mix.addSoloString(m, t, d, { gain: 0.19, pan: -0.15, attack: 0.18, slideFromMidi: from, brightness: 3300, rng });
  }

  // Hopeful heroic horn counter-line in climax
  mix.addBrassHorn(65, 6.0, 2.6, { gain: 0.19, attack: 0.25, pan: 0.22, bright: 1.02, rng });
  mix.addBrassHorn(67, 8.6, 1.4, { gain: 0.2, attack: 0.18, pan: 0.22, bright: 1.08, rng });
  mix.addBrassHorn(69, 10.0, 1.9, { gain: 0.22, attack: 0.15, pan: 0.18, bright: 1.12, doubleOctave: true, rng });
  mix.addTaikoHit(6.0, { gain: 0.24, pitchHz: 76, decay: 3.5, rng });
  mix.addTaikoHit(9.0, { gain: 0.3, pitchHz: 72, decay: 3.0, rng });

  mix.applyPingPongDelay(0.45, 0.25, 0.16);
  mix.applyStudioReverb(0.38, 0.78, 0.032);
  mix.applyPreviewEdges(0.03, 0.7);
  mix.masterAndNormalize(0.89, 1.16);
  return mix;
}

/**
 * 7. Spider-Verse — Kinetic Dimension Leap (12s, C Minor, 136 BPM Modern Urban Hip-Hop/Multiverse)
 * Punchy gliding 808 sub-bass slides, crisp trap hi-hat rolls & snappy snare, prismatic
 * glitch-chord synth stabs, energetic riser drop!
 */
function buildSpiderverseKinetic() {
  const rng = createRng(8007);
  const mix = new StereoMix(12.0);
  const beat = 60 / 136; // ~0.441s
  const sixteenth = beat * 0.25;

  // Gliding 808 bass slides
  mix.add808Slide(36, 36, 0.0, 3.0 * beat, { gain: 0.36, drive: 2.1 });
  mix.add808Slide(36, 43, 3.0 * beat, 1.5 * beat, { gain: 0.34, drive: 2.2 }); // Slide up a 5th!
  mix.add808Slide(39, 39, 4.5 * beat, 2.5 * beat, { gain: 0.35, drive: 2.1 });
  mix.add808Slide(34, 31, 7.0 * beat, 1.5 * beat, { gain: 0.34, drive: 2.2 }); // Slide down!
  mix.add808Slide(36, 36, 8.5 * beat, 3.0 * beat, { gain: 0.36, drive: 2.1 });
  mix.add808Slide(44, 39, 12.0 * beat, 2.5 * beat, { gain: 0.36, drive: 2.2 });
  mix.add808Slide(34, 48, 14.5 * beat, 1.5 * beat, { gain: 0.34, drive: 2.3 }); // Big octave slide!
  mix.add808Slide(36, 36, 16.0 * beat, 3.5 * beat, { gain: 0.38, drive: 2.2 });
  mix.add808Slide(41, 36, 20.0 * beat, 3.5 * beat, { gain: 0.36, drive: 2.2 });

  // Crisp hip-hop / trap snare + rapid hi-hat ratchet rolls
  for (let b = 0; b < 26; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    if (b % 4 === 2) mix.addSnareHit(t, { gain: 0.28, tight: 1.4, rim: false, rng });
    if (b % 8 === 7) mix.addSnareHit(t + beat * 0.5, { gain: 0.18, tight: 1.6, rim: true, pan: -0.3, rng });

    // Hi-hat 8th notes + triplet/32nd trap rolls on beats 3, 7, 15, 23
    const isRoll = b % 4 === 3;
    const subDiv = isRoll ? 4 : 2;
    for (let s = 0; s < subDiv; s++) {
      const ht = t + (s / subDiv) * beat;
      if (ht < 11.4) {
        mix.addHiHat(ht, {
          gain: isRoll ? 0.08 : 0.065,
          open: b % 4 === 1 && s === 1,
          pan: isRoll ? -0.5 + s * 0.33 : 0.25,
          rng,
        });
      }
    }
  }

  // Prismatic neo-soul / comic-dimension synth chord stabs + sparkling glitch arp
  const stabs = [
    [0.0, [60, 63, 67, 70, 74]],   // Cm9
    [3.5, [58, 62, 65, 69, 72]],   // Bbmaj9
    [8.0, [56, 60, 63, 67, 72]],   // Abmaj7
    [12.0, [58, 63, 67, 70, 74]],  // Eb/Bb
    [16.0, [60, 63, 67, 70, 77]],  // Cm11
    [20.0, [56, 60, 63, 67, 74]],  // Abmaj9
  ];
  for (const [b, notes] of stabs) {
    mix.addAnalogSynth(notes, b * beat, 2.2 * beat, {
      gain: 0.2,
      attack: 0.025,
      release: 0.45,
      cutoffStart: 3800,
      cutoffEnd: 950,
      q: 2.8,
      rng,
    });
  }

  const glitchNotes = [72, 75, 79, 82, 84, 79, 75, 74, 72, 75, 82, 86];
  for (let i = 0; i < 42; i++) {
    const t = i * sixteenth * 2;
    if (t >= 11.4) break;
    if (i % 3 !== 2) {
      mix.addSynthArpNote(glitchNotes[i % glitchNotes.length], t, 0.16, {
        gain: 0.12,
        pan: i % 2 === 0 ? -0.55 : 0.55,
        cutoffPeak: 4200,
        q: 3.0,
        sub: false,
        rng,
      });
    }
  }
  mix.addReverseRiser(13.5 * beat, 2.4 * beat, { gain: 0.22, startHz: 400, endHz: 6500, rng });

  mix.applyPingPongDelay(beat * 0.75, 0.3, 0.2);
  mix.applyStudioReverb(0.24, 0.62, 0.018);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.9, 1.22);
  return mix;
}

/**
 * 8. Captain America — Vanguard Shield Fanfare (12s, Bb Major / G Minor, 114 BPM)
 * Crisp military snare cadence & rolls, noble solo trumpet & horn anthem,
 * resolute marching low strings & timpani.
 */
function buildCaptainAmericaShield() {
  const rng = createRng(8008);
  const mix = new StereoMix(12.0);
  const beat = 60 / 114; // ~0.526s

  // Crisp military snare march cadence
  for (let bar = 0; bar < 5; bar++) {
    const s = bar * 4 * beat;
    if (s >= 11.2) break;
    // March pattern: 1, 2, 3-e-&, 4
    mix.addSnareHit(s, { gain: 0.2, tight: 1.35, pan: -0.25, rng });
    mix.addSnareHit(s + beat, { gain: 0.16, tight: 1.4, pan: -0.25, rng });
    mix.addSnareHit(s + 2 * beat, { gain: 0.22, tight: 1.3, pan: -0.25, rng });
    mix.addSnareHit(s + 2.25 * beat, { gain: 0.14, tight: 1.6, pan: -0.25, rng });
    mix.addSnareHit(s + 2.5 * beat, { gain: 0.18, tight: 1.4, pan: -0.25, rng });
    mix.addSnareHit(s + 3 * beat, { gain: 0.2, tight: 1.35, pan: -0.25, rng });
    // Mini military press roll into next bar
    for (let r = 0; r < 4; r++) {
      mix.addSnareHit(s + (3.5 + r * 0.12) * beat, { gain: 0.12 + r * 0.03, tight: 1.7, pan: -0.25, rng });
    }
    mix.addTaikoHit(s, { gain: 0.3, pitchHz: 80, decay: 3.8, pan: 0.2, rng });
    mix.addTaikoHit(s + 2 * beat, { gain: 0.22, pitchHz: 92, decay: 4.5, pan: 0.2, rng });
  }

  // Marching orchestral harmony (Bb -> F/A -> Gm -> Eb -> F -> Bb)
  const harm = [
    [0, 4, [46, 53, 58, 62]],
    [4, 4, [45, 53, 57, 60]],
    [8, 4, [43, 50, 55, 58]],
    [12, 4, [51, 55, 58, 63]],
    [16, 3, [53, 57, 60, 65]],
    [19, 4, [46, 53, 58, 62, 70]],
  ];
  for (const [b, d, notes] of harm) {
    mix.addRichStrings(notes, b * beat, d * beat + 0.3, { gain: 0.18, attack: 0.25, cutoffPeak: 2800, rng });
    // Resolute low-string marching quarter notes
    for (let q = 0; q < d; q++) {
      const t = (b + q) * beat;
      if (t < 11.4) mix.addSpiccatoNote(notes[0], t, 0.28, { gain: 0.14, pan: -0.35, cutoff: 1800, rng });
    }
  }

  // Noble heroic trumpet / French horn fanfare (rising 4th + dotted heroic rhythm)
  const fanfare = [
    [65, 0.5, 0.5], [70, 1.0, 1.5], [72, 2.5, 0.5], [74, 3.0, 1.0],
    [72, 4.0, 1.5], [69, 5.5, 1.0], [65, 6.5, 1.3],
    [67, 8.0, 1.5], [70, 9.5, 0.5], [74, 10.0, 1.8],
    [75, 12.0, 1.5], [74, 13.5, 1.0], [72, 14.5, 1.4],
    [77, 16.0, 1.8], [75, 17.8, 0.6], [74, 18.4, 0.6], [70, 19.0, 3.4],
  ];
  for (const [m, b, d] of fanfare) {
    mix.addBrassHorn(m, b * beat, d * beat, { gain: 0.24, attack: 0.06, release: 0.32, pan: 0.15, bright: 1.24, doubleOctave: b >= 16, rng });
  }

  mix.applyStudioReverb(0.32, 0.72, 0.028);
  mix.applyPreviewEdges(0.03, 0.65);
  mix.masterAndNormalize(0.9, 1.15);
  return mix;
}

/**
 * 9. Thor — Bifrost Thunder Hymn (12s, D Minor / Norse Modal, 108 BPM)
 * Colossal opening lightning & thunder crack, mythic war-horn open fifths,
 * galloping Nordic low cello/viola triplets, celestial Bifrost choir & lightning chimes!
 */
function buildThorAsgardThunder() {
  const rng = createRng(8009);
  const mix = new StereoMix(12.0);
  const beat = 60 / 108; // ~0.555s

  // Colossal Asgardian thunder & lightning strike at 0.05s and 6.6s
  mix.addThunderCrack(0.05, { gain: 0.36, durSec: 3.0, rng });
  mix.addThunderCrack(6.6, { gain: 0.3, durSec: 2.6, rng });
  mix.addSubDrone(38, 0, 12.0, { gain: 0.18, pulseHz: 0.3, warmth: 0.4 });

  // Galloping Nordic string triplets (1-2-3 1-2-3)
  const gallopRoots = [50, 50, 48, 48, 46, 46, 48, 50, 50, 53, 55, 57];
  for (let b = 0; b < 21; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    const root = gallopRoots[Math.floor(b / 2) % gallopRoots.length];
    mix.addSpiccatoNote(root, t, 0.18, { gain: 0.14, pan: -0.35, accent: 1.3, cutoff: 2100, rng });
    mix.addSpiccatoNote(root, t + beat * 0.333, 0.14, { gain: 0.095, pan: 0.3, accent: 0.85, cutoff: 1800, rng });
    mix.addSpiccatoNote(root + 7, t + beat * 0.667, 0.15, { gain: 0.11, pan: -0.15, accent: 0.95, cutoff: 2200, rng });
    if (b % 2 === 0) mix.addTaikoHit(t, { gain: 0.34, pitchHz: 66, decay: 3.4, rng });
  }

  // Mythic war-horn open fifths & heroic Norse hymn
  const warHorns = [
    [50, 0.4, 2.4], [57, 0.4, 2.4], // D + A open 5th
    [62, 2.8, 1.8], [60, 4.6, 1.0], [57, 5.6, 1.2],
    [65, 6.8, 2.0], [67, 8.8, 1.0], [69, 9.8, 2.1],
  ];
  for (const [m, t, d] of warHorns) {
    mix.addBrassHorn(m, t, d, { gain: 0.24, attack: 0.16, release: 0.45, bright: 1.1, doubleOctave: m >= 62, rng });
  }

  // Shimmering Bifrost celestial choir & lightning bells
  mix.addChoirPad([62, 69, 74, 77], 3.2, 4.0, { gain: 0.16, vowel: 'aah', attack: 0.7, release: 1.0, rng });
  mix.addChoirPad([65, 69, 74, 81], 7.0, 4.8, { gain: 0.2, vowel: 'aah', attack: 0.5, release: 1.2, rng });
  for (let k = 0; k < 8; k++) {
    mix.addCelestaBell(74 + (k % 4) * 3, 6.7 + k * 0.45, 2.0, { gain: 0.075, pan: -0.6 + k * 0.18, shimmer: 1.5 });
  }

  mix.applyPingPongDelay(0.42, 0.28, 0.18);
  mix.applyStudioReverb(0.4, 0.8, 0.038);
  mix.applyPreviewEdges(0.03, 0.7);
  mix.masterAndNormalize(0.9, 1.2);
  return mix;
}

/**
 * 10. Hulk — Gamma Colossus Pulse (12s, C# Locrian / Chromatic Monster Tension)
 * Visceral cavernous BRAAAMs, accelerating primal heartbeat sub-drums, menacing chromatic
 * low brass & dissonant string stabs!
 */
function buildHulkGammaColossus() {
  const rng = createRng(8010);
  const mix = new StereoMix(12.0);

  // Massive cavernous sub-brass BRAAAM hits
  mix.addBraaam(37, 0.05, 2.6, { gain: 0.36, grit: 2.8, cutoffPeak: 1600, rng }); // C#
  mix.addBraaam(38, 3.0, 2.4, { gain: 0.34, grit: 3.0, cutoffPeak: 1800, rng });  // D (menacing half-step!)
  mix.addBraaam(37, 5.8, 2.2, { gain: 0.38, grit: 3.1, cutoffPeak: 2100, rng });
  mix.addBraaam(36, 8.2, 3.5, { gain: 0.4, grit: 3.2, cutoffPeak: 2300, rng });   // Deep C drop!

  // Accelerating primal heartbeat drums (gamma pulse escalating from 75 BPM -> 150 BPM)
  let t = 0.0;
  let interval = 0.82;
  let count = 0;
  while (t < 11.2) {
    mix.addTaikoHit(t, { gain: 0.38, pitchHz: 56, decay: 4.8, rng });
    mix.addTaikoHit(t + interval * 0.24, { gain: 0.28, pitchHz: 68, decay: 6.0, pan: 0.15, rng });
    if (count > 5) {
      mix.addAnvilStrike(t + interval * 0.5, { gain: 0.12, pitch: 0.52, pan: count % 2 === 0 ? -0.5 : 0.5, rng });
    }
    t += interval;
    interval = Math.max(0.38, interval * 0.93);
    count++;
  }

  // Growling distorted gamma Reese bass underneath
  mix.addReeseBass(25, 0.0, 11.8, { gain: 0.24, detuneHz: 2.8, cutoffBase: 120, cutoffSweep: 1100, drive: 2.9 });

  // Menacing chromatic string stabs & tense riser
  const stabs = [
    [1.8, [49, 50, 56]], [4.8, [50, 51, 57]], [7.4, [49, 55, 56]],
    [9.4, [48, 54, 55]], [10.2, [49, 55, 56]],
  ];
  for (const [st, notes] of stabs) {
    mix.addRichStrings(notes, st, 0.9, { gain: 0.22, attack: 0.06, release: 0.45, cutoffPeak: 3100, rng });
  }
  mix.addReverseRiser(6.2, 1.9, { gain: 0.24, startHz: 280, endHz: 4600, rng });

  mix.applyStudioReverb(0.34, 0.76, 0.036);
  mix.applyPreviewEdges(0.03, 0.65);
  mix.masterAndNormalize(0.9, 1.18);
  return mix;
}

/**
 * 11. Ant-Man — Quantum Clockwork Heist (12s, G Minor / Dorian, 124 BPM)
 * Clever nimble pizzicato upright-bass heist groove, jazzy rimshot & hi-hat tick-tock,
 * playful mischievous xylophone/clockwork synth melody & cheeky brass punctuation!
 */
function buildAntmanQuantumClockwork() {
  const rng = createRng(8011);
  const mix = new StereoMix(12.0);
  const beat = 60 / 124; // ~0.4838s
  const eighth = beat * 0.5;

  // Nimble sneaking pizzicato heist bassline (G - Bb - C - C# - D - F - G!)
  const heistBass = [
    43, 46, 48, 49, 50, 48, 46, 43,
    43, 46, 48, 50, 53, 50, 48, 46,
    43, 46, 48, 49, 50, 53, 55, 50,
    48, 46, 45, 42, 43, 50, 43, 43,
  ];
  for (let i = 0; i < heistBass.length; i++) {
    const t = i * eighth * 1.5; // sneaky swung-feel bounce
    if (t >= 11.4) break;
    mix.addPluckedString(heistBass[i], t, 0.48, {
      gain: 0.26,
      pan: -0.18,
      pluckStyle: 'pizzicato',
      damping: 0.986,
      brightness: 0.48,
      rng,
    });
  }

  // Crisp precision clockwork rimshot + hi-hat groove
  for (let b = 0; b < 24; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    if (b % 2 === 1) mix.addSnareHit(t, { gain: 0.19, tight: 1.8, rim: true, pan: 0.25, rng });
    if (b % 4 === 0) mix.addTaikoHit(t, { gain: 0.2, pitchHz: 88, decay: 7.5, rng });
    mix.addHiHat(t, { gain: 0.06, open: false, pan: -0.35, rng });
    mix.addHiHat(t + beat * 0.62, { gain: 0.055, open: b % 4 === 3, pan: 0.35, rng }); // Swung jazz skip!
  }

  // Playful quantum clockwork celesta + synth pluck heist melody
  const melody = [
    [67, 0.5], [70, 1.0], [72, 1.5], [73, 2.0], [74, 2.5], [70, 3.5],
    [67, 4.5], [74, 5.0], [72, 5.5], [70, 6.0], [67, 7.0],
    [74, 8.5], [77, 9.0], [79, 9.5], [78, 10.0], [77, 10.5], [74, 11.0],
    [72, 12.0], [74, 12.5], [70, 13.0], [67, 14.0],
    [79, 16.0], [77, 16.5], [74, 17.0], [73, 17.5], [72, 18.0], [70, 18.5], [67, 19.5],
  ];
  for (const [m, b] of melody) {
    const t = b * beat;
    if (t >= 11.4) break;
    mix.addCelestaBell(m + 12, t, 0.75, { gain: 0.14, pan: 0.3, shimmer: 0.9 });
    mix.addSynthArpNote(m, t, 0.22, { gain: 0.15, pan: -0.25, cutoffPeak: 3600, q: 2.6, sub: false, rng });
  }

  // Cheeky espionage brass hits!
  mix.addBrassHorn(67, 7.5 * beat, 0.45, { gain: 0.22, attack: 0.03, release: 0.18, pan: 0.3, bright: 1.25, rng });
  mix.addBrassHorn(70, 15.0 * beat, 0.45, { gain: 0.22, attack: 0.03, release: 0.18, pan: -0.3, bright: 1.25, rng });
  mix.addBrassHorn(74, 19.5 * beat, 1.6, { gain: 0.24, attack: 0.04, release: 0.35, pan: 0.0, bright: 1.25, doubleOctave: true, rng });

  mix.applyPingPongDelay(beat * 0.5, 0.24, 0.16);
  mix.applyStudioReverb(0.24, 0.62, 0.02);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.89, 1.18);
  return mix;
}

/**
 * 12. Shang-Chi — Ten Rings Resonance (12s, D Pentatonic Minor: D-F-G-A-C)
 * Flowing Karplus-Strong guzheng pentatonic cascades, resonant bronze gong & metallic ring
 * overtones, ceremonial martial taiko drums, expressive gliding erhu-like solo violin!
 */
function buildShangChiTenRings() {
  const rng = createRng(8012);
  const mix = new StereoMix(12.0);

  // Flowing guzheng pentatonic harp cascades (D - F - G - A - C - D - F - A)
  const penta = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77];
  // Opening dramatic guzheng sweep
  for (let k = 0; k < penta.length; k++) {
    mix.addPluckedString(penta[k], 0.08 + k * 0.075, 2.6, {
      gain: 0.17,
      pan: -0.65 + (k / 11) * 1.3,
      pluckStyle: 'guzheng',
      damping: 0.995,
      brightness: 0.62,
      rng,
    });
  }
  // Rhythmic pentatonic guzheng ostinato
  const guzhengSeq = [62, 65, 69, 67, 65, 62, 60, 62, 69, 72, 74, 69, 67, 65, 62, 60];
  for (let i = 0; i < 42; i++) {
    const t = 1.2 + i * 0.24;
    if (t >= 11.4) break;
    mix.addPluckedString(guzhengSeq[i % guzhengSeq.length], t, 1.6, {
      gain: 0.15,
      pan: Math.cos(i * 0.7) * 0.55,
      pluckStyle: 'guzheng',
      damping: 0.993,
      brightness: 0.58,
      rng,
    });
  }

  // Resonant ceremonial bronze gong & Ten Rings chime strikes
  mix.addBronzeGong(0.05, { gain: 0.26, baseHz: 73.4, durSec: 4.5, pan: 0, rng });
  mix.addBronzeGong(6.0, { gain: 0.28, baseHz: 110.0, durSec: 5.0, pan: 0.1, rng });
  for (const rt of [2.4, 4.8, 7.2, 9.6]) {
    mix.addAnvilStrike(rt, { gain: 0.13, pitch: 1.25, pan: rt % 4.8 === 0 ? -0.45 : 0.45, rng });
  }

  // Fierce ceremonial taiko martial percussion (building intensity at 5.0s)
  const taikoTimes = [1.2, 2.4, 3.6, 4.8, 5.4, 6.0, 6.48, 6.96, 7.44, 7.92, 8.4, 8.88, 9.36, 9.84, 10.32];
  for (let i = 0; i < taikoTimes.length; i++) {
    const t = taikoTimes[i];
    mix.addTaikoHit(t, {
      gain: t >= 6.0 ? 0.36 : 0.24,
      pitchHz: i % 3 === 0 ? 74 : 92,
      decay: 3.8,
      pan: i % 2 === 0 ? -0.22 : 0.22,
      rng,
    });
  }

  // Expressive gliding erhu-inspired solo string melody (pentatonic with slides!)
  const erhu = [
    [69, 1.4, 1.6, 67], [74, 3.0, 1.5, 69], [72, 4.6, 1.3, 74],
    [69, 6.0, 1.8, 67], [77, 7.8, 1.5, 74], [74, 9.4, 2.3, 72],
  ];
  for (const [m, t, d, from] of erhu) {
    mix.addSoloString(m, t, d, {
      gain: 0.2,
      pan: 0.12,
      attack: 0.14,
      slideFromMidi: from,
      slideSec: 0.18,
      vibratoHz: 6.1,
      vibratoDepth: 0.0095,
      brightness: 3500,
      rng,
    });
  }
  mix.addRichStrings([50, 57, 62, 65], 5.6, 6.2, { gain: 0.17, attack: 0.6, cutoffPeak: 2800, rng });

  mix.applyPingPongDelay(0.48, 0.28, 0.2);
  mix.applyStudioReverb(0.38, 0.78, 0.034);
  mix.applyPreviewEdges(0.03, 0.7);
  mix.masterAndNormalize(0.9, 1.2);
  return mix;
}

/**
 * 13. X-Men — Mutant Sanctuary Elegy (12s, C Minor, 86 BPM)
 * Haunting minor felt piano motif, passionate solo cello & violin tragic-heroic duet,
 * swelling amber orchestral strings & solemn brass.
 */
function buildXmenMutantElegy() {
  const rng = createRng(8013);
  const mix = new StereoMix(12.0);

  // Haunting piano ostinato (Cm -> Ab -> Fm -> G)
  const pianoBars = [
    [0.0, [48, 60, 63, 67]],
    [3.0, [44, 56, 60, 63]],
    [6.0, [41, 53, 56, 60]],
    [9.0, [43, 55, 59, 62]],
  ];
  for (const [start, notes] of pianoBars) {
    for (let k = 0; k < 6; k++) {
      const t = start + k * 0.5;
      if (t >= 11.4) break;
      mix.addPianoNote(notes[k % notes.length], t, 2.2, {
        gain: 0.17,
        felt: true,
        pan: -0.28 + (k % 4) * 0.18,
        velocity: k === 0 ? 0.9 : 0.7,
        rng,
      });
    }
    mix.addRichStrings(notes, start, 3.4, { gain: 0.18, attack: 0.6, release: 0.9, cutoffPeak: 2400, rng });
  }

  // Deep emotional solo cello theme
  const cello = [
    [55, 0.3, 2.2, null], [56, 2.6, 1.0, 55], [60, 3.6, 2.2, 56],
    [58, 6.0, 1.8, 60], [56, 7.9, 1.1, 58], [55, 9.0, 2.8, 56],
  ];
  for (const [m, t, d, from] of cello) {
    mix.addSoloString(m, t, d, { gain: 0.22, pan: -0.22, attack: 0.2, slideFromMidi: from, brightness: 2200, rng });
  }
  // Violin counter-voice rising in the second half
  const violin = [
    [68, 6.0, 1.8, 67], [72, 7.9, 1.2, 68], [71, 9.1, 2.6, 72],
  ];
  for (const [m, t, d, from] of violin) {
    mix.addSoloString(m, t, d, { gain: 0.15, pan: 0.24, attack: 0.22, slideFromMidi: from, brightness: 3000, rng });
  }

  mix.addBrassHorn(48, 3.0, 3.0, { gain: 0.17, attack: 0.4, bright: 0.85, rng });
  mix.addBrassHorn(53, 6.0, 3.0, { gain: 0.2, attack: 0.35, bright: 0.95, rng });
  mix.addBrassHorn(55, 9.0, 2.8, { gain: 0.22, attack: 0.3, bright: 1.05, doubleOctave: true, rng });
  mix.addTaikoHit(6.0, { gain: 0.24, pitchHz: 70, decay: 3.4, rng });
  mix.addTaikoHit(9.0, { gain: 0.28, pitchHz: 66, decay: 3.0, rng });

  mix.applyPingPongDelay(0.5, 0.26, 0.18);
  mix.applyStudioReverb(0.4, 0.8, 0.036);
  mix.applyPreviewEdges(0.04, 0.7);
  mix.masterAndNormalize(0.89, 1.18);
  return mix;
}

/**
 * 14. Deadpool — Crimson Chaos Overture (12s, E Minor / Blues-Rock, 134 BPM)
 * Swaggering punk-synth bassline, overdriven guitar stabs, punchy syncopated brass hits,
 * crisp driving rock snare/hi-hat groove & cheeky irreverent lead riff!
 */
function buildDeadpoolChaosOverture() {
  const rng = createRng(8014);
  const mix = new StereoMix(12.0);
  const beat = 60 / 134; // ~0.4477s

  // Swaggering driving rock drums (kick on 1, 2&, 3; loud snare on 2, 4)
  for (let b = 0; b < 26; b++) {
    const t = b * beat;
    if (t >= 11.4) break;
    if (b % 4 === 0 || b % 4 === 2) mix.addTaikoHit(t, { gain: 0.34, pitchHz: 74, decay: 7.0, rng });
    if (b % 4 === 1 || b % 4 === 3) mix.addSnareHit(t, { gain: 0.28, tight: 1.05, pan: 0.05, rng });
    if (b % 4 === 1) mix.addTaikoHit(t + beat * 0.5, { gain: 0.26, pitchHz: 74, decay: 7.5, rng });
    mix.addHiHat(t, { gain: 0.065, open: false, pan: 0.3, rng });
    mix.addHiHat(t + beat * 0.5, { gain: 0.07, open: b % 4 === 3, pan: -0.3, rng });
  }

  // Cheeky swaggering punk-synth bassline (E - G - A - Bb - A - G - E!)
  const bassLine = [
    [40, 0], [40, 0.5], [43, 1.0], [45, 1.5], [46, 2.0], [45, 2.5], [43, 3.0], [40, 3.5],
    [40, 4], [43, 4.5], [45, 5.0], [47, 5.5], [45, 6.0], [43, 6.5], [38, 7.0], [40, 7.5],
  ];
  for (let rep = 0; rep < 3; rep++) {
    for (const [m, b] of bassLine) {
      const t = (rep * 8 + b) * beat;
      if (t >= 11.4) break;
      mix.addSynthArpNote(m, t, 0.22, { gain: 0.24, pan: -0.1, cutoffPeak: 3100, q: 2.8, sub: true, rng });
      if (b % 2 === 0) {
        mix.addArcGuitar(m, t, 0.28, { gain: 0.2, pan: b % 4 === 0 ? -0.45 : 0.45, drive: 4.8, palmMute: b % 4 !== 0 });
      }
    }
  }

  // Punchy irreverent big-band brass stabs & cheeky swagger riff!
  const brassStabs = [
    [64, 0.0, 0.35], [67, 0.75, 0.35], [70, 1.5, 0.5], [69, 2.5, 0.4], [64, 3.5, 0.4],
    [71, 8.0, 0.5], [70, 8.75, 0.4], [69, 9.5, 0.5], [67, 10.5, 0.4], [64, 11.25, 0.8],
    [76, 16.0, 0.6], [75, 16.75, 0.5], [74, 17.5, 0.6], [71, 18.5, 0.8], [76, 20.0, 2.2],
  ];
  for (const [m, b, d] of brassStabs) {
    const t = b * beat;
    if (t >= 11.4) break;
    mix.addBrassHorn(m, t, d * beat, { gain: 0.24, attack: 0.03, release: 0.18, pan: 0.15, bright: 1.3, doubleOctave: b >= 16, rng });
  }

  mix.applyPingPongDelay(beat * 0.5, 0.2, 0.14);
  mix.applyStudioReverb(0.22, 0.6, 0.018);
  mix.applyPreviewEdges(0.02, 0.6);
  mix.masterAndNormalize(0.9, 1.18);
  return mix;
}

/**
 * 15. Fantastic Four — First Steps Celestial Wonder (12s, Eb Lydian, 110 BPM)
 * Bright 1960s space-age optimism: sparkling celesta & warm piano chords, gliding retro
 * CS-80 analog synth wonder lead, soaring Lydian brass fanfare & uplifting strings!
 */
function buildFantasticFourWonder() {
  const rng = createRng(8015);
  const mix = new StereoMix(12.0);
  const beat = 60 / 110; // ~0.545s

  // Bright Lydian progression: Ebmaj7 -> F/Eb -> Gm7 -> Bbmaj7 -> Ebmaj9
  const prog = [
    { start: 0, dur: 3.1, chord: [51, 55, 58, 63], sparkle: [75, 79, 82, 87, 81, 79] },
    { start: 3, dur: 3.1, chord: [51, 57, 60, 65], sparkle: [77, 81, 84, 89, 84, 81] },
    { start: 6, dur: 3.1, chord: [55, 58, 62, 65], sparkle: [74, 79, 82, 86, 82, 79] },
    { start: 9, dur: 3.0, chord: [51, 55, 58, 65, 70], sparkle: [75, 79, 82, 87, 91, 94] },
  ];

  for (const ch of prog) {
    mix.addAnalogSynth(ch.chord, ch.start, ch.dur, {
      gain: 0.19,
      attack: 0.28,
      release: 0.7,
      cutoffStart: 850,
      cutoffEnd: 3800,
      q: 1.8,
      rng,
    });
    mix.addRichStrings(ch.chord.map((n) => n + 12), ch.start + 0.1, ch.dur, {
      gain: 0.15,
      attack: 0.45,
      cutoffPeak: 3400,
      rng,
    });
    for (let k = 0; k < ch.sparkle.length; k++) {
      const t = ch.start + k * 0.45;
      if (t >= 11.4) break;
      mix.addCelestaBell(ch.sparkle[k], t, 2.0, { gain: 0.12, pan: -0.55 + k * 0.22, shimmer: 1.2 });
      mix.addPianoNote(ch.sparkle[k] - 12, t, 1.5, { gain: 0.11, pan: 0.45 - k * 0.18, velocity: 0.8, rng });
    }
    mix.addTaikoHit(ch.start, { gain: 0.22, pitchHz: 84, decay: 3.5, rng });
  }

  // Soaring optimistic space-age Lydian brass fanfare!
  const fanfare = [
    [63, 0.3, 1.1], [69, 1.4, 0.8], [70, 2.2, 1.0],
    [72, 3.2, 1.4], [74, 4.6, 1.3], [75, 6.0, 1.6],
    [74, 7.6, 0.7], [77, 8.3, 0.7], [79, 9.0, 2.8],
  ];
  for (const [m, t, d] of fanfare) {
    mix.addBrassHorn(m, t, d, { gain: 0.22, attack: 0.1, release: 0.38, pan: 0.08, bright: 1.18, doubleOctave: t >= 6, rng });
  }
  mix.addChoirPad([63, 67, 70, 75], 6.0, 5.8, { gain: 0.16, vowel: 'aah', attack: 0.6, release: 1.0, rng });

  mix.applyPingPongDelay(beat * 0.75, 0.34, 0.22);
  mix.applyStudioReverb(0.38, 0.78, 0.032);
  mix.applyPreviewEdges(0.03, 0.7);
  mix.masterAndNormalize(0.89, 1.22);
  return mix;
}

/**
 * 16. Venom — Nocturnal Symbiote Tension (12s, G Phrygian / Dark Thriller)
 * Growling menacing Reese sub-bass modulation, monstrous low brass BRAAAMs,
 * industrial metallic scrapes, sinister minor string tremolos & dark sub-drops!
 */
function buildVenomNocturnalSymbiote() {
  const rng = createRng(8016);
  const mix = new StereoMix(12.0);

  // Growling predatory Reese sub-bass
  mix.addReeseBass(31, 0.0, 4.2, { gain: 0.28, detuneHz: 2.5, cutoffBase: 140, cutoffSweep: 1100, drive: 2.8 });
  mix.addReeseBass(32, 4.0, 3.2, { gain: 0.28, detuneHz: 3.1, cutoffBase: 160, cutoffSweep: 1250, drive: 3.0 });
  mix.addReeseBass(31, 7.0, 4.9, { gain: 0.3, detuneHz: 3.4, cutoffBase: 180, cutoffSweep: 1400, drive: 3.2 });

  // Monstrous low brass BRAAAM blasts
  mix.addBraaam(43, 0.2, 2.6, { gain: 0.3, grit: 2.7, cutoffPeak: 1700, rng });
  mix.addBraaam(44, 4.1, 2.4, { gain: 0.32, grit: 2.9, cutoffPeak: 1900, rng });
  mix.addBraaam(43, 7.2, 3.8, { gain: 0.36, grit: 3.1, cutoffPeak: 2100, rng });

  // Sinister rapid minor-second spiccato thriller tremolo
  const creep = [55, 56, 55, 54, 55, 58, 56, 55];
  for (let i = 0; i < 48; i++) {
    const t = 1.6 + i * 0.2;
    if (t >= 11.4) break;
    mix.addSpiccatoNote(creep[i % creep.length], t, 0.16, {
      gain: t >= 7.0 ? 0.14 : 0.1,
      pan: (i % 2 === 0 ? -1 : 1) * 0.48,
      cutoff: 1800,
      accent: i % 4 === 0 ? 1.3 : 0.78,
      rng,
    });
  }

  // Unsettling industrial metallic strikes + heavy nocturnal percussion + horror riser
  mix.addReverseRiser(5.4, 1.8, { gain: 0.26, startHz: 300, endHz: 5800, rng });
  for (const hitT of [0.2, 2.2, 4.1, 7.2, 8.2, 9.2, 10.2]) {
    mix.addTaikoHit(hitT, { gain: 0.34, pitchHz: 58, decay: 4.0, rng });
  }
  for (const mT of [1.2, 3.2, 5.2, 8.7, 9.7]) {
    mix.addAnvilStrike(mT, { gain: 0.16, pitch: 0.55 + (mT % 3) * 0.1, pan: mT % 2 < 1 ? -0.6 : 0.6, rng });
  }

  // Brooding dark cello menace
  mix.addSoloString(56, 7.3, 2.2, { gain: 0.17, pan: -0.2, slideFromMidi: 55, brightness: 1900, rng });
  mix.addSoloString(55, 9.6, 2.2, { gain: 0.18, pan: 0.2, slideFromMidi: 56, brightness: 1800, rng });

  mix.applyPingPongDelay(0.4, 0.34, 0.22);
  mix.applyStudioReverb(0.36, 0.8, 0.04);
  mix.applyPreviewEdges(0.03, 0.65);
  mix.masterAndNormalize(0.9, 1.2);
  return mix;
}

// ═══════════════════════════════════════════════════════════════════════════
// RUNNER — ALWAYS REGENERATES ALL 22 MP3s AND WRITES CONTENT-HASH MANIFEST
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
    engineVersion: '2.0.0',
    generatedAt: new Date().toISOString(),
    soundscapes: {},
    previews: {},
  };

  console.log('=== MARVELVERSE Studio Score Engine v2 ===');
  console.log(`Rendering ${SOUNDSCAPE_JOBS.length} seamless 32s Universe Soundscapes...`);
  for (const job of SOUNDSCAPE_JOBS) {
    const outPath = path.join(SOUNDSCAPE_DIR, job.file);
    const start = Date.now();
    const mix = job.build();
    const info = encodeToMp3(mix, outPath, {
      title: job.title,
      album: 'MARVELVERSE Universe Soundscapes v2',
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

  console.log(`\nRendering ${PREVIEW_JOBS.length} distinct 12s Movie Motif Previews...`);
  for (const job of PREVIEW_JOBS) {
    const outPath = path.join(PREVIEW_DIR, job.file);
    const start = Date.now();
    const mix = job.build();
    const info = encodeToMp3(mix, outPath, {
      title: job.title,
      album: 'MARVELVERSE Movie Motif Previews v2',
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
  console.log(`All 22 cinematic MP3 tracks mastered in ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
}

main();
