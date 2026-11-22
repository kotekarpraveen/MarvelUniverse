import { useCallback, useEffect, useState } from 'react';
import type {
  RecentlyViewedItem,
  UserProgressState,
  VisualQuality,
} from '../types/multiverse';

const STORAGE_KEY = 'marvelverse_user_progress_v1';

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
  audioVolume: 0.45,
  visualQuality: 'high',
  reducedMotion: false,
};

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
    return {
      ...DEFAULT_STATE,
      ...parsed,
      // Always start audio muted until explicit interaction on session load
      audioEnabled: false,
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

  const setAudioVolume = useCallback((volume: number) => {
    setState((prev) => ({ ...prev, audioVolume: Math.max(0, Math.min(1, volume)) }));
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
    setAudioVolume,
    setVisualQuality,
    setReducedMotion,
  };
}
