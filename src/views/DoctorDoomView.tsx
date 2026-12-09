import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Crown,
  FlaskConical,
  Fingerprint,
  LockKeyhole,
  Shield,
  Sparkles,
  Swords,
  WandSparkles,
  Volume2,
} from 'lucide-react';
import './doctor-doom-theme.css';
import gothicBackdrop from '../assets/images/backdrop_gothic_dark_dimension_1795411803622.jpg';
import astralPortrait from '../assets/images/portrait_astral_sorcerer_1795349852564.jpg';
import titaniumPortrait from '../assets/images/portrait_titanium_vanguard_1795349998416.jpg';
import pantherPortrait from '../assets/images/portrait_wakanda_panther_1795358292473.jpg';

type Chapter = {
  title: string;
  era: string;
  summary: string;
  why: string;
};

type Ability = {
  name: string;
  category: string;
  icon: typeof Shield;
  description: string;
  limitation: string;
};

const chapters: Chapter[] = [
  {
    title: 'A childhood in Latveria',
    era: 'Early life',
    summary: 'Victor von Doom grows up in the fictional European nation of Latveria. His parents are Werner, a physician, and Cynthia, a woman with knowledge of magic. Poverty, persecution and family tragedy shape his early life.',
    why: 'His past helps explain why security, power and control become so important to him. Details vary between comic retellings.',
  },
  {
    title: 'The brilliant student',
    era: 'Education',
    summary: 'Victor’s extraordinary scientific talent earns him an opportunity to study in the United States. There he meets Reed Richards, another gifted student who will become his lifelong intellectual rival.',
    why: 'Doom’s rivalry with Reed is about more than intelligence: it challenges Victor’s pride and his belief that he is always right.',
  },
  {
    title: 'The experiment',
    era: 'The turning point',
    summary: 'Victor builds an experimental device connected to the supernatural and his mother’s fate. Reed notices a flaw, but Victor proceeds. The machine explodes and leaves Victor with facial scars.',
    why: 'The accident is a defining moment. Victor blames Reed, but his own arrogance and refusal to listen are central to the tragedy.',
  },
  {
    title: 'The mask and the armour',
    era: 'Transformation',
    summary: 'Victor travels, studies with monks and develops the armour and metal mask that become his signature. His knowledge grows to include both advanced technology and mysticism.',
    why: 'The mask becomes a symbol of identity, pride and emotional armour—not simply a disguise.',
  },
  {
    title: 'The ruler of Latveria',
    era: 'Rise to power',
    summary: 'Victor returns to Latveria, removes its ruling regime and takes control of the country. He becomes its monarch and establishes Castle Doom as his seat of power.',
    why: 'Doom is unusual among supervillains: he is also a head of state, with citizens, institutions and national influence.',
  },
];

const abilities: Ability[] = [
  {
    name: 'Scientific genius',
    category: 'Mind',
    icon: Brain,
    description: 'Doom is one of Marvel’s most accomplished inventors, engineers and strategists. His scientific work can rival the smartest minds on Earth.',
    limitation: 'His pride can undermine his judgement. Being brilliant does not make every decision correct.',
  },
  {
    name: 'Armoured systems',
    category: 'Technology',
    icon: Shield,
    description: 'His armoured suit provides protection, mobility, life-support functions and an array of offensive and defensive technologies.',
    limitation: 'The armour is powerful technology, not limitless invulnerability. Its capabilities vary by story.',
  },
  {
    name: 'Sorcery',
    category: 'Mysticism',
    icon: WandSparkles,
    description: 'Doom studies magic and can perform powerful mystical feats. His knowledge of science and sorcery makes him especially versatile.',
    limitation: 'Magic has rules, costs and opponents. Doom is not automatically stronger than every mystical being.',
  },
  {
    name: 'Doombots',
    category: 'Deception',
    icon: FlaskConical,
    description: 'Robotic duplicates allow Doom to misdirect enemies, protect himself and make it difficult to know whether someone has encountered the real Victor.',
    limitation: 'A Doombot is a machine. Its presence does not prove that Doom himself is nearby.',
  },
  {
    name: 'Political power',
    category: 'Influence',
    icon: Crown,
    description: 'As ruler of Latveria, Doom can command national resources, scientific infrastructure and political influence.',
    limitation: 'Political authority is not the same as moral legitimacy. His rule is frequently portrayed as authoritarian.',
  },
  {
    name: 'Cosmic power-ups',
    category: 'Exceptional events',
    icon: Sparkles,
    description: 'In specific storylines, Doom has temporarily acquired extraordinary cosmic power, including the power associated with God Emperor Doom.',
    limitation: 'These are story-specific achievements, not his permanent everyday power level.',
  },
];

const relationships = [
  {
    name: 'Reed Richards',
    role: 'Mister Fantastic · Intellectual rival',
    detail: 'The defining rivalry in Doom’s life. Reed is one of the few people whose intelligence can challenge Victor, and their conflict is deeply personal.',
    tone: 'RIVAL',
  },
  {
    name: 'Sue Storm',
    role: 'Invisible Woman · Fantastic Four',
    detail: 'Doom’s history with Sue and the Richards family includes moments of conflict, manipulation and uneasy alliances. The details depend on the storyline.',
    tone: 'COMPLICATED',
  },
  {
    name: 'Johnny Storm',
    role: 'Human Torch · Fantastic Four',
    detail: 'Johnny is part of the family Doom repeatedly clashes with. Their encounters are shaped by the wider conflict between Doom and the Fantastic Four.',
    tone: 'RIVAL',
  },
  {
    name: 'Ben Grimm',
    role: 'The Thing · Fantastic Four',
    detail: 'Ben is another long-standing opponent. His directness and loyalty contrast sharply with Doom’s pride and need for control.',
    tone: 'RIVAL',
  },
  {
    name: 'Doctor Strange',
    role: 'Sorcerer Supreme · Mystic world',
    detail: 'Both are formidable practitioners of magic. Their relationship shifts between competition, cooperation and moral disagreement.',
    tone: 'COMPLICATED',
  },
  {
    name: 'Black Panther',
    role: 'King of Wakanda · Political rival',
    detail: 'Their conflicts explore two rulers with different ideas about leadership, sovereignty, technology and responsibility.',
    tone: 'RIVAL',
  },
];

