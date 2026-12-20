import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Bot, BookOpen, CheckCircle2, Clapperboard, FileText, ImagePlus, Layers3, LogIn, LogOut, Sparkles, WandSparkles } from 'lucide-react';
import { generateStoryOutline, type GeneratedStory } from '../lib/comicStoryEngine';
import {
  createStudioProject,
  isStudioBackendConfigured,
  listStudioProjects,
  restoreStudioSession,
  signInStudio,
  signOutStudio,
  signUpStudio,
  type StudioProject,
  type StudioSession,
} from '../lib/comicStudioRepository';

type ContentKind = 'original' | 'fan_fiction';
type ReadingFormat = 'page' | 'vertical' | 'both';
type AuthMode = 'signin' | 'signup';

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
  const [storyBusy, setStoryBusy] = useState(false);
  const [generatedStory, setGeneratedStory] = useState<GeneratedStory | null>(null);

  const [session, setSession] = useState<StudioSession | null>(null);
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const backendConfigured = isStudioBackendConfigured();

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

  useEffect(() => {
    let active = true;
    if (!backendConfigured) return () => { active = false; };
    void restoreStudioSession().then((restored) => {
      if (active) setSession(restored);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Could not restore creator session.');
    });
    return () => { active = false; };
  }, [backendConfigured]);

  useEffect(() => {
    let active = true;
    if (!session) {
      setProjects([]);
      setProjectsLoading(false);
      return () => { active = false; };
    }
    setProjectsLoading(true);
    void listStudioProjects(session).then((items) => {
      if (active) setProjects(items);
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : 'Could not load saved projects.');
    }).finally(() => {
      if (active) setProjectsLoading(false);
    });
    return () => { active = false; };
  }, [session]);

  const stages = [
    { icon: FileText, title: 'Story & series bible', detail: 'Premise, arc, issue outline and full dialogue script' },
    { icon: Bot, title: 'Character bible', detail: 'Character profiles, costume rules and visual references' },
    { icon: Clapperboard, title: 'Scene & panel planning', detail: 'Shot types, staging, dialogue and page composition' },
    { icon: ImagePlus, title: 'AI artwork generation', detail: 'Consistent character-led artwork and panel revisions' },
    { icon: Layers3, title: 'Comic assembly', detail: 'Lettering, page layouts and vertical-scroll sequence' },
    { icon: BookOpen, title: 'Review & publishing', detail: 'Creator approval, rights checks and publication workflow' },
  ];

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (authMode === 'signup') {
        const created = await signUpStudio(email.trim().toLowerCase(), password, displayName.trim());
        if (created) {
          setSession(created);
          setNotice('Creator account created. Your private workspace is ready.');
        } else {
          setAuthMode('signin');
          setNotice('Account created. Check your email to verify it, then sign in here.');
        }
      } else {
        const signedIn = await signInStudio(email.trim().toLowerCase(), password);
        setSession(signedIn);
        setNotice('Welcome back. Your saved projects are loading.');
      }
      setPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    if (!session) return;
    setBusy(true);
    setError('');
    try {
      await signOutStudio(session);
      setSession(null);
      setProjects([]);
      setNotice('You have been signed out.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign out cleanly.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProject() {
    if (!session) {
      setError('Sign in as a creator before saving a project.');
      return;
    }
    if (!title.trim()) {
      setError('Add a series title before saving your project.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await createStudioProject(session, {
        title: title.trim(),
        content_category: contentKind,
        reading_format: format,
        genre,
        premise: premise.trim(),
        lead_character: leadCharacter.trim(),
        planned_issue_count: issueCount,
      });
      setProjects((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      setNotice('Project saved securely to your creator workspace.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this project.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateStory() {
    if (!session) { setError('Sign in as a creator before generating a story.'); return; }
    if (!title.trim() || premise.trim().length < 20) { setError('Add a series title and a story premise of at least 20 characters.'); return; }
    setStoryBusy(true); setError(''); setNotice(''); setGeneratedStory(null);
    try {
      const result = await generateStoryOutline(session, { title: title.trim(), content_category: contentKind, reading_format: format, genre, premise: premise.trim(), lead_character: leadCharacter.trim(), planned_issue_count: Math.min(12, issueCount) });
      setGeneratedStory(result.story);
      setNotice('AI story bible and issue outline generated. Review and refine before proceeding.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Story generation failed. Please try again.'); }
    finally { setStoryBusy(false); }
  }

  return (
    <main className="relative z-10 min-h-screen bg-[#04060B] px-4 pb-24 pt-28 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <button onClick={onBack} className="mb-7 inline-flex items-center gap-2 text-xs uppercase tracking-[.2em] text-slate-400 hover:text-white"><ArrowLeft size={15}/> Back to Comics</button>
        <div className="mb-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/5 px-3 py-1.5 text-[10px] tracking-[.24em] text-violet-200"><Sparkles size={12}/> AI-FIRST CREATION WORKSPACE</div>
            <p className="text-xs tracking-[.35em] text-slate-500">MARVELVERSE CREATOR TOOLS</p>
            <h1 className="mt-3 font-display text-4xl sm:text-6xl">COMIC STUDIO<span className="text-violet-300">.</span></h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400">Build a complete comic from the first story idea to publish-ready pages. Your creator workspace now supports account access and private project drafts when the Comics schema is enabled.</p>
          </div>
          <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-xs text-amber-100/80">
            <span className="font-semibold text-amber-100">AI generation status</span>
            <p className="mt-1">Story and image generation providers are not connected yet.</p>
          </div>
        </div>

        <section className="mb-6 rounded-2xl border border-white/10 bg-[#090F1C] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] tracking-[.25em] text-cyan-200">CREATOR ACCOUNT</p><h2 className="mt-1 font-display text-2xl">{session ? 'Your private workspace' : 'Sign in or create an account'}</h2></div>
            {session && <button type="button" disabled={busy} onClick={handleSignOut} className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5 disabled:opacity-50"><LogOut size={14}/> Sign out</button>}
          </div>
          {!backendConfigured ? (
            <p className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100/80">Supabase Preview configuration is missing for this branch. Account access and cloud saving are safely disabled until the project URL and publishable key are configured in Vercel Preview settings.</p>
          ) : session ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-300/10 text-cyan-200"><CheckCircle2 size={17}/></span><span>Signed in as <strong className="text-white">{session.user.email || 'Creator account'}</strong></span><span className="text-xs text-slate-500">Projects are protected by Supabase row-level security.</span></div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {authMode === 'signup' && <label className="sm:col-span-2"><span className="mb-1.5 block text-xs text-slate-400">Display name</span><input required minLength={1} maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Your creator name" className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2.5 text-sm outline-none focus:border-cyan-300/50"/></label>}
              <label className="sm:col-span-2"><span className="mb-1.5 block text-xs text-slate-400">Email</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2.5 text-sm outline-none focus:border-cyan-300/50"/></label>
              <label className="sm:col-span-2"><span className="mb-1.5 block text-xs text-slate-400">Password</span><input required type="password" minLength={8} autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="w-full rounded-lg border border-white/10 bg-black/25 px-3 py-2.5 text-sm outline-none focus:border-cyan-300/50"/></label>
              <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
                <button disabled={busy} type="submit" className="inline-flex items-center gap-2 rounded-lg bg-cyan-300 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50">{busy ? 'Please wait…' : <><LogIn size={15}/>{authMode === 'signup' ? 'Create creator account' : 'Sign in'}</>}</button>
                <button type="button" onClick={() => { setAuthMode((mode) => mode === 'signup' ? 'signin' : 'signup'); setError(''); setNotice(''); }} className="rounded-lg border border-white/15 px-4 py-2.5 text-xs text-slate-300 hover:bg-white/5">{authMode === 'signup' ? 'Already registered? Sign in' : 'New creator? Create account'}</button>
              </div>
            </form>
          )}
          {error && <p role="alert" className="mt-4 rounded-lg border border-rose-300/20 bg-rose-300/5 p-3 text-xs leading-5 text-rose-200">{error}</p>}
          {notice && <p role="status" className="mt-4 rounded-lg border border-emerald-300/20 bg-emerald-300/5 p-3 text-xs leading-5 text-emerald-200">{notice}</p>}
        </section>

        {session && <section className="mb-6 rounded-2xl border border-white/10 bg-[#090F1C] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] tracking-[.25em] text-cyan-200">SAVED WORKSPACE</p><h2 className="mt-1 font-display text-2xl">Your comic projects</h2></div><span className="text-xs text-slate-500">{projects.length} saved</span></div>
          {projectsLoading ? <p className="mt-4 text-xs text-slate-500">Loading your projects…</p> : projects.length === 0 ? <p className="mt-4 text-xs text-slate-500">No saved projects yet. Prepare a brief below and save your first series.</p> : <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{projects.map((project) => <article key={project.id} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-center justify-between gap-2"><span className="text-[9px] tracking-[.2em] text-cyan-200">{project.content_category === 'fan_fiction' ? 'FAN FICTION' : 'ORIGINAL'}</span><span className="rounded-full bg-white/5 px-2 py-1 text-[9px] uppercase text-slate-400">{project.status.replaceAll('_', ' ')}</span></div><h3 className="mt-3 font-display text-xl">{project.title}</h3><p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{project.premise || project.genre}</p><p className="mt-3 text-[10px] text-slate-600">Updated {new Date(project.updated_at).toLocaleDateString()}</p></article>)}</div>}
        </section>}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
          <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3"><div className="rounded-lg bg-violet-400/10 p-2.5 text-violet-200"><WandSparkles size={20}/></div><div><h2 className="font-display text-2xl">Start a comic series</h2><p className="mt-1 text-xs text-slate-500">Step 01 · Creative brief</p></div></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-slate-300">Series title</span><input value={title} onChange={(event) => { setTitle(event.target.value); setBriefReady(false); }} placeholder="e.g. Beyond the Multiverse" className="w-full rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-300/60"/></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Story category</span><select value={contentKind} onChange={(event) => { setContentKind(event.target.value as ContentKind); setBriefReady(false); }} className="w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-3 text-sm"><option value="original">Original MARVELVERSE</option><option value="fan_fiction">Marvel fan-fiction</option></select></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Reading format</span><select value={format} onChange={(event) => setFormat(event.target.value as ReadingFormat)} className="w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-3 text-sm"><option value="both">Both formats</option><option value="page">Page-by-page</option><option value="vertical">Vertical-scroll</option></select></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Genre</span><select value={genre} onChange={(event) => setGenre(event.target.value)} className="w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-3 text-sm">{['Cosmic sci-fi', 'Superhero action', 'Mystery', 'Fantasy', 'Thriller', 'Drama'].map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span className="mb-2 block text-xs font-medium text-slate-300">Planned issues</span><input type="number" min={1} max={12} value={issueCount} onChange={(event) => setIssueCount(Math.min(12, Math.max(1, Number(event.target.value) || 1)))} className="w-full rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-300/60"/></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-slate-300">Lead character (optional)</span><input value={leadCharacter} onChange={(event) => setLeadCharacter(event.target.value)} placeholder="Name or let AI propose a new character" className="w-full rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm outline-none focus:border-violet-300/60"/></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-slate-300">Your story idea</span><textarea value={premise} onChange={(event) => { setPremise(event.target.value); setBriefReady(false); }} rows={5} placeholder="What happens in this universe? What is at stake? What makes this story different?" className="w-full resize-y rounded-lg border border-white/10 bg-black/25 px-4 py-3 text-sm leading-6 outline-none focus:border-violet-300/60"/></label>
            </div>
            {contentKind === 'fan_fiction' && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100/80">Fan-fiction will be visibly labelled and treated as non-commercial by default. It must not be represented as official Marvel content.</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => setBriefReady(true)} className="inline-flex items-center gap-2 rounded-lg border border-violet-300/40 bg-violet-300/10 px-5 py-3 text-sm font-semibold text-violet-100 transition hover:bg-violet-300/20"><Sparkles size={16}/> Prepare AI creation brief</button>
              <button disabled={!session || busy} onClick={handleSaveProject} className="inline-flex items-center gap-2 rounded-lg bg-violet-300 px-5 py-3 text-sm font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Save project draft</button>
              <button disabled={!session || storyBusy || busy} onClick={handleGenerateStory} className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/40 bg-cyan-300/10 px-5 py-3 text-sm font-semibold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-40"><Bot size={16}/>{storyBusy ? 'Generating story…' : 'Generate AI story outline'}</button>
            </div>
            {generatedStory && <section className="mt-5 rounded-xl border border-cyan-300/20 bg-cyan-300/[.04] p-4"><p className="text-[10px] tracking-[.25em] text-cyan-200">AI STORY ENGINE · CREATOR REVIEW DRAFT</p><h3 className="mt-2 font-display text-2xl">{generatedStory.logline}</h3><h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-cyan-100">Series bible</h4><p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-300">{generatedStory.seriesBible}</p><h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-cyan-100">Character bible</h4><div className="mt-3 grid gap-3 sm:grid-cols-2">{generatedStory.mainCharacters.map((character) => <article key={character.name} className="rounded-lg border border-white/10 bg-black/20 p-3"><h5 className="text-sm font-semibold text-white">{character.name}</h5><p className="mt-1 text-[10px] uppercase text-cyan-200">{character.role}</p><p className="mt-2 text-xs text-slate-400">{character.motivation}</p><p className="mt-1 text-xs text-slate-400">{character.visualIdentity}</p></article>)}</div><h4 className="mt-5 text-xs font-semibold uppercase tracking-wider text-cyan-100">Issue roadmap</h4><div className="mt-3 space-y-3">{generatedStory.issueOutline.map((issue) => <article key={issue.issueNumber} className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] text-cyan-200">ISSUE {String(issue.issueNumber).padStart(2, '0')}</p><h5 className="mt-1 text-sm font-semibold text-white">{issue.title}</h5><p className="mt-2 text-xs leading-5 text-slate-300">{issue.summary}</p><p className="mt-2 text-xs text-violet-200">Cliffhanger: {issue.cliffhanger}</p></article>)}</div><p className="mt-4 text-[10px] text-slate-500">AI-generated draft for creator review. Story persistence and editing are the next milestone.</p></section>}
            {briefReady && <div className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/5 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-emerald-200"><CheckCircle2 size={16}/> Creative brief prepared</div><p className="mt-2 text-xs leading-5 text-slate-400">This is a structured prompt preview only. The AI story provider has not been connected yet.</p><pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-black/30 p-3 text-[11px] leading-5 text-slate-300">{brief}</pre><button onClick={() => navigator.clipboard?.writeText(brief)} className="mt-3 rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/5">Copy brief</button></div>}
          </section>
          <aside className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5 sm:p-6"><p className="text-[10px] tracking-[.25em] text-violet-200">PRODUCTION PIPELINE</p><h2 className="mt-2 font-display text-2xl">From idea to issue</h2><div className="mt-6 space-y-5">{stages.map((stage, index) => { const Icon = stage.icon; return <div key={stage.title} className="flex gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-300/15 bg-violet-300/5 text-violet-200"><Icon size={16}/></div><div className="min-w-0"><p className="text-sm font-medium text-slate-200">{String(index + 1).padStart(2, '0')} · {stage.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{stage.detail}</p></div></div>; })}</div></section>
            <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5"><p className="text-[10px] tracking-[.25em] text-cyan-200">CREATOR ACCESS</p><h3 className="mt-2 font-display text-xl">Admin + registered creators</h3><p className="mt-2 text-xs leading-6 text-slate-400">Creators can manage their own projects. Administrators receive workspace-wide project access through a trusted Supabase app_metadata role claim; ordinary profile metadata cannot grant admin rights.</p></section>
            <section className="rounded-2xl border border-white/10 bg-[#090F1C] p-5"><p className="text-[10px] tracking-[.25em] text-cyan-200">NEXT CONNECTIONS</p><div className="mt-3 space-y-2 text-xs text-slate-400"><p>• Secure server-side AI story and image providers</p><p>• Background generation jobs and progress tracking</p><p>• Private artwork storage and signed upload flow</p><p>• Character bible and continuity engine</p><p>• Creator approval and guarded publishing</p></div></section>
          </aside>
        </div>
      </div>
    </main>
  );
}
