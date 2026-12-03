import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  GitBranch,
  History,
  Info,
  ShieldCheck,
  Sparkles,
  Tv,
} from 'lucide-react';
import {
  MCU_FIRST_RELEASE_YEAR,
  MCU_LATEST_RELEASE_YEAR,
  MCU_THEATRICAL_COUNT,
  MOVIE_BY_ID,
} from '../../data';
import {
  CONTINUITY_BRANCH_BY_ID,
  getMovieSpecificContinuityBranch,
  getOptionalDoomsdaySeries,
  PRIMARY_SIX_BRANCH_IDS,
  WATCH_PATH_BY_ID,
  type WatchPathTierId,
} from '../../data/watchGuides';
import { MoviePosterFrame } from '../ui/MoviePosterFrame';
import { MultiverseKnowledgeQuiz } from './MultiverseKnowledgeQuiz';
import { MultiverseConceptsGuide } from './MultiverseConceptsGuide';
import { portalVars } from '../../utils/portalStyle';
import { POST_CREDIT_SCENES } from '../../data/postCreditScenes';
import type { Movie, TimelineMode } from '../../types/multiverse';

interface WatchGuideHubProps {
  variant: 'start-here' | 'doomsday';
  watchedMovieIds: string[];
  onToggleWatched?: (movieId: string) => void;
  onChangeMode: (mode: TimelineMode) => void;
  onOpenMovie: (movieId: string) => void;
  onOpenUniverse: (universeId: string) => void;
}

