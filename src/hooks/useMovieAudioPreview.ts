import { useCallback, useEffect, useMemo } from 'react';
import type { MouseEvent, PointerEvent } from 'react';
import { getMovieAudioMetadata } from '../data/audioCatalog';
import { AudioDirector } from '../engine/audio/AudioDirector';
import { useAudioState } from './useAudioState';

interface UseMovieAudioPreviewOptions {
  enabled?: boolean;
  onExplicitTapUnlock?: () => void;
}

/**
 * Reusable hook attaching desktop hover previews + mobile/keyboard tap previews
 * to any movie card, poster frame, or detail view.
 */
export function useMovieAudioPreview(
  movieId: string,
  options: UseMovieAudioPreviewOptions = {},
) {
  const { enabled = true, onExplicitTapUnlock } = options;
  const audio = useAudioState();
  const metadata = useMemo(() => getMovieAudioMetadata(movieId), [movieId]);

  const isPlaying = audio.activePreviewMovieId === movieId;
  const isLoading = audio.loadingPreviewMovieId === movieId;

  // Clean up if the component unmounts while this movie's preview is active
  useEffect(() => {
    return () => {
      AudioDirector.stopMoviePreview(movieId);
    };
  }, [movieId]);

  const handlePointerEnter = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      // Hover previews are strictly for non-touch pointers; touch devices use explicit tap controls
      if (e.pointerType === 'touch') return;
      AudioDirector.startMoviePreview(movieId, 'hover');
    },
    [enabled, movieId],
  );

  const handlePointerLeave = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (!enabled) return;
      if (e.pointerType === 'touch') return;
      AudioDirector.stopMoviePreview(movieId);
    },
    [enabled, movieId],
  );

  const handleToggleTapPreview = useCallback(
    (e?: MouseEvent<HTMLElement>) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!enabled) return;
      const started = AudioDirector.toggleMoviePreview(movieId);
      if (started && onExplicitTapUnlock) {
        onExplicitTapUnlock();
      }
    },
    [enabled, movieId, onExplicitTapUnlock],
  );

  return {
    metadata,
    isPlaying,
    isLoading,
    canHoverPreview:
      enabled && audio.isUnlocked && !audio.isMuted && audio.moviePreviewsEnabled,
    handlePointerEnter,
    handlePointerLeave,
    handleToggleTapPreview,
  };
}
