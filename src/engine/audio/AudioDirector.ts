import type { EnvironmentPresetId } from '../../types/multiverse';

interface SoundscapeRecipe {
  label: string;
  baseFreq: number;
  chordRatios: number[];
  filterFreq: number;
  shimmerFreq: number;
}

const SOUNDSCAPES: Record<EnvironmentPresetId, SoundscapeRecipe> = {
  'cosmic-blue': {
    label: 'Cosmic Gateway Ambience',
    baseFreq: 55.0, // A1
    chordRatios: [1, 1.5, 2.0, 2.5],
    filterFreq: 420,
    shimmerFreq: 440,
  },
  'golden-celestial': {
    label: 'Celestial Realm Resonance',
    baseFreq: 65.41, // C2
    chordRatios: [1, 1.25, 1.5, 2.25],
    filterFreq: 540,
    shimmerFreq: 523.25,
  },
  'violet-multiverse': {
    label: 'Astral Multiverse Drift',
    baseFreq: 61.74, // B1
    chordRatios: [1, 1.333, 1.8, 2.4],
    filterFreq: 480,
    shimmerFreq: 493.88,
  },
  'dramatic-crimson': {
    label: 'Crimson Horizon Pulse',
    baseFreq: 49.0, // G1
    chordRatios: [1, 1.2, 1.5, 2.0],
    filterFreq: 380,
    shimmerFreq: 392.0,
  },
  'dark-dimension': {
    label: 'Dark Dimension Echoes',
    baseFreq: 43.65, // F1
    chordRatios: [1, 1.189, 1.5, 1.88],
    filterFreq: 310,
    shimmerFreq: 349.23,
  },
};

interface ActiveVoiceGroup {
  preset: EnvironmentPresetId;
  gainNode: GainNode;
  oscillators: OscillatorNode[];
  noiseSource?: AudioBufferSourceNode;
  lfo?: OscillatorNode;
}

class AudioDirectorEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeGroup: ActiveVoiceGroup | null = null;
  private isEnabled = false;
  private volume = 0.45;
  private currentPreset: EnvironmentPresetId = 'cosmic-blue';
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createCosmicNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createCosmicNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Soft brownian cosmic wind noise
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 1.8;
    }
    return buffer;
  }

  private buildVoiceGroup(
    ctx: AudioContext,
    preset: EnvironmentPresetId,
  ): ActiveVoiceGroup {
    const recipe = SOUNDSCAPES[preset] ?? SOUNDSCAPES['cosmic-blue'];
    const groupGain = ctx.createGain();
    groupGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(recipe.filterFreq, ctx.currentTime);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);
    filter.connect(groupGain);

    if (this.masterGain) {
      groupGain.connect(this.masterGain);
    }

    const oscillators: OscillatorNode[] = [];

    // Warm evolving harmonic pad
    recipe.chordRatios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : idx % 2 === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(recipe.baseFreq * ratio, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1.5) * 6, ctx.currentTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(idx === 0 ? 0.34 : 0.14 / (idx + 0.5), ctx.currentTime);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start();
      oscillators.push(osc);
    });

    // Subtle slow breathing LFO on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.09, ctx.currentTime);
    lfoGain.gain.setValueAtTime(90, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Soft filtered cosmic dust breeze
    let noiseSource: AudioBufferSourceNode | undefined;
    if (this.noiseBuffer) {
      noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;
      noiseSource.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(240, ctx.currentTime);
      noiseFilter.Q.setValueAtTime(0.9, ctx.currentTime);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.08, ctx.currentTime);
      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(groupGain);
      noiseSource.start();
    }

    return {
      preset,
      gainNode: groupGain,
      oscillators,
      noiseSource,
      lfo,
    };
  }

  private teardownGroup(group: ActiveVoiceGroup, delayMs: number) {
    window.setTimeout(() => {
      group.oscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      try {
        group.lfo?.stop();
        group.lfo?.disconnect();
        group.noiseSource?.stop();
        group.noiseSource?.disconnect();
        group.gainNode.disconnect();
      } catch {
        // ignore cleanup race
      }
    }, delayMs + 120);
  }

  public enable(preset?: EnvironmentPresetId) {
    if (preset) this.currentPreset = preset;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.isEnabled = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume * 0.45, now, 0.35);

    if (!this.activeGroup) {
      const next = this.buildVoiceGroup(ctx, this.currentPreset);
      next.gainNode.gain.setTargetAtTime(1.0, now, 0.55);
      this.activeGroup = next;
    }
  }

  public disable() {
    this.isEnabled = false;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);

    if (this.activeGroup) {
      const prev = this.activeGroup;
      this.activeGroup = null;
      this.teardownGroup(prev, 900);
    }
  }

  public setVolume(nextVolume: number) {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.isEnabled && this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.45,
        this.ctx.currentTime,
        0.15,
      );
    }
  }

  public crossfadeTo(preset: EnvironmentPresetId, transitionDurationMs = 1800) {
    this.currentPreset = preset;
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.activeGroup && this.activeGroup.preset === preset) return;

    const now = ctx.currentTime;
    const fadeSeconds = Math.max(0.4, transitionDurationMs / 1000);

    if (this.activeGroup) {
      const outgoing = this.activeGroup;
      outgoing.gainNode.gain.cancelScheduledValues(now);
      outgoing.gainNode.gain.setValueAtTime(
        Math.max(0.001, outgoing.gainNode.gain.value),
        now,
      );
      outgoing.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
      this.teardownGroup(outgoing, transitionDurationMs);
    }

    const incoming = this.buildVoiceGroup(ctx, preset);
    incoming.gainNode.gain.setValueAtTime(0.0001, now);
    incoming.gainNode.gain.linearRampToValueAtTime(1.0, now + fadeSeconds);
    this.activeGroup = incoming;
  }

  public playPortalCue(type: 'hover' | 'enter') {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const recipe = SOUNDSCAPES[this.currentPreset];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';

    if (type === 'hover') {
      osc.frequency.setValueAtTime(recipe.shimmerFreq * 0.75, now);
      osc.frequency.exponentialRampToValueAtTime(recipe.shimmerFreq, now + 0.22);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08 * this.volume, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    } else {
      osc.frequency.setValueAtTime(recipe.baseFreq * 2.0, now);
      osc.frequency.exponentialRampToValueAtTime(recipe.shimmerFreq * 1.25, now + 0.55);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 * this.volume, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.9);
    }
  }

  public getCurrentLabel(): string {
    return SOUNDSCAPES[this.currentPreset]?.label ?? 'Cosmic Ambience';
  }
}

export const AudioDirector = new AudioDirectorEngine();
