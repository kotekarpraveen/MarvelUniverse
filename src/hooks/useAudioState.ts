import { useSyncExternalStore } from 'react';
import {
  AudioDirector,
  type AudioEngineSnapshot,
} from '../engine/audio/AudioDirector';

export function useAudioState(): AudioEngineSnapshot {
  return useSyncExternalStore(
    AudioDirector.subscribe,
    AudioDirector.getSnapshot,
    AudioDirector.getSnapshot,
  );
}
