import { useEffect, useMemo, useState } from 'react';
import { fetchPublishedComicSeries, type PublishedComicSeries } from '../lib/comicsRepository';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, ChevronLeft, ChevronRight, Layers3, Sparkles, WandSparkles } from 'lucide-react';
import { ComicStudioView } from './ComicStudioView';

type ReaderMode = 'page' | 'scroll';
type StoryPage = { kicker: string; title: string; copy: string; art: string };

const STORY_PAGES: StoryPage[] = [
  { kicker: 'ISSUE 001 · PAGE 01', title: 'A sky without stars', copy: 'At the edge of the known cosmos, the observatories of Asterion went dark. Not one star had vanished. Something had covered the light between them.', art: 'from-indigo-950 via-slate-950 to-black' },
  { kicker: 'ISSUE 001 · PAGE 02', title: 'The impossible signal', copy: 'Mira Venn heard the signal before the instruments found it: three notes, repeated across a thousand years. The final note was her own name.', art: 'from-cyan-950 via-blue-950 to-black' },
  { kicker: 'ISSUE 001 · PAGE 03', title: 'A door in the dark', copy: 'The observatory split open like glass beneath invisible pressure. Beyond it waited a horizon that had never belonged to any universe.', art: 'from-violet-950 via-fuchsia-950 to-black' },
  { kicker: 'ISSUE 001 · PAGE 04', title: 'The first fracture', copy: 'Mira stepped forward. Across the void, countless worlds flickered into view—and one by one, their skies began to go dark.', art: 'from-rose-950 via-purple-950 to-black' },
];

const SERIES = [
  { id: 'fracture', title: 'Beyond the Multiverse', subtitle: 'THE FRACTURE SAGA', issue: 'Issue 001', status: 'READ THE FIRST ISSUE', description: 'An original MARVELVERSE science-fantasy mystery about a signal that should not exist.', accent: 'cyan', art: 'from-cyan-950 via-indigo-950 to-black', symbol: '✦' },
  { id: 'last-light', title: 'The Last Lightkeepers', subtitle: 'ORIGINAL SERIES · IN DEVELOPMENT', issue: 'Coming next', status: 'IN DEVELOPMENT', description: 'When the final lighthouse between realities goes dark, its keeper must choose which world gets to see dawn.', accent: 'amber', art: 'from-amber-950 via-orange-950 to-black', symbol: '☼' },
  { id: 'echoes', title: 'Echoes of Asterion', subtitle: 'WORLD FILES · IN DEVELOPMENT', issue: 'Coming soon', status: 'IN DEVELOPMENT', description: 'Fragments, field notes and character dossiers from the worlds touched by the Fracture.', accent: 'violet', art: 'from-violet-950 via-fuchsia-950 to-black', symbol: '◈' },
];

