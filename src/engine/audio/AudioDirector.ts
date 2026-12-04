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

const DUCKED_BG_MULTIPLIER = 0.2;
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
  private backgroundVolume = 0.02;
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

      const cinemaWarmth = ctx.createBiquadFilter();
      cinemaWarmth.type = 'lowshelf';
      cinemaWarmth.frequency.value = 88;
      cinemaWarmth.gain.value = 2.4;

      const cinemaAir = ctx.createBiquadFilter();
      cinemaAir.type = 'highshelf';
      cinemaAir.frequency.value = 4400;
      cinemaAir.gain.value = 1.6;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 14;
      compressor.ratio.value = 2.5;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.2;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.isMuted ? 0.0001 : 1.0;

      const bgDuckingGain = ctx.createGain();
      bgDuckingGain.gain.value = 1.0;

      const bgChannelGain = ctx.createGain();
      bgChannelGain.gain.value = this.computeBgGain();

      const previewChannelGain = ctx.createGain();
      previewChannelGain.gain.value = this.computePreviewGain();

      const sfxChannelGain = ctx.createGain();
      sfxChannelGain.gain.value = 0.55;

      bgChannelGain.connect(bgDuckingGain);
      bgDuckingGain.connect(masterGain);
      previewChannelGain.connect(masterGain);
      sfxChannelGain.connect(masterGain);
      masterGain.connect(cinemaWarmth);
      cinemaWarmth.connect(cinemaAir);
      cinemaAir.connect(compressor);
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
    return Math.max(0.0001, this.backgroundVolume * 0.86);
  }

  private computePreviewGain(): number {
    if (this.isMuted || !this.moviePreviewsEnabled) return 0.0001;
    return Math.max(0.0001, this.previewVolume * 0.98);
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
        const res = await fetch(assetUrl, { cache: 'default' });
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
    const assetUrl = trackMeta.licensedTrackUrl || trackMeta.assetUrl;

    this.emit();
    const buffer = await this.loadAudioBuffer(assetUrl);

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
    // Movie previews are never started by hover. Only explicit user activation may play one.
    if (trigger === 'hover') return;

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
   * Unlock the Web Audio context from an explicit graph interaction without
   * automatically starting the background score. Browser audio requires a user gesture.
   */
  public unlockEffects(): boolean {
    if (this.isMuted) return false;
    const ctx = this.ensureAudioGraph();
    if (!ctx) return false;
    this.isUnlocked = true;
    this.emit();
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

  /**
   * Plays a distinctive, 100% original Web Audio harmonic signature for each Infinity Stone
   * on the SFX bus (respects mute, master compressor, and never collides with previews/BGM).
   */
  public playStoneSignature(
    stoneId: 'space' | 'mind' | 'reality' | 'power' | 'time' | 'soul',
  ): void {
    if (!this.isUnlocked || this.isMuted || !this.ctx || !this.sfxChannelGain) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const profiles: Record<
      'space' | 'mind' | 'reality' | 'power' | 'time' | 'soul',
      { freqs: number[]; type: OscillatorType; duration: number; cutoff: number; spread: number }
    > = {
      space: { freqs: [293.66, 440.0, 587.33], type: 'sine', duration: 0.72, cutoff: 2600, spread: 0.04 },
      mind: { freqs: [369.99, 554.37, 739.99], type: 'triangle', duration: 0.68, cutoff: 2900, spread: 0.035 },
      reality: { freqs: [220.0, 311.13, 466.16], type: 'sawtooth', duration: 0.76, cutoff: 1450, spread: 0.05 },
      power: { freqs: [98.0, 146.83, 293.66], type: 'sawtooth', duration: 0.82, cutoff: 1150, spread: 0.02 },
      time: { freqs: [329.63, 493.88, 659.25, 987.77], type: 'sine', duration: 0.65, cutoff: 3200, spread: 0.065 },
      soul: { freqs: [246.94, 369.99, 493.88], type: 'sine', duration: 0.95, cutoff: 1800, spread: 0.06 },
    };

    const profile = profiles[stoneId];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(profile.cutoff, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, profile.cutoff * 0.45), now + profile.duration);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(0.24, now + 0.045);
    bus.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration);

    filter.connect(bus);
    bus.connect(this.sfxChannelGain);

    profile.freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      osc.type = idx === 0 && stoneId === 'power' ? 'sine' : profile.type;
      const startAt = now + idx * profile.spread;
      osc.frequency.setValueAtTime(freq, startAt);
      voiceGain.gain.setValueAtTime(1 / profile.freqs.length, startAt);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.onended = () => {
        try {
          osc.disconnect();
          voiceGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      osc.start(startAt);
      osc.stop(now + profile.duration + 0.04);
    });

    window.setTimeout(() => {
      try {
        filter.disconnect();
        bus.disconnect();
      } catch {
        // Already cleaned up
      }
    }, Math.ceil((profile.duration + 0.12) * 1000));
  }

  /**
   * Plays an original cinematic Gauntlet socket lock + cosmic surge chord.
   * Escalates harmonically from 1/6 up to full 6/6 completion.
   */
  public playGauntletSlotCue(collectedCount: number, isComplete = false): void {
    if (!this.isUnlocked || this.isMuted || !this.ctx || !this.sfxChannelGain) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const clamped = Math.max(1, Math.min(6, collectedCount));

    // Deep Uru sub-impact drop
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118 + clamped * 6, now);
    subOsc.frequency.exponentialRampToValueAtTime(42, now + 0.45);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(isComplete ? 0.42 : 0.3, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + (isComplete ? 0.9 : 0.52));
    subOsc.connect(subGain);
    subGain.connect(this.sfxChannelGain);
    subOsc.start(now);
    subOsc.stop(now + (isComplete ? 0.94 : 0.56));

    // Harmonic surge chord scaling with stone count
    const ladder = [146.83, 174.61, 220.0, 261.63, 329.63, 440.0];
    const chord = isComplete ? [146.83, 220.0, 293.66, 369.99, 440.0, 587.33] : [ladder[clamped - 1], ladder[clamped - 1] * 1.5];
    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(isComplete ? 3600 : 2100, now);
    chordFilter.frequency.exponentialRampToValueAtTime(620, now + (isComplete ? 1.5 : 0.85));

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(isComplete ? 0.34 : 0.22, now + 0.05);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, now + (isComplete ? 1.55 : 0.88));
    chordFilter.connect(chordGain);
    chordGain.connect(this.sfxChannelGain);

    chord.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t0 = now + (isComplete ? i * 0.045 : i * 0.02);
      osc.frequency.setValueAtTime(hz, t0);
      osc.connect(chordFilter);
      osc.start(t0);
      osc.stop(now + (isComplete ? 1.6 : 0.92));
    });

    window.setTimeout(() => {
      try {
        subOsc.disconnect();
        subGain.disconnect();
        chordFilter.disconnect();
        chordGain.disconnect();
      } catch {
        // Already disconnected
      }
    }, isComplete ? 1750 : 1050);
  }

  /**
   * Subtle primordial singularity expansion swell for the Birth of the Stones sequence.
   */
  public playCosmicBirthCue(): void {
    if (!this.isUnlocked || this.isMuted || !this.ctx || !this.sfxChannelGain) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(65.41, now);
    oscA.frequency.exponentialRampToValueAtTime(130.81, now + 1.2);
    oscB.frequency.setValueAtTime(196.0, now);
    oscB.frequency.exponentialRampToValueAtTime(392.0, now + 1.2);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.85);
    filter.frequency.exponentialRampToValueAtTime(540, now + 1.65);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxChannelGain);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 1.75);
    oscB.stop(now + 1.75);

    window.setTimeout(() => {
      try {
        oscA.disconnect();
        oscB.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Already disconnected
      }
    }, 1850);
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
