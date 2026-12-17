import { useMemo, useState } from 'react';
import { Search, Tv } from 'lucide-react';
import { CHARACTER_BY_ID, SERIES } from '../data';
import type { SeriesItem } from '../types/multiverse';

interface SeriesExplorerViewProps {
  initialQuery?: string;
  onOpenCharacter: (id: string) => void;
}

const CONTINUITIES = [
  'All',
  'Marvel Cinematic Universe',
  'X-Men Film Continuity',
  'X-Men Animated Continuities',
  'Spider-Man Film Continuities',
  'Alternate Realities & Crossovers',
  'Other Marvel Film Continuities',
] as const;

export function SeriesExplorerView({ initialQuery = '', onOpenCharacter }: SeriesExplorerViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [continuity, setContinuity] = useState<(typeof CONTINUITIES)[number]>('Marvel Cinematic Universe');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERIES
      .filter((series) => continuity === 'All' || series.continuityCategory === continuity)
      .filter((series) => !q || [
        series.title,
        series.storySummary,
        series.continuityCategory,
        series.seasons,
        String(series.releaseYear),
      ].join(' ').toLowerCase().includes(q))
      .sort((a, b) => b.releaseYear - a.releaseYear || a.title.localeCompare(b.title));
  }, [query, continuity]);

  const groups = useMemo(() => {
    const map = new Map<string, SeriesItem[]>();
    for (const item of results) {
      const key = item.continuityCategory;
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()];
  }, [results]);

  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1180px] space-y-8">
        <header className="space-y-4">
          <p className="text-xs tracking-[0.22em] uppercase text-[#38BDF8]">MCU first · Other Marvel adaptations separately</p>
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">Series & Specials</h1>
              <p className="mt-3 text-sm text-[#A8B3C7] max-w-2xl">Start with official MCU series and specials. Switch continuity to explore other verified Marvel adaptations without mixing them into MCU canon.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#070C18]/90 px-4 py-3">
              <div className="text-2xl font-semibold font-mono-tabular text-white">{SERIES.length}</div>
              <div className="text-[10px] uppercase tracking-widest text-[#8B98B0]">Series & special records</div>
            </div>
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-[#070C18]/94 border border-white/14 focus-within:border-[#38BDF8]">
            <Search className="w-5 h-5 text-[#38BDF8] shrink-0" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search series, characters, year, or story..." className="flex-1 bg-transparent text-white placeholder-[#7C8AA3] text-base focus:outline-none" aria-label="Search Marvel series" />
            {query && <button type="button" onClick={() => setQuery('')} className="text-xs text-[#A8B3C7] hover:text-white px-2">Clear</button>}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CONTINUITIES.map((item) => (
              <button key={item} type="button" onClick={() => setContinuity(item)} className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${continuity === item ? 'bg-[#38BDF8]/18 border-[#38BDF8]/50 text-white' : 'bg-[#070C18]/88 border-white/10 text-[#A8B3C7] hover:text-white'}`}>
                {item}
              </button>
            ))}
          </div>
        </header>

        <div className="text-xs font-mono-tabular text-[#8B98B0]">{results.length} matching series across {groups.length} continuity groups</div>
        {groups.length === 0 ? (
          <section className="rounded-2xl bg-[#070C18]/90 border border-white/10 p-10 text-center">
            <Tv className="w-8 h-8 text-[#64748B] mx-auto mb-3" />
            <h2 className="text-white font-semibold">No series found</h2>
            <p className="text-sm text-[#A8B3C7] mt-2">Try another title or continuity filter.</p>
          </section>
        ) : groups.map(([group, items]) => (
          <section key={group} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg sm:text-xl text-white">{group}</h2>
              <span className="text-xs font-mono-tabular text-[#8B98B0]">{items.length} titles</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {items.map((item) => (
                <article key={item.id} className="rounded-xl border border-white/10 bg-[#080E1B]/90 p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-[#38BDF8]">{item.releaseYear} · {item.phaseLabel}</div>
                      <h3 className="font-display text-lg text-white mt-1">{item.title}</h3>
                    </div>
                    <Tv className="w-5 h-5 text-[#64748B] shrink-0 mt-1" />
                  </div>
                  <p className="text-xs text-[#A8B3C7] leading-5">{item.storySummary}</p>
                  <div className="flex flex-wrap gap-2 text-[10px] text-[#CBD5E1]">
                    <span className="rounded-md bg-white/5 border border-white/8 px-2 py-1">{item.seasons}</span>
                    <span className="rounded-md bg-white/5 border border-white/8 px-2 py-1">Chronology: {item.chronologyConfidence}</span>
                  </div>
                  {item.chronologyNote && <p className="text-[11px] leading-5 text-[#8290A8]">{item.chronologyNote}</p>}
                  {item.mainCharacterIds.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.mainCharacterIds.map((id) => (
                        <button key={id} type="button" onClick={() => onOpenCharacter(id)} className="rounded-md border border-[#38BDF8]/25 bg-[#38BDF8]/8 px-2.5 py-1.5 text-[11px] text-[#DCEBFF] hover:bg-[#38BDF8]/18 transition-colors">
                          {CHARACTER_BY_ID[id]?.name ?? id.replace(/-/g, ' ')}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
