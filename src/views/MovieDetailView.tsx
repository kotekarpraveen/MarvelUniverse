import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Info,
  Music2,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  CHARACTER_BY_ID,
  getMovieChronologyPosition,
  getMovieReleasePosition,
  getMovieSourceTransparency,
  MOVIE_BY_ID,
  MOVIES,
  SAGA_BY_ID,
  UNIVERSE_BY_ID,
} from '../data';
import { portalVars } from '../utils/portalStyle';
import {
  getMovieAdjacentFilms,
  getMovieSpecificContinuityBranch,
  getMovieWatchPathStatus,
  WATCH_PATHS,
  type WatchPathId,
} from '../data/watchGuides';
import {
  getLicenseStatusLabel,
  REALM_VISUAL_PROFILES,
  resolveCharacterPortraitSrc,
  resolveMovieBackdropSrc,
} from '../data/visualAssetRegistry';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { TrailerModal } from '../components/ui/TrailerModal';
import { WhereToWatch } from '../components/ui/WhereToWatch';
import { useMovieAudioPreview } from '../hooks/useMovieAudioPreview';
import { AudioDirector } from '../engine/audio/AudioDirector';
import type { Movie, TimelineMode } from '../types/multiverse';

interface MovieDetailViewProps {
  movie: Movie;
  inWatchlist: boolean;
  isWatched: boolean;
  onToggleWatchlist: (movieId: string) => void;
  onToggleWatched: (movieId: string) => void;
  onBack: () => void;
  onOpenUniverse: (universeId: string) => void;
  onOpenCharacter: (characterId: string) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenChronology: (mode?: TimelineMode) => void;
}

