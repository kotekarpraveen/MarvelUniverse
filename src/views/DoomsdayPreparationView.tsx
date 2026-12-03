import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  GitBranch,
  Info,
  ShieldAlert,
  Sparkles,
  Tv,
} from 'lucide-react';

type Priority = 'essential' | 'important' | 'optional';
type SceneBrief = {
  id: string;
  title: string;
  year: string;
  position: string;
  priority: Priority;
  runtime: string;
  hook: string;
  reveal: string;
  connection: string;
  caveat: string;
  movieId: string;
  sourceLabel: string;
  sourceUrl: string;
};

const CREDIT_SCENES: SceneBrief[] = [
  {
    id: 'thunderbolts',
    title: 'Thunderbolts*',
    year: '2025',
    position: 'Post-credits scene',
    priority: 'essential',
    runtime: 'Watch the final scene after the credits',
    hook: 'The New Avengers detect an unexpected arrival from beyond their universe.',
    reveal: 'The team sees an extra-dimensional spacecraft approaching Earth-616. Its exterior carries the Fantastic Four’s distinctive “4” emblem.',
    connection: 'This is the clearest direct bridge from the New Avengers to the Fantastic Four and the wider Doomsday crossover.',
    caveat: 'The scene establishes the ship and its arrival; it does not explain every detail of the journey or the visitors’ intentions.',
    movieId: 'thunderbolts-2025',
    sourceLabel: 'The Direct · scene details',
    sourceUrl: 'https://thedirect.com/article/avengers-doomsday-disney-plus-scenes-streaming',
  },
  {
    id: 'fantastic-four',
    title: 'The Fantastic Four: First Steps',
    year: '2025',
    position: 'Mid-credits scene',
    priority: 'essential',
    runtime: 'Watch the mid-credits scene',
    hook: 'A mysterious visitor appears inside the Baxter Building, close to a very important member of the Richards family.',
    reveal: 'A green-cloaked figure carrying a metal mask approaches young Franklin Richards. The scene identifies the figure as Doctor Doom.',
    connection: 'It places Doctor Doom directly into the Fantastic Four story and gives the team a personal reason to be central to the coming conflict.',
    caveat: 'Doom’s interest in Franklin is shown, but his full motive and the extent of Franklin’s powers are not explained.',
    movieId: 'fantastic-four-first-steps-2025',
    sourceLabel: 'GamesRadar+ · scene explanation',
    sourceUrl: 'https://www.gamesradar.com/entertainment/marvel-movies/fantastic-four-first-steps-post-credits-scene-explained/',
  },
  {
    id: 'doctor-strange',
    title: 'Doctor Strange in the Multiverse of Madness',
    year: '2022',
    position: 'Mid-credits scene',
    priority: 'important',
    runtime: 'Watch the mid-credits scene',
    hook: 'Doctor Strange is confronted by someone who says he has caused a multiversal problem.',
    reveal: 'Clea appears, tells Strange that he caused an incursion, and takes him through a portal to help address it.',
    connection: 'It introduces the incursion concept in a direct character scene. The Doomsday-era Endgame: Encore footage later shows the TVA facing multiple incursions at once.',
    caveat: 'Clea’s appearance is confirmed in this scene; her involvement in Doomsday itself should not be assumed unless Marvel confirms it.',
    movieId: 'doctor-strange-multiverse-of-madness-2022',
    sourceLabel: 'GamesRadar+ · writer interview and scene context',
    sourceUrl: 'https://www.gamesradar.com/doctor-strange-clea-michael-waldron/',
  },
  {
    id: 'the-marvels',
    title: 'The Marvels',
    year: '2023',
    position: 'Mid-credits scene',
    priority: 'important',
    runtime: 'Watch the mid-credits scene',
    hook: 'Monica Rambeau wakes up somewhere that does not match the reality she knows.',
    reveal: 'Monica finds herself in an alternate reality and encounters a version of her mother, along with a familiar X-Men presence.',
    connection: 'It is an on-screen bridge between the MCU and an X-Men-linked reality, useful context for a film bringing multiple Marvel universes together.',
    caveat: 'The scene confirms Monica’s alternate-reality setting. It does not confirm that Monica herself appears in Doomsday.',
    movieId: 'the-marvels-2023',
    sourceLabel: 'Marvel Cinematic Universe scene guide',
    sourceUrl: 'https://www.cinemablend.com/superheroes/marvel-cinematic-universe/every-marvel-movie-post-credits-scene-in-order',
  },
  {
    id: 'quantumania',
    title: 'Ant-Man and the Wasp: Quantumania',
    year: '2023',
    position: 'Mid-credits and post-credits scenes',
    priority: 'optional',
    runtime: 'Watch both credit scenes',
    hook: 'The Quantum Realm story hints at a wider multiversal power struggle.',
    reveal: 'The mid-credits scene shows a gathering of Kang variants. The post-credits scene shows Loki and Mobius observing Victor Timely.',
    connection: 'These scenes explain an earlier direction of the Multiverse Saga and add background to its variant and timeline concepts.',
    caveat: 'Doctor Doom is the officially promoted central antagonist of Doomsday. Do not treat the Kang scenes as confirmation that Kang is the film’s main threat.',
    movieId: 'ant-man-quantumania-2023',
    sourceLabel: 'CinemaBlend · MCU credit-scene guide',
    sourceUrl: 'https://www.cinemablend.com/superheroes/marvel-cinematic-universe/every-marvel-movie-post-credits-scene-in-order',
  },
];