export function ComicsExplorerView() {
  const [activeSeries, setActiveSeries] = useState<string | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [readerMode, setReaderMode] = useState<ReaderMode>('page');
  const [pageIndex, setPageIndex] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [catalogueState, setCatalogueState] = useState<'loading' | 'ready' | 'unconfigured' | 'error'>('loading');
  const [publishedSeries, setPublishedSeries] = useState<PublishedComicSeries[]>([]);
  const selected = useMemo(() => SERIES.find((item) => item.id === activeSeries), [activeSeries]);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublishedComicSeries(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setPublishedSeries(result.series);
        setCatalogueState(result.configured ? 'ready' : 'unconfigured');
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogueState('error');
      });
    return () => controller.abort();
  }, []);

  if (studioOpen) return <ComicStudioView onBack={() => setStudioOpen(false)} />;

  if (activeSeries === 'fracture') {
    const page = STORY_PAGES[pageIndex];
    return (
      <main className="relative z-10 min-h-screen bg-[#04060B] px-4 pb-24 pt-28 text-white sm:px-8">
        <div className="mx-auto max-w-5xl">
          <button onClick={() => { setActiveSeries(null); setPageIndex(0); }} className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-[.2em] text-slate-400 transition hover:text-white"><ArrowLeft size={15}/> Back to Comics</button>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div><p className="text-[10px] tracking-[.35em] text-cyan-300">MARVELVERSE ORIGINALS · THE FRACTURE SAGA</p><h1 className="mt-2 font-display text-3xl sm:text-5xl">Beyond the Multiverse</h1><p className="mt-2 text-sm text-slate-400">Issue 001 · The Fracture</p></div>
            <button onClick={() => setBookmarked((v) => !v)} aria-pressed={bookmarked} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs ${bookmarked ? 'border-cyan-300/60 bg-cyan-300/10 text-cyan-200' : 'border-white/15 text-slate-300'}`}><Bookmark size={14} fill={bookmarked ? 'currentColor' : 'none'}/>{bookmarked ? 'Saved' : 'Bookmark issue'}</button>
          </div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-white/10 py-3">
            <div className="flex gap-2"><button onClick={() => setReaderMode('page')} className={`rounded-md px-3 py-2 text-xs ${readerMode === 'page' ? 'bg-cyan-300 text-slate-950' : 'bg-white/5 text-slate-300'}`}>Page by page</button><button onClick={() => setReaderMode('scroll')} className={`rounded-md px-3 py-2 text-xs ${readerMode === 'scroll' ? 'bg-cyan-300 text-slate-950' : 'bg-white/5 text-slate-300'}`}>Vertical scroll</button></div>
            <span className="font-mono text-xs text-slate-500">{String(pageIndex + 1).padStart(2, '0')} / {STORY_PAGES.length}</span>
          </div>
          {readerMode === 'page' ? (
            <section aria-live="polite" className="overflow-hidden rounded-2xl border border-white/10 bg-[#080D18] shadow-2xl">
              <div className={`relative flex min-h-[420px] flex-col justify-end overflow-hidden bg-gradient-to-br p-8 sm:min-h-[560px] sm:p-14 ${page.art}`}>
                <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 50% 35%, rgba(125,211,252,.4), transparent 35%), repeating-linear-gradient(125deg, transparent 0 48px, rgba(255,255,255,.035) 49px 50px)' }}/>
                <div className="relative max-w-2xl"><p className="text-[10px] tracking-[.35em] text-cyan-200">{page.kicker}</p><h2 className="mt-4 font-display text-4xl leading-tight sm:text-6xl">{page.title}</h2><p className="mt-6 max-w-xl text-base leading-8 text-slate-200 sm:text-lg">{page.copy}</p></div>
                <span className="absolute right-6 top-6 font-display text-5xl text-white/10">{String(pageIndex + 1).padStart(2, '0')}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 p-4"><button disabled={pageIndex === 0} onClick={() => setPageIndex((n) => Math.max(0, n - 1))} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-xs disabled:opacity-30"><ChevronLeft size={15}/> Previous</button><button onClick={() => setPageIndex((n) => (n + 1) % STORY_PAGES.length)} className="inline-flex items-center gap-2 rounded-lg bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950">{pageIndex === STORY_PAGES.length - 1 ? 'Read again' : 'Next page'}<ChevronRight size={15}/></button></div>
            </section>
          ) : (
            <div className="space-y-5">{STORY_PAGES.map((item, index) => <article key={item.kicker} className="overflow-hidden rounded-2xl border border-white/10 bg-[#080D18]"><div className={`flex min-h-[280px] flex-col justify-end bg-gradient-to-br p-7 sm:min-h-[360px] sm:p-10 ${item.art}`}><p className="text-[10px] tracking-[.3em] text-cyan-200">{item.kicker}</p><h2 className="mt-3 font-display text-3xl sm:text-4xl">{item.title}</h2><p className="mt-4 max-w-2xl leading-7 text-slate-200">{item.copy}</p></div></article>)}</div>
          )}
          <p className="mt-8 text-center text-[10px] tracking-[.22em] text-slate-600">AN ORIGINAL MARVELVERSE STORY · ALL CHARACTERS AND WORLDS IN THIS STORY ARE FICTIONAL ORIGINAL CREATIONS</p>
        </div>
      </main>
    );
  }

  return (
    <main className="relative z-10 min-h-screen overflow-hidden bg-[#04060B] px-4 pb-24 pt-28 text-white sm:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(8,145,178,.22),transparent_65%)]"/>
      <div className="relative mx-auto max-w-7xl">
        <div className="mb-12 grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <div><div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/5 px-3 py-1.5 text-[10px] tracking-[.25em] text-cyan-200"><Sparkles size={12}/> A NEW STORYTELLING FRONTIER</div><p className="text-xs tracking-[.35em] text-slate-500">MARVELVERSE PRESENTS</p><h1 className="mt-4 font-display text-5xl leading-[1.05] sm:text-7xl">COMICS<span className="text-cyan-300">.</span></h1><p className="mt-6 max-w-xl text-base leading-8 text-slate-300">Enter original worlds, follow stories across realities, and experience every issue panel by panel—or in one seamless vertical journey.</p><div className="mt-8 flex flex-wrap gap-3"><button onClick={() => setStudioOpen(true)} className="inline-flex items-center gap-2 rounded-lg border border-violet-300/40 bg-violet-300/10 px-5 py-3 text-sm font-semibold text-violet-100 transition hover:bg-violet-300/20"><WandSparkles size={16}/> Open AI Comic Studio</button><button onClick={() => setActiveSeries('fracture')} className="inline-flex items-center gap-2 rounded-lg bg-cyan-300 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-200"><BookOpen size={16}/> Read Issue #001</button><a href="#comic-series" className="rounded-lg border border-white/15 px-5 py-3 text-sm text-white transition hover:bg-white/5">Explore series</a></div><div className="mt-9 flex gap-8 text-xs text-slate-500"><span><strong className="block text-xl text-white">02</strong> Story worlds</span><span><strong className="block text-xl text-white">01</strong> Readable issue</span><span><strong className="block text-xl text-white">02</strong> Reading modes</span></div></div>
          <div className="relative mx-auto w-full max-w-md"><div className="absolute -inset-8 rounded-full bg-cyan-400/10 blur-3xl"/><div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-cyan-200/20 bg-gradient-to-br from-cyan-950 via-indigo-950 to-black p-7 shadow-[0_30px_100px_rgba(8,145,178,.18)]"><div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'radial-gradient(circle at 50% 42%, rgba(125,211,252,.6), transparent 18%), radial-gradient(circle at 50% 42%, transparent 0 23%, rgba(125,211,252,.12) 24%, transparent 25%), repeating-radial-gradient(circle at 50% 42%, transparent 0 32px, rgba(255,255,255,.06) 33px 34px)' }}/><div className="relative flex h-full flex-col justify-between"><div className="flex justify-between text-[9px] tracking-[.3em] text-cyan-100"><span>MV · ORIGINALS</span><span>001</span></div><div className="text-center"><div className="font-display text-7xl text-cyan-100/80">✦</div><p className="mt-5 text-[10px] tracking-[.4em] text-cyan-200">THE FRACTURE SAGA</p><h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">BEYOND<br/>THE MULTIVERSE</h2><p className="mt-5 text-[10px] tracking-[.25em] text-slate-300">ISSUE 001 · THE FRACTURE</p></div><div className="flex items-center justify-between border-t border-white/20 pt-4 text-[9px] tracking-[.2em] text-slate-300"><span>AN ORIGINAL STORY</span><span>MARVELVERSE</span></div></div></div></div>
        </div>
        <section id="comic-series" className="scroll-mt-28"><div className="mb-6 flex items-end justify-between"><div><p className="text-[10px] tracking-[.3em] text-cyan-300">DISCOVER YOUR NEXT WORLD</p><h2 className="mt-2 font-display text-3xl sm:text-4xl">Featured series</h2></div><span className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><Layers3 size={14}/> ORIGINAL UNIVERSE</span></div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{SERIES.map((series) => <article key={series.id} className="group overflow-hidden rounded-xl border border-white/10 bg-[#090F1C] transition hover:-translate-y-1 hover:border-cyan-200/30"><div className={`relative flex aspect-[5/4] flex-col justify-between overflow-hidden bg-gradient-to-br p-6 ${series.art}`}><div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,.28), transparent 28%), repeating-linear-gradient(135deg, transparent 0 35px, rgba(255,255,255,.04) 36px 37px)' }}/><div className="relative flex justify-between text-[9px] tracking-[.25em] text-white/70"><span>{series.subtitle}</span><span>{series.issue}</span></div><div className="relative text-center"><span className="font-display text-6xl text-white/80">{series.symbol}</span><h3 className="mt-3 font-display text-3xl">{series.title}</h3></div><span className="relative text-[9px] tracking-[.2em] text-white/60">{series.status}</span></div><div className="p-5"><p className="min-h-[72px] text-sm leading-6 text-slate-400">{series.description}</p><button disabled={series.id !== 'fracture'} onClick={() => setActiveSeries(series.id)} className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-cyan-200 transition hover:text-white disabled:cursor-not-allowed disabled:text-slate-600">{series.id === 'fracture' ? 'Open series' : 'Coming soon'}<ArrowRight size={14}/></button></div></article>)}</div>
        </section>
        {catalogueState === 'ready' && publishedSeries.length > 0 && (
          <section className="mt-14" aria-labelledby="live-comics-heading">
            <div className="mb-6">
              <p className="text-[10px] tracking-[.3em] text-cyan-300">LIVE FROM SUPABASE</p>
              <h2 id="live-comics-heading" className="mt-2 font-display text-3xl sm:text-4xl">Published stories</h2>
            </div>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {publishedSeries.map((series) => (
                <article key={series.id} className="rounded-xl border border-white/10 bg-[#090F1C] p-5">
                  <p className="text-[9px] tracking-[.2em] text-cyan-200">
                    {series.content_category === 'fan_fiction' ? 'FAN FICTION · NON-COMMERCIAL' : 'ORIGINAL SERIES'}
                  </p>
                  <h3 className="mt-3 font-display text-2xl">{series.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{series.synopsis}</p>
                  <p className="mt-5 text-[9px] tracking-[.2em] text-emerald-300">PUBLISHED</p>
                </article>
              ))}
            </div>
          </section>
        )}
        {catalogueState === 'ready' && publishedSeries.length === 0 && (
          <p className="mt-8 text-center text-xs text-slate-500">Supabase catalogue connected. No published comic series yet.</p>
        )}
        {catalogueState === 'error' && (
          <p role="status" className="mt-8 text-center text-xs text-amber-200/80">Live catalogue is temporarily unavailable. Featured demo stories are still available.</p>
        )}
        <section className="mt-16 grid gap-4 rounded-2xl border border-white/10 bg-white/[.025] p-6 sm:grid-cols-3 sm:p-8"><div><BookOpen className="text-cyan-300" size={20}/><h3 className="mt-3 font-semibold">Choose your pace</h3><p className="mt-2 text-xs leading-6 text-slate-500">Switch between page-by-page and vertical reading.</p></div><div><Bookmark className="text-cyan-300" size={20}/><h3 className="mt-3 font-semibold">Keep your place</h3><p className="mt-2 text-xs leading-6 text-slate-500">Bookmark an issue and return to the story.</p></div><div><Sparkles className="text-cyan-300" size={20}/><h3 className="mt-3 font-semibold">Original worlds</h3><p className="mt-2 text-xs leading-6 text-slate-500">Creator-owned characters and stories built for MARVELVERSE.</p></div></section>
      </div>
    </main>
  );
}