const reading = [
  { title: 'Fantastic Four #5', year: '1962', level: 'First appearance', note: 'The first appearance of Doctor Doom and a starting point for his classic rivalry with the Fantastic Four.' },
  { title: 'Books of Doom', year: '2005–2006', level: 'Best origin starting point', note: 'A focused retelling of Victor’s life, from his early years to his rise as Doctor Doom.' },
  { title: 'Doctor Doom', year: '2019–2020', level: 'Character study', note: 'A solo series that explores Doom’s identity, ambition and the consequences of his choices.' },
  { title: 'Secret Wars', year: '2015', level: 'Essential epic', note: 'The modern multiverse saga in which Doom becomes God Emperor and rules Battleworld.' },
  { title: 'One World Under Doom', year: '2025', level: 'Modern storyline', note: 'A major event centred on Doom’s attempt to place the world under his rule.' },
];

const theories = [
  {
    title: 'Could Battleworld inspire the MCU story?',
    evidence: 'The 2015 Secret Wars comics give Doom a central role in a reality assembled after a multiversal catastrophe. It is a strong comic-book parallel to explore.',
    caution: 'A comic storyline is not proof that the film will adapt the same plot or ending.',
  },
  {
    title: 'Is Doom connected to the multiverse crisis?',
    evidence: 'Marvel’s official film description places heroes from three distinct universes on a collision course with an existential threat.',
    caution: 'The official description does not establish Doom’s exact origin, motive or responsibility.',
  },
  {
    title: 'Does Doom believe he is saving everyone?',
    evidence: 'Across major comic stories, Doom often presents control as the price of safety and stability.',
    caution: 'This is an interpretation of recurring comic themes, not a confirmed description of the film’s version.',
  },
];

const sections = [
  ['origin', 'Origin'],
  ['mind', 'The Mind'],
  ['powers', 'Powers'],
  ['latveria', 'Latveria'],
  ['relationships', 'Relationships'],
  ['comics', 'Comics'],
  ['secret-wars', 'Secret Wars'],
  ['mcu', 'MCU'],
  ['showdown', 'Doomsday'],
  ['theories', 'Theory Lab'],
] as const;

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="max-w-3xl space-y-3">
      <p className="text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#A9C9B5] font-semibold">{eyebrow}</p>
      <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight">{title}</h2>
      <p className="text-sm sm:text-base leading-relaxed text-[#AAB5B0]">{description}</p>
    </div>
  );
}

function StatusTag({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'official' | 'comic' | 'theory' | 'neutral' }) {
  const styles = {
    official: 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200',
    comic: 'border-sky-300/25 bg-sky-300/10 text-sky-200',
    theory: 'border-amber-300/25 bg-amber-300/10 text-amber-200',
    neutral: 'border-white/10 bg-white/[0.04] text-[#C4CDC7]',
  };
  return <span className={'inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] ' + styles[tone]}>{children}</span>;
}

