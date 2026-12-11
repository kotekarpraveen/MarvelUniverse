import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  CHARACTER_BY_ID,
  MOVIE_BY_ID,
  SEARCH_SUGGESTIONS,
  searchMultiverse,
  type SearchCategory,
  type SearchResultItem,
} from '../data';
import { resolveCharacterPortraitSrc } from '../data/visualAssetRegistry';
import { MoviePosterFrame } from '../components/ui/MoviePosterFrame';
import { ResilientPortrait } from '../components/ui/ResilientPortrait';
import { portalVars } from '../utils/portalStyle';
import type { RouteState } from '../types/multiverse';

interface SearchResultsViewProps {
  initialQuery?: string;
  onNavigate: (route: RouteState) => void;
}

const CATEGORIES: { id: SearchCategory; label: string }[] = [
  { id: 'all', label: 'All Results' },
  { id: 'stones', label: 'Infinity Stones' },
  { id: 'characters', label: 'Characters' },
  { id: 'movies', label: 'Movies' },
  { id: 'series', label: 'Series' },
  { id: 'universes', label: 'Universes' },
  { id: 'sagas', label: 'Sagas' },
  { id: 'events', label: 'Timeline Events' },
];

export function SearchResultsView({
  initialQuery = '',
  onNavigate,
}: SearchResultsViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<SearchCategory>('all');

  const results = useMemo(
    () => searchMultiverse(query, category),
    [query, category],
  );

  const openItem = (item: SearchResultItem) => {
    if (item.routeName === 'series') {
      onNavigate({ name: 'series', query: item.title });
    } else if (item.routeName === 'timelines') {
      onNavigate({ name: 'timelines', timelineMode: item.timelineMode });
    } else if (item.routeName === 'infinity-stones') {
      onNavigate({
        name: 'infinity-stones',
        stoneId: item.stoneId,
        infinityChapter: item.infinityChapter,
      });
    } else {
      onNavigate({ name: item.routeName, id: item.targetId });
    }
  };

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1040px] space-y-8">
        <header className="space-y-4">
          <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">
            Local JSON Multiverse Index
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
            Search the Multiverse
          </h1>

          <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-[#070C18]/94 border border-white/14 focus-within:border-[#38BDF8]">
            <Search className="w-5 h-5 text-[#38BDF8] shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search characters, films, series, directors, universes, sagas, or timeline events..."
              className="flex-1 bg-transparent text-white placeholder-[#7C8AA3] text-base focus:outline-none"
              aria-label="Search multiverse catalog"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-xs text-[#A8B3C7] hover:text-white px-2 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  category === cat.id
                    ? 'bg-[#38BDF8] text-[#04060B] font-semibold'
                    : 'bg-[#070C18]/88 border border-white/10 text-[#A8B3C7] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </header>

        {!query.trim() ? (
          <section className="rounded-2xl bg-[#070C18]/90 border border-white/10 p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-lg text-white">Suggested Queries</h2>
            <div className="flex flex-wrap gap-2">
              {SEARCH_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-[#38BDF8]/18 border border-white/10 text-xs text-[#E2E8F5] cursor-pointer transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </section>
        ) : results.length === 0 ? (
          <section className="rounded-2xl bg-[#070C18]/90 border border-white/10 p-10 text-center space-y-3">
            <h2 className="font-display text-xl text-white">
              No results found for “{query}”
            </h2>
            <p className="text-sm text-[#A8B3C7] max-w-md mx-auto">
              Try searching for a verified film title, continuity designation (Earth-10005), director, or one of the suggested queries above.
            </p>
          </section>
        ) : (
          <section className="space-y-3">
            <p className="text-xs font-mono-tabular text-[#8B98B0]">
              {results.length} matching records across local multiverse datasets
            </p>
            <div className="divide-y divide-white/8 rounded-2xl bg-[#070C18]/92 border border-white/10 overflow-hidden">
              {results.map((item) => {
                const movieHit =
                  item.category === 'movies' && item.targetId
                    ? MOVIE_BY_ID[item.targetId]
                    : undefined;
                const charHit =
                  item.category === 'characters' && item.targetId
                    ? CHARACTER_BY_ID[item.targetId]
                    : undefined;
                const primaryHex =
                  item.accentHex ??
                  movieHit?.visualExperience.primaryHex ??
                  charHit?.accentHex ??
                  '#38BDF8';
                const secondaryHex =
                  movieHit?.visualExperience.accentHex ??
                  charHit?.secondaryHex ??
                  item.accentHex ??
                  '#E2B76E';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openItem(item)}
                    style={portalVars(primaryHex, secondaryHex)}
                    className="portal-realm-row group w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {movieHit && (
                        <div className="w-11 shrink-0">
                          <MoviePosterFrame
                            movie={movieHit}
                            size="xs"
                            showLicenseFooter={false}
                          />
                        </div>
                      )}
                      {charHit && (
                        <ResilientPortrait
                          src={resolveCharacterPortraitSrc(charHit, 'w185')}
                          alt={charHit.imageAlt || charHit.name}
                          accentHex={charHit.accentHex}
                          fallbackTitle={charHit.name}
                          imgClassName="portal-portrait-img w-full h-full object-cover object-[50%_18%]"
                          className="w-11 h-14 rounded-lg shrink-0"
                        />
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#38BDF8]">
                          {item.category}
                        </div>
                        <h2 className="font-display text-lg font-semibold text-white truncate">
                          {item.title}
                        </h2>
                        <p className="text-xs text-[#A8B3C7] truncate">
                          {item.subtitle} · {item.meta}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8B98B0] shrink-0" />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
