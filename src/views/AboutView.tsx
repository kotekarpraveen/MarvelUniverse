import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react';
import { getContentCoverageReport } from '../data';
import type { RouteState } from '../types/multiverse';

interface AboutViewProps {
  onNavigate: (route: RouteState) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  const report = useMemo(() => getContentCoverageReport(), []);

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1120px] space-y-10">
        <header className="rounded-2xl bg-[#070C18]/92 border border-white/12 p-6 sm:p-10 space-y-4">
          <p className="text-xs tracking-[0.22em] uppercase text-[#E2B76E]">
            About MARVELVERSE & Audited Dataset Report
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
            MARVELVERSE
          </h1>
          <p className="text-base text-[#D5DDEB] leading-relaxed max-w-3xl">
            Every Reality Has a Story. MARVELVERSE is an independent, fan-made interactive 3D multiverse discovery platform crafted to explain Marvel theatrical cinema across its separate film continuities—paired with a beginner Watch Guide, an Avengers: Doomsday preparation roadmap, separated MCU release vs. chronology timelines, a Visual Multiverse Branch Map, layered character dossiers, and an original dual-channel cinematic audio engine featuring 6 universe ambient soundscapes and 16 film motif previews.
          </p>
        </header>

        {/* Live Audited Content Coverage Report */}
        <section
          aria-label="Content Coverage Report"
          className="rounded-2xl bg-[#070C18]/94 border border-[#38BDF8]/30 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#38BDF8]">
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                <span>Live Dataset Verification</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl text-white">
                Content Coverage Report
              </h2>
            </div>
            <div className="text-xs font-mono-tabular text-[#A8B3C7]">
              {report.totalMovies} Theatrical Films · {report.totalCharacters} Characters · {report.totalSeries} Optional MCU Series
            </div>
          </div>

          {/* Top Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#0B1222] border border-white/8 p-4">
              <div className="text-xs text-[#8B98B0]">Theatrical Films</div>
              <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
                {report.totalMovies}
              </div>
              <div className="text-[11px] text-[#A8B3C7] mt-0.5">
                {report.liveActionMovies} Live-Action · {report.animatedMovies} Animated
              </div>
            </div>

            <div className="rounded-xl bg-[#0B1222] border border-white/8 p-4">
              <div className="text-xs text-[#8B98B0]">Separate Continuities</div>
              <div className="font-mono-tabular text-2xl font-semibold text-white mt-1">
                {report.totalUniverses}
              </div>
              <div className="text-[11px] text-[#A8B3C7] mt-0.5">
                {report.totalSagas} Sagas · Never mixed into MCU
              </div>
            </div>

            <div className="rounded-xl bg-[#0B1222] border border-white/8 p-4">
              <div className="text-xs text-[#8B98B0]">Disney+ MCU Series</div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#C084FC] mt-1">
                {report.totalSeries}
              </div>
              <div className="text-[11px] text-[#A8B3C7] mt-0.5">
                Opt-in inside MCU Chronology only
              </div>
            </div>

            <div className="rounded-xl bg-[#0B1222] border border-white/8 p-4">
              <div className="text-xs text-[#8B98B0]">Verified Studio Trailers</div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#E2B76E] mt-1">
                {report.verifiedTrailersCount}
              </div>
              <div className="text-[11px] text-[#A8B3C7] mt-0.5">
                {report.unavailableTrailersCount} marked unavailable · 0 search URLs
              </div>
            </div>
          </div>

          {/* Per-Continuity Breakdown Table */}
          <div className="space-y-3">
            <h3 className="font-display text-lg text-white">
              Included Titles by Continuity (Kept Strictly Separate)
            </h3>
            <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-[#0A101E] overflow-hidden">
              {report.continuityBreakdown.map((row) => (
                <div
                  key={row.category}
                  className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {row.category}
                    </div>
                    <div className="text-xs text-[#9AA8C0]">{row.canonStatus}</div>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono-tabular shrink-0">
                    <span className="text-[#A8B3C7]">{row.span}</span>
                    <span className="text-[#38BDF8] font-semibold">
                      {row.count} {row.count === 1 ? 'Film' : 'Films'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* MCU Phases 1-6 Breakdown */}
          <div className="space-y-2.5">
            <h3 className="font-display text-base text-white">
              MCU Theatrical Coverage Across Phases One – Six
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {report.mcuPhaseBreakdown.map((p) => (
                <div
                  key={p.phase}
                  className="rounded-lg bg-[#0B1222] border border-white/8 p-3 text-center"
                >
                  <div className="text-xs text-[#A8B3C7]">{p.phase}</div>
                  <div className="font-mono-tabular text-lg font-semibold text-white mt-0.5">
                    {p.count} {p.count === 1 ? 'film' : 'films'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Uncertain Continuity & Unverified Metadata Transparency */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-[#0B1222] border border-white/10 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E2B76E]">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Disputed & Approximate Chronology Notes</span>
              </div>
              <p className="text-xs text-[#B8C4D8] leading-relaxed">
                {report.approximateChronologyCount} titles carry{' '}
                <strong className="text-white">approximate</strong> chronological placement and{' '}
                {report.disputedChronologyMovies.length} titles are flagged{' '}
                <strong className="text-white">disputed</strong> due to multi-branch timeline rewrites or unconfirmed cross-studio canon links:
              </p>
              <ul className="space-y-1 text-xs text-[#9AA8C0]">
                {report.disputedChronologyMovies.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'movie-detail', id: m.id })}
                      className="text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      {m.title} ({m.releaseYear})
                    </button>{' '}
                    — {m.chronologyEra}
                  </li>
                ))}
              </ul>
              {report.unverifiedRuntimeMovies.length > 0 && (
                <p className="text-xs text-[#9AA8C0] pt-2 border-t border-white/8">
                  <strong className="text-white">Missing / Unverified Runtime:</strong>{' '}
                  {report.unverifiedRuntimeMovies
                    .map((m) => `${m.title} (${m.releaseYear})`)
                    .join(', ')}{' '}
                  — intentionally preserved as unverified rather than fabricated.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#0B1222] border border-white/10 p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#38BDF8]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Future Theatrical & Archival Additions</span>
              </div>
              <ul className="space-y-2 text-xs text-[#B8C4D8]">
                {report.futurePlannedAdditions.map((item) => (
                  <li key={item.title}>
                    <div className="text-white font-medium">
                      {item.title}{' '}
                      <span className="font-mono-tabular text-[#8B98B0]">
                        ({item.expectedWindow} · {item.continuity})
                      </span>
                    </div>
                    <div className="text-[#9AA8C0]">{item.note}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5-Tier Source Transparency Classification */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <h3 className="font-display text-base text-white">
              Source Transparency & Verification Taxonomy
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div className="rounded-lg bg-[#0B1222] border border-white/8 p-3.5 space-y-1">
                <div className="font-mono-tabular font-semibold text-[#38BDF8]">
                  Official Studio Info
                </div>
                <p className="text-[#9AA8C0] leading-relaxed">
                  Theatrical release dates, directors, studio continuities, verified runtimes, and official studio YouTube trailers.
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1222] border border-white/8 p-3.5 space-y-1">
                <div className="font-mono-tabular font-semibold text-[#34D399]">
                  Verified 3rd-Party
                </div>
                <p className="text-[#9AA8C0] leading-relaxed">
                  Cross-checked TMDB movie & person IDs, theatrical posters, backdrops, and credited actor portraits with direct source links.
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1222] border border-white/8 p-3.5 space-y-1">
                <div className="font-mono-tabular font-semibold text-[#C084FC]">
                  Fan-Curated Chronology
                </div>
                <p className="text-[#9AA8C0] leading-relaxed">
                  Approximate in-universe year estimates and curated watch paths (such as the Avengers: Doomsday Prep Path).
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1222] border border-white/8 p-3.5 space-y-1">
                <div className="font-mono-tabular font-semibold text-[#E2B76E]">
                  Concept Artwork
                </div>
                <p className="text-[#9AA8C0] leading-relaxed">
                  Original MARVELVERSE 16:9 environmental backdrops when a verified widescreen TMDB backdrop is unavailable.
                </p>
              </div>
              <div className="rounded-lg bg-[#0B1222] border border-white/8 p-3.5 space-y-1">
                <div className="font-mono-tabular font-semibold text-[#FB7185]">
                  Unverified Info
                </div>
                <p className="text-[#9AA8C0] leading-relaxed">
                  Missing official trailer URLs, disputed timeline branches, and unreleased films kept explicitly labeled and never invented.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Independent Disclaimer & IP Stewardship */}
        <section className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
            <h2 className="font-display text-xl text-white">
              Independent Fan Project & Intellectual Property Notice
            </h2>
          </div>
          <div className="space-y-3 text-sm text-[#C1CCDF] leading-relaxed">
            <p>
              MARVELVERSE is an independent fan-created discovery platform. It is <strong className="text-white">not</strong> affiliated with, endorsed by, sponsored by, or connected to Marvel Entertainment, Marvel Studios, Sony Pictures, 20th Century Studios, or The Walt Disney Company.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-white/10 bg-[#0B1222] p-4">
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noreferrer"
                aria-label="The Movie Database (TMDB)"
                className="inline-flex w-fit items-center rounded-md bg-white px-3 py-2"
              >
                <img
                  src="https://www.themoviedb.org/assets/v4/logos/v2/blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg"
                  alt="The Movie Database (TMDB)"
                  className="h-7 w-auto max-w-[150px]"
                />
              </a>
              <p className="text-xs text-[#B8C4D8] leading-relaxed">
                This product uses the TMDB API but is not endorsed or certified by TMDB. Movie and actor metadata and images are attributed to TMDB. The TMDB logo is displayed under its official attribution guidelines. TMDB's free developer API is for non-commercial use; if MARVELVERSE's primary purpose becomes revenue generation, a separate written commercial agreement is required before monetizing TMDB-powered content. TMDB does not claim ownership of underlying images or data, and API attribution is not a separate copyright licence for each asset.
                Streaming availability data is provided by JustWatch.
                <a href="https://www.themoviedb.org/about/logos-attribution" target="_blank" rel="noreferrer" className="ml-1 text-[#38BDF8] hover:underline">TMDB logo & attribution guidelines</a>.
              </p>
            </div>
            <p>
              Character dossiers display {report.verifiedCharacterPortraitsCount} verified TMDB actor portraits (transparently labeled as actor likenesses rather than official studio character key art{report.conceptCharacterPortraitsCount > 0 ? `, with ${report.conceptCharacterPortraitsCount} original concept fallback portraits` : ''}), theatrical film cards display {report.authorizedMoviePostersCount} verified TMDB movie posters{report.conceptMoviePostersCount > 0 ? ` and ${report.conceptMoviePostersCount} editorial concept posters` : ''}, and the 9 widescreen 16:9 environmental backdrops are original MARVELVERSE concept artworks. All 6 continuous universe soundscapes and 16 movie motif audio previews are original MARVELVERSE compositions stored in <code className="text-[#7DD3FC]">/audio/</code> with zero copyrighted studio film scores; the audio catalog includes optional <code className="text-[#7DD3FC]">licensedPreviewUrl</code> configuration fields for future licensed soundtrack integration.
            </p>
            <p>
              Official trailers ({report.verifiedTrailersCount} verified studio YouTube watch URLs from Marvel Entertainment, Sony Pictures Entertainment, and 20th Century Studios) open via privacy-enhanced official YouTube embeds (`youtube-nocookie.com`). All {report.unavailableTrailersCount} unverified films cleanly report &ldquo;Trailer unavailable&rdquo; with zero YouTube search-result fallbacks and no fabricated streaming availability.
            </p>
          </div>
        </section>

        {/* Footer Return CTA */}
        <section className="rounded-xl border border-white/10 bg-[#060A14]/75 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-[#9AA8C0]">
            New to Marvel? Start with our Watch Guide or inspect all {report.totalMovies} theatrical films separated cleanly by continuity.
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'timelines', timelineMode: 'guide' })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-white whitespace-nowrap cursor-pointer"
            >
              <span>Start Here Watch Guide</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'timelines', timelineMode: 'doomsday' })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2B76E] hover:text-white whitespace-nowrap cursor-pointer"
            >
              <span>Avengers: Doomsday Path</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