export function WatchGuideHub({
  variant,
  watchedMovieIds,
  onToggleWatched,
  onChangeMode,
  onOpenMovie,
  onOpenUniverse,
}: WatchGuideHubProps) {
  const [doomsdayTierFilter, setDoomsdayTierFilter] = useState<'all' | WatchPathTierId>('all');
  const [revealedDoomsdayScenes, setRevealedDoomsdayScenes] = useState<string[]>([]);
  const doomsdayCreditScenes = POST_CREDIT_SCENES.filter((scene) =>
    ['thunderbolts-fantastic-four-arrival', 'fantastic-four-doom-franklin'].includes(scene.id),
  );

  const doomsdayPath = WATCH_PATH_BY_ID['doomsday-prep'];
  const starterPath = WATCH_PATH_BY_ID['mcu-starter'];
  const optionalSeries = useMemo(() => getOptionalDoomsdaySeries(), []);

  const doomsdayStats = useMemo(() => {
    const total = doomsdayPath.entries.length;
    const watched = doomsdayPath.entries.filter((e) =>
      watchedMovieIds.includes(e.movieId),
    ).length;
    const essentialEntries = doomsdayPath.entries.filter(
      (e) => e.tier === 'essential-mcu',
    );
    const essentialWatched = essentialEntries.filter((e) =>
      watchedMovieIds.includes(e.movieId),
    ).length;
    return { total, watched, essentialTotal: essentialEntries.length, essentialWatched };
  }, [doomsdayPath.entries, watchedMovieIds]);

  const visibleDoomsdayEntries = useMemo(() => {
    if (doomsdayTierFilter === 'all') return doomsdayPath.entries;
    return doomsdayPath.entries.filter((e) => e.tier === doomsdayTierFilter);
  }, [doomsdayPath.entries, doomsdayTierFilter]);

  if (variant === 'doomsday') {
    const percent = Math.round((doomsdayStats.watched / Math.max(1, doomsdayStats.total)) * 100);
    return (
      <section className="space-y-8" aria-label="Prepare for Avengers: Doomsday Watch Path">
        {/* Header & Editorial Transparency Disclosure */}
        <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-2.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="text-[#E2B76E] font-medium">
                  {doomsdayPath.recommendationLabel}
                </span>
                <span className="text-[#6E7C94]" aria-hidden="true">·</span>
                <span className="text-[#A8B3C7]">
                  Built strictly from officially released films
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wide text-balance-safe">
                {doomsdayPath.title}
              </h2>
              <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
                {doomsdayPath.subtitle}
              </p>
              <p className="text-xs text-[#9AA8C0] leading-relaxed flex items-start gap-2 pt-1">
                <Info className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{doomsdayPath.editorialDisclosure}</span>
              </p>
            </div>

            {/* Personal Progress Box */}
            <div className="w-full lg:w-72 shrink-0 rounded-xl bg-[#0B1222]/95 border border-white/10 p-4 space-y-3">
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-[#A8B3C7]">Your Doomsday Progress</span>
                <span className="font-mono-tabular text-white font-semibold">
                  {doomsdayStats.watched}/{doomsdayStats.total} ({percent}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <div className="text-[11px] font-mono-tabular text-[#8B98B0] flex items-center justify-between">
                <span>Essential MCU: {doomsdayStats.essentialWatched}/{doomsdayStats.essentialTotal}</span>
                <span>Saved locally</span>
              </div>
            </div>
          </div>

          {/* Spoiler-aware direct Doomsday setup: scenes are hidden until the visitor opts in. */}
          <section className="rounded-xl border border-[#E2B76E]/25 bg-[#0B1222]/80 p-4 sm:p-5 space-y-4" aria-label="Doomsday-critical credit scenes">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#E2B76E] font-semibold">Credit-scene intelligence · spoiler-safe</p>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-white">Two scenes worth prioritising</h3>
              <p className="text-xs sm:text-sm text-[#A8B3C7] leading-relaxed">These are the strongest released-film bridges into Doomsday. Read the spoiler-free hooks first; reveal the details only when you are ready.</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {doomsdayCreditScenes.map((scene) => {
                const revealed = revealedDoomsdayScenes.includes(scene.id);
                const linkedMovie = scene.movieId ? MOVIE_BY_ID[scene.movieId] : undefined;
                return (
                  <article key={scene.id} className="rounded-lg border border-white/10 bg-[#070C18]/90 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-[#8B98B0]">
                      <span>{scene.position === 'mid-credits' ? 'MID-CREDITS' : 'POST-CREDITS'}</span>
                      <span className="text-[#7DD3FC]">DIRECT STORY BRIDGE</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">{scene.label}</h4>
                      <p className="text-xs text-[#B8C4D8] mt-1 leading-relaxed">{scene.spoilerFreeHook}</p>
                    </div>
                    {revealed ? (
                      <div className="rounded-md bg-white/[0.035] border border-white/8 p-3 space-y-2">
                        <p className="text-xs text-[#D5DDEB] leading-relaxed"><strong className="text-white">What happens: </strong>{scene.whatHappens}</p>
                        <p className="text-xs text-[#D5DDEB] leading-relaxed"><strong className="text-white">Why it matters: </strong>{scene.storyConnection}</p>
                        <p className="text-[11px] text-[#9AA8C0] leading-relaxed"><strong className="text-[#E2B76E]">What is not confirmed: </strong>{scene.interpretationNote}</p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-[#8B98B0]">Spoiler details are hidden.</p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/8">
                      <button
                        type="button"
                        onClick={() => setRevealedDoomsdayScenes((current) => revealed ? current.filter((id) => id !== scene.id) : [...current, scene.id])}
                        className="text-xs font-semibold text-[#38BDF8] hover:text-white cursor-pointer"
                        aria-expanded={revealed}
                      >
                        {revealed ? 'Hide spoiler' : 'Reveal scene'}
                      </button>
                      {linkedMovie && (
                        <button type="button" onClick={() => onOpenMovie(linkedMovie.id)} className="text-xs text-[#B8C4D8] hover:text-white cursor-pointer">
                          Open {linkedMovie.title} →
                        </button>
                      )}
                    </div>
                    <a href={scene.sourceUrl} target="_blank" rel="noreferrer" className="inline-block text-[10px] text-[#7F8DA5] hover:text-[#B8C4D8] underline underline-offset-2">Source: {scene.sourceLabel}</a>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-[#A855F7]/25 bg-[#100D1C]/85 p-4 sm:p-5 space-y-2" aria-label="Avengers Endgame Encore Doomsday setup">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#C4B5FD] font-semibold">Additional setup · Avengers Endgame: Encore</p>
            <h3 className="font-display text-lg font-semibold text-white">New footage that directly tees up the multiverse crisis</h3>
            <p className="text-xs sm:text-sm text-[#C8D3E6] leading-relaxed">Marvel’s 2026 Encore presentation adds footage beyond the original 2019 Endgame cut: Doctor Doom collects Bruce Banner for reasons not yet explained, while TVA personnel witness multiple universes collapsing through concurrent incursions. This is new Encore material, not footage from the original theatrical release.</p>
            <a href="https://thewaltdisneycompany.com/news/russo-brothers-avengers-endgame-doomsday/" target="_blank" rel="noreferrer" className="inline-block text-xs font-semibold text-[#C4B5FD] hover:text-white underline underline-offset-2">Read the official Disney / Russo Brothers explanation →</a>
          </section>

          {/* 3-Tier Overview & Filter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-white/8">
            {doomsdayPath.tiers.map((tier) => {
              const count = doomsdayPath.entries.filter((e) => e.tier === tier.id).length;
              const active = doomsdayTierFilter === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() =>
                    setDoomsdayTierFilter((prev) => (prev === tier.id ? 'all' : tier.id))
                  }
                  style={portalVars(tier.accentHex, '#38BDF8')}
                  className={`portal-realm-card p-4 rounded-xl border text-left cursor-pointer ${
                    active
                      ? 'bg-[#0D172B] border-[#38BDF8]/70'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                    <span style={{ color: tier.accentHex }} className="font-semibold">
                      {tier.shortLabel}
                    </span>
                    <span className="text-[#8B98B0]">{count} films</span>
                  </div>
                  <p className="text-xs text-[#B8C4D8] mt-1.5 leading-relaxed">
                    {tier.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Clean Segmented Filter Bar */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filter Avengers: Doomsday watch path tiers"
          >
            {[
              { id: 'all' as const, label: `All ${doomsdayPath.entries.length} Films` },
              {
                id: 'essential-mcu' as const,
                label: `Essential MCU (${doomsdayPath.entries.filter((e) => e.tier === 'essential-mcu').length})`,
              },
              {
                id: 'important-multiverse' as const,
                label: `Important Multiverse (${doomsdayPath.entries.filter((e) => e.tier === 'important-multiverse').length})`,
              },
              {
                id: 'optional-legacy' as const,
                label: `Optional Legacy (${doomsdayPath.entries.filter((e) => e.tier === 'optional-legacy').length})`,
              },
            ].map((tab) => {
              const active = doomsdayTierFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDoomsdayTierFilter(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                      : 'bg-white/5 text-[#C1CCDF] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Tiered Film Journey Lists */}
        {doomsdayPath.tiers
          .filter((tier) => doomsdayTierFilter === 'all' || doomsdayTierFilter === tier.id)
          .map((tier) => {
            const items = visibleDoomsdayEntries.filter((e) => e.tier === tier.id);
            if (items.length === 0) return null;
            return (
              <div key={tier.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <h3
                      className="font-display text-xl sm:text-2xl font-semibold tracking-wide"
                      style={{ color: tier.accentHex }}
                    >
                      {tier.label}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#A8B3C7] mt-1 max-w-3xl">
                      {tier.description}
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#8B98B0] shrink-0">
                    {items.length} films
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {items.map((entry) => {
                    const movie: Movie | undefined = MOVIE_BY_ID[entry.movieId];
                    if (!movie) return null;
                    const watched = watchedMovieIds.includes(movie.id);
                    const branch = getMovieSpecificContinuityBranch(movie);

                    return (
                      <article
                        key={entry.movieId}
                        style={portalVars(
                          movie.visualExperience.primaryHex,
                          tier.accentHex,
                        )}
                        className={`portal-realm-card group rounded-xl bg-[#070C18]/94 border p-4 flex gap-4 ${
                          watched
                            ? 'border-[#E2B76E]/45'
                            : 'border-white/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenMovie(movie.id)}
                          className="w-20 sm:w-24 shrink-0 cursor-pointer self-start"
                          aria-label={`Open ${movie.title}`}
                        >
                          <MoviePosterFrame
                            movie={movie}
                            size="xs"
                            showLicenseFooter={false}
                          />
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono-tabular text-[#8B98B0]">
                              <span
                                className="font-semibold"
                                style={{ color: tier.accentHex }}
                              >
                                Step {String(entry.stepNumber).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{movie.releaseYear}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  branch.isMcuCanon ? 'text-[#7DD3FC]' : 'text-[#E2B76E]'
                                }
                              >
                                {branch.isMcuCanon
                                  ? `Official MCU · ${movie.phaseLabel}`
                                  : `Separate: ${branch.shortName}`}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenMovie(movie.id)}
                              className="font-display text-base sm:text-lg font-semibold text-white hover:text-[#38BDF8] transition-colors text-left cursor-pointer"
                            >
                              {movie.title}
                            </button>

                            <p className="text-xs sm:text-sm text-[#C8D3E6] leading-relaxed">
                              <span className="text-[#8B98B0] font-medium">Why watch: </span>
                              {entry.reason}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8">
                            {onToggleWatched ? (
                              <button
                                type="button"
                                onClick={() => onToggleWatched(movie.id)}
                                className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                                  watched
                                    ? 'text-[#E2B76E]'
                                    : 'text-[#A8B3C7] hover:text-white'
                                }`}
                              >
                                {watched ? (
                                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <Circle className="w-4 h-4" aria-hidden="true" />
                                )}
                                <span>{watched ? 'Watched' : 'Mark watched'}</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#8B98B0]">{entry.canonNote}</span>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenMovie(movie.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer transition-colors"
                            >
                              <span>Film Guide</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}

        {/* Optional Disney+ Multiverse Context Note */}
        {optionalSeries.length > 0 && (
          <div className="rounded-xl bg-[#070C18]/92 border border-white/10 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#A855F7] font-medium">
                <Tv className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Optional MCU Disney+ Series Context · Fan-Curated Note</span>
              </div>
              <button
                type="button"
                onClick={() => onChangeMode('chronology')}
                className="text-xs text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer transition-colors"
              >
                Inspect in MCU Chronology →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {optionalSeries.map((s) => (
                <div
                  key={s.id}
                  style={portalVars('#A855F7', '#38BDF8')}
                  className="portal-realm-card rounded-lg bg-white/[0.03] border border-white/8 p-3.5 space-y-1"
                >
                  <div className="text-xs font-semibold text-white">
                    {s.title} ({s.releaseYear}) · {s.seasons}
                  </div>
                  <p className="text-xs text-[#A8B3C7] leading-relaxed">
                    {s.storySummary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // =========================================================================
  // VARIANT: "START HERE" MCU WATCH GUIDE FOR NEW VIEWERS
  // =========================================================================
  return (
    <section className="space-y-10" aria-label="Start Here MCU Watch Guide">
      {/* 1. Beginner Orientation Hero */}
      <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-8 space-y-6">
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2 text-xs">
            <span className="text-[#38BDF8] font-medium">New Viewer Orientation</span>
            <span className="text-[#6E7C94]" aria-hidden="true">·</span>
            <span className="text-[#A8B3C7]">
              Official Canon Facts + Curated Watch Recommendations Clearly Labeled
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-4xl font-semibold text-white tracking-wide text-balance-safe">
            Start Here: How to Watch & Understand Marvel Movies
          </h2>
          <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed">
            Not every Marvel movie happens in the same universe. Start with the main{' '}
            <strong className="text-white">Marvel Cinematic Universe (MCU)</strong>—{MCU_THEATRICAL_COUNT} interconnected Marvel Studios films beginning with{' '}
            <strong className="text-white">Iron Man (2008)</strong>—while keeping older Fox and Sony film series in their own separate continuities until multiverse crossovers bridge them.
          </p>
        </div>

        {/* 3 Golden Rules for First-Time Viewers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div
            style={portalVars('#38BDF8', '#7DD3FC')}
            className="portal-realm-card rounded-xl bg-[#0B1222]/90 border border-white/10 p-4 space-y-1.5"
          >
            <div className="text-xs font-mono-tabular text-[#38BDF8]">01 · Best Starting Point</div>
            <h3 className="font-display text-base font-semibold text-white">
              Begin with MCU Release Order
            </h3>
            <p className="text-xs text-[#B8C4D8] leading-relaxed">
              For your first watch, follow theatrical release order starting with Iron Man (2008). Post-credits scenes and character reveals were designed for this order.
            </p>
          </div>

          <div
            style={portalVars('#E2B76E', '#FB7185')}
            className="portal-realm-card rounded-xl bg-[#0B1222]/90 border border-white/10 p-4 space-y-1.5"
          >
            <div className="text-xs font-mono-tabular text-[#E2B76E]">02 · Separate Continuities</div>
            <h3 className="font-display text-base font-semibold text-white">
              Legacy Films Are Different Worlds
            </h3>
            <p className="text-xs text-[#B8C4D8] leading-relaxed">
              Fox X-Men, Raimi Spider-Man, Amazing Spider-Man, Fox Fantastic Four, and Sony Venom are separate universes—not required before watching MCU Phase 1–3.
            </p>
          </div>

          <div
            style={portalVars('#A855F7', '#38BDF8')}
            className="portal-realm-card rounded-xl bg-[#0B1222]/90 border border-white/10 p-4 space-y-1.5"
          >
            <div className="text-xs font-mono-tabular text-[#A855F7]">03 · Canon vs. Curated Paths</div>
            <h3 className="font-display text-base font-semibold text-white">
              Clear Fact vs. Recommendation Labels
            </h3>
            <p className="text-xs text-[#B8C4D8] leading-relaxed">
              Official canon boundaries and release dates are separated from fan-curated watch paths (like our Avengers: Doomsday preparation list).
            </p>
          </div>
        </div>

        {/* Quick-Launch Action Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
          <button
            type="button"
            onClick={() => onChangeMode('release')}
            style={portalVars('#38BDF8', '#7DD3FC')}
            className="portal-realm-card group p-5 rounded-xl bg-[#0D172B] border border-[#38BDF8]/50 text-left cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-[#38BDF8]">
                <span>Official Release Sequence</span>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                MCU Release Order ({MCU_THEATRICAL_COUNT} Films)
              </h3>
              <p className="text-xs text-[#C1CCDF] leading-relaxed">
                Starts with Iron Man (2008) → The Avengers (2012) → Endgame (2019) → Phase Six. Best for first-time viewers.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#38BDF8] group-hover:text-[#7DD3FC]">
              <span>Open MCU Release Order</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('chronology')}
            style={portalVars('#7DD3FC', '#A855F7')}
            className="portal-realm-card group p-5 rounded-xl bg-[#0B1222]/90 border border-white/12 text-left cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-[#7DD3FC]">
                <span>In-Universe Story Order</span>
                <History className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                MCU Story Chronology
              </h3>
              <p className="text-xs text-[#C1CCDF] leading-relaxed">
                Starts in 1942 with Captain America: The First Avenger, then 1995 with Captain Marvel. Great for rewatches and understanding story dates.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7DD3FC] group-hover:text-white">
              <span>Open Story Chronology</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('doomsday')}
            style={portalVars('#E2B76E', '#C81E3A')}
            className="portal-realm-card group p-5 rounded-xl bg-[#0B1222]/90 border border-[#E2B76E]/45 text-left cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-[#E2B76E]">
                <span>Fan-Curated Watch Path</span>
                <Compass className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                Prepare for Avengers: Doomsday
              </h3>
              <p className="text-xs text-[#C1CCDF] leading-relaxed">
                Three clear tiers—Essential MCU, Important Multiverse, and Optional Legacy films—with short reasons why each film matters.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E2B76E] group-hover:text-[#FDE68A]">
              <span>Open Doomsday Watch Path</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>

      {/* 2. Release Order vs. Story Chronology Clear Comparison */}
      <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-7 space-y-5">
        <div className="border-b border-white/10 pb-3">
          <p className="text-xs text-[#38BDF8] font-medium">
            Official Canon Info · Understanding the Two MCU Orders
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-semibold text-white mt-1">
            MCU Release Order vs. MCU Story Chronology
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl bg-[#0B1222]/90 border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">MCU Release Order (Recommended First Watch)</span>
              <span className="font-mono-tabular text-[#38BDF8]">
                {MCU_FIRST_RELEASE_YEAR} → {MCU_LATEST_RELEASE_YEAR}
              </span>
            </div>
            <p className="text-xs text-[#B8C4D8] leading-relaxed">
              Follows the exact calendar order Marvel Studios released films in theaters. Preserves twists, post-credits teases, and natural character introductions.
            </p>
            <div className="text-xs font-mono-tabular text-[#D5DDEB] space-y-1 pt-1">
              <div>1. Iron Man (2008)</div>
              <div>2. The Incredible Hulk (2008)</div>
              <div>3. Iron Man 2 (2010)</div>
              <div>4. Thor (2011) → 5. Captain America: The First Avenger (2011)</div>
            </div>
          </div>

          <div className="rounded-xl bg-[#0B1222]/90 border border-white/10 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">MCU Story Chronology (Best for Rewatches)</span>
              <span className="font-mono-tabular text-[#E2B76E]">1942 → 2028+</span>
            </div>
            <p className="text-xs text-[#B8C4D8] leading-relaxed">
              Orders official MCU stories by when events happen inside the universe. Note that prequels like Captain Marvel (2019) and Black Widow (2021) include post-credits scenes referencing later films.
            </p>
            <div className="text-xs font-mono-tabular text-[#D5DDEB] space-y-1 pt-1">
              <div>1. Captain America: The First Avenger (Set 1942–1945)</div>
              <div>2. Captain Marvel (Set 1995)</div>
              <div>3. Iron Man (Set 2008)</div>
              <div>4. Iron Man 2 & The Incredible Hulk (Set 2010)</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Interactive Multiverse Knowledge Check */}
      <MultiverseKnowledgeQuiz />

      {/* 4. Visual 10-Film Beginner MCU Starter Journey */}
      <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs text-[#E2B76E] font-medium">
              {starterPath.recommendationLabel} · {starterPath.entries.length} Milestone MCU Films
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-white mt-1">
              Fast-Track Starter Journey for New Viewers
            </h3>
            <p className="text-xs sm:text-sm text-[#A8B3C7] mt-1 max-w-3xl">
              {starterPath.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeMode('doomsday')}
            className="text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] whitespace-nowrap cursor-pointer"
          >
            Want full Doomsday Prep ({doomsdayPath.entries.length} films)? →
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {starterPath.entries.map((entry) => {
            const movie = MOVIE_BY_ID[entry.movieId];
            if (!movie) return null;
            const watched = watchedMovieIds.includes(movie.id);
            return (
              <button
                key={entry.movieId}
                type="button"
                onClick={() => onOpenMovie(movie.id)}
                style={portalVars(
                  movie.visualExperience.primaryHex,
                  movie.visualExperience.accentHex,
                )}
                className="portal-realm-card group rounded-xl bg-[#0B1222]/90 border border-white/10 p-3 text-left cursor-pointer flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className="text-[#38BDF8] font-semibold">
                      #{String(entry.stepNumber).padStart(2, '0')}
                    </span>
                    <span className="text-[#8B98B0]">{movie.releaseYear}</span>
                  </div>
                  <MoviePosterFrame movie={movie} size="xs" showLicenseFooter={false} />
                  <div>
                    <div className="font-display text-sm font-semibold text-white group-hover:text-[#38BDF8] transition-colors line-clamp-2">
                      {movie.title}
                    </div>
                    <p className="text-[11px] text-[#9AA8C0] mt-1 line-clamp-3 leading-relaxed">
                      {entry.reason}
                    </p>
                  </div>
                </div>
                {watched && (
                  <div className="text-[11px] font-mono-tabular text-[#E2B76E] flex items-center gap-1 pt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Watched</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Separate Marvel Continuities at a Glance */}
      <div className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs text-[#38BDF8] font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Official Canon Boundaries · 6 Distinct Film Universes</span>
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-white mt-1">
              Why Legacy Marvel Films Are Separate From the MCU
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onChangeMode('multiverse')}
            className="h-9 px-4 rounded-lg bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#04060B] font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors self-start sm:self-auto"
          >
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Interactive Multiverse Map</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRIMARY_SIX_BRANCH_IDS.map((id) => {
            const branch = CONTINUITY_BRANCH_BY_ID[id];
            return (
              <div
                key={branch.id}
                style={portalVars(branch.accentHex, '#38BDF8')}
                className="portal-realm-card rounded-xl bg-[#0B1222]/90 border border-white/10 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span style={{ color: branch.accentHex }}>{branch.designation}</span>
                    <span className="text-[#8B98B0]">{branch.movieIds.length} films</span>
                  </div>
                  <h4 className="font-display text-base font-semibold text-white">
                    {branch.name}
                  </h4>
                  <p className="text-xs text-[#9AA8C0] font-medium">
                    {branch.canonLabel} · {branch.studioLabel}
                  </p>
                  <p className="text-xs text-[#C8D3E6] leading-relaxed pt-1">
                    {branch.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenUniverse(branch.linkedUniverseId)}
                  className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1 cursor-pointer self-start"
                >
                  <span>Explore {branch.shortName}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. Beginner-Friendly Multiverse Concepts Glossary */}
      <MultiverseConceptsGuide onOpenMovie={onOpenMovie} />
    </section>
  );
}