export function MovieDetailView({
  movie,
  inWatchlist,
  isWatched,
  onToggleWatchlist,
  onToggleWatched,
  onBack,
  onOpenUniverse,
  onOpenCharacter,
  onOpenMovie,
  onOpenChronology,
}: MovieDetailViewProps) {
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [selectedWatchPath, setSelectedWatchPath] =
    useState<WatchPathId>('doomsday-prep');
  const [adjacentOrdering, setAdjacentOrdering] = useState<'release' | 'chronology'>(
    'release',
  );
  const universe = UNIVERSE_BY_ID[movie.universeId];
  const saga = SAGA_BY_ID[movie.sagaId];
  const realmProfile = REALM_VISUAL_PROFILES[movie.visualExperience.realm];
  const {
    metadata: audioMeta,
    isPlaying: isMotifPlaying,
    isLoading: isMotifLoading,
    handleToggleTapPreview,
  } = useMovieAudioPreview(movie.id);
  const hasVerifiedTrailer =
    movie.trailerVerificationStatus === 'verified-official' && Boolean(movie.officialTrailerUrl);
  const characters = movie.mainCharacterIds
    .map((id) => CHARACTER_BY_ID[id])
    .filter(Boolean);
  const connectedMovies = movie.connectedMovieIds
    .map((id) => MOVIE_BY_ID[id])
    .filter(Boolean);

  const releasePos = getMovieReleasePosition(movie.id);
  const chronoPos = getMovieChronologyPosition(movie.id);
  const specificBranch = getMovieSpecificContinuityBranch(movie);
  const watchPathStatus = getMovieWatchPathStatus(movie.id, selectedWatchPath);
  const adjacent = getMovieAdjacentFilms(movie.id, adjacentOrdering);
  const sourceReferences = getMovieSourceTransparency(movie);

  const sourceAccentByCategory = {
    'official-studio': '#38BDF8',
    'verified-third-party': '#34D399',
    'fan-curated-chronology': '#C084FC',
    'concept-artwork': '#E2B76E',
    unverified: '#FB7185',
  } as const;

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1260px] space-y-10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#080E1C]/90 border border-white/12 text-xs font-medium text-[#D5DDEB] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Movie Showcase</span>
        </button>

        {/* Widescreen 16:9 Cinematic Backdrop Hero */}
        <section className="relative rounded-2xl overflow-hidden border border-white/14">
          <div className="absolute inset-0">
            <ResilientPortrait
              src={resolveMovieBackdropSrc(movie)}
              alt={`${movie.title} widescreen backdrop`}
              accentHex={movie.visualExperience.primaryHex}
              fallbackTitle={movie.title}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(100deg, rgba(4,6,13,0.97) 0%, rgba(5,9,19,0.88) 58%, rgba(5,9,19,0.58) 100%)',
              }}
            />
          </div>

          <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
                <button
                  type="button"
                  onClick={() => onOpenUniverse(movie.universeId)}
                  className="font-mono-tabular hover:underline cursor-pointer"
                  style={{ color: movie.visualExperience.primaryHex }}
                >
                  {universe?.designation ?? movie.continuityCategory}
                </button>
                <span aria-hidden="true">·</span>
                <span>{movie.phaseLabel}</span>
                {saga && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{saga.name}</span>
                  </>
                )}
                {movie.movieType === 'animated' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#E2B76E]">Animated Feature</span>
                  </>
                )}
              </div>

              {movie.isMilestone && movie.milestoneLabel && (
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2B76E]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Theatrical Milestone · {movie.milestoneLabel}</span>
                </div>
              )}

              <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-wide text-balance-safe">
                {movie.title}
              </h1>

              {/* Clean Unboxed Verified Metadata Strip */}
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs sm:text-sm text-[#C1CCDF]">
                <span className="font-mono-tabular">Released {movie.releaseDate}</span>
                <span aria-hidden="true">·</span>
                <span>Director: {movie.director}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {movie.runtimeMinutes
                    ? `${movie.runtimeMinutes} minutes`
                    : 'Runtime unverified'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{movie.continuityCategory}</span>
              </div>

              <p className="text-base text-[#E2E8F5] leading-relaxed max-w-3xl">
                {movie.storySummary}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9AA8C0] font-mono-tabular">
                <span className="inline-flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5 text-[#E2B76E]" aria-hidden="true" />
                  <span>
                    Original Motif: {audioMeta.motifTitle} ({audioMeta.genreProfile})
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Release Position #{releasePos} of {MOVIES.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Continuity Chronology #{chronoPos.position} of {chronoPos.totalInContinuity}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Realm: {realmProfile?.label ?? movie.visualExperience.environment}
                </span>
              </div>

              {/* Actions: Watchlist, Watched, Verified Official Trailer */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(movie.id)}
                  className={`h-11 px-5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    inWatchlist
                      ? 'bg-[#38BDF8] text-[#04060B]'
                      : 'bg-white/10 text-white hover:bg-white/16 border border-white/12'
                  }`}
                >
                  {inWatchlist ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  <span>{inWatchlist ? 'Saved in Watchlist' : 'Add to Watchlist'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWatched(movie.id)}
                  className={`h-11 px-5 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    isWatched
                      ? 'bg-[#E2B76E]/20 border-[#E2B76E]/70 text-[#E2B76E]'
                      : 'bg-[#091020] border-white/12 text-[#D5DDEB] hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isWatched ? 'Marked as Watched' : 'Mark as Watched'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleTapPreview}
                  className={`h-11 px-4 rounded-lg border text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    isMotifPlaying
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8]/75 text-[#7DD3FC]'
                      : 'bg-[#091020] border-white/14 text-[#D5DDEB] hover:border-[#38BDF8]/60 hover:text-white'
                  }`}
                  aria-pressed={isMotifPlaying}
                >
                  {isMotifPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Stop Motif</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                      <span>
                        {isMotifLoading ? 'Loading Motif...' : 'Preview Motif'}
                      </span>
                    </>
                  )}
                </button>

                {hasVerifiedTrailer && movie.officialTrailerUrl ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        AudioDirector.stopMoviePreview();
                        setTrailerOpen(true);
                      }}
                      className="h-11 px-5 rounded-lg border border-[#E2B76E]/60 bg-[#E2B76E]/15 hover:bg-[#E2B76E]/25 text-sm font-semibold text-[#FDE68A] inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Play Official Trailer</span>
                    </button>
                    <a
                      href={movie.officialTrailerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-11 px-4 rounded-lg border border-white/14 bg-[#091020] hover:border-[#38BDF8]/60 text-xs sm:text-sm font-medium text-[#D5DDEB] hover:text-white inline-flex items-center gap-2 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                      <span>{movie.trailerChannelName ?? 'Official Studio Channel'}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                    </a>
                  </>
                ) : (
                  <span
                    className="h-11 px-4 rounded-lg border border-white/10 bg-[#070C18]/75 text-xs sm:text-sm text-[#8B98B0] inline-flex items-center gap-2"
                    title="Official studio trailer link has not been verified for this release yet"
                  >
                    <span>Trailer unavailable</span>
                  </span>
                )}
              </div>

              <p className="text-[11px] text-[#8B98B0]">
                Artwork status: {getLicenseStatusLabel(movie.artworkLicenseStatus)}
              </p>
            </div>

            {/* True 2:3 Portrait Theatrical Movie Poster */}
            <div className="lg:col-span-4 flex lg:justify-end">
              <div className="w-48 sm:w-56">
                <MoviePosterFrame movie={movie} size="lg" priority />
              </div>
            </div>
          </div>
        </section>

        <WhereToWatch tmdbMovieId={movie.artworkSourceMovieId} />

        {/* Official Canon Continuity & Story Placement */}
        <section className="rounded-xl bg-[#070C18]/92 border border-white/10 p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="text-[#38BDF8] font-medium">Official Canon Info</span>
                <span className="text-[#6E7C94]" aria-hidden="true">·</span>
                <span
                  className="font-mono-tabular font-medium"
                  style={{ color: specificBranch.accentHex }}
                >
                  {specificBranch.name} ({specificBranch.designation})
                </span>
                <span className="text-[#6E7C94]" aria-hidden="true">·</span>
                <span className={specificBranch.isMcuCanon ? 'text-[#7DD3FC]' : 'text-[#E2B76E]'}>
                  {specificBranch.canonLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A8B3C7]">
                <Info className="w-4 h-4 text-[#E2B76E] shrink-0" aria-hidden="true" />
                <span className="font-mono-tabular text-white">
                  Story Placement: {movie.chronologyEra}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  Release Year: {movie.releaseYear}
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">
                  Verification: {movie.chronologyConfidence}
                </span>
              </div>

              <p className="text-sm text-[#C8D3E6] leading-relaxed">
                {movie.chronologyNote}
              </p>
              {!specificBranch.isMcuCanon && (
                <p className="text-xs text-[#9AA8C0] leading-relaxed">
                  Continuity note: {specificBranch.canonBoundaryNote}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
              <button
                type="button"
                onClick={() => onOpenChronology(specificBranch.isMcuCanon ? 'chronology' : 'multiverse')}
                className="h-10 px-4 rounded-lg bg-white/8 hover:bg-[#38BDF8] hover:text-[#04060B] text-white text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                {specificBranch.isMcuCanon ? 'Inspect in MCU Chronology' : 'View on Multiverse Map'}
              </button>
            </div>
          </div>

          {/* Watch Path Relevance Selector (Essential vs. Optional) */}
          <div className="pt-5 border-t border-white/10 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2 text-xs">
                <Compass className="w-3.5 h-3.5 text-[#E2B76E] shrink-0" aria-hidden="true" />
                <span className="text-[#E2B76E] font-medium">
                  {watchPathStatus.path.recommendationLabel}
                </span>
                <span className="text-[#6E7C94]" aria-hidden="true">·</span>
                <span className="text-[#A8B3C7]">Check relevance for a watch path</span>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B1222] border border-white/10"
                role="tablist"
                aria-label="Select watch path to check film relevance"
              >
                {WATCH_PATHS.map((p) => {
                  const active = p.id === selectedWatchPath;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedWatchPath(p.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                          : 'text-[#A8B3C7] hover:text-white'
                      }`}
                    >
                      {p.shortTitle}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg bg-[#0B1222]/90 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div
                  className="text-xs font-mono-tabular font-semibold"
                  style={{
                    color: watchPathStatus.tierMeta?.accentHex ?? '#9AA8C0',
                  }}
                >
                  {watchPathStatus.statusLabel}
                </div>
                <p className="text-sm text-[#D5DDEB] leading-relaxed">
                  {watchPathStatus.guidanceText}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenChronology(
                    selectedWatchPath === 'doomsday-prep'
                      ? 'doomsday'
                      : selectedWatchPath === 'mcu-complete'
                        ? 'release'
                        : 'guide',
                  )
                }
                className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Full Path →
              </button>
            </div>
          </div>
        </section>

        {/* Previous & Next Relevant Films in This Continuity */}
        <section className="space-y-4" aria-label="Previous and Next Relevant Films">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 className="font-display text-xl text-white tracking-wide">
                Previous & Next in {specificBranch.shortName}
              </h2>
              <p className="text-xs text-[#9AA8C0] mt-0.5">
                {adjacent.contextLabel} · Stays strictly inside this film’s own continuity
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#080E1C]/90 border border-white/10 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setAdjacentOrdering('release')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  adjacentOrdering === 'release'
                    ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                    : 'text-[#A8B3C7] hover:text-white'
                }`}
              >
                Release Order
              </button>
              <button
                type="button"
                onClick={() => setAdjacentOrdering('chronology')}
                className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                  adjacentOrdering === 'chronology'
                    ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                    : 'text-[#A8B3C7] hover:text-white'
                }`}
              >
                Story Chronology
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {adjacent.previous ? (
              <button
                type="button"
                onClick={() => onOpenMovie(adjacent.previous!.id)}
                style={portalVars(
                  adjacent.previous.visualExperience.primaryHex,
                  adjacent.previous.visualExperience.accentHex,
                )}
                className="portal-realm-card group p-4 rounded-xl bg-[#070C18]/92 border border-white/10 flex items-center gap-4 text-left cursor-pointer"
              >
                <div className="w-14 shrink-0">
                  <MoviePosterFrame
                    movie={adjacent.previous}
                    size="xs"
                    showLicenseFooter={false}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-mono-tabular text-[#8B98B0] inline-flex items-center gap-1">
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                    <span>Previous Relevant Film · {adjacent.previous.releaseYear}</span>
                  </div>
                  <div className="font-display text-base font-semibold text-white group-hover:text-[#38BDF8] transition-colors truncate">
                    {adjacent.previous.title}
                  </div>
                  <div className="text-xs text-[#9AA8C0] truncate">
                    {adjacent.previous.chronologyEra}
                  </div>
                </div>
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-[#070C18]/60 border border-white/8 flex items-center text-xs text-[#8B98B0]">
                Opening chapter of {adjacent.contextLabel} — no earlier film in this sequence.
              </div>
            )}

            {adjacent.next ? (
              <button
                type="button"
                onClick={() => onOpenMovie(adjacent.next!.id)}
                style={portalVars(
                  adjacent.next.visualExperience.primaryHex,
                  adjacent.next.visualExperience.accentHex,
                )}
                className="portal-realm-card group p-4 rounded-xl bg-[#070C18]/92 border border-white/10 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-mono-tabular text-[#8B98B0] inline-flex items-center gap-1">
                    <span>Next Relevant Film · {adjacent.next.releaseYear}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </div>
                  <div className="font-display text-base font-semibold text-white group-hover:text-[#38BDF8] transition-colors truncate">
                    {adjacent.next.title}
                  </div>
                  <div className="text-xs text-[#9AA8C0] truncate">
                    {adjacent.next.chronologyEra}
                  </div>
                </div>
                <div className="w-14 shrink-0">
                  <MoviePosterFrame
                    movie={adjacent.next}
                    size="xs"
                    showLicenseFooter={false}
                  />
                </div>
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-[#070C18]/60 border border-white/8 flex items-center text-xs text-[#8B98B0]">
                Latest released chapter in {adjacent.contextLabel}.
              </div>
            )}
          </div>
        </section>

        {/* Main Characters & Connected Films */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
              Featured Characters ({characters.length})
            </h2>
            {characters.length === 0 ? (
              <p className="text-sm text-[#A8B3C7]">
                This standalone film operates outside our primary character dossiers; explore its connected universe for full continuity context.
              </p>
            ) : (
              <div className="space-y-3">
                {characters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenCharacter(c.id)}
                    style={portalVars(c.accentHex, c.secondaryHex)}
                    className="portal-realm-card group w-full p-3.5 rounded-xl bg-[#070C18]/90 border border-white/10 flex items-center gap-4 text-left cursor-pointer"
                  >
                    <ResilientPortrait
                      src={resolveCharacterPortraitSrc(c, 'w185')}
                      alt={c.imageAlt || c.name}
                      accentHex={c.accentHex}
                      fallbackTitle={c.name}
                      imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_18%]"
                      className="w-16 h-20 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-base font-semibold text-white">
                        {c.name}
                      </div>
                      <div className="text-xs text-[#A8B3C7] mt-0.5">{c.role}</div>
                      <div className="text-xs text-[#8B98B0] mt-1 line-clamp-1">
                        {c.alias}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl text-white tracking-wide border-b border-white/10 pb-3">
              Connected Films in the Multiverse ({connectedMovies.length})
            </h2>
            <div className="space-y-3">
              {connectedMovies.map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => onOpenMovie(cm.id)}
                  style={portalVars(
                    cm.visualExperience.primaryHex,
                    cm.visualExperience.accentHex,
                  )}
                  className="portal-realm-card group w-full p-3.5 rounded-xl bg-[#070C18]/90 border border-white/10 text-left cursor-pointer flex items-center gap-4"
                >
                  <div className="w-14 shrink-0">
                    <MoviePosterFrame
                      movie={cm}
                      size="xs"
                      showLicenseFooter={false}
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-mono-tabular text-[#8B98B0]">
                      {cm.releaseYear} · {cm.continuityCategory} · {cm.phaseLabel}
                    </div>
                    <div className="font-display text-base font-semibold text-white">
                      {cm.title}
                    </div>
                    <p className="text-xs text-[#A8B3C7] line-clamp-2">
                      {cm.storySummary}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
        {/* Source Transparency & Verification Provenance */}
        <section
          aria-label="Source Transparency and Verification"
          className="rounded-xl bg-[#070C18]/92 border border-white/10 p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#38BDF8] font-medium">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Source Transparency & Provenance</span>
              </div>
              <h2 className="font-display text-xl text-white tracking-wide mt-1">
                Verified Sources & Editorial Classification
              </h2>
            </div>
            <p className="text-xs text-[#9AA8C0]">
              Distinguishes official studio facts, third-party metadata, curated chronology, concept art & unverified fields
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {sourceReferences.map((ref) => {
              const accent = sourceAccentByCategory[ref.category];
              return (
                <div
                  key={ref.id}
                  className="rounded-lg bg-[#0B1222]/90 border border-white/8 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className="font-semibold" style={{ color: accent }}>
                      {ref.categoryLabel}
                    </span>
                    {ref.url && ref.urlLabel && (
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#7DD3FC] hover:text-white transition-colors"
                      >
                        <span>{ref.urlLabel}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-white">{ref.title}</div>
                  <p className="text-xs text-[#B8C4D8] leading-relaxed">{ref.detail}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <TrailerModal
        movie={trailerOpen ? movie : null}
        onClose={() => setTrailerOpen(false)}
      />
    </main>
  );
}