export function DoctorDoomView({ onBack }: { onBack: () => void }) {
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeAbility, setActiveAbility] = useState(0);
  const [activeRelationship, setActiveRelationship] = useState(0);
  const [expandedTheory, setExpandedTheory] = useState(0);
  const [spoilersVisible, setSpoilersVisible] = useState(false);
  const [activeSection, setActiveSection] = useState('origin');
  const [countdownVisible, setCountdownVisible] = useState(false);
  const [releaseDayActive, setReleaseDayActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    // Use the visitor's local calendar day: count down to Dec 18, show a
    // release-day state throughout Dec 18, then remove the banner on Dec 19.
    const releaseAt = new Date(2026, 11, 18, 0, 0, 0, 0).getTime();
    const releaseDayEnds = new Date(2026, 11, 19, 0, 0, 0, 0).getTime();
    let intervalId = 0;
    const updateCountdown = () => {
      const now = Date.now();
      if (now >= releaseDayEnds) {
        setCountdownVisible(false);
        setReleaseDayActive(false);
        if (intervalId) window.clearInterval(intervalId);
        return;
      }
      setCountdownVisible(true);
      if (now >= releaseAt) {
        setReleaseDayActive(true);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      setReleaseDayActive(false);
      const remaining = releaseAt - now;
      setTimeLeft({
        days: Math.floor(remaining / 86400000),
        hours: Math.floor((remaining % 86400000) / 3600000),
        minutes: Math.floor((remaining % 3600000) / 60000),
        seconds: Math.floor((remaining % 60000) / 1000),
      });
    };
    updateCountdown();
    intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  const playDoomsdaySting = () => {
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const audioContext = new AudioContextConstructor();
    const master = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    const now = audioContext.currentTime;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.16, now + 0.12);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    filter.connect(master);
    master.connect(audioContext.destination);

    [55, 82.41, 110].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const voiceGain = audioContext.createGain();
      oscillator.type = index === 2 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, now);
      oscillator.detune.setValueAtTime(index === 1 ? -7 : 0, now);
      voiceGain.gain.setValueAtTime(index === 2 ? 0.18 : 0.42, now);
      oscillator.connect(voiceGain);
      voiceGain.connect(filter);
      oscillator.start(now);
      oscillator.stop(now + 2.45);
    });
    window.setTimeout(() => { void audioContext.close(); }, 2800);
  };

  const jumpTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id === 'showdown' ? 'doom-showdown' : 'doom-' + id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <main className="doom-dossier relative z-10 min-h-screen overflow-hidden bg-[#070B09] text-[#EEF2ED]">
      <div className="pointer-events-none fixed inset-0 z-0 opacity-30" style={{ backgroundImage: 'radial-gradient(ellipse at 80% 12%, rgba(48,105,72,.24), transparent 34%), radial-gradient(ellipse at 8% 55%, rgba(37,73,53,.16), transparent 32%)' }} />
      <div className="relative z-10">
        <section className="doom-hero relative min-h-[720px] sm:min-h-[780px] flex items-end border-b border-emerald-100/10">
          <div className="absolute inset-0">
            <img src={gothicBackdrop} alt="" className="w-full h-full object-cover object-center opacity-45" />
            <div className="doom-steam-layer" aria-hidden="true"><span /><span /><span /><span /><span /><span /></div>
            <div className="doom-character-floaters" aria-hidden="true">
              <img src={astralPortrait} alt="" className="doom-character-floater doom-character-floater--one" />
              <img src={titaniumPortrait} alt="" className="doom-character-floater doom-character-floater--two" />
              <img src={pantherPortrait} alt="" className="doom-character-floater doom-character-floater--three" />
            </div>
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(4,9,6,.98)_0%,rgba(4,9,6,.84)_48%,rgba(4,9,6,.38)_100%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(0deg,#070B09_0%,transparent_44%,rgba(3,7,5,.22)_100%)]" />
            <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 72% 34%, rgba(132,183,145,.34), transparent 2px)', backgroundSize: '34px 34px' }} />
          </div>
          <div className="relative w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-14 pt-28 pb-16 sm:pb-20">
            <button onClick={onBack} className="doom-secondary mb-12 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium text-[#D5DDD6]">
              <ArrowLeft size={14} /> Back to MARVELVERSE
            </button>
            <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(260px,.65fr)] gap-10 items-end">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 mb-6">
                  <StatusTag tone="comic">Character dossier</StatusTag>
                  <StatusTag>Beginner guide</StatusTag>
                  <span className="text-[10px] uppercase tracking-[.22em] text-[#AAB5AD]">File LV-001 · Latveria</span>
                </div>
                <p className="text-xs sm:text-sm uppercase tracking-[.35em] text-[#B5CDBA] mb-4">Victor von Doom</p>
                <h1 className="font-display text-6xl sm:text-7xl lg:text-[112px] leading-[.88] tracking-[-.055em] text-white">DOCTOR<br /><span className="text-[#B8C9BB]">DOOM</span></h1>
                <p className="mt-7 max-w-2xl text-lg sm:text-xl text-[#D4DDD5] leading-relaxed">The man behind the mask. Genius scientist. Master of sorcery. Ruler of Latveria. One of Marvel’s most complicated adversaries.</p>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#9EAAA1]">Start at the beginning and discover why Victor von Doom believes the world needs his rule—and why that belief makes him so dangerous.</p>
                <button onClick={() => jumpTo('origin')} className="doom-primary mt-9 h-11 inline-flex items-center gap-3 rounded-lg px-6 text-sm font-semibold transition-colors">
                  Begin the dossier <ArrowDown size={16} />
                </button>
              </div>
              <aside className="rounded-2xl border border-emerald-100/15 bg-[#09110C]/75 backdrop-blur-md p-5 sm:p-6">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-[10px] uppercase tracking-[.24em] text-[#9FB6A3]">Identity record</span>
                  <Fingerprint size={18} className="text-[#A9C9B5]" />
                </div>
                <dl className="space-y-4 text-sm">
                  <div><dt className="text-xs text-[#87968A]">Birth name</dt><dd className="mt-1 text-white">Victor von Doom</dd></div>
                  <div><dt className="text-xs text-[#87968A]">Known as</dt><dd className="mt-1 text-white">Doctor Doom</dd></div>
                  <div><dt className="text-xs text-[#87968A]">First appearance</dt><dd className="mt-1 text-white">Fantastic Four #5 · 1962</dd></div>
                  <div><dt className="text-xs text-[#87968A]">Nation</dt><dd className="mt-1 text-white">Latveria · Fictional country</dd></div>
                  <div><dt className="text-xs text-[#87968A]">Creators</dt><dd className="mt-1 text-white">Stan Lee and Jack Kirby</dd></div>
                </dl>
                <div className="mt-6 border-t border-white/10 pt-4 flex items-center gap-2 text-[10px] uppercase tracking-[.16em] text-[#A9C9B5]"><LockKeyhole size={13} /> Archive classification · Open</div>
              </aside>
            </div>
            <div className="mt-16 flex flex-wrap gap-x-7 gap-y-3 text-[10px] uppercase tracking-[.18em] text-[#9DA99F]">
              <span className="inline-flex items-center gap-2"><FlaskConical size={13} /> Science</span>
              <span className="inline-flex items-center gap-2"><WandSparkles size={13} /> Sorcery</span>
              <span className="inline-flex items-center gap-2"><Crown size={13} /> Sovereignty</span>
              <span className="inline-flex items-center gap-2"><Swords size={13} /> Rivalry</span>
            </div>
          </div>
        </section>

        <nav aria-label="Doctor Doom dossier sections" className="sticky top-16 z-30 border-b border-white/10 bg-[#080D0A]/95 backdrop-blur-xl">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 flex gap-2 overflow-x-auto py-3 scrollbar-hide">
            {sections.map(([id, label]) => (
              <button key={id} onClick={() => jumpTo(id)} className={'shrink-0 rounded-full px-3.5 py-2 text-[11px] transition-colors ' + (activeSection === id ? 'bg-[#42B875] text-[#041109]' : 'text-[#B6CBB9] hover:bg-emerald-400/10 hover:text-[#E9FFF0]')}>
                {label}
              </button>
            ))}
          </div>
        </nav>

        <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-10 py-20 space-y-28">
          <section id="doom-origin" data-analytics-section="Doctor Doom origin" className="scroll-mt-36 space-y-10">
            <SectionHeading eyebrow="01 · The beginning" title="Before the mask, there was Victor." description="Doctor Doom did not appear fully formed. His origin is a story of loss, extraordinary talent, wounded pride and decisions that changed his life. The comics have retold parts of it differently, so this is a beginner-friendly overview of the recurring foundations." />
            <div className="grid lg:grid-cols-[.72fr_1.28fr] gap-6">
              <div className="rounded-2xl border border-white/10 bg-[#0D1510] p-6 sm:p-8">
                <p className="text-xs uppercase tracking-[.2em] text-[#A9C9B5]">The turning point</p>
                <h3 className="mt-4 font-display text-3xl text-white">A warning ignored.</h3>
                <p className="mt-4 text-sm leading-relaxed text-[#AAB5AD]">Reed Richards notices a flaw in Victor’s experimental machine. Victor refuses to accept the warning. The experiment fails, and Victor’s face is scarred.</p>
                <p className="mt-4 text-sm leading-relaxed text-[#AAB5AD]">The tragedy is not simply that an experiment went wrong. It is that Victor cannot accept his own responsibility.</p>
                <div className="mt-7 rounded-xl border border-emerald-100/10 bg-emerald-100/[.04] p-4">
                  <p className="text-[10px] uppercase tracking-[.18em] text-[#A9C9B5]">Why it matters</p>
                  <p className="mt-2 text-sm text-[#D7E0D8]">Doom’s greatest strength—his certainty in his own genius—can also become his greatest weakness.</p>
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0D1510] p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3 mb-6">
                  <div><p className="text-xs uppercase tracking-[.2em] text-[#A9C9B5]">Origin timeline</p><p className="mt-1 text-xs text-[#87968A]">Select a chapter to explore</p></div>
                  <span className="text-[10px] text-[#7F8E82]">COMIC HISTORY</span>
                </div>
                <div className="grid sm:grid-cols-[190px_1fr] gap-5">
                  <div className="space-y-2">
                    {chapters.map((chapter, index) => (
                      <button key={chapter.title} onClick={() => setActiveChapter(index)} aria-pressed={activeChapter === index} className={'doom-selectable w-full rounded-lg border px-3 py-3 text-left transition-colors ' + (activeChapter === index ? 'border-emerald-300/50 bg-emerald-400/10 text-white' : 'border-white/8 text-[#B6CBB9]')}>
                        <span className="block text-[9px] uppercase tracking-[.16em] text-[#91A998]">0{index + 1} · {chapter.era}</span>
                        <span className="mt-1 block text-xs font-medium">{chapter.title}</span>
                      </button>
                    ))}
                  </div>
                  <div className="min-h-[250px] rounded-xl bg-[#080E0A] border border-white/8 p-5 sm:p-6">
                    <span className="text-[10px] uppercase tracking-[.2em] text-[#91B69B]">Chapter 0{activeChapter + 1}</span>
                    <h3 className="mt-3 font-display text-2xl text-white">{chapters[activeChapter].title}</h3>
                    <p className="mt-4 text-sm leading-relaxed text-[#B5C0B7]">{chapters[activeChapter].summary}</p>
                    <div className="mt-5 border-t border-white/10 pt-4"><p className="text-[10px] uppercase tracking-[.16em] text-[#91B69B]">Why this matters</p><p className="mt-2 text-sm leading-relaxed text-[#D4DDD5]">{chapters[activeChapter].why}</p></div>
                    <div className="mt-5 flex justify-between">
                      <button disabled={activeChapter === 0} onClick={() => setActiveChapter((v) => Math.max(0, v - 1))} className="text-xs text-[#AAB5AD] disabled:opacity-30 hover:text-white">Previous</button>
                      <button disabled={activeChapter === chapters.length - 1} onClick={() => setActiveChapter((v) => Math.min(chapters.length - 1, v + 1))} className="inline-flex items-center gap-1 text-xs text-[#C9DDCD] disabled:opacity-30 hover:text-white">Next chapter <ChevronRight size={13} /></button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="doom-mind" data-analytics-section="Doctor Doom psychology" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="02 · The psychology" title="A villain who thinks he is the answer." description="Doom’s motivation is not simply destruction. He believes his intelligence and authority make him uniquely qualified to impose order. That conviction can make him persuasive—and terrifying." />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                ['Pride', 'He struggles to accept that anyone could be his equal or superior.'],
                ['Control', 'He believes order and security justify extraordinary authority.'],
                ['Grief', 'His family history and losses shape many of his ambitions.'],
                ['Ambition', 'He wants to prove that his vision can surpass everyone else’s.'],
                ['Intellect', 'He plans, invents and adapts at a level few can match.'],
                ['Contradiction', 'He may protect people while denying them the freedom to choose.'],
              ].map(([title, text]) => <article key={title} className="rounded-xl border border-white/10 bg-[#0D1510] p-5"><p className="text-[10px] uppercase tracking-[.2em] text-[#91B69B]">Character trait</p><h3 className="mt-3 font-display text-2xl text-white">{title}</h3><p className="mt-2 text-sm leading-relaxed text-[#AAB5AD]">{text}</p></article>)}
            </div>
            <div className="rounded-2xl border border-emerald-100/15 bg-[linear-gradient(120deg,rgba(30,66,43,.34),rgba(10,17,12,.8))] p-6 sm:p-8">
              <p className="text-[10px] uppercase tracking-[.2em] text-[#A9C9B5]">The central question</p>
              <p className="mt-3 font-display text-2xl sm:text-3xl text-white">If someone can create peace by taking away freedom, is that really a better world?</p>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#AAB5AD]">This tension is at the heart of many Doctor Doom stories. Understanding it is more useful than memorising a list of powers.</p>
            </div>
          </section>

          <section id="doom-powers" data-analytics-section="Doctor Doom powers" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="03 · Capabilities" title="Science. Sorcery. Strategy." description="Doom’s unusual advantage is that he combines advanced technology with mystical knowledge. Select a capability to understand what it does and where its limits are." />
            <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-5">
              <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {abilities.map((ability, index) => {
                  const Icon = ability.icon;
                  return <button key={ability.name} onClick={() => setActiveAbility(index)} aria-pressed={activeAbility === index} className={'doom-selectable flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ' + (activeAbility === index ? 'border-emerald-300/50 bg-emerald-400/10' : 'border-white/10 bg-[#0D1510]')}>
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-100/[.08] text-[#B8D3BE]"><Icon size={18} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm text-white">{ability.name}</span><span className="block mt-1 text-[10px] uppercase tracking-[.16em] text-[#8FA295]">{ability.category}</span></span>
                    <ChevronRight size={15} className="text-[#829087]" />
                  </button>;
                })}
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0D1510] p-6 sm:p-8 min-h-[320px]">
                <span className="text-[10px] uppercase tracking-[.2em] text-[#91B69B]">{abilities[activeAbility].category} · Capability file</span>
                <h3 className="mt-4 font-display text-3xl sm:text-4xl text-white">{abilities[activeAbility].name}</h3>
                <p className="mt-5 text-sm leading-relaxed text-[#C1CBC3]">{abilities[activeAbility].description}</p>
                <div className="mt-8 rounded-xl border border-amber-200/15 bg-amber-100/[.04] p-5"><p className="text-[10px] uppercase tracking-[.18em] text-amber-200/80">Keep in mind</p><p className="mt-2 text-sm leading-relaxed text-[#C6C8BD]">{abilities[activeAbility].limitation}</p></div>
              </div>
            </div>
          </section>

          <section id="doom-latveria" data-analytics-section="Latveria" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="04 · The kingdom" title="Latveria is more than a hideout." description="Latveria is a fictional European nation ruled by Doom. His status as a monarch gives him political power and resources that ordinary villains do not have." />
            <div className="grid lg:grid-cols-[1.15fr_.85fr] gap-5">
              <div className="relative overflow-hidden rounded-2xl border border-white/10 min-h-[330px] bg-[#101912]">
                <img src={gothicBackdrop} alt="Gothic castle atmosphere representing Castle Doom" className="absolute inset-0 h-full w-full object-cover opacity-45" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#08100B]/95 via-[#08100B]/55 to-transparent" />
                <div className="relative p-7 sm:p-9 max-w-lg">
                  <span className="text-[10px] uppercase tracking-[.24em] text-[#B8D3BE]">The seat of power</span>
                  <h3 className="mt-4 font-display text-4xl text-white">Castle Doom</h3>
                  <p className="mt-4 text-sm leading-relaxed text-[#C2CCC4]">The fortress associated with Doom’s rule and scientific and mystical work. It represents both his authority and his isolation.</p>
                </div>
              </div>
              <div className="grid gap-3">
                {[
                  ['A sovereign state', 'Doom commands a country, not just a secret base.'],
                  ['Technology and resources', 'Latveria gives him infrastructure and national resources.'],
                  ['A complicated ruler', 'Some stories show citizens who value stability; others emphasise repression and fear.'],
                ].map(([title, text]) => <div key={title} className="rounded-xl border border-white/10 bg-[#0D1510] p-5"><h3 className="text-sm font-semibold text-white">{title}</h3><p className="mt-2 text-sm leading-relaxed text-[#AAB5AD]">{text}</p></div>)}
              </div>
            </div>
          </section>

          <section id="doom-relationships" data-analytics-section="Doctor Doom relationships" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="05 · People around Doom" title="Every great mind needs a rival." description="Doom’s relationships reveal different sides of his character. Choose a person to explore the connection. These are comic-book relationships; the MCU may interpret them differently." />
            <div className="grid lg:grid-cols-[.72fr_1.28fr] gap-5">
              <div className="space-y-2">
                {relationships.map((person, index) => <button key={person.name} onClick={() => setActiveRelationship(index)} aria-pressed={activeRelationship === index} className={'doom-selectable w-full rounded-xl border px-4 py-3.5 text-left transition-colors ' + (activeRelationship === index ? 'border-emerald-300/50 bg-emerald-400/10' : 'border-white/10 bg-[#0D1510]')}><span className="block text-sm text-white">{person.name}</span><span className="mt-1 block text-[10px] text-[#8FA295]">{person.role}</span></button>)}
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#0D1510] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-[10px] uppercase tracking-[.2em] text-[#91B69B]">Relationship file</span><StatusTag tone={relationships[activeRelationship].tone === 'RIVAL' ? 'theory' : 'neutral'}>{relationships[activeRelationship].tone}</StatusTag></div>
                <h3 className="mt-5 font-display text-3xl sm:text-4xl text-white">{relationships[activeRelationship].name}</h3>
                <p className="mt-2 text-xs text-[#91A095]">{relationships[activeRelationship].role}</p>
                <p className="mt-6 text-sm leading-relaxed text-[#C0CAC2]">{relationships[activeRelationship].detail}</p>
              </div>
            </div>
          </section>

          <section id="doom-comics" data-analytics-section="Doctor Doom comic reading guide" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="06 · Read the comics" title="A beginner’s reading path." description="You do not need to read decades of comics to understand Doom. Start with his first appearance, then follow these selected stories for his origin, worldview and most significant power shift." />
            <div className="space-y-3">
              {reading.map((item, index) => <article key={item.title} className="grid sm:grid-cols-[58px_1fr_auto] gap-4 items-center rounded-xl border border-white/10 bg-[#0D1510] p-5">
                <div className="grid h-12 w-12 place-items-center rounded-lg bg-emerald-100/[.07] font-display text-xl text-[#B8D3BE]">0{index + 1}</div>
                <div><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold text-white">{item.title}</h3><StatusTag tone="comic">{item.level}</StatusTag></div><p className="mt-1 text-xs text-[#829087]">{item.year}</p><p className="mt-2 text-sm leading-relaxed text-[#AAB5AD]">{item.note}</p></div>
                <BookOpen size={19} className="hidden sm:block text-[#8DA895]" />
              </article>)}
            </div>
            <p className="text-xs leading-relaxed text-[#7F8C82]">Publication years identify the recommended editions or storylines. Reading availability varies by region and service. MARVELVERSE does not host or distribute comic-book scans.</p>
          </section>

          <section id="doom-secret-wars" data-analytics-section="Doctor Doom Secret Wars" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="07 · The multiverse" title="God Emperor Doom and Battleworld." description="One of the most important modern Doom stories is Secret Wars (2015). To understand why it matters, first understand the simple ideas behind a multiverse crisis." />
            <div className="grid md:grid-cols-3 gap-3">
              {[
                ['01', 'The multiverse', 'Imagine many separate universes, each with its own history and versions of people.'],
                ['02', 'An incursion', 'In Marvel’s comics, an incursion is a catastrophic event in which two universes collide and threaten one another.'],
                ['03', 'Battleworld', 'In the 2015 story, Doom becomes God Emperor and rules a world assembled from remnants of destroyed realities.'],
              ].map(([number, title, text]) => <article key={number} className="rounded-xl border border-white/10 bg-[#0D1510] p-6"><span className="font-display text-4xl text-[#718E78]">{number}</span><h3 className="mt-4 font-display text-2xl text-white">{title}</h3><p className="mt-3 text-sm leading-relaxed text-[#AAB5AD]">{text}</p></article>)}
            </div>
            <div className="rounded-2xl border border-emerald-100/15 bg-[#0C140F] p-6 sm:p-8">
              <div className="flex items-center gap-2 text-[#B8D3BE]"><Crown size={18} /><span className="text-[10px] uppercase tracking-[.2em]">God Emperor Doom</span></div>
              <h3 className="mt-4 font-display text-3xl sm:text-4xl text-white">The world according to Doom.</h3>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#B7C2B9]">Doom’s rule over Battleworld shows his deepest contradiction: he can preserve a version of reality, but he does so through absolute control. The story asks whether a world that survives under tyranny can truly be called saved.</p>
              <p className="mt-4 text-xs text-[#87968A]">Comic continuity: Secret Wars (2015). This is not confirmation that the film will reproduce the same storyline.</p>
            </div>
          </section>

          <section id="doom-mcu" data-analytics-section="Doctor Doom MCU" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="08 · Marvel Studios" title="Doctor Doom enters the MCU." description="This section separates what Marvel has announced from what fans are still trying to work out. The film’s story should not be inferred from comic-book similarities alone." />
            <div className="rounded-2xl border border-emerald-100/15 bg-[linear-gradient(120deg,rgba(31,65,43,.3),rgba(9,15,11,.95))] p-6 sm:p-9">
              <div className="flex flex-wrap items-center gap-2"><StatusTag tone="official">Officially announced</StatusTag><span className="text-[10px] uppercase tracking-[.18em] text-[#A3B0A5]">Marvel Studios</span></div>
              <h3 className="mt-5 font-display text-3xl sm:text-5xl text-white">Robert Downey Jr.<br /><span className="text-[#B8D3BE]">as Victor von Doom.</span></h3>
              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#C1CBC3]">Marvel Studios announced Robert Downey Jr. as Victor von Doom for Avengers: Doomsday. This is a separate character role from Tony Stark. The casting announcement itself does not explain Doom’s origin or reveal a hidden connection between the two characters.</p>
              <div className="mt-7 grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-[.18em] text-[#91B69B]">Film</p><p className="mt-2 text-lg text-white">Avengers: Doomsday</p><p className="mt-1 text-xs text-[#AAB5AD]">Marvel Studios</p></div>
                <div className="rounded-xl border border-white/10 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-[.18em] text-[#91B69B]">Announced release date</p><p className="mt-2 text-lg text-white">December 18, 2026</p><p className="mt-1 text-xs text-[#AAB5AD]">Check official listings for changes</p></div>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <article className="rounded-xl border border-emerald-200/20 bg-emerald-100/[.04] p-6"><div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-200" /><StatusTag tone="official">Confirmed</StatusTag></div><h3 className="mt-4 text-lg text-white">What we can say</h3><ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#B7C2B9] list-disc pl-5"><li>Robert Downey Jr. has been announced as Victor von Doom.</li><li>The film brings heroes from three distinct universes into an existential conflict, according to the official synopsis.</li><li>Doom is a major character focus for this dossier.</li></ul></article>
              <article className="rounded-xl border border-amber-200/20 bg-amber-100/[.035] p-6"><div className="flex items-center gap-2"><Sparkles size={16} className="text-amber-200" /><StatusTag tone="theory">Not confirmed</StatusTag></div><h3 className="mt-4 text-lg text-white">What remains unknown</h3><ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#B7C2B9] list-disc pl-5"><li>Whether Doom is connected to Tony Stark in-story.</li><li>His exact MCU origin and home universe.</li><li>His full motivation and the film’s ending.</li><li>Whether Battleworld will appear in the same form as the comics.</li></ul></article>
            </div>
            <button onClick={() => setSpoilersVisible((v) => !v)} className="doom-secondary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs text-[#D4DDD5]"><ChevronDown size={14} className={spoilersVisible ? 'rotate-180' : ''} /> {spoilersVisible ? 'Hide spoiler policy' : 'Show spoiler policy'}</button>
            {spoilersVisible && <div className="rounded-xl border border-white/10 bg-[#0D1510] p-5 text-sm leading-relaxed text-[#AAB5AD]">This dossier currently focuses on public announcements and comic-book context. Future trailer observations and post-release plot explanations will be placed behind explicit spoiler warnings and labelled with their source and publication date.</div>}
          </section>


          <section id="doom-showdown" data-analytics-section="Avengers Doomsday teams and posters" className="doom-showdown scroll-mt-36 space-y-10">
            <div className="max-w-3xl space-y-3">
              <p className="text-[10px] sm:text-xs uppercase tracking-[.28em] text-[#A9C9B5] font-semibold">09 · The coming collision</p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight">Two sides. One Doomsday.</h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#AAB5B0]">Step into the conflict through official Marvel Studios imagery: Doom’s Latverian circle on one side, the heroes gathering across universes on the other.</p>
            </div>

            {countdownVisible && (
              <div className="doom-countdown-panel" data-analytics-section="Doomsday release countdown">
                <div className="doom-countdown-atmosphere" aria-hidden="true" />
                <div className="relative z-10 flex flex-col items-center text-center">
                  <span className="doom-countdown-kicker">THE FINAL COUNTDOWN</span>
                  <h3 className="mt-3 font-display text-3xl sm:text-5xl text-white tracking-tight">AVENGERS: <span>DOOMSDAY</span></h3>
                  <p className="mt-3 text-xs sm:text-sm text-[#C1D0C5]">The multiverse collision begins · 18 December 2026</p>
                  {releaseDayActive ? (
                    <div className="doom-countdown-release" role="status">
                      <span>IT'S DOOMSDAY</span>
                      <small>NOW IN THEATRES · 18 DECEMBER 2026</small>
                    </div>
                  ) : (
                    <div className="doom-countdown-clock" role="timer" aria-label={`${timeLeft.days} days, ${timeLeft.hours} hours, ${timeLeft.minutes} minutes and ${timeLeft.seconds} seconds until the release date`}>
                      {([
                        ['DAYS', timeLeft.days],
                        ['HOURS', timeLeft.hours],
                        ['MINUTES', timeLeft.minutes],
                        ['SECONDS', timeLeft.seconds],
                      ] as const).map(([label, value]) => (
                        <div className="doom-countdown-unit" key={label}>
                          <span>{String(value).padStart(2, '0')}</span>
                          <small>{label}</small>
                        </div>
                      ))}
                    </div>
                  )}
                  <button type="button" onClick={playDoomsdaySting} className="doom-countdown-sound">
                    <Volume2 size={15} /> Play cinematic sound
                  </button>
                  <p className="mt-3 text-[10px] text-[#82958A]">Sound is optional and plays only when you press the button.</p>
                </div>
              </div>
            )}

            <div className="doom-showdown-stage">
              <article className="doom-faction doom-faction--doom">
                <div className="doom-faction-image">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_movies_avengersdoomsday_d23update_poster_8c2ab836.jpeg?region=0%2C0%2C1300%2C730" alt="Official Avengers: Doomsday Doctor Doom poster in green stained-glass light" loading="lazy" />
                  <div className="doom-faction-shade" />
                  <span className="doom-faction-kicker">THE SOVEREIGN OF LATVERIA</span>
                  <h3>TEAM <span>DOOM</span></h3>
                  <p>Victor von Doom · The Latverian Witches</p>
                </div>
                <div className="doom-faction-support">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_disneymovies_avengers_doomsday_15_409f5c7c.jpeg?region=0%2C0%2C1300%2C730" alt="The Latverian Witches in Avengers: Doomsday" loading="lazy" />
                  <div><span>LATVERIAN CIRCLE</span><p>Mystery surrounds Doom’s masked followers. Their full role in the story is for the film to reveal.</p></div>
                </div>
              </article>

              <div className="doom-showdown-versus" aria-hidden="true"><span>VS</span><i /></div>

              <article className="doom-faction doom-faction--heroes">
                <div className="doom-faction-image">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_disneymovies_avengers_doomsday_1_9269927f.jpeg?region=0%2C0%2C1300%2C730" alt="Official Avengers: Doomsday ensemble image featuring heroes from across Marvel teams" loading="lazy" />
                  <div className="doom-faction-shade" />
                  <span className="doom-faction-kicker">ALLIES FROM THREE UNIVERSES</span>
                  <h3>THE <span>AVENGERS</span></h3>
                  <p>Avengers · Fantastic Four · X-Men and allies</p>
                </div>
                <div className="doom-faction-support doom-faction-support--heroes">
                  <div><span>THE HEROIC ALLIANCE</span><p>Familiar heroes and unexpected allies face an existential threat together. The official film synopsis confirms heroes from three distinct universes.</p></div>
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_movies_avengersdoomsday_final_poster_53e86aac.jpeg?region=0%2C0%2C1300%2C730" alt="Official close-up Avengers: Doomsday Doctor Doom mask poster" loading="lazy" />
                </div>
              </article>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-[10px] uppercase tracking-[.22em] text-[#9DB9A4]">Official key art</p><h3 className="mt-2 font-display text-2xl sm:text-3xl text-white">The Doomsday poster vault</h3></div>
                <span className="text-[10px] uppercase tracking-[.14em] text-[#7F9184]">Marvel Studios · Official imagery</span>
              </div>
              <div className="doom-poster-gallery">
                <a className="doom-poster-card" href="https://movies.disney.com/avengers-doomsday" target="_blank" rel="noreferrer">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_movies_avengersdoomsday_d23update_poster_8c2ab836.jpeg?region=0%2C0%2C1300%2C730" alt="Doctor Doom before green stained glass official poster" loading="lazy" />
                  <span>Doom · Stained glass</span>
                </a>
                <a className="doom-poster-card" href="https://movies.disney.com/avengers-doomsday" target="_blank" rel="noreferrer">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_movies_avengersdoomsday_drdoom_poster_2f49df7d.jpeg?region=0%2C0%2C1300%2C730" alt="Doctor Doom in front of an ornate tapestry official poster" loading="lazy" />
                  <span>Doom · The throne room</span>
                </a>
                <a className="doom-poster-card" href="https://movies.disney.com/avengers-doomsday" target="_blank" rel="noreferrer">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_movies_avengersdoomsday_final_poster_53e86aac.jpeg?region=0%2C0%2C1300%2C730" alt="Close-up Doctor Doom mask official poster" loading="lazy" />
                  <span>Doom · Behind the mask</span>
                </a>
                <a className="doom-poster-card" href="https://movies.disney.com/avengers-doomsday" target="_blank" rel="noreferrer">
                  <img src="https://lumiere-a.akamaihd.net/v1/images/g_movies_avengersdoomsday_teaser_poster_2953f540.jpeg?region=0%2C0%2C1300%2C730" alt="Avengers Doomsday green stained glass emblem teaser poster" loading="lazy" />
                  <span>Avengers · The warning</span>
                </a>
              </div>
              <p className="text-xs leading-relaxed text-[#7F8C82]">Artwork and character photography are served from Disney’s official Avengers: Doomsday gallery. Select a poster to open the official film page. © Marvel Studios.</p>
            </div>
          </section>

          <section id="doom-theories" data-analytics-section="Doctor Doom theory lab" className="scroll-mt-36 space-y-9">
            <SectionHeading eyebrow="09 · Evidence room" title="The theory lab." description="These are questions worth exploring—not leaks, spoilers or confirmed plot details. Open a theory to see its supporting context and what we still do not know." />
            <div className="space-y-3">
              {theories.map((theory, index) => <article key={theory.title} className="overflow-hidden rounded-xl border border-white/10 bg-[#0D1510]">
                <button onClick={() => setExpandedTheory(expandedTheory === index ? -1 : index)} className="flex w-full items-center gap-4 p-5 text-left">
                  <span className="font-display text-2xl text-[#77947E]">0{index + 1}</span>
                  <span className="min-w-0 flex-1"><span className="block text-sm sm:text-base text-white">{theory.title}</span><span className="mt-1 block text-[10px] uppercase tracking-[.15em] text-amber-200/70">Speculation · Not confirmed</span></span>
                  <ChevronDown size={17} className={'text-[#AAB5AD] transition-transform ' + (expandedTheory === index ? 'rotate-180' : '')} />
                </button>
                {expandedTheory === index && <div className="grid sm:grid-cols-2 gap-4 border-t border-white/10 p-5">
                  <div><p className="text-[10px] uppercase tracking-[.17em] text-emerald-200/80">Why fans consider it</p><p className="mt-2 text-sm leading-relaxed text-[#B8C3BA]">{theory.evidence}</p></div>
                  <div><p className="text-[10px] uppercase tracking-[.17em] text-amber-200/80">What we cannot claim</p><p className="mt-2 text-sm leading-relaxed text-[#B8C3BA]">{theory.caution}</p></div>
                </div>}
              </article>)}
            </div>
          </section>

          <section data-analytics-section="Doctor Doom sources" className="rounded-2xl border border-white/10 bg-[#0D1510] p-6 sm:p-8 space-y-5">
            <div><p className="text-[10px] uppercase tracking-[.2em] text-[#91B69B]">Editorial standard</p><h2 className="mt-2 font-display text-2xl sm:text-3xl text-white">Facts, comics and theories stay separate.</h2><p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#AAB5AD]">Comic stories can differ across eras and continuities. MCU details should be sourced to official announcements. Interpretations and fan theories are labelled clearly so beginners can tell what is known and what is speculation.</p></div>
            <div className="flex flex-wrap gap-2"><StatusTag tone="official">Official MCU</StatusTag><StatusTag tone="comic">Comic continuity</StatusTag><StatusTag tone="theory">Fan theory</StatusTag><StatusTag>Unverified</StatusTag></div>
            <div className="grid sm:grid-cols-2 gap-3">
              <a href="https://www.marvel.com/characters/doctor-doom-victor-von-doom" target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-4 py-3 text-sm text-[#D4DDD5] hover:border-emerald-200/40"><span>Marvel · Doctor Doom character profile</span><ArrowUpRight size={15} /></a>
              <a href="https://www.marvel.com/comics" target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-4 py-3 text-sm text-[#D4DDD5] hover:border-emerald-200/40"><span>Marvel · Official comics catalogue</span><ArrowUpRight size={15} /></a>
              <a href="https://www.marvel.com/movies/avengers-doomsday" target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-4 py-3 text-sm text-[#D4DDD5] hover:border-emerald-200/40"><span>Marvel · Avengers: Doomsday</span><ArrowUpRight size={15} /></a>
              <a href="https://www.marvel.com/articles" target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-4 py-3 text-sm text-[#D4DDD5] hover:border-emerald-200/40"><span>Marvel · Official news and announcements</span><ArrowUpRight size={15} /></a>
            </div>
          </section>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/10 pt-8">
            <div><p className="text-[10px] uppercase tracking-[.2em] text-[#91B69B]">End of dossier</p><p className="mt-2 text-sm text-[#AAB5AD]">You now know the man behind the mask. Explore the wider multiverse next.</p></div>
            <button onClick={onBack} className="doom-secondary inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm text-white">Return to MARVELVERSE <ArrowUpRight size={15} /></button>
          </div>
        </div>
      </div>
    </main>
  );
}

export default DoctorDoomView;
