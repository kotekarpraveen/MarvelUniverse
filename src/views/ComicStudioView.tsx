import { useMemo, useState } from 'react';
import { ArrowLeft, Bot, BookOpen, CheckCircle2, Clapperboard, FileText, ImagePlus, Layers3, Sparkles, WandSparkles } from 'lucide-react';

type ContentKind = 'original' | 'fan_fiction';
type ReadingFormat = 'page' | 'vertical' | 'both';

interface ComicStudioViewProps { onBack: () => void; }

export function ComicStudioView({ onBack }: ComicStudioViewProps) {
  const [title, setTitle] = useState('');
  const [contentKind, setContentKind] = useState<ContentKind>('original');
  const [format, setFormat] = useState<ReadingFormat>('both');
  const [genre, setGenre] = useState('Cosmic sci-fi');
  const [premise, setPremise] = useState('');
  const [leadCharacter, setLeadCharacter] = useState('');
  const [issueCount, setIssueCount] = useState(3);
  const [briefReady, setBriefReady] = useState(false);

  const brief = useMemo(() => [
    'MARVELVERSE AI COMIC PROJECT',
    'Series title: ' + (title || 'Untitled series'),
    'Rights category: ' + (contentKind === 'original' ? 'Original MARVELVERSE creation' : 'Marvel fan-fiction — clearly labelled; non-commercial by default'),
    'Reading format: ' + (format === 'both' ? 'Page-by-page and vertical-scroll' : format === 'page' ? 'Page-by-page' : 'Vertical-scroll'),
    'Genre: ' + genre,
    'Planned issues: ' + issueCount,
    'Lead character: ' + (leadCharacter || 'AI to propose original character concepts'),
    'Story premise: ' + (premise || 'Develop a fresh premise consistent with the selected category and genre.'),
    'Creative direction: cinematic comic-book storytelling, strong visual continuity, expressive character acting, readable panel composition.',
    'Deliverables: series bible, character bible, season/arc outline, issue scripts, scene breakdowns, panel prompts, lettering plan and continuity checklist.',
  ].join('\n'), [title, contentKind, format, genre, issueCount, leadCharacter, premise]);

  const stages = [
    { icon: FileText, title: 'Story & series bible', detail: 'Premise, arc, issue outline and full dialogue script' },
    { icon: Bot, title: 'Character bible', detail: 'Character profiles, costume rules and visual references' },
    { icon: Clapperboard, title: 'Scene & panel planning', detail: 'Shot types, staging, dialogue and page composition' },
    { icon: ImagePlus, title: 'AI artwork generation', detail: 'Consistent character-led artwork and panel revisions' },
    { icon: Layers3, title: 'Comic assembly', detail: 'Lettering, page layouts and vertical-scroll sequence' },
    { icon: BookOpen, title: 'Review & publishing', detail: 'Creator approval, rights checks and publication workflow' },
  ];

  return (
    <main className="relative z-10 min-h-screen bg-[#04060B] px-4 pb-24 pt-28 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <button onClick={onBack} className="mb-7 inline-flex items-center gap-2 text-xs uppercase tracking-[.2em] text-slate-400 hover:text-white"><ArrowLeft size={15}/> Back to Comics</button>
        <div className="mb-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/5 px-3 py-1.5 text-[10px] tracking-[.24em] text-violet-200"><Sparkles size={12}/> AI-FIRST CREATION WORKSPACE</div>
            <p className="text-xs tracking-[.35em] text-slate-500">MARVELVERSE CREATOR TOOLS</p>
            <h1 className="mt-3 font-display text-4xl sm:text-6xl">COMIC STUDIO<span className="text-violet-300">.</span></h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">Build a complete comic from the first story idea to publish-ready pages. Define the creative brief now; secure AI generation and cloud project saving are the next integration layer.</p>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-xs text-amber-100/80"><span className="font-semibold text-amber-100">Integration status</span><p className="mt-1">AI provider and authenticated project storage are not connected yet.</p></div>
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
          <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3"><div className="rounded-lg bg-violet-400/10 p-2.5 text-violet-200"><WandSparkles size={20}/></div><div><h2 className="font-display text-2xl">Start a comic series</h2><p className="mt-1 text-xs text-slate-500">Step 01 · Creative brief</p></div></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-slate-300">Series title</span><input value={title} onChange={(event) => { setTitle(event.target.value); setBriefReady(false); }} placeholder="e.g. Beyond the Multiverse" className="w-full rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-300/60"/></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Story category</span><select value={contentKind} onChange={(event) => { setContentKind(event.target.value as ContentKind); setBriefReady(false); }} className="w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-3 text-sm"><option value="original">Original MARVELVERSE</option><option value="fan_fiction">Marvel fan-fiction</option></select></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Reading format</span><select value={format} onChange={(event) => setFormat(event.target.value as ReadingFormat)} className="w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-3 text-sm"><option value="both">Both formats</option><option value="page">Page-by-page</option><option value="vertical">Vertical-scroll</option></select></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Genre</span><select value={genre} onChange={(event) => setGenre(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-3 text-sm">{['Cosmic sci-fi', 'Superhero action', 'Mystery', 'Fantasy', 'Thriller', 'Drama'].map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Planned issues</span><input type="number" min={1} max={24} value={issueCount} onChange={(event) => setIssueCount(Math.min(24, Math.max(1, Number(event.target.value) || 1)))} className="w-full rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-300/60"/></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-slate-300">Lead character (optional)</span><input value={leadCharacter} onChange={(event) => setLeadCharacter(event.target.value)} placeholder="Name or let AI propose a new character" className="w-full rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-300/60"/></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-slate-300">Your story idea</span><textarea value={premise} onChange={(event) => { setPremise(event.target.value); setBriefReady(false); }} rows={5} placeholder="What happens in this universe? What is at stake? What makes this story different?" className="w-full resize-y rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm leading-6 outline-none focus:border-violet-300/60"/></label>
            </div>
            {contentKind === 'fan_fiction' && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100/80">Fan-fiction will be visibly labelled and treated as non-commercial by default. It must not be represented as official Marvel content.</p>}
            <button onClick={() => setBriefReady(true)} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-violet-300 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-violet-200"><Sparkles size={16}/> Prepare AI creation brief</button>
            {briefReady && <div className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/5 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-200"><CheckCircle2 size={16}/> Creative brief prepared</div><p className="mt-2 text-xs leading-5 text-slate-400">This is a structured prompt preview only. No AI model has been called and no cloud project has been saved yet.</p><pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-black/30 p-3 text-[11px] leading-5 text-slate-300">{brief}</pre><button onClick={() => navigator.clipboard?.writeText(brief)} className="mt-3 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5">Copy brief</button></div>}
          </section>
          <aside className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5 sm:p-6"><p className="text-[10px] tracking-[.25em] text-violet-200">PRODUCTION PIPELINE</p><h2 className="mt-2 font-display text-2xl">From idea to issue</h2><div className="mt-6 space-y-5">{stages.map((stage, index) => { const Icon = stage.icon; return <div key={stage.title} className="flex gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-300/15 bg-violet-300/5 text-violet-200"><Icon size={16}/></div><div className="min-w-0"><p className="text-sm font-medium text-slate-200">{String(index + 1).padStart(2, '0')} · {stage.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{stage.detail}</p></div></div>; })}</div></section>
            <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5"><p className="text-[10px] tracking-[.25em] text-cyan-200">CREATOR ACCESS</p><h3 className="mt-2 font-display text-xl">Admin + registered creators</h3><p className="mt-2 text-xs leading-6 text-slate-400">The intended access model uses Supabase Auth and database-enforced series membership. Admins manage creator access; creators work only on projects they own or are invited to edit.</p></section>
            <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5"><p className="text-[10px] tracking-[.25em] text-cyan-200">NEXT CONNECTIONS</p><div className="mt-3 space-y-2 text-xs text-slate-400"><p>• Secure server-side AI story and image providers</p><p>• Authenticated project and draft persistence</p><p>• Background generation jobs and progress tracking</p><p>• Private artwork storage and signed upload flow</p><p>• Creator approval and guarded publishing</p></div></section>
          </aside>
        </div>
      </div>
    </main>
  );
}
