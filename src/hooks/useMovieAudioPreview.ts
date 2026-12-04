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
 * Reusable hook for explicitly activated movie motif previews.
 * Pointer events are intentionally inert; hover never starts or stops audio.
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
      void e;
      // Intentionally inert: hover must never start movie audio.
    },
    [enabled, movieId],
  );

  const handlePointerLeave = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      void e;
      // Intentionally inert: pointer leave must not control audio.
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
    canHoverPreview: false,
    handlePointerEnter,
    handlePointerLeave,
    handleToggleTapPreview,
  };
}
