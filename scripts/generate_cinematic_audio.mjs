#!/usr/bin/env node
/**
 * MARVELVERSE Original Cinematic Audio Mastering Pipeline
 * Generates 100% original studio-mastered orchestral/cinematic MP3 tracks:
 *   - 6 seamless-looping Universe Ambient Soundscapes (/public/audio/soundscapes/)
 *   - 16 distinct Movie Genre/Character Motif Previews (/public/audio/previews/)
 *
 * Zero copyrighted melodies, samples, or studio recordings.
 * Source of the original, production-ready soundtrack files for the app.
 * Uses band-limited additive orchestral synthesis, dynamic brass swells,
 * bowed string ensembles, cinematic percussion, and stereo concert-hall reverb,
 * mastered via ffmpeg libmp3lame.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const SOUNDSCAPE_DIR = path.resolve('public/audio/soundscapes');
const PREVIEW_DIR = path.resolve('public/audio/previews');

fs.mkdirSync(SOUNDSCAPE_DIR, { recursive: true });
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

// Musical pitch helper: MIDI note to Hz
function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Seeded PRNG for deterministic, clean studio rendering
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Smooth ADSR / cinematic swell envelope
function cinematicEnv(t, start, dur, attack, release) {
  const relT = t - start;
  if (relT < 0 || relT > dur) return 0;
  let gain = 1;
  if (relT < attack) {
    const x = relT / Math.max(0.001, attack);
    gain *= x * x * (3 - 2 * x); // smoothstep bow onset
  }
  const tailStart = dur - release;
  if (relT > tailStart) {
    const x = Math.max(0, (dur - relT) / Math.max(0.001, release));
    gain *= x * x * (3 - 2 * x);
  }
  return gain;
}

// Stereo buffer wrapper
class StereoMix {
  constructor(seconds) {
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

  // Lush bowed orchestral string ensemble (multiple detuned warm saw-like voices)
  addStringChord(notesMidi, startSec, durSec, opts = {}) {
    const {
      gain = 0.14,
      attack = 1.1,
      release = 1.5,
      brightness = 0.72,
      vibratoHz = 5.1,
      vibratoDepth = 0.0038,
      detuneSpread = 0.0042,
      rng = createRng(101),
    } = opts;

    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const voiceCount = 4; // 4 ensemble players per note
    const normGain = gain / Math.sqrt(notesMidi.length * voiceCount);

    for (let nIdx = 0; nIdx < notesMidi.length; nIdx++) {
      const baseHz = midiToHz(notesMidi[nIdx]);
      for (let v = 0; v < voiceCount; v++) {
        const pan = -0.72 + (1.44 * ((nIdx * voiceCount + v) / Math.max(1, notesMidi.length * voiceCount - 1)));
        const panL = Math.cos(((pan + 1) * Math.PI) / 4);
        const panR = Math.sin(((pan + 1) * Math.PI) / 4);
        const detune = 1 + ((v - (voiceCount - 1) / 2) / voiceCount) * detuneSpread + (rng() - 0.5) * 0.0014;
        const hz = baseHz * detune;
        const vibRate = vibratoHz + (rng() - 0.5) * 0.6;
        const vibPhase = rng() * Math.PI * 2;
        let phase = rng() * Math.PI * 2;
        const harmonics = Math.min(8, Math.max(4, Math.floor(6500 / hz)));
        const hInv = new Float32Array(harmonics + 1);
        for (let h = 1; h <= harmonics; h++) {
          hInv[h] = 1 / Math.pow(h, 1.15);
        }

        for (let i = startIdx; i < endIdx; i++) {
          const t = i / SAMPLE_RATE;
          const env = cinematicEnv(t, startSec, durSec, attack, release);
          if (env <= 0) continue;
          const relT = t - startSec;
          const vibOnset = relT < 0.9 ? relT / 0.9 : 1;
          const instHz = hz * (1 + Math.sin(2 * Math.PI * vibRate * t + vibPhase) * vibratoDepth * vibOnset);
          phase += (2 * Math.PI * instHz) / SAMPLE_RATE;

          // Band-limited bowed string timbre (warm harmonic rolloff + swell brightness)
          let sample = 0;
          const dynamicBright = brightness * (0.65 + 0.35 * env);
          let bPow = 1;
          for (let h = 1; h <= harmonics; h++) {
            sample += Math.sin(phase * h) * (bPow * hInv[h]);
            bPow *= dynamicBright;
          }
          const out = sample * env * normGain;
          this.L[i] += out * panL;
          this.R[i] += out * panR;
        }
      }
    }
  }

  // Heroic French horn / cinema brass swell (harmonic brightness blooms with dynamics)
  addBrassVoice(midi, startSec, durSec, opts = {}) {
    const {
      gain = 0.16,
      attack = 0.65,
      release = 0.9,
      pan = 0,
      flare = 1.0,
      slideCents = -18,
    } = opts;

    const baseHz = midiToHz(midi);
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const panL = Math.cos(((pan + 1) * Math.PI) / 4);
    const panR = Math.sin(((pan + 1) * Math.PI) / 4);
    const maxH = Math.min(10, Math.max(5, Math.floor(7200 / baseHz)));
    const hInv = new Float32Array(maxH + 1);
    for (let h = 1; h <= maxH; h++) {
      hInv[h] = 1 / Math.pow(h, 0.85);
    }
    let phase1 = 0;
    let phase2 = 1.1;

    for (let i = startIdx; i < endIdx; i++) {
      const t = i / SAMPLE_RATE;
      const env = cinematicEnv(t, startSec, durSec, attack, release);
      if (env <= 0) continue;
      const relT = t - startSec;
      const slideFactor = Math.pow(2, (slideCents * Math.exp(-relT * 10)) / 1200);
      const vib = 1 + Math.sin(2 * Math.PI * 4.7 * t) * 0.0022 * (relT < 0.8 ? relT / 0.8 : 1);
      const hz = baseHz * slideFactor * vib;
      phase1 += (2 * Math.PI * hz) / SAMPLE_RATE;
      phase2 += (2 * Math.PI * hz * 1.0028) / SAMPLE_RATE;

      const swell = env * Math.sqrt(env) * flare;
      const baseBright = 0.55 + 0.34 * swell;
      let sample = (Math.sin(phase1) + 0.65 * Math.sin(phase2)) * 0.85;
      let bPow = baseBright;
      for (let h = 2; h <= maxH; h++) {
        const tilt = bPow * hInv[h];
        sample += (Math.sin(phase1 * h) + 0.65 * Math.sin(phase2 * h)) * tilt;
        bPow *= baseBright;
      }
      const out = sample * 0.42 * env * gain;
      this.L[i] += out * panL;
      this.R[i] += out * panR;
    }
  }

  // Deep sub-orchestral contrabass & cosmic drone foundation
  addDeepDrone(midiNotes, startSec, durSec, opts = {}) {
    const { gain = 0.22, attack = 1.8, release = 2.0, pulseHz = 0.14 } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));

    for (let n = 0; n < midiNotes.length; n++) {
      const hz = midiToHz(midiNotes[n]);
      let p1 = 0;
      let p2 = 0.7;
      for (let i = startIdx; i < endIdx; i++) {
        const t = i / SAMPLE_RATE;
        const env = cinematicEnv(t, startSec, durSec, attack, release);
        if (env <= 0) continue;
        const breath = 0.82 + 0.18 * Math.sin(2 * Math.PI * pulseHz * t + n * 1.3);
        p1 += (2 * Math.PI * hz) / SAMPLE_RATE;
        p2 += (2 * Math.PI * hz * 1.0018) / SAMPLE_RATE;
        const sig =
          (Math.sin(p1) * 0.7 +
            Math.sin(p1 * 2) * 0.25 +
            Math.sin(p2 * 3) * 0.12 * breath +
            Math.sin(p1 * 4) * 0.05 * breath) *
          env *
          breath *
          (gain / midiNotes.length);
        this.L[i] += sig * 0.96;
        this.R[i] += sig * 0.96;
      }
    }
  }

  // Atmospheric space choir / cosmic synthesizer pad
  addCosmicSpaceAir(startSec, durSec, opts = {}) {
    const { gain = 0.045, cutoffHz = 520, rng = createRng(777) } = opts;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    let lpL = 0;
    let lpR = 0;
    let hpL = 0;
    let hpR = 0;
    const rc = 1 / (2 * Math.PI * cutoffHz);
    const dt = 1 / SAMPLE_RATE;
    const alpha = dt / (rc + dt);

    for (let i = startIdx; i < endIdx; i++) {
      const t = i / SAMPLE_RATE;
      const env = cinematicEnv(t, startSec, durSec, 2.0, 2.0);
      if (env <= 0) continue;
      const sweep = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.09 * t);
      const wL = rng() * 2 - 1;
      const wR = rng() * 2 - 1;
      lpL += alpha * (wL - lpL);
      lpR += alpha * (wR - lpR);
      hpL = 0.992 * (hpL + lpL - (i > 0 ? lpL * 0.98 : 0));
      hpR = 0.992 * (hpR + lpR - (i > 0 ? lpR * 0.98 : 0));
      this.L[i] += lpL * env * gain * sweep;
      this.R[i] += lpR * env * gain * (1.2 - sweep * 0.4);
    }
  }

  // Crystalline celesta / mystic harp / cosmic shimmer arpeggio note
  addPluckBell(midi, startSec, durSec, opts = {}) {
    const { gain = 0.09, pan = 0, metallic = 0.15, decayRate = 2.6 } = opts;
    const hz = midiToHz(midi);
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const panL = Math.cos(((pan + 1) * Math.PI) / 4);
    const panR = Math.sin(((pan + 1) * Math.PI) / 4);

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const attackEnv = Math.min(1, relT / 0.014);
      const decay = Math.exp(-relT * decayRate);
      const overtoneDecay = Math.exp(-relT * (decayRate * 2.4));
      const sig =
        (Math.sin(2 * Math.PI * hz * relT) * 0.68 +
          Math.sin(2 * Math.PI * hz * 2.0 * relT) * 0.24 * overtoneDecay +
          Math.sin(2 * Math.PI * hz * 3.0 * relT) * 0.1 * overtoneDecay +
          Math.sin(2 * Math.PI * hz * 2.756 * relT) * metallic * overtoneDecay) *
        attackEnv *
        decay *
        gain;
      this.L[i] += sig * panL;
      this.R[i] += sig * panR;
    }
  }

  // Cinematic Taiko / Orchestral Bass Drum boom
  addTaikoBoom(startSec, opts = {}) {
    const { gain = 0.34, startHz = 115, endHz = 36, decay = 3.2, pan = 0, rng = createRng(99) } = opts;
    const durSec = 1.6;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const panL = Math.cos(((pan + 1) * Math.PI) / 4);
    const panR = Math.sin(((pan + 1) * Math.PI) / 4);
    let phase = 0;
    let noiseLP = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const freq = endHz + (startHz - endHz) * Math.exp(-relT * 28);
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const body = Math.sin(phase) * Math.exp(-relT * decay);
      const click = (rng() * 2 - 1) * Math.exp(-relT * 52);
      noiseLP += 0.16 * (click - noiseLP);
      const out = (body * 0.85 + noiseLP * 0.55) * Math.min(1, relT / 0.004) * gain;
      this.L[i] += out * panL;
      this.R[i] += out * panR;
    }
  }

  // Polyrhythmic tribal / djembe / anvil percussion hit
  addPitchedDrum(startSec, opts = {}) {
    const { gain = 0.22, hz = 165, decay = 8.5, metallic = false, pan = 0, rng = createRng(55) } = opts;
    const durSec = 0.75;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const panL = Math.cos(((pan + 1) * Math.PI) / 4);
    const panR = Math.sin(((pan + 1) * Math.PI) / 4);
    let phase = 0;

    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const pitch = hz * (1 + 0.45 * Math.exp(-relT * 42));
      phase += (2 * Math.PI * pitch) / SAMPLE_RATE;
      let sig;
      if (metallic) {
        sig =
          (Math.sin(phase) * 0.45 +
            Math.sin(phase * 2.756) * 0.35 +
            Math.sin(phase * 5.404) * 0.22 +
            (rng() * 2 - 1) * 0.25 * Math.exp(-relT * 45)) *
          Math.exp(-relT * decay);
      } else {
        sig =
          (Math.sin(phase) * 0.78 +
            Math.sin(phase * 1.58) * 0.22 * Math.exp(-relT * 14) +
            (rng() * 2 - 1) * 0.22 * Math.exp(-relT * 65)) *
          Math.exp(-relT * decay);
      }
      const out = sig * Math.min(1, relT / 0.003) * gain;
      this.L[i] += out * panL;
      this.R[i] += out * panR;
    }
  }

  // Subtle filtered snare / espionage tick
  addPulseTick(startSec, opts = {}) {
    const { gain = 0.09, pan = 0, decay = 38, rng = createRng(33) } = opts;
    const durSec = 0.22;
    const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
    const endIdx = Math.min(this.frames, Math.floor((startSec + durSec) * SAMPLE_RATE));
    const panL = Math.cos(((pan + 1) * Math.PI) / 4);
    const panR = Math.sin(((pan + 1) * Math.PI) / 4);
    let prev = 0;
    for (let i = startIdx; i < endIdx; i++) {
      const relT = i / SAMPLE_RATE - startSec;
      const white = rng() * 2 - 1;
      const hp = white - prev * 0.82;
      prev = white;
      const out = hp * Math.exp(-relT * decay) * gain;
      this.L[i] += out * panL;
      this.R[i] += out * panR;
    }
  }

  // Lush Stereo Concert Hall Reverb (Freeverb-inspired parallel damped combs + allpass diffusers)
  applyConcertHallReverb(wet = 0.36, roomDecay = 0.84, damping = 0.32) {
    const combDelaysL = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116];
    const combDelaysR = combDelaysL.map((d) => d + 23);
    const apDelaysL = [556, 441, 341, 225];
    const apDelaysR = apDelaysL.map((d) => d + 19);

    const processChannel = (input, combDelays, apDelays) => {
      const out = new Float32Array(input.length);
      const combs = combDelays.map((len) => ({
        buf: new Float32Array(len),
        idx: 0,
        filterStore: 0,
      }));
      const aps = apDelays.map((len) => ({
        buf: new Float32Array(len),
        idx: 0,
      }));

      for (let i = 0; i < input.length; i++) {
        const x = input[i];
        let acc = 0;
        for (let c = 0; c < combs.length; c++) {
          const comb = combs[c];
          const y = comb.buf[comb.idx];
          comb.filterStore = y * (1 - damping) + comb.filterStore * damping;
          comb.buf[comb.idx] = x + comb.filterStore * roomDecay;
          comb.idx = (comb.idx + 1) % comb.buf.length;
          acc += y;
        }
        acc *= 0.16;

        for (let a = 0; a < aps.length; a++) {
          const ap = aps[a];
          const bufOut = ap.buf[ap.idx];
          const v = -acc + bufOut;
          ap.buf[ap.idx] = acc + bufOut * 0.5;
          ap.idx = (ap.idx + 1) % ap.buf.length;
          acc = v;
        }
        out[i] = x * (1 - wet * 0.45) + acc * wet;
      }
      return out;
    };

    this.L = processChannel(this.L, combDelaysL, apDelaysL);
    this.R = processChannel(this.R, combDelaysR, apDelaysR);
  }

  // Wrap tail onto head for seamless click-free looping background soundscapes
  wrapSeamlessLoop(targetSeconds) {
    const targetFrames = Math.floor(targetSeconds * SAMPLE_RATE);
    const tailFrames = Math.min(this.frames - targetFrames, Math.floor(4.0 * SAMPLE_RATE));
    const newL = new Float32Array(targetFrames);
    const newR = new Float32Array(targetFrames);

    for (let i = 0; i < targetFrames; i++) {
      newL[i] = this.L[i];
      newR[i] = this.R[i];
    }
    // Fold natural reverb tail back into the opening bars
    for (let i = 0; i < tailFrames; i++) {
      const fade = 1 - i / tailFrames;
      newL[i] += this.L[targetFrames + i] * fade;
      newR[i] += this.R[targetFrames + i] * fade;
    }
    // Micro 12ms boundary smoothing to guarantee zero click
    const edge = Math.floor(0.012 * SAMPLE_RATE);
    for (let i = 0; i < edge; i++) {
      const w = i / edge;
      const startL = newL[i];
      const startR = newR[i];
      const endL = newL[targetFrames - edge + i];
      const endR = newR[targetFrames - edge + i];
      newL[i] = startL * w + endL * (1 - w);
      newR[i] = startR * w + endR * (1 - w);
    }

    this.frames = targetFrames;
    this.L = newL;
    this.R = newR;
  }

  // Normalize & soft-saturate cinema warmth
  masterWarmth(targetPeak = 0.86) {
    let peak = 0.0001;
    for (let i = 0; i < this.frames; i++) {
      const aL = Math.abs(this.L[i]);
      const aR = Math.abs(this.R[i]);
      if (aL > peak) peak = aL;
      if (aR > peak) peak = aR;
    }
    const scale = targetPeak / peak;
    for (let i = 0; i < this.frames; i++) {
      this.L[i] = Math.tanh(this.L[i] * scale * 1.12) * 0.92;
      this.R[i] = Math.tanh(this.R[i] * scale * 1.12) * 0.92;
    }
  }

  // Encode directly to MP3 via ffmpeg
  writeMp3(outPath, bitrate = '128k') {
    const interleaved = new Float32Array(this.frames * 2);
    for (let i = 0; i < this.frames; i++) {
      interleaved[i * 2] = this.L[i];
      interleaved[i * 2 + 1] = this.R[i];
    }
    const rawBuf = Buffer.from(interleaved.buffer);
    const res = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-f', 'f32le',
        '-ar', String(SAMPLE_RATE),
        '-ac', '2',
        '-i', 'pipe:0',
        '-af', 'highpass=f=26,alimiter=limit=0.92',
        '-codec:a', 'libmp3lame',
        '-b:a', bitrate,
        '-q:a', '2',
        outPath,
      ],
      { input: rawBuf, stdio: ['pipe', 'ignore', 'pipe'] },
    );
    if (res.status !== 0) {
      throw new Error(`ffmpeg failed for ${outPath}: ${res.stderr?.toString()}`);
    }
    const sizeKB = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`  ✓ ${path.relative(process.cwd(), outPath)} (${(this.frames / SAMPLE_RATE).toFixed(1)}s · ${sizeKB} KB)`);
  }
}

// =============================================================================
// 1. SIX UNIVERSE-SPECIFIC AMBIENT SOUNDSCAPES (Seamless 24s Cinematic Loops)
// =============================================================================
function buildUniverseSoundscapes() {
  console.log('\n[1/2] Composing 6 Universe-Specific Ambient Soundscapes...');

  // 1. MCU — Noble Heroic Horizon (D minor -> Bb major -> F major -> C major)
  {
    const loopSec = 24;
    const mix = new StereoMix(loopSec + 4);
    const rng = createRng(1001);
    mix.addCosmicSpaceAir(0, loopSec + 2, { gain: 0.032, cutoffHz: 460, rng });
    const chords = [
      { t: 0, bass: [38, 50], strings: [50, 57, 62, 65, 69], horn: 62 },  // Dm
      { t: 6, bass: [34, 46], strings: [46, 53, 58, 62, 65], horn: 65 },  // Bb
      { t: 12, bass: [41, 53], strings: [53, 57, 60, 65, 69], horn: 69 }, // F
      { t: 18, bass: [36, 48], strings: [48, 55, 60, 64, 67], horn: 67 }, // C
    ];
    for (const c of chords) {
      mix.addDeepDrone(c.bass, c.t, 6.6, { gain: 0.24, attack: 1.4, release: 1.8 });
      mix.addStringChord(c.strings, c.t, 6.8, { gain: 0.17, attack: 1.3, release: 1.7, brightness: 0.72, rng });
      mix.addBrassVoice(c.horn, c.t + 1.4, 4.4, { gain: 0.11, attack: 1.2, release: 1.3, pan: -0.18, flare: 0.85 });
      mix.addBrassVoice(c.horn - 12, c.t + 1.8, 3.8, { gain: 0.08, attack: 1.0, release: 1.2, pan: 0.22, flare: 0.7 });
    }
    // Gentle noble celesta shimmer + subtle distant orchestral pulse
    const shimmerNotes = [74, 77, 81, 86, 81, 77, 79, 84, 74, 76, 81, 79];
    for (let i = 0; i < shimmerNotes.length; i++) {
      mix.addPluckBell(shimmerNotes[i], i * 2.0 + 0.5, 2.8, { gain: 0.042, pan: (i % 2 === 0 ? -0.55 : 0.55), decayRate: 1.6 });
    }
    for (let b = 0; b < 8; b++) {
      mix.addTaikoBoom(b * 3.0, { gain: b % 2 === 0 ? 0.16 : 0.09, startHz: 85, endHz: 34, decay: 2.6, rng });
    }
    mix.applyConcertHallReverb(0.42, 0.85, 0.34);
    mix.wrapSeamlessLoop(loopSec);
    mix.masterWarmth(0.84);
    mix.writeMp3(path.join(SOUNDSCAPE_DIR, 'mcu-heroic-horizon.mp3'));
  }

  // 2. X-MEN — Sanctuary Amber Elegy (C minor -> Ab major -> Fm7 -> Gsus4)
  {
    const loopSec = 24;
    const mix = new StereoMix(loopSec + 4);
    const rng = createRng(2002);
    mix.addCosmicSpaceAir(0, loopSec + 2, { gain: 0.036, cutoffHz: 390, rng });
    const chords = [
      { t: 0, bass: [36, 48], strings: [48, 55, 60, 63, 67], horn: 63 },  // Cm
      { t: 6, bass: [32, 44], strings: [44, 51, 56, 60, 63], horn: 67 },  // Ab
      { t: 12, bass: [41, 53], strings: [48, 53, 56, 60, 63], horn: 65 }, // Fm7
      { t: 18, bass: [31, 43], strings: [43, 50, 55, 60, 62], horn: 62 }, // Gsus4
    ];
    for (const c of chords) {
      mix.addDeepDrone(c.bass, c.t, 6.8, { gain: 0.22, attack: 1.6, release: 2.0 });
      mix.addStringChord(c.strings, c.t, 7.0, { gain: 0.19, attack: 1.5, release: 1.9, brightness: 0.66, vibratoDepth: 0.005, rng });
      mix.addBrassVoice(c.horn, c.t + 1.6, 4.2, { gain: 0.095, attack: 1.3, release: 1.4, pan: 0.2, flare: 0.72 });
    }
    const elegyPlucks = [72, 75, 79, 75, 74, 72, 70, 72];
    for (let i = 0; i < elegyPlucks.length; i++) {
      mix.addPluckBell(elegyPlucks[i], i * 3.0 + 1.0, 3.2, { gain: 0.048, pan: (i % 2 === 0 ? -0.45 : 0.45), decayRate: 1.4 });
    }
    mix.applyConcertHallReverb(0.46, 0.87, 0.36);
    mix.wrapSeamlessLoop(loopSec);
    mix.masterWarmth(0.82);
    mix.writeMp3(path.join(SOUNDSCAPE_DIR, 'xmen-amber-sanctuary.mp3'));
  }

  // 3. SPIDER-MAN — Metropolis Web Horizon (G minor -> Eb major -> Bb major -> F major)
  {
    const loopSec = 24;
    const mix = new StereoMix(loopSec + 4);
    const rng = createRng(3003);
    mix.addCosmicSpaceAir(0, loopSec + 2, { gain: 0.028, cutoffHz: 560, rng });
    const chords = [
      { t: 0, bass: [43, 55], strings: [55, 58, 62, 67, 70], horn: 67 },  // Gm
      { t: 6, bass: [39, 51], strings: [51, 55, 58, 63, 67], horn: 70 },  // Eb
      { t: 12, bass: [34, 46], strings: [46, 53, 58, 62, 65], horn: 74 }, // Bb
      { t: 18, bass: [41, 53], strings: [53, 57, 60, 65, 69], horn: 72 }, // F
    ];
    for (const c of chords) {
      mix.addDeepDrone(c.bass, c.t, 6.5, { gain: 0.21, attack: 1.1, release: 1.5 });
      mix.addStringChord(c.strings, c.t, 6.6, { gain: 0.18, attack: 0.95, release: 1.4, brightness: 0.78, rng });
      mix.addBrassVoice(c.horn, c.t + 1.0, 4.3, { gain: 0.10, attack: 0.9, release: 1.2, pan: -0.22, flare: 0.88 });
    }
    // Kinetic gliding city arpeggios
    const arp = [79, 82, 86, 82, 79, 82, 86, 89, 82, 86, 89, 86, 81, 84, 88, 84];
    for (let i = 0; i < arp.length; i++) {
      mix.addPluckBell(arp[i], i * 1.5, 2.2, { gain: 0.044, pan: Math.sin(i) * 0.6, decayRate: 2.1 });
    }
    for (let b = 0; b < 12; b++) {
      mix.addTaikoBoom(b * 2.0, { gain: b % 2 === 0 ? 0.14 : 0.07, startHz: 95, endHz: 38, decay: 3.1, rng });
    }
    mix.applyConcertHallReverb(0.4, 0.84, 0.3);
    mix.wrapSeamlessLoop(loopSec);
    mix.masterWarmth(0.84);
    mix.writeMp3(path.join(SOUNDSCAPE_DIR, 'spiderman-metropolis-web.mp3'));
  }

  // 4. FANTASTIC FOUR — Retro-Cosmic Frontier (C Lydian: Cmaj7 -> D/C -> Am9 -> Gmaj7)
  {
    const loopSec = 24;
    const mix = new StereoMix(loopSec + 4);
    const rng = createRng(4004);
    mix.addCosmicSpaceAir(0, loopSec + 2, { gain: 0.04, cutoffHz: 680, rng });
    const chords = [
      { t: 0, bass: [36, 48], strings: [48, 55, 60, 64, 71], horn: 71 },  // Cmaj7
      { t: 6, bass: [36, 48], strings: [50, 57, 62, 66, 69], horn: 74 },  // D/C (Lydian wonder!)
      { t: 12, bass: [33, 45], strings: [45, 52, 57, 60, 64], horn: 72 }, // Am9
      { t: 18, bass: [31, 43], strings: [43, 50, 55, 59, 66], horn: 71 }, // Gmaj7
    ];
    for (const c of chords) {
      mix.addDeepDrone(c.bass, c.t, 6.7, { gain: 0.2, attack: 1.4, release: 1.8 });
      mix.addStringChord(c.strings, c.t, 6.9, { gain: 0.17, attack: 1.2, release: 1.7, brightness: 0.8, rng });
      mix.addBrassVoice(c.horn, c.t + 1.2, 4.5, { gain: 0.1, attack: 1.1, release: 1.3, pan: 0.15, flare: 0.85 });
    }
    const celesta = [79, 83, 86, 90, 88, 86, 83, 79, 81, 84, 88, 91];
    for (let i = 0; i < celesta.length; i++) {
      mix.addPluckBell(celesta[i], i * 2.0 + 0.3, 3.0, { gain: 0.052, pan: Math.cos(i) * 0.65, metallic: 0.22, decayRate: 1.5 });
    }
    mix.applyConcertHallReverb(0.48, 0.86, 0.28);
    mix.wrapSeamlessLoop(loopSec);
    mix.masterWarmth(0.83);
    mix.writeMp3(path.join(SOUNDSCAPE_DIR, 'fantastic-four-cosmic-frontier.mp3'));
  }

  // 5. SONY SSU / VENOM — Obsidian Symbiote Pulse (E Phrygian: Em -> Fmaj7/E -> Dm/E -> Em)
  {
    const loopSec = 24;
    const mix = new StereoMix(loopSec + 4);
    const rng = createRng(5005);
    mix.addCosmicSpaceAir(0, loopSec + 2, { gain: 0.05, cutoffHz: 310, rng });
    const chords = [
      { t: 0, bass: [28, 40], strings: [40, 47, 52, 55, 59], horn: 52 },  // Em dark
      { t: 6, bass: [29, 41], strings: [41, 48, 52, 57, 60], horn: 53 },  // F/E Phrygian tension
      { t: 12, bass: [26, 38], strings: [38, 45, 50, 53, 57], horn: 50 }, // Dm brooding
      { t: 18, bass: [28, 40], strings: [40, 47, 52, 55, 62], horn: 55 }, // Em7
    ];
    for (const c of chords) {
      mix.addDeepDrone(c.bass, c.t, 6.8, { gain: 0.28, attack: 1.5, release: 1.8, pulseHz: 0.24 });
      mix.addStringChord(c.strings, c.t, 6.8, { gain: 0.16, attack: 1.4, release: 1.7, brightness: 0.58, rng });
      mix.addBrassVoice(c.horn, c.t + 1.5, 4.0, { gain: 0.13, attack: 1.0, release: 1.2, pan: -0.1, flare: 0.92 });
    }
    for (let b = 0; b < 8; b++) {
      mix.addTaikoBoom(b * 3.0, { gain: 0.24, startHz: 78, endHz: 29, decay: 2.3, rng });
      mix.addPitchedDrum(b * 3.0 + 1.5, { gain: 0.11, hz: 112, decay: 6.5, metallic: true, pan: b % 2 === 0 ? -0.4 : 0.4, rng });
    }
    mix.applyConcertHallReverb(0.44, 0.86, 0.42);
    mix.wrapSeamlessLoop(loopSec);
    mix.masterWarmth(0.84);
    mix.writeMp3(path.join(SOUNDSCAPE_DIR, 'sony-ssu-obsidian-pulse.mp3'));
  }

  // 6. COSMIC MULTIVERSE — Dimensional Nexus Choir (B minor -> Gmaj7 -> Dmaj7 -> F#m7)
  {
    const loopSec = 24;
    const mix = new StereoMix(loopSec + 4);
    const rng = createRng(6006);
    mix.addCosmicSpaceAir(0, loopSec + 2, { gain: 0.048, cutoffHz: 620, rng });
    const chords = [
      { t: 0, bass: [35, 47], strings: [47, 54, 59, 62, 66], horn: 66 },  // Bm
      { t: 6, bass: [31, 43], strings: [43, 50, 55, 59, 66], horn: 69 },  // Gmaj7
      { t: 12, bass: [38, 50], strings: [50, 57, 61, 66, 69], horn: 73 }, // Dmaj7
      { t: 18, bass: [30, 42], strings: [42, 49, 54, 57, 64], horn: 69 }, // F#m7
    ];
    for (const c of chords) {
      mix.addDeepDrone(c.bass, c.t, 6.8, { gain: 0.22, attack: 1.6, release: 1.9, pulseHz: 0.18 });
      mix.addStringChord(c.strings, c.t, 7.0, { gain: 0.18, attack: 1.4, release: 1.8, brightness: 0.76, rng });
      mix.addBrassVoice(c.horn, c.t + 1.4, 4.4, { gain: 0.095, attack: 1.2, release: 1.4, pan: -0.25, flare: 0.8 });
    }
    const astral = [78, 81, 85, 86, 90, 86, 85, 81, 78, 74, 78, 83];
    for (let i = 0; i < astral.length; i++) {
      mix.addPluckBell(astral[i], i * 2.0 + 0.25, 3.4, { gain: 0.055, pan: Math.sin(i * 1.2) * 0.7, metallic: 0.34, decayRate: 1.35 });
    }
    mix.applyConcertHallReverb(0.52, 0.88, 0.26);
    mix.wrapSeamlessLoop(loopSec);
    mix.masterWarmth(0.83);
    mix.writeMp3(path.join(SOUNDSCAPE_DIR, 'cosmic-multiverse-nexus.mp3'));
  }
}

// =============================================================================
// 2. SIXTEEN DISTINCT MOVIE MOTIF PREVIEWS (~10s Original Orchestral Cues)
// =============================================================================
function buildMoviePreviews() {
  console.log('\n[2/2] Composing 16 Distinct Original Movie Motif Previews...');

  const dur = 10.5;

  // 1. Iron Man — Arc Forge (futuristic heroic metallic orchestral percussion + brass)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(101);
    mix.addDeepDrone([33, 45], 0, 9.6, { gain: 0.23, attack: 0.5, release: 1.8 }); // A1
    mix.addStringChord([57, 64, 69, 73], 0.2, 4.8, { gain: 0.16, attack: 0.5, release: 1.2, brightness: 0.82, rng });
    mix.addStringChord([53, 60, 65, 69], 4.4, 4.8, { gain: 0.18, attack: 0.6, release: 1.6, brightness: 0.86, rng });
    // Driving futuristic metallic anvil + pulse
    for (let i = 0; i < 16; i++) {
      const t = i * 0.52;
      if (i % 2 === 0) mix.addPitchedDrum(t, { gain: 0.22, hz: 220 + (i % 4) * 35, decay: 9.5, metallic: true, pan: i % 4 === 0 ? -0.45 : 0.45, rng });
      mix.addPulseTick(t + 0.26, { gain: 0.08, pan: 0.3, rng });
    }
    mix.addTaikoBoom(0.0, { gain: 0.32, startHz: 110, endHz: 38, rng });
    mix.addTaikoBoom(4.16, { gain: 0.36, startHz: 118, endHz: 36, rng });
    // Heroic rising original brass call (A4 -> E5 -> F#5 -> A5)
    mix.addBrassVoice(69, 0.8, 1.8, { gain: 0.16, attack: 0.3, release: 0.5, pan: -0.15, flare: 1.0 });
    mix.addBrassVoice(76, 2.4, 2.0, { gain: 0.18, attack: 0.35, release: 0.6, pan: 0.15, flare: 1.1 });
    mix.addBrassVoice(78, 4.3, 1.8, { gain: 0.18, attack: 0.3, release: 0.6, pan: -0.1, flare: 1.15 });
    mix.addBrassVoice(81, 5.9, 3.2, { gain: 0.2, attack: 0.4, release: 1.3, pan: 0.0, flare: 1.2 });
    mix.applyConcertHallReverb(0.36, 0.82, 0.3);
    mix.masterWarmth(0.88);
    mix.writeMp3(path.join(PREVIEW_DIR, 'iron-man-arc-forge.mp3'));
  }

  // 2. Avengers: Endgame — Legacy Assemble (emotional heroic orchestral crescendo)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(102);
    mix.addDeepDrone([38, 50], 0, 9.8, { gain: 0.24, attack: 0.8, release: 2.0 }); // D1
    mix.addStringChord([50, 57, 62, 65, 69], 0.1, 3.6, { gain: 0.18, attack: 0.7, release: 1.0, brightness: 0.72, rng });
    mix.addStringChord([46, 53, 58, 62, 65], 3.1, 3.6, { gain: 0.2, attack: 0.6, release: 1.0, brightness: 0.78, rng });
    mix.addStringChord([48, 55, 60, 64, 67, 72], 6.0, 3.8, { gain: 0.22, attack: 0.6, release: 1.6, brightness: 0.85, rng });
    // Emotional soaring original horn choir
    mix.addBrassVoice(62, 0.6, 2.6, { gain: 0.16, attack: 0.6, release: 0.7, pan: -0.2, flare: 0.95 });
    mix.addBrassVoice(65, 3.0, 2.6, { gain: 0.18, attack: 0.55, release: 0.7, pan: 0.2, flare: 1.05 });
    mix.addBrassVoice(69, 5.4, 3.6, { gain: 0.21, attack: 0.5, release: 1.4, pan: 0.0, flare: 1.2 });
    mix.addBrassVoice(57, 5.4, 3.6, { gain: 0.15, attack: 0.5, release: 1.4, pan: -0.35, flare: 1.0 });
    mix.addTaikoBoom(0.0, { gain: 0.26, rng });
    mix.addTaikoBoom(3.0, { gain: 0.3, rng });
    mix.addTaikoBoom(5.8, { gain: 0.38, startHz: 120, endHz: 34, decay: 2.4, rng });
    mix.applyConcertHallReverb(0.45, 0.86, 0.32);
    mix.masterWarmth(0.88);
    mix.writeMp3(path.join(PREVIEW_DIR, 'avengers-endgame-legacy.mp3'));
  }

  // 3. Doctor Strange — Sanctum Prism (mystical dimensional harpsichord/bell & Phrygian strings)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(103);
    mix.addCosmicSpaceAir(0, 9.5, { gain: 0.055, cutoffHz: 700, rng });
    mix.addDeepDrone([37, 49], 0, 9.6, { gain: 0.2, attack: 0.9, release: 1.9 }); // C#
    mix.addStringChord([49, 56, 61, 64, 68], 0.2, 5.0, { gain: 0.16, attack: 0.8, release: 1.4, brightness: 0.76, rng });
    mix.addStringChord([50, 56, 61, 66, 71], 4.6, 5.0, { gain: 0.17, attack: 0.8, release: 1.8, brightness: 0.82, rng });
    // Swirling mystical 16th-style mandala arpeggio (C# Phrygian dominant feel)
    const mandala = [73, 74, 77, 80, 85, 80, 77, 74, 73, 76, 80, 83, 85, 83, 80, 76, 73, 77, 80, 85, 86, 85, 80, 73];
    for (let i = 0; i < mandala.length; i++) {
      mix.addPluckBell(mandala[i], 0.2 + i * 0.36, 2.2, {
        gain: 0.078,
        pan: Math.sin(i * 0.85) * 0.72,
        metallic: 0.42,
        decayRate: 2.3,
      });
    }
    mix.addBrassVoice(61, 4.2, 3.8, { gain: 0.11, attack: 1.0, release: 1.4, flare: 0.75 });
    mix.applyConcertHallReverb(0.52, 0.88, 0.24);
    mix.masterWarmth(0.86);
    mix.writeMp3(path.join(PREVIEW_DIR, 'doctor-strange-sanctum-prism.mp3'));
  }

  // 4. Guardians of the Galaxy — Cosmic Odyssey (adventurous starfield synth-orchestral lift)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(104);
    mix.addCosmicSpaceAir(0, 9.5, { gain: 0.045, cutoffHz: 780, rng });
    mix.addDeepDrone([38, 50], 0, 9.5, { gain: 0.2, attack: 0.5, release: 1.7 }); // D
    mix.addStringChord([50, 57, 62, 66, 69], 0.1, 4.6, { gain: 0.17, attack: 0.5, release: 1.2, brightness: 0.84, rng });
    mix.addStringChord([55, 59, 62, 67, 71], 4.2, 5.2, { gain: 0.19, attack: 0.5, release: 1.6, brightness: 0.88, rng });
    // Bright adventurous brass + sparkling star-pulse
    mix.addBrassVoice(69, 0.5, 1.9, { gain: 0.15, attack: 0.25, release: 0.5, pan: -0.25, flare: 1.0 });
    mix.addBrassVoice(74, 2.2, 2.1, { gain: 0.17, attack: 0.25, release: 0.5, pan: 0.25, flare: 1.1 });
    mix.addBrassVoice(78, 4.3, 2.0, { gain: 0.18, attack: 0.3, release: 0.6, pan: -0.1, flare: 1.15 });
    mix.addBrassVoice(81, 6.0, 3.1, { gain: 0.19, attack: 0.35, release: 1.4, pan: 0.1, flare: 1.2 });
    const stars = [74, 81, 86, 81, 78, 81, 86, 90, 79, 83, 86, 91, 86, 83, 79, 86];
    for (let i = 0; i < stars.length; i++) {
      mix.addPluckBell(stars[i], 0.15 + i * 0.52, 2.1, { gain: 0.06, pan: (i % 2 === 0 ? -0.6 : 0.6), metallic: 0.18, decayRate: 2.0 });
    }
    for (let b = 0; b < 8; b++) {
      mix.addTaikoBoom(b * 1.04, { gain: b % 2 === 0 ? 0.24 : 0.14, startHz: 105, endHz: 42, decay: 3.4, rng });
    }
    mix.applyConcertHallReverb(0.42, 0.84, 0.28);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'guardians-cosmic-odyssey.mp3'));
  }

  // 5. Black Panther — Vibranium Drums (powerful polyrhythmic orchestral & djembe percussion + regal horns)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(105);
    mix.addDeepDrone([34, 46], 0, 9.6, { gain: 0.24, attack: 0.6, release: 1.8 }); // Bb1
    mix.addStringChord([46, 53, 58, 61, 65], 0.5, 4.5, { gain: 0.15, attack: 0.7, release: 1.2, brightness: 0.74, rng });
    mix.addStringChord([48, 55, 60, 63, 67], 4.6, 4.8, { gain: 0.17, attack: 0.7, release: 1.6, brightness: 0.78, rng });
    // Polyrhythmic driving talking-drum / djembe / taiko groove
    const pattern = [0, 0.35, 0.7, 1.05, 1.22, 1.58, 1.92, 2.28, 2.62, 2.8, 3.15, 3.5, 3.85, 4.2, 4.38, 4.72, 5.08, 5.42, 5.78, 5.95, 6.3, 6.65, 7.0, 7.35, 7.7, 8.05];
    pattern.forEach((t, idx) => {
      const accent = idx % 4 === 0;
      mix.addPitchedDrum(t, {
        gain: accent ? 0.29 : 0.18,
        hz: accent ? 148 : idx % 3 === 0 ? 225 : 185,
        decay: accent ? 6.5 : 10.5,
        pan: ((idx % 5) - 2) * 0.28,
        rng,
      });
      if (idx % 4 === 0) mix.addTaikoBoom(t, { gain: 0.34, startHz: 112, endHz: 36, decay: 2.8, rng });
    });
    // Regal Dorian brass call
    mix.addBrassVoice(58, 1.2, 2.4, { gain: 0.17, attack: 0.4, release: 0.7, pan: -0.2, flare: 1.05 });
    mix.addBrassVoice(65, 3.4, 2.4, { gain: 0.19, attack: 0.4, release: 0.7, pan: 0.2, flare: 1.1 });
    mix.addBrassVoice(67, 5.6, 3.3, { gain: 0.2, attack: 0.45, release: 1.3, pan: 0.0, flare: 1.15 });
    mix.applyConcertHallReverb(0.38, 0.82, 0.35);
    mix.masterWarmth(0.88);
    mix.writeMp3(path.join(PREVIEW_DIR, 'black-panther-vibranium-drums.mp3'));
  }

  // 6. Spider-Man: No Way Home — Heart & Destiny (emotional superhero orchestral strings + soaring melody)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(106);
    mix.addDeepDrone([31, 43], 0, 9.6, { gain: 0.2, attack: 0.7, release: 1.9 }); // G1
    mix.addStringChord([55, 58, 62, 67, 70], 0.1, 3.5, { gain: 0.19, attack: 0.65, release: 1.1, brightness: 0.76, rng });
    mix.addStringChord([51, 55, 58, 63, 67], 3.1, 3.4, { gain: 0.21, attack: 0.55, release: 1.1, brightness: 0.82, rng });
    mix.addStringChord([53, 57, 60, 65, 69, 74], 5.9, 3.8, { gain: 0.22, attack: 0.55, release: 1.6, brightness: 0.86, rng });
    // Poignant delicate piano/harp intro swelling into soaring heroic horn
    const motif = [74, 77, 79, 82, 79, 77, 74, 77, 81, 86];
    motif.forEach((n, i) => {
      mix.addPluckBell(n, 0.2 + i * 0.78, 2.6, { gain: 0.068, pan: (i % 2 === 0 ? -0.4 : 0.4), decayRate: 1.7 });
    });
    mix.addBrassVoice(67, 2.6, 2.4, { gain: 0.16, attack: 0.55, release: 0.6, pan: -0.15, flare: 0.95 });
    mix.addBrassVoice(74, 5.0, 3.9, { gain: 0.19, attack: 0.5, release: 1.5, pan: 0.15, flare: 1.15 });
    mix.addTaikoBoom(5.6, { gain: 0.28, startHz: 100, endHz: 38, rng });
    mix.applyConcertHallReverb(0.46, 0.86, 0.3);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'spiderman-no-way-home-heart.mp3'));
  }

  // 7. Spider-Verse — Kinetic Dimension (vibrant rhythmic bass pulse + energetic high-tech strings)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(107);
    mix.addDeepDrone([36, 48], 0, 9.4, { gain: 0.24, attack: 0.35, release: 1.6, pulseHz: 0.9 });
    mix.addStringChord([60, 63, 67, 70, 74], 0.2, 4.6, { gain: 0.16, attack: 0.35, release: 1.0, brightness: 0.86, rng });
    mix.addStringChord([56, 60, 63, 67, 72], 4.4, 4.8, { gain: 0.18, attack: 0.35, release: 1.4, brightness: 0.88, rng });
    for (let i = 0; i < 20; i++) {
      const t = i * 0.42;
      if (i % 4 === 0 || i % 4 === 2) mix.addTaikoBoom(t, { gain: i % 4 === 0 ? 0.3 : 0.18, startHz: 135, endHz: 38, decay: 4.5, rng });
      if (i % 2 === 1) mix.addPulseTick(t, { gain: 0.11, pan: i % 4 === 1 ? -0.5 : 0.5, decay: 30, rng });
      mix.addPluckBell(72 + [0, 3, 7, 10, 12, 10, 7, 3][i % 8], t, 0.9, { gain: 0.055, pan: Math.sin(i) * 0.65, metallic: 0.3, decayRate: 4.2 });
    }
    mix.applyConcertHallReverb(0.32, 0.78, 0.28);
    mix.masterWarmth(0.88);
    mix.writeMp3(path.join(PREVIEW_DIR, 'spiderverse-kinetic-dimension.mp3'));
  }

  // 8. Captain America — Shield & Honor (noble brass march + crisp military cadence)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(108);
    mix.addDeepDrone([34, 46], 0, 9.6, { gain: 0.22, attack: 0.6, release: 1.8 }); // Bb
    mix.addStringChord([46, 53, 58, 62, 65], 0.2, 4.8, { gain: 0.17, attack: 0.6, release: 1.2, brightness: 0.78, rng });
    mix.addStringChord([51, 55, 58, 63, 67], 4.6, 4.8, { gain: 0.19, attack: 0.6, release: 1.6, brightness: 0.82, rng });
    // Noble snare cadence
    for (let i = 0; i < 18; i++) {
      const t = i * 0.48;
      mix.addPulseTick(t, { gain: i % 2 === 0 ? 0.12 : 0.06, pan: -0.25, decay: 26, rng });
      if (i % 4 === 0) mix.addTaikoBoom(t, { gain: 0.28, startHz: 100, endHz: 38, rng });
    }
    mix.addBrassVoice(65, 0.7, 2.0, { gain: 0.18, attack: 0.3, release: 0.5, pan: -0.15, flare: 1.05 });
    mix.addBrassVoice(70, 2.5, 2.0, { gain: 0.19, attack: 0.3, release: 0.5, pan: 0.15, flare: 1.1 });
    mix.addBrassVoice(74, 4.6, 4.0, { gain: 0.21, attack: 0.4, release: 1.5, pan: 0.0, flare: 1.18 });
    mix.applyConcertHallReverb(0.4, 0.84, 0.32);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'captain-america-shield-honor.mp3'));
  }

  // 9. Thor — Asgard Thunder (thunderous Nordic low brass + sweeping storm strings)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(109);
    mix.addDeepDrone([33, 45, 52], 0, 9.6, { gain: 0.26, attack: 0.5, release: 1.9 }); // A1 + E2 fifth
    mix.addStringChord([45, 52, 57, 64, 69], 0.2, 4.8, { gain: 0.18, attack: 0.5, release: 1.3, brightness: 0.76, rng });
    mix.addStringChord([43, 50, 55, 62, 67], 4.5, 5.0, { gain: 0.2, attack: 0.5, release: 1.7, brightness: 0.82, rng });
    mix.addTaikoBoom(0.0, { gain: 0.42, startHz: 130, endHz: 30, decay: 2.0, rng });
    mix.addTaikoBoom(2.6, { gain: 0.35, startHz: 115, endHz: 32, decay: 2.2, rng });
    mix.addTaikoBoom(5.2, { gain: 0.44, startHz: 135, endHz: 29, decay: 1.9, rng });
    mix.addBrassVoice(57, 0.4, 2.8, { gain: 0.2, attack: 0.35, release: 0.7, pan: -0.25, flare: 1.15 });
    mix.addBrassVoice(64, 2.8, 2.6, { gain: 0.2, attack: 0.35, release: 0.7, pan: 0.25, flare: 1.2 });
    mix.addBrassVoice(69, 5.2, 4.0, { gain: 0.22, attack: 0.4, release: 1.5, pan: 0.0, flare: 1.25 });
    mix.applyConcertHallReverb(0.46, 0.87, 0.34);
    mix.masterWarmth(0.88);
    mix.writeMp3(path.join(PREVIEW_DIR, 'thor-asgard-thunder.mp3'));
  }

  // 10. Hulk — Gamma Colossus (colossal low contrabass rumble + urgent heartbeat brass)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(110);
    mix.addDeepDrone([29, 41], 0, 9.6, { gain: 0.3, attack: 0.5, release: 1.9, pulseHz: 0.45 }); // F0/F1
    mix.addStringChord([41, 48, 53, 56, 60], 0.3, 4.8, { gain: 0.18, attack: 0.6, release: 1.2, brightness: 0.62, rng });
    mix.addStringChord([37, 44, 49, 53, 56], 4.6, 4.8, { gain: 0.19, attack: 0.6, release: 1.6, brightness: 0.68, rng });
    for (let b = 0; b < 6; b++) {
      mix.addTaikoBoom(b * 1.45, { gain: 0.38, startHz: 92, endHz: 28, decay: 2.1, rng });
      mix.addTaikoBoom(b * 1.45 + 0.36, { gain: 0.24, startHz: 84, endHz: 30, decay: 2.8, rng });
    }
    mix.addBrassVoice(48, 1.4, 3.2, { gain: 0.19, attack: 0.5, release: 0.9, flare: 1.15 });
    mix.addBrassVoice(53, 4.8, 3.9, { gain: 0.21, attack: 0.45, release: 1.4, flare: 1.2 });
    mix.applyConcertHallReverb(0.42, 0.85, 0.4);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'hulk-gamma-colossus.mp3'));
  }

  // 11. Ant-Man — Quantum Clockwork (nimble espionage plucks + sparkling sub-atomic pulse)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(111);
    mix.addDeepDrone([38, 50], 0, 9.2, { gain: 0.16, attack: 0.4, release: 1.6 });
    mix.addStringChord([57, 62, 65, 69], 0.4, 4.5, { gain: 0.13, attack: 0.4, release: 1.0, brightness: 0.8, rng });
    mix.addStringChord([55, 60, 64, 67], 4.6, 4.5, { gain: 0.15, attack: 0.4, release: 1.4, brightness: 0.84, rng });
    const clockNotes = [74, 77, 81, 77, 74, 79, 81, 86, 72, 76, 79, 84, 79, 76, 72, 79, 74, 77, 81, 86, 88, 86, 81, 74];
    for (let i = 0; i < clockNotes.length; i++) {
      const t = 0.1 + i * 0.36;
      mix.addPluckBell(clockNotes[i], t, 1.1, { gain: 0.082, pan: (i % 2 === 0 ? -0.52 : 0.52), metallic: 0.28, decayRate: 4.4 });
      if (i % 2 === 0) mix.addPulseTick(t, { gain: 0.075, pan: 0.2, decay: 45, rng });
    }
    mix.addBrassVoice(69, 4.8, 3.2, { gain: 0.14, attack: 0.35, release: 1.0, flare: 0.95 });
    mix.applyConcertHallReverb(0.35, 0.8, 0.25);
    mix.masterWarmth(0.86);
    mix.writeMp3(path.join(PREVIEW_DIR, 'antman-quantum-clockwork.mp3'));
  }

  // 12. Shang-Chi — Ten Rings Resonance (pentatonic strings + bronze ring chimes + martial drums)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(112);
    mix.addDeepDrone([38, 50], 0, 9.6, { gain: 0.2, attack: 0.6, release: 1.8 });
    mix.addStringChord([50, 57, 62, 64, 69], 0.2, 4.8, { gain: 0.18, attack: 0.65, release: 1.3, brightness: 0.78, rng });
    mix.addStringChord([48, 55, 60, 62, 67], 4.5, 4.9, { gain: 0.19, attack: 0.6, release: 1.6, brightness: 0.82, rng });
    // Pentatonic bronze ring chimes (D E G A B D)
    const penta = [74, 76, 79, 81, 86, 81, 79, 76, 74, 81, 83, 86, 88, 86];
    penta.forEach((n, i) => {
      mix.addPluckBell(n, 0.15 + i * 0.62, 3.0, { gain: 0.075, pan: Math.sin(i * 0.9) * 0.65, metallic: 0.55, decayRate: 1.6 });
    });
    for (let b = 0; b < 8; b++) {
      mix.addTaikoBoom(b * 1.12, { gain: b % 2 === 0 ? 0.28 : 0.16, startHz: 112, endHz: 36, rng });
    }
    mix.applyConcertHallReverb(0.46, 0.86, 0.28);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'shang-chi-ten-rings-resonance.mp3'));
  }

  // 13. X-Men — Mutant Elegy (emotional resolute minor strings + solemn French horns)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(113);
    mix.addDeepDrone([36, 48], 0, 9.6, { gain: 0.22, attack: 0.8, release: 1.9 });
    mix.addStringChord([48, 55, 60, 63, 67], 0.1, 4.6, { gain: 0.2, attack: 0.8, release: 1.3, brightness: 0.7, vibratoDepth: 0.0052, rng });
    mix.addStringChord([44, 51, 56, 60, 63], 4.2, 5.2, { gain: 0.21, attack: 0.7, release: 1.8, brightness: 0.74, vibratoDepth: 0.0052, rng });
    mix.addBrassVoice(60, 0.8, 2.8, { gain: 0.16, attack: 0.7, release: 0.8, pan: -0.2, flare: 0.9 });
    mix.addBrassVoice(63, 3.4, 2.6, { gain: 0.17, attack: 0.6, release: 0.8, pan: 0.2, flare: 0.95 });
    mix.addBrassVoice(67, 5.6, 3.6, { gain: 0.19, attack: 0.6, release: 1.5, pan: 0.0, flare: 1.05 });
    mix.addTaikoBoom(4.2, { gain: 0.24, startHz: 90, endHz: 35, rng });
    mix.applyConcertHallReverb(0.48, 0.87, 0.34);
    mix.masterWarmth(0.86);
    mix.writeMp3(path.join(PREVIEW_DIR, 'xmen-mutant-elegy.mp3'));
  }

  // 14. Deadpool — Chaos Overture (swaggering punchy percussion + bold irreverent brass stabs)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(114);
    mix.addDeepDrone([33, 45], 0, 9.4, { gain: 0.24, attack: 0.3, release: 1.5, pulseHz: 1.1 });
    mix.addStringChord([57, 60, 64, 69], 0.2, 4.2, { gain: 0.15, attack: 0.3, release: 0.9, brightness: 0.84, rng });
    mix.addStringChord([55, 58, 62, 67], 4.2, 4.8, { gain: 0.17, attack: 0.3, release: 1.4, brightness: 0.86, rng });
    // Punchy brass stabs + swagger groove
    const stabs = [
      { t: 0.0, m: 69, d: 0.7 },
      { t: 0.9, m: 72, d: 0.6 },
      { t: 1.8, m: 76, d: 1.1 },
      { t: 3.6, m: 74, d: 0.7 },
      { t: 4.5, m: 72, d: 0.8 },
      { t: 5.5, m: 76, d: 2.8 },
    ];
    stabs.forEach((s, idx) => {
      mix.addBrassVoice(s.m, s.t, s.d, { gain: 0.2, attack: 0.12, release: 0.35, pan: idx % 2 === 0 ? -0.25 : 0.25, flare: 1.25 });
      mix.addTaikoBoom(s.t, { gain: 0.32, startHz: 125, endHz: 38, decay: 3.6, rng });
    });
    for (let i = 0; i < 16; i++) {
      mix.addPulseTick(i * 0.45 + 0.22, { gain: 0.1, pan: (i % 2 === 0 ? -0.4 : 0.4), decay: 28, rng });
    }
    mix.applyConcertHallReverb(0.32, 0.78, 0.32);
    mix.masterWarmth(0.89);
    mix.writeMp3(path.join(PREVIEW_DIR, 'deadpool-chaos-overture.mp3'));
  }

  // 15. Fantastic Four — First Steps Wonder (inspiring retro-1960s Lydian cosmic exploration)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(115);
    mix.addCosmicSpaceAir(0, 9.5, { gain: 0.048, cutoffHz: 750, rng });
    mix.addDeepDrone([36, 48], 0, 9.6, { gain: 0.2, attack: 0.6, release: 1.8 });
    mix.addStringChord([48, 55, 60, 64, 71], 0.1, 4.6, { gain: 0.18, attack: 0.6, release: 1.2, brightness: 0.84, rng });
    mix.addStringChord([50, 57, 62, 66, 69, 74], 4.2, 5.2, { gain: 0.2, attack: 0.6, release: 1.7, brightness: 0.88, rng });
    const wonder = [79, 83, 86, 90, 91, 90, 86, 83, 86, 90, 93, 95];
    wonder.forEach((n, i) => {
      mix.addPluckBell(n, 0.2 + i * 0.68, 2.8, { gain: 0.068, pan: Math.sin(i) * 0.65, metallic: 0.22, decayRate: 1.6 });
    });
    mix.addBrassVoice(71, 1.2, 2.8, { gain: 0.15, attack: 0.55, release: 0.7, pan: -0.2, flare: 0.95 });
    mix.addBrassVoice(74, 4.4, 4.2, { gain: 0.19, attack: 0.55, release: 1.5, pan: 0.15, flare: 1.15 });
    mix.applyConcertHallReverb(0.48, 0.86, 0.26);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'fantastic-four-first-steps-wonder.mp3'));
  }

  // 16. Venom & Nocturnal Shadows — Dark Symbiote Pulse (dark brooding bass + gothic metallic resonance)
  {
    const mix = new StereoMix(dur);
    const rng = createRng(116);
    mix.addCosmicSpaceAir(0, 9.5, { gain: 0.055, cutoffHz: 320, rng });
    mix.addDeepDrone([28, 40], 0, 9.6, { gain: 0.29, attack: 0.5, release: 1.8, pulseHz: 0.35 });
    mix.addStringChord([40, 47, 52, 55, 59], 0.2, 4.6, { gain: 0.16, attack: 0.6, release: 1.2, brightness: 0.6, rng });
    mix.addStringChord([41, 48, 52, 57, 60], 4.4, 5.0, { gain: 0.18, attack: 0.6, release: 1.7, brightness: 0.64, rng });
    for (let b = 0; b < 6; b++) {
      mix.addTaikoBoom(b * 1.48, { gain: 0.34, startHz: 85, endHz: 28, decay: 2.2, rng });
      mix.addPitchedDrum(b * 1.48 + 0.74, { gain: 0.15, hz: 132, decay: 7.5, metallic: true, pan: b % 2 === 0 ? -0.45 : 0.45, rng });
    }
    mix.addBrassVoice(52, 1.2, 3.0, { gain: 0.17, attack: 0.5, release: 0.8, flare: 1.05 });
    mix.addBrassVoice(53, 4.6, 3.8, { gain: 0.19, attack: 0.5, release: 1.4, flare: 1.15 });
    mix.applyConcertHallReverb(0.45, 0.86, 0.42);
    mix.masterWarmth(0.87);
    mix.writeMp3(path.join(PREVIEW_DIR, 'venom-nocturnal-symbiote.mp3'));
  }
}

const existingSoundscapes = fs.existsSync(SOUNDSCAPE_DIR)
  ? fs.readdirSync(SOUNDSCAPE_DIR).filter((f) => f.endsWith('.mp3'))
  : [];
if (existingSoundscapes.length < 6) {
  buildUniverseSoundscapes();
} else {
  console.log(`[1/2] Found all ${existingSoundscapes.length} mastered Universe Soundscapes — skipping regeneration.`);
}
buildMoviePreviews();
console.log('\nAll 22 original MARVELVERSE cinematic audio assets mastered successfully.');