const ENCORE_BEATS = [
  {
    title: 'Loki visits Steve Rogers and Peggy Carter',
    detail: 'A new scene added to Endgame: Encore shows Loki arriving at Steve and Peggy’s home and offering help. The Russos describe this footage as part of the road that led to Doomsday.',
  },
  {
    title: 'Doctor Doom takes Bruce Banner',
    detail: 'Doom appears and takes Bruce Banner for a reason that the footage does not yet explain.',
  },
  {
    title: 'The TVA witnesses cascading incursions',
    detail: 'Mobius, Casey and O.B. watch realities collapse through multiple incursions. The Russos describe the event as catastrophic.',
  },
  {
    title: 'A visual link between Tony Stark and Doom',
    detail: 'The updated ending uses the sound and imagery of Tony building his first Iron Man suit before showing Doom’s mask. It is a deliberate visual parallel, not proof that Doom is a Tony Stark variant.',
  },
];

function priorityLabel(priority: Priority) {
  if (priority === 'essential') return 'Must watch';
  if (priority === 'important') return 'Important context';
  return 'Optional background';
}

function SceneCard({
  scene,
  revealed,
  onToggle,
  onOpenMovie,
}: {
  scene: SceneBrief;
  revealed: boolean;
  onToggle: () => void;
  onOpenMovie: (movieId: string) => void;
}) {
  return (
    <article className="rounded-2xl border border-white/10 bg-[#080E1B]/90 overflow-hidden">
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em]">
          <span className={`rounded-full px-2.5 py-1 border ${
            scene.priority === 'essential'
              ? 'border-amber-300/40 bg-amber-300/10 text-amber-200'
              : scene.priority === 'important'
                ? 'border-sky-300/35 bg-sky-300/10 text-sky-200'
                : 'border-white/15 bg-white/5 text-[#A8B3C7]'
          }`}>{priorityLabel(scene.priority)}</span>
          <span className="text-[#8290A8]">{scene.position}</span>
          <span className="text-[#64748B]">· {scene.year}</span>
        </div>
        <div>
          <h3 className="font-display text-xl sm:text-2xl text-white">{scene.title}</h3>
          <p className="mt-2 text-sm leading-6 text-[#B8C4D8]">{scene.hook}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#8190A8]">
          <span className="inline-flex items-center gap-1.5"><Clock3 className="w-3.5 h-3.5" />{scene.runtime}</span>
        </div>
        {revealed && (
          <div className="rounded-xl border border-[#38BDF8]/20 bg-[#0B1729] p-4 space-y-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#38BDF8] font-semibold">What happens</p>
              <p className="mt-1.5 text-sm leading-6 text-white">{scene.reveal}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#38BDF8] font-semibold">Why it matters for Doomsday</p>
              <p className="mt-1.5 text-sm leading-6 text-[#C7D2E3]">{scene.connection}</p>
            </div>
            <div className="flex gap-2 text-xs leading-5 text-[#9AA9BF]">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{scene.caveat}</p>
            </div>
            <a href={scene.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-[#7DD3FC] hover:text-white underline underline-offset-4">
              Source: {scene.sourceLabel} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" onClick={onToggle} aria-expanded={revealed} className="inline-flex items-center gap-2 rounded-lg border border-[#38BDF8]/45 bg-[#38BDF8]/10 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#38BDF8]/20 transition-colors">
            {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {revealed ? 'Hide spoilers' : 'Reveal scene'}
          </button>
          <button type="button" onClick={() => onOpenMovie(scene.movieId)} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2.5 text-xs font-semibold text-[#C7D2E3] hover:border-white/30 hover:text-white transition-colors">
            <Film className="w-4 h-4" /> Open movie details <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function DoomsdayPreparationView({
  onOpenMovie,
  onBack,
}: {
  onOpenMovie: (movieId: string) => void;
  onBack: () => void;
}) {
  const [revealedScenes, setRevealedScenes] = useState<string[]>([]);
  const [encoreOpen, setEncoreOpen] = useState(false);
  const [showQuickPlan, setShowQuickPlan] = useState(false);

  const toggleScene = (id: string) => {
    setRevealedScenes((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const essentialCount = CREDIT_SCENES.filter((scene) => scene.priority === 'essential').length;

  return (
    <main className="relative z-10 min-h-screen px-4 sm:px-8 pt-24 pb-24">
      <div className="mx-auto max-w-[1180px] space-y-9">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-xs text-[#A8B3C7] hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to MARVELVERSE
        </button>

        <section className="relative overflow-hidden rounded-3xl border border-[#8B5CF6]/30 bg-[radial-gradient(ellipse_at_80%_20%,rgba(124,58,237,0.28),transparent_45%),linear-gradient(125deg,#10182B,#080B15_65%)] p-6 sm:p-10">
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full border border-[#A78BFA]/15 shadow-[0_0_100px_rgba(124,58,237,0.15)]" aria-hidden="true" />
          <div className="relative max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#A78BFA]/30 bg-[#8B5CF6]/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-[#C4B5FD]">
              <Sparkles className="w-3.5 h-3.5" /> Mission briefing · Multiverse Saga
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-[#A5B4FC]">Your countdown starts here</p>
              <h1 className="mt-2 font-display text-4xl sm:text-6xl font-semibold tracking-wide text-white">AVENGERS: DOOMSDAY</h1>
              <p className="mt-3 text-sm sm:text-base leading-7 text-[#C5CEE0] max-w-2xl">
                A focused, spoiler-aware guide to the credit scenes and bonus footage that provide the most useful context before the next Avengers event.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-[#B7C4DA]">
              <span className="inline-flex items-center gap-2 rounded-lg bg-black/25 border border-white/10 px-3 py-2"><ShieldAlert className="w-4 h-4 text-[#FBBF24]" /> Spoilers hidden by default</span>
              <span className="inline-flex items-center gap-2 rounded-lg bg-black/25 border border-white/10 px-3 py-2"><CheckCircle2 className="w-4 h-4 text-[#86EFAC]" /> {essentialCount} essential credit scenes</span>
              <span className="inline-flex items-center gap-2 rounded-lg bg-black/25 border border-white/10 px-3 py-2"><GitBranch className="w-4 h-4 text-[#C4B5FD]" /> Confirmed links vs. theories separated</span>
            </div>
          </div>
        </section>

        <section className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#080E1B]/85 p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#FCD34D]">Priority 01</p>
            <p className="mt-1 text-sm font-semibold text-white">New Avengers meet the Fantastic Four</p>
            <p className="mt-1 text-xs leading-5 text-[#98A7BD]">Thunderbolts* post-credits</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080E1B]/85 p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#7DD3FC]">Priority 02</p>
            <p className="mt-1 text-sm font-semibold text-white">Doctor Doom enters the story</p>
            <p className="mt-1 text-xs leading-5 text-[#98A7BD]">Fantastic Four: First Steps mid-credits</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#080E1B]/85 p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#C4B5FD]">Priority 03</p>
            <p className="mt-1 text-sm font-semibold text-white">The multiverse crisis escalates</p>
            <p className="mt-1 text-xs leading-5 text-[#98A7BD]">Endgame: Encore bonus footage</p>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#38BDF8]">Credit-scene watchlist</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl text-white">The scenes worth your time</h2>
              <p className="mt-1 text-sm text-[#98A7BD]">Start with the two essential scenes. The rest deepen the multiverse context.</p>
            </div>
            <button type="button" onClick={() => setShowQuickPlan((value) => !value)} className="inline-flex items-center gap-2 self-start rounded-lg border border-white/15 px-3 py-2 text-xs text-[#D5DDEB] hover:border-white/30">
              {showQuickPlan ? 'Hide quick plan' : 'Show quick plan'} {showQuickPlan ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
          {showQuickPlan && (
            <div className="rounded-xl border border-[#FBBF24]/20 bg-[#241B0A]/55 p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#FCD34D]">Short on time? Watch these first</p>
              <ol className="mt-3 grid sm:grid-cols-2 gap-2 text-sm text-[#E5E7EB]">
                <li>1. Thunderbolts* — post-credits</li>
                <li>2. The Fantastic Four: First Steps — mid-credits</li>
                <li>3. Avengers: Endgame: Encore — new bonus footage</li>
                <li>4. Doctor Strange in the Multiverse of Madness — mid-credits</li>
              </ol>
            </div>
          )}
          <div className="grid lg:grid-cols-2 gap-4">
            {CREDIT_SCENES.map((scene) => (
              <SceneCard
                key={scene.id}
                scene={scene}
                revealed={revealedScenes.includes(scene.id)}
                onToggle={() => toggleScene(scene.id)}
                onOpenMovie={onOpenMovie}
              />
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#A78BFA]/25 bg-[#0B1020]/90 overflow-hidden">
          <button type="button" onClick={() => setEncoreOpen((value) => !value)} aria-expanded={encoreOpen} className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left">
            <div>
              <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] font-semibold text-[#C4B5FD]"><Tv className="w-3.5 h-3.5" /> Special bonus footage · Not a post-credit scene</div>
              <h2 className="mt-2 font-display text-xl sm:text-2xl text-white">Avengers: Endgame: Encore</h2>
              <p className="mt-1 text-sm text-[#9AA9BF]">The updated cut contains new scenes that directly bridge Endgame to Doomsday.</p>
            </div>
            {encoreOpen ? <ChevronUp className="w-5 h-5 text-[#C4B5FD] shrink-0" /> : <ChevronDown className="w-5 h-5 text-[#C4B5FD] shrink-0" />}
          </button>
          {encoreOpen && (
            <div className="border-t border-white/10 p-5 sm:p-6 space-y-4">
              <div className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-[#E9D5A5]">
                Important distinction: this is additional footage in the 2026 Endgame: Encore re-release, not a scene from the original 2019 theatrical cut and not an ordinary end-credit sequence.
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {ENCORE_BEATS.map((beat, index) => (
                  <div key={beat.title} className="rounded-xl border border-white/10 bg-black/20 p-4">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#A78BFA]">Bonus scene {index + 1}</p>
                    <h3 className="mt-1 text-sm font-semibold text-white">{beat.title}</h3>
                    <p className="mt-2 text-xs leading-5 text-[#AAB7CA]">{beat.detail}</p>
                  </div>
                ))}
              </div>
              <a href="https://thewaltdisneycompany.com/news/russo-brothers-avengers-endgame-doomsday/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-[#C4B5FD] hover:text-white underline underline-offset-4">
                Official Disney report on the bonus footage <ExternalLink className="w-3 h-3" />
              </a>
              <button type="button" onClick={() => onOpenMovie('avengers-endgame-2019')} className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-white hover:border-white/30">
                <Film className="w-4 h-4" /> Open Avengers: Endgame
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#080E1B]/85 p-5 sm:p-7">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#38BDF8]">How the pieces connect</p>
          <h2 className="mt-1 font-display text-2xl text-white">A simple Doomsday connection map</h2>
          <div className="mt-5 grid md:grid-cols-4 gap-2 items-stretch">
            {[
              { title: 'Thunderbolts*', note: 'New Avengers detect the ship' },
              { title: 'Fantastic Four', note: 'Their universe enters the picture' },
              { title: 'Doctor Doom', note: 'A confirmed presence, motive still unknown' },
              { title: 'Doomsday', note: 'Multiple universes converge' },
            ].map((item, index) => (
              <div key={item.title} className="relative rounded-xl border border-[#38BDF8]/20 bg-[#0B1729] p-4">
                <p className="text-[10px] uppercase tracking-[0.15em] text-[#7DD3FC]">Step {index + 1}</p>
                <p className="mt-1 text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-[#9AA9BF]">{item.note}</p>
                {index < 3 && <ArrowRight className="hidden md:block absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#38BDF8] z-10" />}
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-[#8190A8]">This is an editorial viewing map, not a claim that every transition or character motivation has been confirmed on screen.</p>
        </section>

        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 p-5">
          <div>
            <p className="text-sm font-semibold text-white">Want to explore every indexed MCU credit scene?</p>
            <p className="mt-1 text-xs text-[#98A7BD]">The full catalogue includes scene types, sources and spoiler controls.</p>
          </div>
          <button type="button" onClick={onBack} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8] px-4 py-3 text-xs font-bold text-[#04111D] hover:bg-[#7DD3FC]">
            Back to MARVELVERSE <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </div>
    </main>
  );
}
