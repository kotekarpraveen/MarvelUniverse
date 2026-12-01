import {
  getMovieAudioMetadata,
  resolveUniverseSoundscapeId,
  UNIVERSE_SOUNDSCAPE_LIST,
  UNIVERSE_SOUNDSCAPES,
  type UniverseSoundscapeTrack,
} from '../../data/audioCatalog';
import type {
  EnvironmentPresetId,
  Movie,
  SoundscapeSelection,
  UniverseSoundscapeId,
} from '../../types/multiverse';

export type PreviewTrigger = 'hover' | 'tap';

export interface AudioEngineSnapshot {
  isUnlocked: boolean;
  isMuted: boolean;
  backgroundMusicEnabled: boolean;
  moviePreviewsEnabled: boolean;
  backgroundVolume: number;
  previewVolume: number;
  selectedSoundscape: SoundscapeSelection;
  activeSoundscapeId: UniverseSoundscapeId;
  activeSoundscapeTitle: string;
  activeSoundscapeUniverse: string;
  isBackgroundPlaying: boolean;
  activePreviewMovieId: string | null;
  activePreviewTitle: string | null;
  loadingPreviewMovieId: string | null;
  isDucked: boolean;
  statusLabel: string;
  loadedAssetCount: number;
  audioContextState: AudioContextState | 'uninitialized';
  lastError: string | null;
}

interface ActiveTrackNode {
  id: string;
  assetUrl: string;
  source: AudioBufferSourceNode;
  gain: GainNode;
  cleanupTimer: number | null;
}

const DUCKED_BG_MULTIPLIER = 0.24;
const HOVER_DEBOUNCE_MS = 110;
const BG_CROSSFADE_SEC = 1.6;
const PREVIEW_FADE_IN_SEC = 0.35;
const PREVIEW_FADE_OUT_SEC = 0.26;
const MAX_CACHED_BUFFERS = 24;

/**
 * MARVELVERSE Dual-Channel Cinematic Audio Manager (Singleton)
 *
 * - Uses a single shared Web Audio `AudioContext` created strictly after explicit user gesture.
 * - Maintains separate `backgroundBus` (with smooth automatic ducking) and `previewBus` channels.
 * - Preloads ONLY the active universe background soundscape; lazy-loads movie previews on hover/tap.
 * - Guarantees zero overlapping movie previews, monotonic async token cancellation, and full node cleanup.
 */
class CinematicAudioManager {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private bgChannelGain: GainNode | null = null;
  private bgDuckingGain: GainNode | null = null;
  private previewChannelGain: GainNode | null = null;
  private sfxChannelGain: GainNode | null = null;

  private isUnlocked = false;
  private isMuted = false;
  private backgroundMusicEnabled = true;
  private moviePreviewsEnabled = true;
  private backgroundVolume = 0.62;
  private previewVolume = 0.82;
  private selectedSoundscape: SoundscapeSelection = 'auto';
  private routeSoundscapeId: UniverseSoundscapeId = 'mcu';
  private activeSoundscapeId: UniverseSoundscapeId = 'mcu';
  private isDucked = false;
  private lastError: string | null = null;

  private activeBgTrack: ActiveTrackNode | null = null;
  private fadingBgTracks = new Set<ActiveTrackNode>();
  private bgRequestToken = 0;

  private activePreviewTrack: ActiveTrackNode | null = null;
  private fadingPreviewTracks = new Set<ActiveTrackNode>();
  private activePreviewMovieId: string | null = null;
  private activePreviewTitle: string | null = null;
  private loadingPreviewMovieId: string | null = null;
  private previewRequestToken = 0;
  private hoverDebounceTimer: number | null = null;
  private pendingHoverMovieId: string | null = null;

  private bufferCache = new Map<string, AudioBuffer>();
  private generatedSoundscapeCache = new Map<UniverseSoundscapeId, AudioBuffer>();
  private inFlightLoads = new Map<string, Promise<AudioBuffer | null>>();

  private listeners = new Set<() => void>();
  private cachedSnapshot: AudioEngineSnapshot;

