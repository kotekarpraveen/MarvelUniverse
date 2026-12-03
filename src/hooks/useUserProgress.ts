import { useCallback, useEffect, useState } from 'react';
import type {
  RecentlyViewedItem,
  SoundscapeSelection,
  UserProgressState,
  VisualQuality,
} from '../types/multiverse';

const STORAGE_KEY = 'marvelverse_user_progress_v1';
const AUDIO_MIX_MIGRATION_KEY = 'marvelverse_audio_mix_v3';

const VALID_SOUNDSCAPES: SoundscapeSelection[] = [
  'auto',
  'mcu',
  'xmen',
  'spiderman',
  'fantastic-four',
  'sony-ssu',
  'cosmic-multiverse',
];

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const DEFAULT_STATE: UserProgressState = {
  watchlist: [],
  watched: [],
  favoriteCharacters: [],
  preferredUniverseId: null,
  recentlyViewed: [],
  audioEnabled: false,
  audioMuted: false,
  backgroundMusicEnabled: true,
  moviePreviewsEnabled: true,
  audioVolume: 0.03,
  backgroundVolume: 0.03,
  previewVolume: 0.82,
  selectedSoundscape: 'auto',
  visualQuality: 'high',
  reducedMotion: false,
};

function clamp01(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

function loadState(): UserProgressState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        reducedMotion: getInitialReducedMotion(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserProgressState>;
    const hasAppliedVeryQuietBackgroundMix =
      window.localStorage.getItem(AUDIO_MIX_MIGRATION_KEY) === '1';
    const backgroundVolume = hasAppliedVeryQuietBackgroundMix
      ? clamp01(
          parsed.backgroundVolume ?? parsed.audioVolume,
          DEFAULT_STATE.backgroundVolume,
        )
      : DEFAULT_STATE.backgroundVolume;
    if (!hasAppliedVeryQuietBackgroundMix) {
      window.localStorage.setItem(AUDIO_MIX_MIGRATION_KEY, '1');
    }
    const previewVolume = clamp01(parsed.previewVolume, DEFAULT_STATE.previewVolume);
    const selectedSoundscape: SoundscapeSelection =
      parsed.selectedSoundscape && VALID_SOUNDSCAPES.includes(parsed.selectedSoundscape)
        ? parsed.selectedSoundscape
        : 'auto';

    return {
      ...DEFAULT_STATE,
      ...parsed,
      // Always start runtime playback locked until explicit user interaction on session load
      audioEnabled: false,
      // Persist user's explicit mute choice so muted users are NEVER auto-unmuted after reload
      audioMuted: Boolean(parsed.audioMuted),
      backgroundMusicEnabled:
        typeof parsed.backgroundMusicEnabled === 'boolean'
          ? parsed.backgroundMusicEnabled
          : true,
      moviePreviewsEnabled:
        typeof parsed.moviePreviewsEnabled === 'boolean'
          ? parsed.moviePreviewsEnabled
          : true,
      audioVolume: backgroundVolume,
      backgroundVolume,
      previewVolume,
      selectedSoundscape,
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      watched: Array.isArray(parsed.watched) ? parsed.watched : [],
      favoriteCharacters: Array.isArray(parsed.favoriteCharacters)
        ? parsed.favoriteCharacters
        : [],
      recentlyViewed: Array.isArray(parsed.recentlyViewed)
        ? parsed.recentlyViewed
        : [],
    };
  } catch {
    return {
      ...DEFAULT_STATE,
      reducedMotion: getInitialReducedMotion(),
    };
  }
}

export function useUserProgress() {
  const [state, setState] = useState<UserProgressState>(loadState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore private browsing quota errors
    }
  }, [state]);

  const toggleWatchlist = useCallback((movieId: string) => {
    setState((prev) => {
      const exists = prev.watchlist.includes(movieId);
      return {
        ...prev,
        watchlist: exists
          ? prev.watchlist.filter((id) => id !== movieId)
          : [...prev.watchlist, movieId],
      };
    });
  }, []);

  const toggleWatched = useCallback((movieId: string) => {
    setState((prev) => {
      const exists = prev.watched.includes(movieId);
      return {
        ...prev,
        watched: exists
          ? prev.watched.filter((id) => id !== movieId)
          : [...prev.watched, movieId],
      };
    });
  }, []);

  const toggleFavoriteCharacter = useCallback((characterId: string) => {
    setState((prev) => {
      const exists = prev.favoriteCharacters.includes(characterId);
      return {
        ...prev,
        favoriteCharacters: exists
          ? prev.favoriteCharacters.filter((id) => id !== characterId)
          : [...prev.favoriteCharacters, characterId],
      };
    });
  }, []);

  const setPreferredUniverse = useCallback((universeId: string | null) => {
    setState((prev) => ({
      ...prev,
      preferredUniverseId:
        prev.preferredUniverseId === universeId ? null : universeId,
    }));
  }, []);

  const recordRecentlyViewed = useCallback(
    (item: Omit<RecentlyViewedItem, 'timestamp'>) => {
      setState((prev) => {
        const filtered = prev.recentlyViewed.filter(
          (existing) => !(existing.type === item.type && existing.id === item.id),
        );
        const next: RecentlyViewedItem[] = [
          { ...item, timestamp: Date.now() },
          ...filtered,
        ].slice(0, 10);
        return { ...prev, recentlyViewed: next };
      });
    },
    [],
  );

  const setAudioEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, audioEnabled: enabled }));
  }, []);

  const setAudioMuted = useCallback((muted: boolean) => {
    setState((prev) => ({
      ...prev,
      audioMuted: muted,
      audioEnabled: muted ? false : prev.audioEnabled,
    }));
  }, []);

  const setBackgroundMusicEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, backgroundMusicEnabled: enabled }));
  }, []);

  const setMoviePreviewsEnabled = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, moviePreviewsEnabled: enabled }));
  }, []);

  const setBackgroundVolume = useCallback((volume: number) => {
    const clamped = clamp01(volume, DEFAULT_STATE.backgroundVolume);
    setState((prev) => ({
      ...prev,
      backgroundVolume: clamped,
      audioVolume: clamped,
    }));
  }, []);

  const setPreviewVolume = useCallback((volume: number) => {
    const clamped = clamp01(volume, DEFAULT_STATE.previewVolume);
    setState((prev) => ({
      ...prev,
      previewVolume: clamped,
    }));
  }, []);

  const setSelectedSoundscape = useCallback((selectedSoundscape: SoundscapeSelection) => {
    setState((prev) => ({ ...prev, selectedSoundscape }));
  }, []);

  const setVisualQuality = useCallback((visualQuality: VisualQuality) => {
    setState((prev) => ({ ...prev, visualQuality }));
  }, []);

  const setReducedMotion = useCallback((reducedMotion: boolean) => {
    setState((prev) => ({ ...prev, reducedMotion }));
  }, []);

  return {
    progress: state,
    toggleWatchlist,
    toggleWatched,
    toggleFavoriteCharacter,
    setPreferredUniverse,
    recordRecentlyViewed,
    setAudioEnabled,
    setAudioMuted,
    setBackgroundMusicEnabled,
    setMoviePreviewsEnabled,
    setAudioVolume: setBackgroundVolume,
    setBackgroundVolume,
    setPreviewVolume,
    setSelectedSoundscape,
    setVisualQuality,
    setReducedMotion,
  };
}
