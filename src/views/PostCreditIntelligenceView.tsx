import { useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, Clapperboard, Filter, Info, Search, ShieldAlert, Sparkles, X } from 'lucide-react';
import { CHARACTERS, MOVIES, SERIES } from '../data';
import { resolveCharacterPortraitSrc, resolveMoviePosterSrc } from '../data/visualAssetRegistry';
import { resolvePostCreditScenes, type CreditSceneKind, type CreditScenePosition } from '../data/postCreditScenes';

interface PostCreditIntelligenceViewProps {
  onOpenMovie: (movieId: string) => void;
  onOpenCharacter: (characterId: string) => void;
}

const KIND_LABELS: Record<CreditSceneKind, string> = {
  'continuity-bridge': 'Continuity bridge',
  'character-introduction': 'Character introduction',
  'future-story-tease': 'Future-story tease',
  'character-epilogue': 'Character epilogue',
  comedy: 'Bonus / comedy',
  'trailer-preview': 'Trailer preview',
};

const KIND_STYLES: Record<CreditSceneKind, string> = {
  'continuity-bridge': 'border-cyan-300/25 bg-cyan-300/10 text-cyan-100',
  'character-introduction': 'border-violet-300/25 bg-violet-300/10 text-violet-100',
  'future-story-tease': 'border-amber-300/25 bg-amber-300/10 text-amber-100',
  'character-epilogue': 'border-emerald-300/25 bg-emerald-300/10 text-emerald-100',
  comedy: 'border-pink-300/25 bg-pink-300/10 text-pink-100',
  'trailer-preview': 'border-slate-300/25 bg-slate-300/10 text-slate-100',
};

type PositionFilter = 'all' | CreditScenePosition;
type SortMode = 'release' | 'impact';