  constructor() {
    this.cachedSnapshot = this.buildSnapshot();
    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__MARVELVERSE_AUDIO__ = this;
    }
  }

  private buildSnapshot(): AudioEngineSnapshot {
    const track = UNIVERSE_SOUNDSCAPES[this.activeSoundscapeId];
    const isBackgroundPlaying = Boolean(
      this.isUnlocked &&
        !this.isMuted &&
        this.backgroundMusicEnabled &&
        this.activeBgTrack,
    );

    let statusLabel = 'Audio Ready · Click Enable';
    if (this.isMuted) {
      statusLabel = 'All Audio Muted';
    } else if (!this.isUnlocked) {
      statusLabel = 'Cinematic Audio Off';
    } else if (this.activePreviewTitle) {
      statusLabel = `Previewing · ${this.activePreviewTitle}`;
    } else if (this.loadingPreviewMovieId) {
      statusLabel = 'Loading Movie Motif...';
    } else if (!this.backgroundMusicEnabled) {
      statusLabel = this.moviePreviewsEnabled
        ? 'Background Paused · Previews Active'
        : 'All Channels Paused';
    } else if (isBackgroundPlaying) {
      statusLabel = `Ambient · ${track.universeLabel}`;
    } else {
      statusLabel = `Loading · ${track.title}`;
    }

    return {
      isUnlocked: this.isUnlocked,
      isMuted: this.isMuted,
      backgroundMusicEnabled: this.backgroundMusicEnabled,
      moviePreviewsEnabled: this.moviePreviewsEnabled,
      backgroundVolume: this.backgroundVolume,
      previewVolume: this.previewVolume,
      selectedSoundscape: this.selectedSoundscape,
      activeSoundscapeId: this.activeSoundscapeId,
      activeSoundscapeTitle: track.title,
      activeSoundscapeUniverse: track.universeLabel,
      isBackgroundPlaying,
      activePreviewMovieId: this.activePreviewMovieId,
      activePreviewTitle: this.activePreviewTitle,
      loadingPreviewMovieId: this.loadingPreviewMovieId,
      isDucked: this.isDucked,
      statusLabel,
      loadedAssetCount: this.bufferCache.size,
      audioContextState: this.ctx ? this.ctx.state : 'uninitialized',
      lastError: this.lastError,
    };
  }

  private emit(): void {
    this.cachedSnapshot = this.buildSnapshot();
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch {
        // Ignore subscriber errors
      }
    });
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): AudioEngineSnapshot => {
    return this.cachedSnapshot;
  };

  /**
   * Synchronize persisted preferences from `useUserProgress` without triggering autoplay.
   */
  public syncPreferences(prefs: {
    audioMuted: boolean;
    backgroundMusicEnabled: boolean;
    moviePreviewsEnabled: boolean;
    backgroundVolume: number;
    previewVolume: number;
    selectedSoundscape: SoundscapeSelection;
  }): void {
    const prevMuted = this.isMuted;
    const prevBgEnabled = this.backgroundMusicEnabled;
    const prevSelected = this.selectedSoundscape;

    this.isMuted = prefs.audioMuted;
    this.backgroundMusicEnabled = prefs.backgroundMusicEnabled;
    this.moviePreviewsEnabled = prefs.moviePreviewsEnabled;
    this.backgroundVolume = Math.max(0, Math.min(1, prefs.backgroundVolume));
    this.previewVolume = Math.max(0, Math.min(1, prefs.previewVolume));
    this.selectedSoundscape = prefs.selectedSoundscape;

    if (this.selectedSoundscape !== 'auto') {
      this.activeSoundscapeId = this.selectedSoundscape;
    } else {
      this.activeSoundscapeId = this.routeSoundscapeId;
    }

    this.applyBusGains();

    if (this.isMuted && !prevMuted) {
      this.stopMoviePreview();
      this.fadeOutBackgroundAndStop(0.35);
    } else if (!this.isMuted && this.isUnlocked) {
      if (!this.backgroundMusicEnabled && prevBgEnabled) {
        this.fadeOutBackgroundAndStop(0.45);
      } else if (
        this.backgroundMusicEnabled &&
        (!this.activeBgTrack ||
          this.activeBgTrack.id !== this.activeSoundscapeId ||
          prevSelected !== this.selectedSoundscape)
      ) {
        void this.playBackgroundSoundscape(this.activeSoundscapeId, BG_CROSSFADE_SEC);
      }
    }

    if (!this.moviePreviewsEnabled) {
      this.stopMoviePreview();
    }

    this.emit();
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.22;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.isMuted ? 0.0001 : 1.0;

      const bgDuckingGain = ctx.createGain();
      bgDuckingGain.gain.value = 1.0;

      const bgChannelGain = ctx.createGain();
      bgChannelGain.gain.value = this.computeBgGain();

      const previewChannelGain = ctx.createGain();
      previewChannelGain.gain.value = this.computePreviewGain();

      const sfxChannelGain = ctx.createGain();
      sfxChannelGain.gain.value = 0.28;

      bgChannelGain.connect(bgDuckingGain);
      bgDuckingGain.connect(masterGain);
      previewChannelGain.connect(masterGain);
      sfxChannelGain.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.compressor = compressor;
      this.masterGain = masterGain;
      this.bgChannelGain = bgChannelGain;
      this.bgDuckingGain = bgDuckingGain;
      this.previewChannelGain = previewChannelGain;
      this.sfxChannelGain = sfxChannelGain;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Browser may still block until next gesture
      });
    }

    return this.ctx;
  }

  private computeBgGain(): number {
    if (this.isMuted || !this.backgroundMusicEnabled) return 0.0001;
    return Math.max(0.0001, this.backgroundVolume * 0.72);
  }

  private computePreviewGain(): number {
    if (this.isMuted || !this.moviePreviewsEnabled) return 0.0001;
    return Math.max(0.0001, this.previewVolume * 0.92);
  }

  private applyBusGains(timeConstant = 0.12): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0.0001 : 1.0,
        now,
        timeConstant,
      );
    }
    if (this.bgChannelGain) {
      this.bgChannelGain.gain.setTargetAtTime(
        this.computeBgGain(),
        now,
        timeConstant,
      );
    }
    if (this.previewChannelGain) {
      this.previewChannelGain.gain.setTargetAtTime(
        this.computePreviewGain(),
        now,
        timeConstant,
      );
    }
  }

  private setDucking(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    if (this.ctx && this.bgDuckingGain) {
      const now = this.ctx.currentTime;
      const target = ducked ? DUCKED_BG_MULTIPLIER : 1.0;
      const tau = ducked ? 0.16 : 0.48;
      this.bgDuckingGain.gain.cancelScheduledValues(now);
      this.bgDuckingGain.gain.setTargetAtTime(target, now, tau);
    }
    this.emit();
  }

  private async loadAudioBuffer(assetUrl: string): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(assetUrl);
    if (cached) return cached;

    const existing = this.inFlightLoads.get(assetUrl);
    if (existing) return existing;

    const ctx = this.ensureAudioGraph();
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const res = await fetch(assetUrl, { cache: 'force-cache' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} loading ${assetUrl}`);
        }
        const arrayBuffer = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));

        // Bound cache size cleanly (LRU-like eviction of oldest non-active entry)
        if (this.bufferCache.size >= MAX_CACHED_BUFFERS) {
          const oldestKey = this.bufferCache.keys().next().value;
          if (oldestKey && oldestKey !== this.activeBgTrack?.assetUrl) {
            this.bufferCache.delete(oldestKey);
          }
        }

        this.bufferCache.set(assetUrl, decoded);
        this.lastError = null;
        this.emit();
        return decoded;
      } catch (err) {
        this.lastError =
          err instanceof Error ? err.message : 'Unable to load audio track';
        this.emit();
        return null;
      } finally {
        this.inFlightLoads.delete(assetUrl);
      }
    })();

    this.inFlightLoads.set(assetUrl, promise);
    return promise;
  }

  private stopTrackNode(track: ActiveTrackNode, fadeSec: number, bucket: Set<ActiveTrackNode>): void {
    if (track.cleanupTimer !== null) {
      window.clearTimeout(track.cleanupTimer);
      track.cleanupTimer = null;
    }

    const ctx = this.ctx;
    if (!ctx) {
      try {
        track.source.stop();
        track.source.disconnect();
        track.gain.disconnect();
      } catch {
        // Already stopped
      }
      return;
    }

    const now = ctx.currentTime;
    try {
      const currentVal = Math.max(0.0001, track.gain.gain.value);
      track.gain.gain.cancelScheduledValues(now);
      track.gain.gain.setValueAtTime(currentVal, now);
      track.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore Web Audio automation edge cases
    }

    bucket.add(track);
    track.cleanupTimer = window.setTimeout(() => {
      try {
        track.source.onended = null;
        track.source.stop();
      } catch {
        // Already ended
      }
      try {
        track.source.disconnect();
        track.gain.disconnect();
      } catch {
        // Already disconnected
      }
      bucket.delete(track);
    }, Math.round(fadeSec * 1000) + 80);
  }

  private fadeOutBackgroundAndStop(fadeSec = 0.45): void {
    this.bgRequestToken += 1;
    if (this.activeBgTrack) {
      this.stopTrackNode(this.activeBgTrack, fadeSec, this.fadingBgTracks);
      this.activeBgTrack = null;
    }
    this.emit();
  }


  /**
   * Builds a fresh, original superhero-cinema score in Web Audio.
   * No film score, sampled melody, external audio, or copyrighted recording is used.
   * A four-bar minor/major heroic progression is layered with brass-like harmonics,
   * sustained strings, bass ostinato and synthesized cinematic percussion.
   */
  private createOriginalSoundscapeBuffer(
    ctx: AudioContext,
    soundscapeId: UniverseSoundscapeId,
  ): AudioBuffer {
    const cached = this.generatedSoundscapeCache.get(soundscapeId);
    if (cached) return cached;

    const sampleRate = ctx.sampleRate;
    const duration = 12;
    const frameCount = Math.floor(sampleRate * duration);
    const left = new Float32Array(frameCount);
    const right = new Float32Array(frameCount);
    const chordMap: Record<UniverseSoundscapeId, number[][]> = {
      mcu: [[50, 53, 57], [46, 50, 53], [41, 45, 48], [48, 52, 55]],
      xmen: [[48, 51, 55], [44, 48, 51], [39, 43, 46], [46, 50, 53]],
      spiderman: [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]],
      'fantastic-four': [[51, 55, 58], [44, 48, 51], [46, 50, 53], [51, 55, 58]],
      'sony-ssu': [[43, 46, 50], [39, 43, 46], [46, 50, 53], [41, 45, 48]],
      'cosmic-multiverse': [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]],
    };
    const chords = chordMap[soundscapeId];
    const roots = chords.map((chord) => chord[0]);
    const melodies: Record<UniverseSoundscapeId, number[]> = {
      mcu: [74, 69, 65, 69, 70, 65, 62, 65, 72, 69, 65, 69, 67, 64, 60, 64],
      xmen: [72, 67, 63, 67, 68, 63, 60, 63, 70, 67, 63, 67, 65, 62, 58, 62],
      spiderman: [77, 72, 69, 72, 74, 69, 65, 69, 76, 72, 69, 72, 74, 72, 67, 72],
      'fantastic-four': [75, 70, 67, 70, 72, 67, 63, 67, 74, 70, 67, 70, 75, 72, 67, 70],
      'sony-ssu': [67, 62, 58, 62, 63, 58, 55, 58, 65, 62, 58, 62, 67, 63, 58, 62],
      'cosmic-multiverse': [76, 72, 69, 72, 74, 69, 65, 69, 72, 67, 64, 67, 71, 67, 62, 67],
    };

    const midiHz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
    const addVoice = (
      midi: number,
      startSec: number,
      lengthSec: number,
      amplitude: number,
      voice: 'pad' | 'brass' | 'bass',
      pan = 0,
    ) => {
      const start = Math.max(0, Math.floor(startSec * sampleRate));
      const end = Math.min(frameCount, Math.floor((startSec + lengthSec) * sampleRate));
      const frequency = midiHz(midi);
      const attack = voice === 'brass' ? 0.045 : 0.38;
      const release = voice === 'brass' ? 0.22 : 0.48;
      let phase = 0;
      const increment = (Math.PI * 2 * frequency) / sampleRate;
      const leftGain = Math.sqrt((1 - pan) * 0.5);
      const rightGain = Math.sqrt((1 + pan) * 0.5);
      for (let i = start; i < end; i++) {
        const t = (i - start) / sampleRate;
        const remaining = (end - i) / sampleRate;
        const env = Math.min(1, t / attack, remaining / release);
        phase += increment;
        let wave: number;
        if (voice === 'pad') {
          wave = Math.sin(phase) + 0.34 * Math.sin(phase * 2.003) +
            0.16 * Math.sin(phase * 3.01) + 0.06 * Math.sin(phase * 5.02);
        } else if (voice === 'brass') {
          wave = Math.sin(phase) + 0.52 * Math.sin(phase * 2) +
            0.24 * Math.sin(phase * 3) + 0.1 * Math.sin(phase * 4);
        } else {
          wave = Math.sin(phase) + 0.2 * Math.sin(phase * 2);
        }
        const sample = wave * env * amplitude;
        left[i] += sample * leftGain;
        right[i] += sample * rightGain;
      }
    };

    // Wide, slow string-like chord pads with gentle overlap between bars.
    chords.forEach((chord, bar) => {
      const start = bar * 3;
      chord.forEach((note, voiceIndex) => {
        addVoice(note, start, 3.18, 0.052, 'pad', voiceIndex === 0 ? -0.24 : voiceIndex === 2 ? 0.24 : 0);
        addVoice(note + 12, start + 0.08, 3.0, 0.018, 'pad', voiceIndex === 0 ? 0.2 : -0.2);
      });
      addVoice(chord[0] - 12, start, 2.8, 0.085, 'bass', -0.08);
      addVoice(chord[0] - 12, start + 1.5, 1.25, 0.052, 'bass', 0.08);
    });

    // Original eight-note hero phrase, composed for this generated score.
    melodies[soundscapeId].forEach((note, index) => {
      addVoice(note, index * 0.75 + 0.12, 0.66, 0.042, 'brass', index % 2 ? 0.18 : -0.18);
    });

    // Timpani-like low hits and restrained snare/noise accents, all synthesized.
    for (let beat = 0; beat < 16; beat++) {
      const time = beat * 0.75;
      if (beat % 4 === 0 || beat % 4 === 2) {
        const start = Math.floor(time * sampleRate);
        const hitLength = Math.min(Math.floor(0.42 * sampleRate), frameCount - start);
        for (let j = 0; j < hitLength; j++) {
          const t = j / sampleRate;
          const envelope = Math.exp(-t * 9);
          const frequency = 72 - 34 * Math.min(1, t / 0.32);
          const sample = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.16;
          left[start + j] += sample * 0.9;
          right[start + j] += sample * 0.9;
        }
      } else {
        const start = Math.floor(time * sampleRate);
        const hitLength = Math.min(Math.floor(0.12 * sampleRate), frameCount - start);
        for (let j = 0; j < hitLength; j++) {
          const t = j / sampleRate;
          const noise = Math.sin((start + j) * 12.9898) * Math.sin((start + j) * 78.233);
          const sample = noise * Math.exp(-t * 28) * 0.022;
          left[start + j] += sample;
          right[start + j] += sample;
        }
      }
    }

    // Avoid clipping and make the loop boundary click-free.
    let peak = 0;
    for (let i = 0; i < frameCount; i++) {
      const fade = Math.min(1, i / (sampleRate * 0.08), (frameCount - 1 - i) / (sampleRate * 0.08));
      left[i] *= fade;
      right[i] *= fade;
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    }
    const scale = peak > 0.82 ? 0.82 / peak : 1;
    for (let i = 0; i < frameCount; i++) {
      left[i] *= scale;
      right[i] *= scale;
    }

    const buffer = ctx.createBuffer(2, frameCount, sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    this.generatedSoundscapeCache.set(soundscapeId, buffer);
    return buffer;
  }

  private async playBackgroundSoundscape(
    soundscapeId: UniverseSoundscapeId,
    crossfadeSec = BG_CROSSFADE_SEC,
  ): Promise<void> {
    this.activeSoundscapeId = soundscapeId;

    if (!this.isUnlocked || this.isMuted || !this.backgroundMusicEnabled) {
      this.emit();
      return;
    }

    // Already playing this exact soundscape
    if (this.activeBgTrack && this.activeBgTrack.id === soundscapeId) {
      this.emit();
      return;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.bgChannelGain) return;

    const token = ++this.bgRequestToken;
    const trackMeta = UNIVERSE_SOUNDSCAPES[soundscapeId];
    // Generate the MARVELVERSE original score locally; no copyrighted soundtrack is fetched.
    const assetUrl = `generated://original-soundscape/${soundscapeId}`;

    this.emit();
    const buffer = this.createOriginalSoundscapeBuffer(ctx, soundscapeId);

    if (
      !buffer ||
      token !== this.bgRequestToken ||
      !this.isUnlocked ||
      this.isMuted ||
      !this.backgroundMusicEnabled
    ) {
      return;
    }

    // Smoothly fade out previous background soundscape
    if (this.activeBgTrack) {
      this.stopTrackNode(this.activeBgTrack, crossfadeSec, this.fadingBgTracks);
      this.activeBgTrack = null;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + Math.max(0.35, crossfadeSec));

    source.connect(gain);
    gain.connect(this.bgChannelGain);
    source.start(now);

    this.activeBgTrack = {
      id: soundscapeId,
      assetUrl,
      source,
      gain,
      cleanupTimer: null,
    };

    this.emit();
  }

  /**
   * Explicitly unlock audio after a user gesture (e.g., clicking "Enable Cinematic Audio").
   * Never forces unmute if `respectMuted` is true and the user previously muted audio.
   */
  public unlockAndStart(options?: {
    soundscapeId?: UniverseSoundscapeId;
    preset?: EnvironmentPresetId;
    forceUnmute?: boolean;
  }): boolean {
    if (options?.forceUnmute) {
      this.isMuted = false;
    }
    if (this.isMuted) {
      this.emit();
      return false;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx) return false;

    this.isUnlocked = true;
    this.applyBusGains(0.1);

    if (options?.soundscapeId) {
      this.routeSoundscapeId = options.soundscapeId;
    } else if (options?.preset) {
      this.routeSoundscapeId = resolveUniverseSoundscapeId(options.preset);
    }

    const target =
      this.selectedSoundscape === 'auto'
        ? this.routeSoundscapeId
        : this.selectedSoundscape;

    if (this.backgroundMusicEnabled) {
      void this.playBackgroundSoundscape(target, 1.1);
    }

    this.emit();
    return true;
  }

  /**
   * Backward-compatible alias for unlocking & starting with a 3D environment preset.
   */
  public enable(preset: EnvironmentPresetId = 'cosmic-blue'): void {
    this.unlockAndStart({ preset, forceUnmute: true });
  }

  /**
   * Mute/stop active audio channels cleanly (preserving user's mute state via caller).
   */
  public disable(): void {
    this.isMuted = true;
    this.stopMoviePreview();
    this.fadeOutBackgroundAndStop(0.35);
    this.applyBusGains(0.08);
    this.emit();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.applyBusGains(0.1);
    if (muted) {
      this.stopMoviePreview();
      this.fadeOutBackgroundAndStop(0.35);
    } else if (this.isUnlocked && this.backgroundMusicEnabled) {
      const target =
        this.selectedSoundscape === 'auto'
          ? this.routeSoundscapeId
          : this.selectedSoundscape;
      void this.playBackgroundSoundscape(target, 0.9);
    }
    this.emit();
  }

  public setBackgroundMusicEnabled(enabled: boolean): void {
    this.backgroundMusicEnabled = enabled;
    this.applyBusGains(0.12);
    if (!enabled) {
      this.fadeOutBackgroundAndStop(0.45);
    } else if (this.isUnlocked && !this.isMuted) {
      const target =
        this.selectedSoundscape === 'auto'
          ? this.routeSoundscapeId
          : this.selectedSoundscape;
      void this.playBackgroundSoundscape(target, 1.0);
    }
    this.emit();
  }

  public setMoviePreviewsEnabled(enabled: boolean): void {
    this.moviePreviewsEnabled = enabled;
    this.applyBusGains(0.1);
    if (!enabled) {
      this.stopMoviePreview();
    }
    this.emit();
  }

  public setVolume(volume: number): void {
    this.setBackgroundVolume(volume);
  }

  public setBackgroundVolume(volume: number): void {
    this.backgroundVolume = Math.max(0, Math.min(1, volume));
    this.applyBusGains(0.08);
    this.emit();
  }

  public setPreviewVolume(volume: number): void {
    this.previewVolume = Math.max(0, Math.min(1, volume));
    this.applyBusGains(0.08);
    this.emit();
  }

  /**
   * Manually lock to a specific universe soundscape or return to `'auto'` (follows route/universe).
   */
  public setSoundscapeSelection(selection: SoundscapeSelection): void {
    this.selectedSoundscape = selection;
    const target =
      selection === 'auto' ? this.routeSoundscapeId : selection;
    this.activeSoundscapeId = target;

    if (this.isUnlocked && !this.isMuted && this.backgroundMusicEnabled) {
      void this.playBackgroundSoundscape(target, 1.25);
    } else {
      this.emit();
    }
  }

  /**
   * Called automatically when navigating between universes, movies, or characters.
   * Only switches soundscapes when `selectedSoundscape === 'auto'`, keeping background audio seamless.
   */
  public crossfadeTo(
    preset: EnvironmentPresetId,
    durationMs = 1600,
    universeId?: string | null,
    movie?: Movie | null,
  ): void {
    const resolved = resolveUniverseSoundscapeId(preset, universeId, movie);
    this.routeSoundscapeId = resolved;

    if (this.selectedSoundscape !== 'auto') {
      return;
    }

    if (resolved === this.activeSoundscapeId && this.activeBgTrack) {
      return;
    }

    this.activeSoundscapeId = resolved;
    if (this.isUnlocked && !this.isMuted && this.backgroundMusicEnabled) {
      void this.playBackgroundSoundscape(resolved, Math.max(0.5, durationMs / 1000));
    } else {
      this.emit();
    }
  }

  /**
   * Starts a movie's original motif preview on desktop hover or mobile/button tap.
   * - Never restarts if the same movie is already playing/loading.
   * - Stops any previous movie preview so two previews never overlap.
   * - Smoothly ducks background music during playback and restores volume afterward.
   */
  public startMoviePreview(movieId: string, trigger: PreviewTrigger = 'hover'): void {
    // Cancel any pending hover timer targeting a different movie
    if (this.hoverDebounceTimer !== null) {
      window.clearTimeout(this.hoverDebounceTimer);
      this.hoverDebounceTimer = null;
      this.pendingHoverMovieId = null;
    }

    // Do not repeatedly restart while pointer remains on the same card
    if (
      this.activePreviewMovieId === movieId ||
      this.loadingPreviewMovieId === movieId
    ) {
      return;
    }

    if (trigger === 'hover') {
      // Hover respects muted state, autoplay lock, and preview toggle
      if (!this.isUnlocked || this.isMuted || !this.moviePreviewsEnabled) {
        return;
      }

      this.pendingHoverMovieId = movieId;
      this.hoverDebounceTimer = window.setTimeout(() => {
        this.hoverDebounceTimer = null;
        if (this.pendingHoverMovieId === movieId) {
          this.pendingHoverMovieId = null;
          void this.executeMoviePreview(movieId);
        }
      }, HOVER_DEBOUNCE_MS);
      return;
    }

    // Explicit tap / button click is a direct user gesture: unlock AudioContext if needed
    if (this.isMuted) {
      this.isMuted = false;
    }
    if (!this.moviePreviewsEnabled) {
      this.moviePreviewsEnabled = true;
    }
    if (!this.isUnlocked) {
      const ctx = this.ensureAudioGraph();
      if (!ctx) return;
      this.isUnlocked = true;
      this.applyBusGains(0.08);
      if (this.backgroundMusicEnabled && !this.activeBgTrack) {
        const target =
          this.selectedSoundscape === 'auto'
            ? this.routeSoundscapeId
            : this.selectedSoundscape;
        void this.playBackgroundSoundscape(target, 1.0);
      }
    } else {
      this.applyBusGains(0.08);
    }

    void this.executeMoviePreview(movieId);
  }

  private async executeMoviePreview(movieId: string): Promise<void> {
    if (!this.isUnlocked || this.isMuted || !this.moviePreviewsEnabled) {
      return;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.previewChannelGain) return;

    const meta = getMovieAudioMetadata(movieId);
    const token = ++this.previewRequestToken;

    // Immediately fade out any previous movie preview so previews NEVER overlap
    if (this.activePreviewTrack) {
      this.stopTrackNode(
        this.activePreviewTrack,
        PREVIEW_FADE_OUT_SEC,
        this.fadingPreviewTracks,
      );
      this.activePreviewTrack = null;
      this.activePreviewMovieId = null;
      this.activePreviewTitle = null;
    }

    this.loadingPreviewMovieId = movieId;
    this.emit();

    const buffer = await this.loadAudioBuffer(meta.previewAssetUrl);

    if (
      !buffer ||
      token !== this.previewRequestToken ||
      !this.isUnlocked ||
      this.isMuted ||
      !this.moviePreviewsEnabled
    ) {
      if (this.loadingPreviewMovieId === movieId) {
        this.loadingPreviewMovieId = null;
      }
      if (!this.activePreviewTrack) {
        this.setDucking(false);
      }
      this.emit();
      return;
    }

    this.loadingPreviewMovieId = null;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = meta.playbackRate;
    source.loop = false;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const effectiveDuration = buffer.duration / meta.playbackRate;
    const tailFadeStart = Math.max(
      PREVIEW_FADE_IN_SEC + 0.1,
      effectiveDuration - 0.85,
    );

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + PREVIEW_FADE_IN_SEC);
    gain.gain.setValueAtTime(1.0, now + tailFadeStart);
    gain.gain.linearRampToValueAtTime(0.0001, now + effectiveDuration);

    source.connect(gain);
    gain.connect(this.previewChannelGain);

    const trackNode: ActiveTrackNode = {
      id: movieId,
      assetUrl: meta.previewAssetUrl,
      source,
      gain,
      cleanupTimer: null,
    };

    source.onended = () => {
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        // Already disconnected
      }
      if (this.activePreviewTrack === trackNode) {
        this.activePreviewTrack = null;
        this.activePreviewMovieId = null;
        this.activePreviewTitle = null;
        this.setDucking(false);
        this.emit();
      }
    };

    this.activePreviewTrack = trackNode;
    this.activePreviewMovieId = movieId;
    this.activePreviewTitle = meta.motifTitle;

    // Smoothly lower background music while movie preview plays
    this.setDucking(true);
    source.start(now);
    this.emit();
  }

  /**
   * Stops the active movie preview (or only if it matches `movieId`) with a smooth fade-out
   * and restores background music volume smoothly.
   */
  public stopMoviePreview(movieId?: string): void {
    if (this.hoverDebounceTimer !== null) {
      if (!movieId || this.pendingHoverMovieId === movieId) {
        window.clearTimeout(this.hoverDebounceTimer);
        this.hoverDebounceTimer = null;
        this.pendingHoverMovieId = null;
      }
    }

    if (
      movieId &&
      this.activePreviewMovieId !== movieId &&
      this.loadingPreviewMovieId !== movieId
    ) {
      return;
    }

    // Invalidate any in-flight preview fetch
    this.previewRequestToken += 1;
    this.loadingPreviewMovieId = null;

    if (this.activePreviewTrack) {
      this.stopTrackNode(
        this.activePreviewTrack,
        PREVIEW_FADE_OUT_SEC,
        this.fadingPreviewTracks,
      );
      this.activePreviewTrack = null;
    }

    this.activePreviewMovieId = null;
    this.activePreviewTitle = null;
    this.setDucking(false);
    this.emit();
  }

  /**
   * Toggles a movie preview on explicit tap (mobile poster button / detail page preview button).
   */
  public toggleMoviePreview(movieId: string): boolean {
    if (
      this.activePreviewMovieId === movieId ||
      this.loadingPreviewMovieId === movieId
    ) {
      this.stopMoviePreview(movieId);
      return false;
    }
    this.startMoviePreview(movieId, 'tap');
    return true;
  }

  /**
   * Subtle non-intrusive dimensional portal interaction chime on the SFX channel.
   */
  public playPortalCue(type: 'hover' | 'enter' = 'hover'): void {
    if (!this.isUnlocked || this.isMuted || !this.ctx || !this.sfxChannelGain) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    filter.type = 'lowpass';
    filter.frequency.value = type === 'enter' ? 1400 : 1100;

    if (type === 'hover') {
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    } else {
      osc.frequency.setValueAtTime(196, now);
      osc.frequency.exponentialRampToValueAtTime(392, now + 0.34);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxChannelGain);

    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Already cleaned up
      }
    };

    osc.start(now);
    osc.stop(now + (type === 'enter' ? 0.52 : 0.28));
  }

  public getAllSoundscapes(): UniverseSoundscapeTrack[] {
    return UNIVERSE_SOUNDSCAPE_LIST;
  }

  public getActiveSoundscapeId(): UniverseSoundscapeId {
    return this.activeSoundscapeId;
  }

  public isEnabled(): boolean {
    return this.isUnlocked && !this.isMuted;
  }

  public dispose(): void {
    this.stopMoviePreview();
    this.fadeOutBackgroundAndStop(0.05);
    this.bufferCache.clear();
    this.generatedSoundscapeCache.clear();
    this.inFlightLoads.clear();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.isUnlocked = false;
    this.emit();
  }
}

export const AudioDirector = new CinematicAudioManager();
