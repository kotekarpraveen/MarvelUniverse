import {
  Bookmark,
  CheckCircle2,
  Clock,
  Heart,
  Sliders,
  Star,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  MOVIE_BY_ID,
  MOVIES,
  UNIVERSE_BY_ID,
  UNIVERSES,
} from '../data';
import { resolveCharacterPortraitSrc } from '../data/visualAssetRegistry';
import { AudioDirector } from '../engine/audio/AudioDirector';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { portalVars } from '../utils/portalStyle';
import type {
  EnvironmentPresetId,
  UserProgressState,
  VisualQuality,
} from '../types/multiverse';

interface WatchlistViewProps {
  progress: UserProgressState;
  onToggleWatchlist: (movieId: string) => void;
  onToggleWatched: (movieId: string) => void;
  onToggleFavoriteCharacter: (characterId: string) => void;
  onSetPreferredUniverse: (universeId: string | null) => void;
  onToggleAudio: () => void;
  onChangeVolume: (vol: number) => void;
  onPreviewSoundscape?: (preset: EnvironmentPresetId) => void;
  onChangeQuality: (q: VisualQuality) => void;
  onToggleReducedMotion: (reduced: boolean) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
  onOpenUniverse: (universeId: string) => void;
}

export function WatchlistView({
  progress,
  onToggleWatchlist,
  onToggleWatched,
  onToggleFavoriteCharacter,
  onSetPreferredUniverse,
  onToggleAudio,
  onChangeVolume,
  onPreviewSoundscape,
  onChangeQuality,
  onToggleReducedMotion,
  onOpenMovie,
  onOpenCharacter,
  onOpenUniverse,
}: WatchlistViewProps) {
  const watchlistMovies = progress.watchlist
    .map((id) => MOVIE_BY_ID[id])
    .filter(Boolean);
  const watchedMovies = progress.watched
    .map((id) => MOVIE_BY_ID[id])
    .filter(Boolean);
  const favoriteChars = progress.favoriteCharacters
    .map((id) => CHARACTER_BY_ID[id])
    .filter(Boolean);
  const preferredUniverse = progress.preferredUniverseId
    ? UNIVERSE_BY_ID[progress.preferredUniverseId]
    : null;

  const overallPercent = Math.round(
    (watchedMovies.length / Math.max(1, MOVIES.length)) * 100,
  );

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1260px] space-y-10">
        <header className="space-y-2">
          <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
            Personal Multiverse Log · Saved Locally
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
            Watchlist & Preferences
          </h1>
          <p className="text-sm text-[#A8B3C7] max-w-2xl">
            Track your viewing journey across continuities, manage favourite characters, and tune 3D visual quality or ambient sound—all stored privately in your browser with no account required.
          </p>
        </header>

        {/* Viewing Progress Summary Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 space-y-2">
            <div className="text-xs text-[#8B98B0]">Multiverse Progress</div>
            <div className="font-mono-tabular text-3xl font-semibold text-white">
              {overallPercent}%
            </div>
            <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
              <div
                className="h-full bg-[#38BDF8] rounded-full transition-all"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
            <div className="text-xs text-[#A8B3C7] font-mono-tabular">
              {watchedMovies.length} of {MOVIES.length} films watched
            </div>
          </div>

          <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 space-y-1.5">
            <div className="text-xs text-[#8B98B0]">Saved Watchlist</div>
            <div className="font-mono-tabular text-3xl font-semibold text-white">
              {watchlistMovies.length}
            </div>
            <div className="text-xs text-[#A8B3C7]">Queued for upcoming viewing</div>
          </div>

          <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 space-y-1.5">
            <div className="text-xs text-[#8B98B0]">Favourite Characters</div>
            <div className="font-mono-tabular text-3xl font-semibold text-white">
              {favoriteChars.length}
            </div>
            <div className="text-xs text-[#A8B3C7]">Anchored heroes in your log</div>
          </div>

          <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 space-y-1.5">
            <div className="text-xs text-[#8B98B0]">Preferred Reality</div>
            <div className="font-display text-lg font-semibold text-white truncate">
              {preferredUniverse ? preferredUniverse.name : 'Not Selected'}
            </div>
            {preferredUniverse ? (
              <button
                type="button"
                onClick={() => onOpenUniverse(preferredUniverse.id)}
                className="text-xs text-[#38BDF8] hover:underline cursor-pointer"
              >
                Enter {preferredUniverse.designation} →
              </button>
            ) : (
              <div className="text-xs text-[#A8B3C7]">
                Choose below or inside any universe
              </div>
            )}
          </div>
        </section>

        {/* Main 2-Column Content: Watchlist/Watched & Preferences */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 7 cols: Watchlist + Watched + Favourites */}
          <div className="lg:col-span-7 space-y-8">
            {/* Watchlist Queue */}
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/8 pb-3">
                <h2 className="font-display text-xl text-white flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>Your Watchlist ({watchlistMovies.length})</span>
                </h2>
              </div>

              {watchlistMovies.length === 0 ? (
                <p className="text-sm text-[#A8B3C7] py-4">
                  Your watchlist is currently empty. Add films from Movie Chronicles, Universe Detail, or any Movie page.
                </p>
              ) : (
                <div className="divide-y divide-white/8">
                  {watchlistMovies.map((m) => {
                    const seen = progress.watched.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        style={portalVars(
                          m.visualExperience.primaryHex,
                          m.visualExperience.accentHex,
                        )}
                        className="portal-realm-row py-3.5 px-2 -mx-2 rounded-lg flex items-center justify-between gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenMovie(m.id)}
                          className="flex items-center gap-3.5 text-left min-w-0 cursor-pointer"
                        >
                          <div className="w-11 shrink-0">
                            <MoviePosterFrame
                              movie={m}
                              size="xs"
                              showLicenseFooter={false}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display text-base text-white hover:text-[#38BDF8] transition-colors truncate">
                              {m.title}
                            </div>
                            <div className="text-xs text-[#8B98B0] font-mono-tabular truncate">
                              {m.releaseYear} · {m.continuityCategory}
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleWatched(m.id)}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                              seen
                                ? 'bg-[#E2B76E]/20 border-[#E2B76E]/60 text-[#E2B76E]'
                                : 'bg-white/5 border-white/10 text-[#C1CCDF] hover:text-white'
                            }`}
                          >
                            {seen ? 'Watched' : 'Mark Watched'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(m.id)}
                            className="p-2 rounded-md text-[#8B98B0] hover:text-[#C81E3A] cursor-pointer"
                            aria-label={`Remove ${m.title} from watchlist`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Watched Films Log */}
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-4">
              <h2 className="font-display text-xl text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <CheckCircle2 className="w-4 h-4 text-[#E2B76E]" aria-hidden="true" />
                <span>Watched Films ({watchedMovies.length})</span>
              </h2>
              {watchedMovies.length === 0 ? (
                <p className="text-sm text-[#A8B3C7] py-2">
                  No films marked watched yet. Mark films as watched to track Saga completion.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {watchedMovies.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenMovie(m.id)}
                      style={portalVars(
                        m.visualExperience.primaryHex,
                        m.visualExperience.accentHex,
                      )}
                      className="portal-realm-card group p-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-left flex items-center gap-3 cursor-pointer"
                    >
                      <div className="w-9 shrink-0">
                        <MoviePosterFrame
                          movie={m}
                          size="xs"
                          showLicenseFooter={false}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {m.title}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[#8B98B0]">
                          {m.releaseYear} · {m.phaseLabel}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Favourite Characters */}
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-4">
              <h2 className="font-display text-xl text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <Heart className="w-4 h-4 text-[#C81E3A]" aria-hidden="true" />
                <span>Favourite Characters ({favoriteChars.length})</span>
              </h2>
              {favoriteChars.length === 0 ? (
                <p className="text-sm text-[#A8B3C7]">
                  Save characters from the Character Gallery or any Character Dossier.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {favoriteChars.map((c) => (
                    <div
                      key={c.id}
                      style={portalVars(c.accentHex, c.secondaryHex)}
                      className="portal-realm-card group p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenCharacter(c.id)}
                        className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                      >
                        <ResilientPortrait
                          src={resolveCharacterPortraitSrc(c, 'w185')}
                          alt={c.imageAlt || c.name}
                          accentHex={c.accentHex}
                          fallbackTitle={c.name}
                          imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_18%]"
                          className="w-12 h-12 rounded-full shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm text-white font-semibold truncate">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-[#8B98B0] truncate">
                            {c.continuityCategory}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteCharacter(c.id)}
                        className="text-xs text-[#8B98B0] hover:text-white px-2 py-1 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right 5 cols: Preferences + Recently Viewed */}
          <div className="lg:col-span-5 space-y-8">
            {/* Experience Preferences */}
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-6">
              <h2 className="font-display text-xl text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <Sliders className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                <span>Experience Preferences</span>
              </h2>

              {/* Audio Controls */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">
                    Ambient Multiverse Audio
                  </span>
                  <button
                    type="button"
                    onClick={onToggleAudio}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                      progress.audioEnabled
                        ? 'bg-[#E2B76E]/20 border-[#E2B76E]/60 text-[#E2B76E]'
                        : 'bg-white/5 border-white/10 text-[#A8B3C7]'
                    }`}
                  >
                    {progress.audioEnabled ? (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="w-3.5 h-3.5" />
                        <span>Muted</span>
                      </>
                    )}
                  </button>
                </div>

                <label className="block space-y-1.5">
                  <div className="flex justify-between text-xs text-[#8B98B0]">
                    <span>Master Volume</span>
                    <span className="font-mono-tabular">
                      {Math.round(progress.audioVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={progress.audioVolume}
                    onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                    className="w-full accent-[#38BDF8]"
                    aria-label="Master ambient volume"
                  />
                </label>

                {onPreviewSoundscape && (
                  <div className="pt-2 space-y-2">
                    <div className="text-xs text-[#8B98B0]">
                      Original Procedural Soundscapes (10 Profiles)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {AudioDirector.getAllSoundscapes().map((track) => {
                        const active =
                          progress.audioEnabled &&
                          AudioDirector.getCurrentPreset() === track.id;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => onPreviewSoundscape(track.id)}
                            className={`px-2.5 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#E2B76E]/18 border-[#E2B76E]/65 text-white'
                                : 'bg-white/[0.03] border-white/8 text-[#B8C4D8] hover:text-white hover:border-white/25'
                            }`}
                          >
                            <div className="text-[11px] font-semibold truncate">
                              {track.label}
                            </div>
                            <div className="text-[10px] text-[#8B98B0] truncate">
                              {track.environmentTitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 3D Visual Quality */}
              <div className="space-y-2.5 pt-4 border-t border-white/8">
                <span className="text-sm font-medium text-white block">
                  3D Rendering Quality
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['high', 'balanced', 'performance'] as VisualQuality[]).map(
                    (tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => onChangeQuality(tier)}
                        className={`py-2 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                          progress.visualQuality === tier
                            ? 'bg-[#38BDF8] text-[#04060B] border-[#38BDF8] font-semibold'
                            : 'bg-white/5 border-white/10 text-[#C1CCDF] hover:text-white'
                        }`}
                      >
                        {tier}
                      </button>
                    ),
                  )}
                </div>
              </div>

              {/* Reduced Motion */}
              <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/8">
                <div>
                  <span className="text-sm font-medium text-white block">
                    Reduced Motion
                  </span>
                  <span className="text-xs text-[#8B98B0]">
                    Slows 3D particles and disables camera warp transitions
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={progress.reducedMotion}
                  onClick={() => onToggleReducedMotion(!progress.reducedMotion)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                    progress.reducedMotion
                      ? 'bg-[#38BDF8] text-[#04060B] border-[#38BDF8] font-semibold'
                      : 'bg-white/5 border-white/10 text-[#A8B3C7]'
                  }`}
                >
                  {progress.reducedMotion ? 'On' : 'Off'}
                </button>
              </div>

              {/* Preferred Universe Selector */}
              <div className="space-y-2.5 pt-4 border-t border-white/8">
                <span className="text-sm font-medium text-white flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[#E2B76E]" aria-hidden="true" />
                  <span>Preferred Universe</span>
                </span>
                <div className="space-y-1.5">
                  {UNIVERSES.map((u) => {
                    const selected = progress.preferredUniverseId === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => onSetPreferredUniverse(u.id)}
                        className={`w-full px-3.5 py-2 rounded-lg text-left text-xs border transition-colors cursor-pointer flex items-center justify-between ${
                          selected
                            ? 'bg-[#E2B76E]/18 border-[#E2B76E]/60 text-white'
                            : 'bg-white/[0.03] border-white/8 text-[#B8C4D8] hover:text-white'
                        }`}
                      >
                        <span className="truncate">{u.name}</span>
                        <span className="font-mono-tabular text-[11px] text-[#8B98B0] ml-2">
                          {selected ? 'Saved' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Recently Viewed History */}
            <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-4">
              <h2 className="font-display text-lg text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <Clock className="w-4 h-4 text-[#A8B3C7]" aria-hidden="true" />
                <span>Recently Visited</span>
              </h2>
              {progress.recentlyViewed.length === 0 ? (
                <p className="text-xs text-[#8B98B0]">
                  Universes, characters, and films you inspect will appear here.
                </p>
              ) : (
                <ul className="space-y-2">
                  {progress.recentlyViewed.map((item) => (
                    <li key={`${item.type}-${item.id}`}>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.type === 'movie') onOpenMovie(item.id);
                          else if (item.type === 'character') onOpenCharacter(item.id);
                          else onOpenUniverse(item.id);
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-left flex items-center justify-between gap-3 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#8B98B0] truncate">
                            {item.subtitle}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-tabular text-[#A8B3C7] capitalize shrink-0">
                          {item.type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
