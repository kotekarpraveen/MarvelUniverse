import { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Headphones,
  Music2,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UNIVERSE_SOUNDSCAPE_LIST } from '../../data/audioCatalog';
import { useAudioState } from '../../hooks/useAudioState';
import type { SoundscapeSelection } from '../../types/multiverse';

export interface AudioControlPanelProps {
  backgroundMusicEnabled: boolean;
  moviePreviewsEnabled: boolean;
  backgroundVolume: number;
  previewVolume: number;
  selectedSoundscape: SoundscapeSelection;
  onEnableOrToggleMute: () => void;
  onToggleMuteAll: () => void;
  onToggleBackgroundMusic: (enabled: boolean) => void;
  onToggleMoviePreviews: (enabled: boolean) => void;
  onChangeBackgroundVolume: (volume: number) => void;
  onChangePreviewVolume: (volume: number) => void;
  onSelectSoundscape: (selection: SoundscapeSelection) => void;
}

export function AudioControlPanel({
  backgroundMusicEnabled,
  moviePreviewsEnabled,
  backgroundVolume,
  previewVolume,
  selectedSoundscape,
  onEnableOrToggleMute,
  onToggleMuteAll,
  onToggleBackgroundMusic,
  onToggleMoviePreviews,
  onChangeBackgroundVolume,
  onChangePreviewVolume,
  onSelectSoundscape,
}: AudioControlPanelProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audio = useAudioState();

  const isAudible = audio.isUnlocked && !audio.isMuted;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex items-center gap-1">
      {/* Quick Mute / Enable Audio Toggle Button */}
      <button
        type="button"
        onClick={onEnableOrToggleMute}
        className={`h-9 sm:h-10 px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition-colors shrink-0 cursor-pointer ${
          isAudible
            ? 'bg-[#E2B76E]/18 border-[#E2B76E]/65 text-[#FDE68A]'
            : 'bg-[#0B1120]/85 border-white/10 text-[#A8B3C7] hover:text-white hover:border-white/25'
        }`}
        aria-label={
          isAudible
            ? 'Mute all cinematic audio'
            : audio.isMuted
              ? 'Unmute cinematic audio'
              : 'Enable cinematic audio'
        }
        title={
          isAudible
            ? `Active: ${audio.statusLabel} (Click to mute)`
            : 'Enable cinematic audio'
        }
      >
        {isAudible ? (
          <>
            <Volume2 className="w-4 h-4 shrink-0 text-[#E2B76E]" aria-hidden="true" />
            <span
              className="hidden xl:inline-flex items-end gap-[2px] h-3"
              aria-hidden="true"
            >
              <span className="w-[2px] h-full rounded-full bg-[#E2B76E] audio-eq-bar-1" />
              <span className="w-[2px] h-full rounded-full bg-[#38BDF8] audio-eq-bar-2" />
              <span className="w-[2px] h-full rounded-full bg-[#E2B76E] audio-eq-bar-3" />
            </span>
          </>
        ) : (
          <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
      </button>

      {/* Audio Mixer & Soundscape Control Panel Trigger */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-md border transition-colors shrink-0 cursor-pointer ${
          open
            ? 'bg-[#38BDF8]/18 border-[#38BDF8]/70 text-[#7DD3FC]'
            : 'bg-[#0B1120]/85 border-white/10 text-[#A8B3C7] hover:text-white hover:border-white/25'
        }`}
        aria-label="Open cinematic audio control panel"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Audio Controls & Universe Soundscapes"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {/* Premium Obsidian-Glass Audio Control Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Cinematic Audio Control Panel"
          className="fixed sm:absolute right-3 sm:right-0 top-[68px] sm:top-[calc(100%+10px)] z-50 w-[min(360px,calc(100vw-24px))] rounded-2xl bg-[#060B17]/97 backdrop-blur-xl border border-white/14 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.88),0_0_32px_-8px_rgba(56,189,248,0.22)] overflow-hidden"
        >
          {/* Header & Live Status */}
          <div className="px-4 py-3.5 border-b border-white/10 bg-gradient-to-r from-[#0B1428]/90 via-[#091122]/85 to-[#120F24]/90 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#E2B76E] font-semibold">
                <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cinematic Audio Engine</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    audio.activePreviewMovieId
                      ? 'bg-[#38BDF8] shadow-[0_0_10px_#38BDF8]'
                      : isAudible
                        ? 'bg-[#E2B76E] shadow-[0_0_10px_#E2B76E]'
                        : 'bg-white/25'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-white truncate">
                  {audio.statusLabel}
                </span>
              </div>
              {audio.isDucked && audio.activePreviewTitle && (
                <div className="text-[10px] text-[#7DD3FC] font-mono-tabular">
                  Background smoothly ducked for film motif preview
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#9AA8C0] hover:text-white hover:bg-white/8 transition-colors cursor-pointer shrink-0"
              aria-label="Close audio control panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4 max-h-[calc(100vh-120px)] overflow-y-auto">
            {/* Master Enable / Mute All Row */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] border border-white/8 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">
                  {isAudible
                    ? 'Cinematic Audio Active'
                    : audio.isMuted
                      ? 'All Audio Muted'
                      : 'Cinematic Audio Paused'}
                </div>
                <div className="text-[11px] text-[#8B98B0]">
                  {audio.isMuted
                    ? 'Muted preference saved across reloads'
                    : isAudible
                      ? 'Continuous across all pages'
                      : 'Click to activate original score'}
                </div>
              </div>
              <button
                type="button"
                onClick={isAudible ? onToggleMuteAll : onEnableOrToggleMute}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAudible
                    ? 'bg-[#C81E3A]/20 border-[#C81E3A]/55 text-[#FDA4AF] hover:bg-[#C81E3A]/30'
                    : 'bg-[#38BDF8] border-[#38BDF8] text-[#04060B] hover:bg-[#7DD3FC]'
                }`}
              >
                {isAudible ? 'Mute All' : audio.isMuted ? 'Unmute' : 'Enable Audio'}
              </button>
            </div>

            {/* Channel 1: Background Cinematic Music */}
            <div className="space-y-2.5 rounded-xl bg-[#0A1120]/85 border border-white/8 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Music2 className="w-3.5 h-3.5 text-[#E2B76E]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-white">
                    Background Score
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={backgroundMusicEnabled}
                  aria-label="Toggle background music"
                  onClick={() => onToggleBackgroundMusic(!backgroundMusicEnabled)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    backgroundMusicEnabled
                      ? 'bg-[#E2B76E]/18 border-[#E2B76E]/55 text-[#FDE68A]'
                      : 'bg-white/5 border-white/10 text-[#8B98B0]'
                  }`}
                >
                  {backgroundMusicEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#9AA8C0]">
                  <span>Background Volume</span>
                  <span className="font-mono-tabular text-white">
                    {Math.round(backgroundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={backgroundVolume}
                  onChange={(e) =>
                    onChangeBackgroundVolume(parseFloat(e.target.value))
                  }
                  aria-label="Background music volume"
                  className="w-full accent-[#E2B76E] cursor-pointer"
                />
              </label>
            </div>

            {/* Channel 2: Movie Poster Hover / Tap Previews */}
            <div className="space-y-2.5 rounded-xl bg-[#0A1120]/85 border border-white/8 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Disc3 className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-white">
                    Movie Motif Previews
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={moviePreviewsEnabled}
                  aria-label="Toggle movie audio previews"
                  onClick={() => onToggleMoviePreviews(!moviePreviewsEnabled)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    moviePreviewsEnabled
                      ? 'bg-[#38BDF8]/18 border-[#38BDF8]/55 text-[#7DD3FC]'
                      : 'bg-white/5 border-white/10 text-[#8B98B0]'
                  }`}
                >
                  {moviePreviewsEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#9AA8C0]">
                  <span>Preview Volume</span>
                  <span className="font-mono-tabular text-white">
                    {Math.round(previewVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={previewVolume}
                  onChange={(e) =>
                    onChangePreviewVolume(parseFloat(e.target.value))
                  }
                  aria-label="Movie preview volume"
                  className="w-full accent-[#38BDF8] cursor-pointer"
                />
              </label>

              <p className="text-[10px] text-[#8B98B0] leading-relaxed">
                Desktop: hover any movie poster. Mobile: tap the speaker icon on any poster card.
              </p>
            </div>

            {/* Universe Ambient Soundscape Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#9AA8C0] font-semibold">
                  Universe Soundscape
                </span>
                <button
                  type="button"
                  onClick={() => onSelectSoundscape('auto')}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
                    selectedSoundscape === 'auto'
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-[#7DD3FC]'
                      : 'bg-white/5 border-white/10 text-[#9AA8C0] hover:text-white'
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Auto</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {UNIVERSE_SOUNDSCAPE_LIST.map((track) => {
                  const isSelected =
                    selectedSoundscape === track.id ||
                    (selectedSoundscape === 'auto' &&
                      audio.activeSoundscapeId === track.id);
                  const isLocked = selectedSoundscape === track.id;

                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => onSelectSoundscape(track.id)}
                      className={`px-2.5 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E2B76E]/14 border-[#E2B76E]/60 text-white'
                          : 'bg-white/[0.025] border-white/8 text-[#B8C4D8] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold truncate">
                          {track.universeLabel.split(' ')[0]}
                          {track.id === 'fantastic-four'
                            ? ' Four'
                            : track.id === 'sony-ssu'
                              ? ' SSU'
                              : track.id === 'cosmic-multiverse'
                                ? ' Nexus'
                                : ''}
                        </span>
                        {isLocked && (
                          <span className="text-[9px] font-mono-tabular text-[#E2B76E]">
                            LOCK
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#8B98B0] truncate mt-0.5">
                        {track.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Original Audio Transparency Footer */}
            <div className="pt-2 border-t border-white/8 text-[10px] text-[#7E8CA6] leading-relaxed">
              Original MARVELVERSE cinematic compositions (6 universe soundscapes + 16 movie motifs). Zero copyrighted film scores.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
