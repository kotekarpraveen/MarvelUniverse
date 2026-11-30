import { BookOpen, ArrowUpRight } from 'lucide-react';
import { MOVIE_BY_ID } from '../../data';
import { MULTIVERSE_CONCEPTS } from '../../data/watchGuides';
import { portalVars } from '../../utils/portalStyle';

const CONCEPT_PORTAL_ACCENTS: [string, string][] = [
  ['#38BDF8', '#7DD3FC'],
  ['#A855F7', '#38BDF8'],
  ['#E2B76E', '#F97316'],
  ['#818CF8', '#38BDF8'],
  ['#C81E3A', '#E2B76E'],
  ['#FB7185', '#A855F7'],
];

interface MultiverseConceptsGuideProps {
  onOpenMovie: (movieId: string) => void;
}

export function MultiverseConceptsGuide({
  onOpenMovie,
}: MultiverseConceptsGuideProps) {
  return (
    <section
      className="rounded-2xl bg-[#070C18]/94 border border-white/12 p-5 sm:p-8 space-y-6"
      aria-label="Beginner-Friendly Multiverse Concepts Guide"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#38BDF8] font-medium">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Plain-Language Multiverse Glossary</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#A8B3C7]">Verified On-Screen Terminology</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-wide">
            6 Multiverse Concepts Explained Simply
          </h2>
        </div>
        <p className="text-xs text-[#9AA8C0] max-w-md">
          New to multiverse terminology? Each definition below reflects verified Marvel Studios on-screen explanations and film continuity boundaries.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {MULTIVERSE_CONCEPTS.map((concept, idx) => {
          const [p1, p2] = CONCEPT_PORTAL_ACCENTS[idx % CONCEPT_PORTAL_ACCENTS.length];
          return (
          <article
            key={concept.id}
            style={portalVars(p1, p2)}
            className="portal-realm-card rounded-xl bg-[#0B1222]/90 border border-white/10 p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#8B98B0]">
                <span>0{idx + 1}.</span>
                <span className="text-[#E2B76E]">{concept.canonLabel}</span>
              </div>

              <h3 className="font-display text-lg font-semibold text-white">
                {concept.term}
              </h3>

              <p className="text-xs font-medium text-[#7DD3FC]">
                {concept.shortDefinition}
              </p>

              <p className="text-sm text-[#C8D3E6] leading-relaxed">
                {concept.plainExplanation}
              </p>
            </div>

            <div className="pt-3 border-t border-white/8 space-y-2">
              <p className="text-[11px] text-[#8B98B0]">{concept.onScreenOrigin}</p>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5">
                {concept.exampleMovieIds.map((mid) => {
                  const movie = MOVIE_BY_ID[mid];
                  if (!movie) return null;
                  return (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => onOpenMovie(movie.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer transition-colors"
                    >
                      <span>{movie.title}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          </article>
          );
        })}
      </div>
    </section>
  );
}