export function PostCreditIntelligenceView({ onOpenMovie, onOpenCharacter }: PostCreditIntelligenceViewProps) {
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState<PositionFilter>('all');
  const [continuity, setContinuity] = useState('Marvel Cinematic Universe');
  const [kind, setKind] = useState<'all' | CreditSceneKind>('all');
  const [sort, setSort] = useState<SortMode>('release');
  const [revealed, setRevealed] = useState<string[]>([]);
  const [showAllContinuities, setShowAllContinuities] = useState(false);

  const scenes = useMemo(() => resolvePostCreditScenes(MOVIES, SERIES, CHARACTERS), []);
  const continuityOptions = useMemo(
    () => [...new Set(scenes.map((scene) => scene.continuityCategory))].sort(),
    [scenes],
  );

  const visibleScenes = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = scenes.filter((scene) => {
      if (!showAllContinuities && continuity !== 'all' && scene.continuityCategory !== continuity) return false;
      if (position !== 'all' && scene.position !== position) return false;
      if (kind !== 'all' && scene.kind !== kind) return false;
      if (!query) return true;
      return [
        scene.title, scene.label, scene.spoilerFreeHook, scene.whatHappens,
        scene.storyConnection, scene.continuityCategory, ...scene.characters.map((character) => character.name),
      ].join(' ').toLowerCase().includes(query);
    });
    return filtered.sort((a, b) => sort === 'release'
      ? a.releaseYear - b.releaseYear || a.sequence - b.sequence
      : a.kind.localeCompare(b.kind) || a.releaseYear - b.releaseYear);
  }, [scenes, search, position, continuity, kind, sort, showAllContinuities]);

  const toggleReveal = (id: string) => {
    setRevealed((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const totalTitles = new Set(scenes.map((scene) => scene.title)).size;
  const continuityLabel = showAllContinuities ? 'All indexed continuities' : continuity;

  return (
    <main className="relative z-10 min-h-screen px-4 pb-24 pt-24 sm:px-8">
      <div className="mx-auto max-w-[1380px] space-y-8">
        <header className="relative overflow-hidden rounded-[28px] border border-cyan-300/15 bg-[radial-gradient(ellipse_at_82%_18%,rgba(14,165,233,.20),transparent_36%),linear-gradient(135deg,#0b1426_0%,#080d18_58%,#111026_100%)] px-5 py-8 sm:px-9 sm:py-11">
          <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full border border-cyan-200/10" />
          <div className="pointer-events-none absolute -right-2 -top-10 h-52 w-52 rounded-full border border-cyan-200/10" />
          <div className="relative max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-100">
              <Sparkles size={13} /> Beyond the final frame
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-wide text-white sm:text-5xl">Post-Credit Scene Intelligence</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
              Decode the extra moments, follow the characters they introduce, and trace the story threads they connect.
              Spoilers stay hidden until you choose to reveal a scene.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                <div className="text-2xl font-semibold text-white tabular-nums">{scenes.length}</div>
                <div className="mt-0.5 text-[9px] uppercase tracking-[.18em] text-slate-400">Indexed scenes</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                <div className="text-2xl font-semibold text-white tabular-nums">{totalTitles}</div>
                <div className="mt-0.5 text-[9px] uppercase tracking-[.18em] text-slate-400">Connected titles</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                <div className="text-2xl font-semibold text-white tabular-nums">{continuityOptions.length}</div>
                <div className="mt-0.5 text-[9px] uppercase tracking-[.18em] text-slate-400">Continuities</div>
              </div>
            </div>
          </div>
        </header>

        <section className="space-y-4" aria-label="Filter post-credit scenes">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <label className="relative min-w-0 flex-1">
              <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={search} onChange={(event) => setSearch(event.target.value)}
                placeholder="Search a title, character, scene or story connection…"
                className="h-12 w-full rounded-xl border border-white/10 bg-[#0a1120] pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50" />
            </label>
            <label className="flex h-12 items-center gap-2 rounded-xl border border-white/10 bg-[#0a1120] px-3 text-xs text-slate-400">
              <Filter size={14} />
              <select value={showAllContinuities ? 'all' : continuity} onChange={(event) => {
                setContinuity(event.target.value);
                setShowAllContinuities(event.target.value === 'all');
              }} className="max-w-[220px] bg-transparent text-xs text-white outline-none">
                <option value="all">All continuities</option>
                {continuityOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label className="flex h-12 items-center gap-2 rounded-xl border border-white/10 bg-[#0a1120] px-3 text-xs text-slate-400">
              <span>Scene position</span>
              <select value={position} onChange={(event) => setPosition(event.target.value as PositionFilter)}
                className="bg-transparent text-xs text-white outline-none">
                <option value="all">All</option>
                <option value="mid-credits">Mid-credits</option>
                <option value="post-credits">After credits</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setKind('all')} className={kind === 'all' ? 'rounded-full border border-cyan-300/40 bg-cyan-300/15 px-3 py-1.5 text-[10px] text-cyan-100' : 'rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-slate-400 hover:text-white'}>All scene types</button>
              {Object.entries(KIND_LABELS).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setKind(id as CreditSceneKind)}
                  className={kind === id ? 'rounded-full border border-cyan-300/40 bg-cyan-300/15 px-3 py-1.5 text-[10px] text-cyan-100' : 'rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-slate-400 hover:text-white'}>
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-[10px] text-slate-500">
              Sort
              <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)} className="rounded-lg border border-white/10 bg-[#0a1120] px-2 py-1.5 text-[10px] text-white outline-none">
                <option value="release">Release order</option>
                <option value="impact">Scene type</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
            <span>{visibleScenes.length} scenes · {continuityLabel}</span>
            <button type="button" onClick={() => { setSearch(''); setPosition('all'); setKind('all'); setSort('release'); setContinuity('Marvel Cinematic Universe'); setShowAllContinuities(false); }}
              className="inline-flex items-center gap-1.5 hover:text-cyan-100"><X size={12} /> Reset filters</button>
          </div>
        </section>

        {visibleScenes.length ? (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Post-credit scene catalogue">
            {visibleScenes.map((scene) => {
              const isRevealed = revealed.includes(scene.id);
              const movie = scene.movieId ? MOVIES.find((item) => item.id === scene.movieId) : undefined;
              const poster = movie ? resolveMoviePosterSrc(movie, 'w342') : null;
              return (
                <article key={scene.id} className="group overflow-hidden rounded-2xl border border-white/10 bg-[#090f1c]/95 transition-colors hover:border-cyan-200/25">
                  <div className="relative flex min-h-[132px] items-end gap-4 overflow-hidden bg-[radial-gradient(ellipse_at_80%_20%,rgba(34,211,238,.16),transparent_45%),linear-gradient(130deg,#111c31,#090f1b)] p-4">
                    {poster ? <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-20 blur-[1px]" /> : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090f1c] via-[#090f1c]/65 to-[#090f1c]/25" />
                    {poster ? <img src={poster} alt={scene.title + ' poster'} loading="lazy" className="relative z-[1] h-28 w-[74px] shrink-0 rounded-lg border border-white/15 object-cover shadow-xl" /> : (
                      <div className="relative z-[1] flex h-28 w-[74px] shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5"><Clapperboard size={25} className="text-slate-500" /></div>
                    )}
                    <div className="relative z-[1] min-w-0 flex-1 pb-1">
                      <div className="text-[9px] uppercase tracking-[.18em] text-cyan-200/80">{scene.releaseYear} · {scene.continuityCategory}</div>
                      <h2 className="mt-1 line-clamp-2 text-base font-semibold leading-5 text-white">{scene.title}</h2>
                      <div className="mt-2 inline-flex rounded-full border border-white/15 bg-black/25 px-2 py-1 text-[9px] text-slate-300">
                        {scene.position === 'mid-credits' ? 'MID-CREDITS' : 'AFTER CREDITS'} · SCENE {scene.sequence}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={'rounded-full border px-2 py-1 text-[9px] ' + KIND_STYLES[scene.kind]}>{KIND_LABELS[scene.kind]}</span>
                      <span className="inline-flex items-center gap-1 text-[9px] text-emerald-200/80"><ShieldAlert size={11} /> Spoilers hidden</span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{scene.label}</h3>
                    <p className="min-h-[42px] text-xs leading-5 text-slate-400">{scene.spoilerFreeHook}</p>
                    {isRevealed ? (
                      <div className="space-y-3 rounded-xl border border-amber-200/15 bg-amber-200/[.035] p-3">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-[.16em] text-amber-100">What happens</div>
                          <p className="mt-1 text-xs leading-5 text-slate-200">{scene.whatHappens}</p>
                        </div>
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-[.16em] text-cyan-100">Story connection</div>
                          <p className="mt-1 text-xs leading-5 text-slate-300">{scene.storyConnection}</p>
                        </div>
                        <p className="border-t border-white/10 pt-2 text-[10px] leading-4 text-slate-500"><Info size={11} className="mr-1 inline" /> {scene.interpretationNote}</p>
                      </div>
                    ) : (
                      <button type="button" onClick={() => toggleReveal(scene.id)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200/25 bg-amber-200/[.07] px-3 py-2.5 text-[11px] font-semibold text-amber-100 transition-colors hover:bg-amber-200/[.13]">
                        <Sparkles size={13} /> Reveal scene & story meaning
                      </button>
                    )}
                    <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
                      {scene.characters.map((character) => (
                        <button key={character.id} type="button" onClick={() => onOpenCharacter(character.id)}
                          title={'Explore ' + character.name}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[.025] py-1 pl-1 pr-2 text-[9px] text-slate-300 hover:border-cyan-200/30 hover:text-white">
                          <img src={resolveCharacterPortraitSrc(character, 'w185')} alt="" loading="lazy" className="h-5 w-5 rounded-full object-cover" />
                          {character.name}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      {movie ? <button type="button" onClick={() => onOpenMovie(movie.id)} className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan-200 hover:text-white">Open title <ArrowUpRight size={12} /></button> : <span className="text-[10px] text-slate-600">Series record</span>}
                      <a href={scene.sourceUrl} target="_blank" rel="noreferrer" className="text-[9px] text-slate-500 underline decoration-white/20 underline-offset-2 hover:text-slate-300">{scene.sourceLabel}</a>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#090f1c] px-6 py-14 text-center">
            <Search size={24} className="mx-auto text-slate-600" />
            <h2 className="mt-3 text-base font-semibold text-white">No scenes match those filters</h2>
            <p className="mt-1 text-xs text-slate-500">Try another title, character or scene type.</p>
          </div>
        )}

        <footer className="rounded-2xl border border-white/8 bg-white/[.025] p-4 text-[10px] leading-5 text-slate-500">
          <p className="font-semibold uppercase tracking-[.16em] text-slate-300">Editorial and canon note</p>
          <p className="mt-1">This is a curated first release, not yet a claim of exhaustive coverage. Scene descriptions are concise editorial summaries. The “story connection” field explains an on-screen link or a clearly labelled interpretation; it does not treat speculation as confirmed canon. Sources are linked per entry for checking.</p>
        </footer>
      </div>
    </main>
  );
}
