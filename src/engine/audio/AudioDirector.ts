import type { EnvironmentPresetId } from '../../types/multiverse';

interface SoundscapeRecipe {
  label: string;
  environmentTitle: string;
  baseFreq: number;
  chordRatios: number[];
  filterFreq: number;
  shimmerFreq: number;
  motifIntervals: number[];
  motifTempoMs: number;
}

// Six original procedural ambient soundscapes—zero copyrighted Marvel scores
const SOUNDSCAPES: Record<EnvironmentPresetId, SoundscapeRecipe> = {
  'cosmic-blue': {
    label: 'MCU Horizon Ambience',
    environmentTitle: 'MCU Environment',
    baseFreq: 55.0, // A1
    chordRatios: [1, 1.5, 2.0, 2.5, 3.0],
    filterFreq: 440,
    shimmerFreq: 440,
    motifIntervals: [1, 1.5, 1.875, 2.0],
    motifTempoMs: 2800,
  },
  'dramatic-crimson': {
    label: 'Metropolis Web Pulse',
    environmentTitle: 'Spider-Man Environment',
    baseFreq: 49.0, // G1
    chordRatios: [1, 1.2, 1.5, 2.0, 2.4],
    filterFreq: 410,
    shimmerFreq: 392.0,
    motifIntervals: [1, 1.2, 1.5, 1.8],
    motifTempoMs: 2100,
  },
  'golden-celestial': {
    label: 'Sanctuary Amber Elegy',
    environmentTitle: 'X-Men Environment',
    baseFreq: 65.41, // C2
    chordRatios: [1, 1.25, 1.5, 2.25],
    filterFreq: 520,
    shimmerFreq: 523.25,
    motifIntervals: [1, 1.125, 1.5, 1.875],
    motifTempoMs: 3100,
  },
  'violet-multiverse': {
    label: 'Astral Multiverse Drift',
    environmentTitle: 'Multiverse Environment',
    baseFreq: 61.74, // B1
    chordRatios: [1, 1.333, 1.8, 2.4],
    filterFreq: 490,
    shimmerFreq: 493.88,
    motifIntervals: [1, 1.333, 1.667, 2.25],
    motifTempoMs: 2500,
  },
  'celestial-cosmos': {
    label: 'Eternity Starfield Choir',
    environmentTitle: 'Cosmic & Celestial Environment',
    baseFreq: 73.42, // D2
    chordRatios: [1, 1.5, 2.0, 2.25, 3.0],
    filterFreq: 620,
    shimmerFreq: 587.33,
    motifIntervals: [1, 1.5, 2.0, 2.5],
    motifTempoMs: 3400,
  },
  'dark-dimension': {
    label: 'Dark Dimension Echoes',
    environmentTitle: 'Dark Dimension Environment',
    baseFreq: 43.65, // F1
    chordRatios: [1, 1.189, 1.5, 1.88],
    filterFreq: 310,
    shimmerFreq: 349.23,
    motifIntervals: [1, 1.06, 1.414, 1.5],
    motifTempoMs: 3600,
  },
  'wakanda-vibranium': {
    label: 'Vibranium Highland Resonance',
    environmentTitle: 'Wakanda Environment',
    baseFreq: 58.27, // Bb1
    chordRatios: [1, 1.333, 1.5, 2.0, 2.667],
    filterFreq: 470,
    shimmerFreq: 466.16,
    motifIntervals: [1, 1.125, 1.333, 1.5, 2.0],
    motifTempoMs: 2400,
  },
  'earth-metropolis': {
    label: 'Skyline Vanguard Pulse',
    environmentTitle: 'Earth Metropolis Environment',
    baseFreq: 55.0, // A1
    chordRatios: [1, 1.25, 1.5, 2.0, 2.25],
    filterFreq: 510,
    shimmerFreq: 440.0,
    motifIntervals: [1, 1.25, 1.5, 1.875],
    motifTempoMs: 2350,
  },
  'mystic-sanctum': {
    label: 'Sanctum Mandala Chimes',
    environmentTitle: 'Mystic & Supernatural Environment',
    baseFreq: 69.3, // C#2
    chordRatios: [1, 1.189, 1.498, 2.0, 2.378],
    filterFreq: 540,
    shimmerFreq: 554.37,
    motifIntervals: [1, 1.189, 1.414, 1.782],
    motifTempoMs: 2700,
  },
  'fantastic-four-frontier': {
    label: 'Baxter Orbital Harmonics',
    environmentTitle: 'Fantastic Four Frontier Environment',
    baseFreq: 65.41, // C2
    chordRatios: [1, 1.5, 2.0, 2.5, 3.0],
    filterFreq: 580,
    shimmerFreq: 523.25,
    motifIntervals: [1, 1.25, 1.5, 2.0],
    motifTempoMs: 2950,
  },
};

interface ActiveVoiceGroup {
  preset: EnvironmentPresetId;
  gainNode: GainNode;
  oscillators: OscillatorNode[];
  noiseSource?: AudioBufferSourceNode;
  lfo?: OscillatorNode;
  motifTimer?: number;
}

class AudioDirectorEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeGroup: ActiveVoiceGroup | null = null;
  private outgoingGroups: ActiveVoiceGroup[] = [];
  private isEnabled = false;
  private volume = 0.45;
  private currentPreset: EnvironmentPresetId = 'cosmic-blue';
  private noiseBuffer: AudioBuffer | null = null;
  private listeners = new Set<() => void>();
  private crossfadeDebounceTimer: number | null = null;

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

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

    // Layered warm cinematic drone & harmonic fifth/ninth pad
    recipe.chordRatios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : idx % 2 === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(recipe.baseFreq * ratio, ctx.currentTime);
      osc.detune.setValueAtTime((idx - 1.5) * 5.5, ctx.currentTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(
        idx === 0 ? 0.34 : 0.13 / (idx + 0.45),
        ctx.currentTime,
      );
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start();
      oscillators.push(osc);
    });

    // Slow breathing filter modulation
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.085, ctx.currentTime);
    lfoGain.gain.setValueAtTime(95, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Soft filtered cosmic wind texture
    let noiseSource: AudioBufferSourceNode | undefined;
    if (this.noiseBuffer) {
      noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;
      noiseSource.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(240, ctx.currentTime);
      noiseFilter.Q.setValueAtTime(0.85, ctx.currentTime);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.075, ctx.currentTime);
      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(groupGain);
      noiseSource.start();
    }

    // Subtle generative crystalline shimmer motif unique to each universe
    let step = 0;
    const motifTimer = window.setInterval(() => {
      if (!this.isEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const interval = recipe.motifIntervals[step % recipe.motifIntervals.length];
      step += 1;

      const noteOsc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      noteOsc.type = 'sine';
      noteOsc.frequency.setValueAtTime(recipe.shimmerFreq * interval * 0.5, now);

      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.045, now + 0.45);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      noteOsc.connect(noteGain);
      noteGain.connect(groupGain);
      noteOsc.start(now);
      noteOsc.stop(now + 2.3);
    }, recipe.motifTempoMs);

    return {
      preset,
      gainNode: groupGain,
      oscillators,
      noiseSource,
      lfo,
      motifTimer,
    };
  }

  private teardownGroup(group: ActiveVoiceGroup, delayMs: number) {
    if (group.motifTimer !== undefined) {
      window.clearInterval(group.motifTimer);
      group.motifTimer = undefined;
    }
    this.outgoingGroups.push(group);
    window.setTimeout(() => {
      this.outgoingGroups = this.outgoingGroups.filter((g) => g !== group);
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
    }, delayMs + 140);
  }

  public enable(preset?: EnvironmentPresetId) {
    if (preset) this.currentPreset = preset;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.isEnabled = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.volume * 0.48, now, 0.35);

    if (!this.activeGroup) {
      const next = this.buildVoiceGroup(ctx, this.currentPreset);
      next.gainNode.gain.setTargetAtTime(1.0, now, 0.55);
      this.activeGroup = next;
    }
    this.notify();
  }

  public disable() {
    this.isEnabled = false;
    if (this.crossfadeDebounceTimer !== null) {
      window.clearTimeout(this.crossfadeDebounceTimer);
      this.crossfadeDebounceTimer = null;
    }
    if (!this.ctx || !this.masterGain) {
      this.notify();
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);

    if (this.activeGroup) {
      const prev = this.activeGroup;
      this.activeGroup = null;
      this.teardownGroup(prev, 900);
    }
    this.notify();
  }

  public setVolume(nextVolume: number) {
    this.volume = Math.max(0, Math.min(1, nextVolume));
    if (this.isEnabled && this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.volume * 0.48,
        this.ctx.currentTime,
        0.15,
      );
    }
    this.notify();
  }

  private performCrossfade(preset: EnvironmentPresetId, transitionDurationMs: number) {
    if (!this.isEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.activeGroup && this.activeGroup.preset === preset) return;

    const now = ctx.currentTime;
    const fadeSeconds = Math.max(0.45, transitionDurationMs / 1000);

    // Fast-attenuate any still-fading outgoing voice groups so rapid scrolling never stacks layers
    this.outgoingGroups.forEach((group) => {
      try {
        group.gainNode.gain.cancelScheduledValues(now);
        group.gainNode.gain.setValueAtTime(
          Math.max(0.0005, group.gainNode.gain.value),
          now,
        );
        group.gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.15);
      } catch {
        // ignore audio node cleanup race
      }
    });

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
    this.notify();
  }

  public crossfadeTo(preset: EnvironmentPresetId, transitionDurationMs = 1800) {
    this.currentPreset = preset;
    if (!this.isEnabled) {
      this.notify();
      return;
    }

    if (this.crossfadeDebounceTimer !== null) {
      window.clearTimeout(this.crossfadeDebounceTimer);
      this.crossfadeDebounceTimer = null;
    }

    this.crossfadeDebounceTimer = window.setTimeout(() => {
      this.crossfadeDebounceTimer = null;
      this.performCrossfade(preset, transitionDurationMs);
    }, 140);
  }

  public playPortalCue(type: 'hover' | 'enter') {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const recipe = SOUNDSCAPES[this.currentPreset] ?? SOUNDSCAPES['cosmic-blue'];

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

  public getCurrentPreset(): EnvironmentPresetId {
    return this.currentPreset;
  }

  public getAllSoundscapes(): { id: EnvironmentPresetId; label: string; environmentTitle: string }[] {
    return (Object.keys(SOUNDSCAPES) as EnvironmentPresetId[]).map((id) => ({
      id,
      label: SOUNDSCAPES[id].label,
      environmentTitle: SOUNDSCAPES[id].environmentTitle,
    }));
  }
}

export const AudioDirector = new AudioDirectorEngine();
