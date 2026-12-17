import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Clapperboard,
  Orbit,
  UserRound,
  Gem,
  FastForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTERS, MOVIES, UNIVERSE_BY_ID, UNIVERSES } from '../data';
import { resolveMoviePosterSrc } from '../data/visualAssetRegistry';
import type { HoveredPortalInfo } from '../engine/three/MultiverseSceneManager';
import type { Character } from '../types/multiverse';

interface CinematicHomeViewProps {
  featuredCharacter: Character;
  hoveredPortal: HoveredPortalInfo | null;
  reducedMotion: boolean;
  introCompleted: boolean;
  audioEnabled: boolean;
  onCompleteIntro: () => void;
  onSelectFeaturedCharacter: (character: Character) => void;
  onEnterMultiverse: () => void;
  onOpenWatchGuide: () => void;
  onOpenInfinityStones: () => void;
  onOpenDoomsdayPath: () => void;
  onStartGuidedJourney: () => void;
  onInspectCharacter: (characterId: string) => void;
  onToggleAudio: () => void;
}

const AVENGERS_POSTER_TEAMS = [
  { id: 'original-six', title: 'THE AVENGERS', subtitle: 'The team that started it all', movieId: 'the-avengers-2012', leadId: 'iron-man' },
  { id: 'infinity-war', title: 'INFINITY WAR', subtitle: 'A universe at stake', movieId: 'avengers-infinity-war-2018', leadId: 'thor' },
  { id: 'endgame', title: 'ENDGAME', subtitle: 'Whatever it takes', movieId: 'avengers-endgame-2019', leadId: 'captain-america' },
] as const;

const FEATURED_GATEWAY_IDS = [
  'doctor-strange',
  'iron-man',
  'captain-america',
  'thor',
  'spider-man',
  'scarlet-witch',
  'black-panther',
  'wolverine',
  'deadpool',
];

export function CinematicHomeView({
  featuredCharacter,
  hoveredPortal,
  reducedMotion,
  introCompleted,
  audioEnabled,
  onCompleteIntro,
  onSelectFeaturedCharacter,
  onEnterMultiverse,
  onOpenWatchGuide,
  onOpenInfinityStones,
  onOpenDoomsdayPath,
  onStartGuidedJourney,
  onInspectCharacter,
  onToggleAudio,
}: CinematicHomeViewProps) {
  const [phase, setPhase] = useState<number>(introCompleted || reducedMotion ? 3 : 0);
  const [dockOpen, setDockOpen] = useState(false);

  useEffect(() => {
    if (introCompleted || reducedMotion) {
      setPhase(3);
      return;
    }
    const t1 = window.setTimeout(() => setPhase(1), 500);
    const t2 = window.setTimeout(() => setPhase(2), 1450);
    const t3 = window.setTimeout(() => {
      setPhase(3);
      onCompleteIntro();
    }, 2400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [introCompleted, reducedMotion, onCompleteIntro]);

  const universe = UNIVERSE_BY_ID[featuredCharacter.universeId];
  const featuredGateways = FEATURED_GATEWAY_IDS.map((id) =>
    CHARACTERS.find((c) => c.id === id),
  ).filter((c): c is Character => Boolean(c));

  return (
    <main className="relative z-10 min-h-[100svh] flex flex-col justify-start pointer-events-none pt-20 pb-10 sm:pb-12 px-4 sm:px-8">
      {/* Top Editorial Framing — Keeps Center 3D Portal 100% Unobstructed */}
      <div className="mx-auto w-full max-w-[1440px] flex flex-col items-center text-center mt-2 sm:mt-4">
        <AnimatePresence>
          {phase < 3 && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setPhase(3);
                onCompleteIntro();
              }}
              className="pointer-events-auto mb-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#080D1A]/85 border border-white/12 text-xs font-medium text-[#A8B3C7] hover:text-white hover:border-white/30 transition-colors cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Skip Intro</span>
            </motion.button>
          )}
        </AnimatePresence>

        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: phase >= 1 ? 1 : 0, y: phase >= 1 ? 0 : 12 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2"
        >
          <p className="text-xs sm:text-sm tracking-[0.24em] uppercase text-[#A8B3C7]">
            Interactive 3D Observatory · {UNIVERSES.length} Film Realities · {MOVIES.length} Theatrical Films · {CHARACTERS.length} Heroes
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[0.14em] text-white text-balance-safe drop-shadow-[0_4px_24px_rgba(4,6,11,0.9)]">
            MARVELVERSE
          </h1>
          <p className="text-xs sm:text-sm text-[#B8C4D8] max-w-2xl mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Start with the MCU watch guide, prepare for Avengers: Doomsday, or explore how separate Marvel film universes connect across the multiverse.
          </p>
        </motion.div>
      </div>

      {/* Dedicated hero-animation safe zone. No cards, captions, or buttons may enter this area. */}
      <div
        aria-hidden="true"
        className="h-[58svh] sm:h-[62svh] shrink-0 pointer-events-none"
      />

      {/* Contextual Hover Tooltip strictly when hovering the 3D Portal */}
      <AnimatePresence>
        {hoveredPortal && phase >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.18 }}
            className="hidden sm:block fixed left-1/2 -translate-x-1/2 top-[27%] z-20 pointer-events-none px-4 py-2 rounded-lg bg-[#070C18]/90 border border-[#38BDF8]/35 text-center"
          >
            <p className="font-display text-sm tracking-wider text-white">
              {hoveredPortal.label}
            </p>
            <p className="text-xs text-[#A8B3C7] mt-0.5">
              {hoveredPortal.sublabel} · {hoveredPortal.meta} · Click gateway to enter
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clear first-time visitor journeys */}
      <section className="mx-auto w-full max-w-[1080px] pointer-events-auto space-y-5" aria-labelledby="journey-heading" data-analytics-section="Choose your Marvelverse journey">
        <div className="text-center space-y-2">
          <p className="text-[10px] sm:text-xs font-semibold tracking-[0.24em] uppercase text-[#38BDF8]">YOUR ADVENTURE STARTS HERE</p>
          <h2 id="journey-heading" className="font-display text-2xl sm:text-3xl font-semibold tracking-wide text-white">How do you want to explore Marvel?</h2>
          <p className="text-xs sm:text-sm text-[#B8C4D8] max-w-2xl mx-auto">Choose a starting point. Each path explains what you’ll discover next.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button type="button" onClick={onOpenWatchGuide} data-analytics-event="landing_journey_click" data-analytics-label="Start with Watch Guide" className="group relative min-h-[190px] overflow-hidden rounded-xl border border-[#38BDF8]/45 bg-gradient-to-br from-[#10283A]/95 to-[#080E1C]/95 p-4 sm:p-5 text-left shadow-[0_0_30px_rgba(56,189,248,0.10)] transition hover:-translate-y-1 hover:border-[#7DD3FC] hover:shadow-[0_0_32px_rgba(56,189,248,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]">
            <motion.div aria-hidden="true" className="pointer-events-none absolute right-5 top-5 grid h-24 w-24 place-items-center rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/[0.06] text-[#7DD3FC] shadow-[0_0_35px_rgba(56,189,248,0.12)]" animate={reducedMotion ? undefined : { y: [0, -7, 0], rotate: [0, 5, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}><div className="absolute inset-2 rounded-full border border-dashed border-[#7DD3FC]/30" /><Clapperboard className="h-10 w-10" strokeWidth={1.2} /><motion.span className="absolute -right-1 top-3 h-2 w-2 rounded-full bg-[#7DD3FC] shadow-[0_0_12px_#7DD3FC]" animate={reducedMotion ? undefined : { scale: [1, 1.7, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 2.2, repeat: Infinity }} /></motion.div>
            <span className="inline-flex relative z-10 h-10 w-10 items-center justify-center rounded-lg bg-[#38BDF8]/15 text-[#7DD3FC]"><Compass className="h-5 w-5" aria-hidden="true" /></span>
            <span className="relative z-10 mt-4 block max-w-[72%] text-base font-semibold text-white">1. Start Watching</span>
            <span className="relative z-10 mt-1 block max-w-[78%] text-xs leading-5 text-[#B8C4D8]">New to the MCU? Follow a guided watch order and see what to watch next.</span>
            <span className="relative z-10 mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#7DD3FC]">Open Watch Guide <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </button>

          <button type="button" onClick={onEnterMultiverse} data-analytics-event="landing_journey_click" data-analytics-label="Explore Marvel Universes" className="group relative min-h-[190px] overflow-hidden rounded-xl border border-[#A855F7]/40 bg-gradient-to-br from-[#24163B]/95 to-[#080E1C]/95 p-4 sm:p-5 text-left transition hover:-translate-y-1 hover:border-[#C084FC] hover:shadow-[0_0_32px_rgba(168,85,247,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C084FC]">
            <motion.div aria-hidden="true" className="pointer-events-none absolute right-5 top-5 grid h-24 w-24 place-items-center rounded-full border border-[#C084FC]/30 bg-[#A855F7]/[0.07] text-[#D8B4FE] shadow-[0_0_35px_rgba(168,85,247,0.14)]" animate={reducedMotion ? undefined : { rotate: 360 }} transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}><div className="absolute inset-2 rounded-full border border-dashed border-[#D8B4FE]/35" /><div className="absolute inset-5 rounded-full border border-[#D8B4FE]/25" /><Orbit className="h-11 w-11" strokeWidth={1.1} /><span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#C084FC] shadow-[0_0_12px_#C084FC]" /><span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#7DD3FC] shadow-[0_0_12px_#7DD3FC]" /></motion.div>
            <span className="inline-flex relative z-10 h-10 w-10 items-center justify-center rounded-lg bg-[#A855F7]/15 text-[#D8B4FE]"><Sparkles className="h-5 w-5" aria-hidden="true" /></span>
            <span className="relative z-10 mt-4 block max-w-[72%] text-base font-semibold text-white">2. Explore the Multiverse</span>
            <span className="relative z-10 mt-1 block max-w-[78%] text-xs leading-5 text-[#B8C4D8]">Travel across Marvel film universes, discover their movies and see how they connect.</span>
            <span className="relative z-10 mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#D8B4FE]">Explore Universes <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </button>

          <button type="button" onClick={() => onInspectCharacter(featuredCharacter.id)} data-analytics-event="landing_journey_click" data-analytics-label="Discover Marvel Characters" className="group relative min-h-[190px] overflow-hidden rounded-xl border border-[#E2B76E]/40 bg-gradient-to-br from-[#302515]/90 to-[#080E1C]/95 p-4 sm:p-5 text-left transition hover:-translate-y-1 hover:border-[#FDE68A] hover:shadow-[0_0_32px_rgba(226,183,110,0.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B76E]">
            <motion.div aria-hidden="true" className="pointer-events-none absolute right-5 top-5 grid h-24 w-24 place-items-center rounded-full border border-[#E2B76E]/30 bg-[#E2B76E]/[0.06] text-[#FDE68A] shadow-[0_0_35px_rgba(226,183,110,0.13)]" animate={reducedMotion ? undefined : { y: [0, -6, 0], scale: [1, 1.04, 1] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}><div className="absolute inset-2 rounded-full border border-dashed border-[#FDE68A]/35" /><UserRound className="h-11 w-11" strokeWidth={1.1} /><motion.span className="absolute inset-0 rounded-full border border-[#FDE68A]/25" animate={reducedMotion ? undefined : { scale: [0.82, 1.2], opacity: [0.65, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }} /></motion.div>
            <span className="inline-flex relative z-10 h-10 w-10 items-center justify-center rounded-lg bg-[#E2B76E]/15 text-[#FDE68A]"><Sparkles className="h-5 w-5" aria-hidden="true" /></span>
            <span className="relative z-10 mt-4 block max-w-[72%] text-base font-semibold text-white">3. Discover Characters</span>
            <span className="relative z-10 mt-1 block max-w-[78%] text-xs leading-5 text-[#B8C4D8]">Meet {featuredCharacter.name}, explore their story and find the films they appear in.</span>
            <span className="relative z-10 mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#FDE68A]">Meet the Heroes <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </button>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#080D1B]/85 p-3 sm:p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-white">More to explore</p>
              <p className="text-[11px] text-[#8F9CB2]">Jump into a special Marvel experience.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onOpenInfinityStones} className="rounded-lg border border-[#A855F7]/40 px-3 py-2 text-xs text-[#E9D5FF] transition hover:bg-[#A855F7]/15">Infinity Stones</button>
              <button type="button" onClick={onOpenDoomsdayPath} className="rounded-lg border border-[#E2B76E]/40 px-3 py-2 text-xs text-[#FDE68A] transition hover:bg-[#E2B76E]/10">Doomsday Path</button>
              <button type="button" onClick={onStartGuidedJourney} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#D5DDEB] transition hover:bg-white/10">Take the 7-Stage Tour</button>
              <button type="button" onClick={onToggleAudio} aria-pressed={audioEnabled} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-[#D5DDEB] transition hover:bg-white/10">
                {audioEnabled ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
                {audioEnabled ? 'Mute Audio' : 'Enable Audio'}
              </button>
            </div>
          </div>
        </div>

        {/* Featured posters are explicit links into the selected hero's character story. */}
        <div className="w-full max-w-[700px] mx-auto pt-2">
          <div className="flex items-end justify-between gap-2 mb-2 px-1">
            <div className="text-left">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E2B76E]">Featured Avengers</p>
              <p className="text-[10px] text-[#B8C4D8] mt-0.5">Select a team to feature its hero in the portal</p>
            </div>
            <span className="text-[9px] text-[#8B98B0] uppercase tracking-wider">Tap a poster</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {AVENGERS_POSTER_TEAMS.map((team) => {
              const movie = MOVIES.find((item) => item.id === team.movieId);
              const poster = movie ? resolveMoviePosterSrc(movie, 'sm') : null;
              return (
                <button key={team.id} type="button" onClick={() => {
                  const lead = CHARACTERS.find((character) => character.id === team.leadId);
                  if (lead) onSelectFeaturedCharacter(lead);
                }} aria-label={`Feature ${team.title} hero in the 3D portal`} className="group relative min-w-0 aspect-[2/3] overflow-hidden rounded-lg border border-white/15 bg-[#080D1A] text-left shadow-lg snap-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]">
                  {poster && <img src={poster} alt={`${movie?.title} theatrical poster`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030711] via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-2">
                    <p className="font-display text-[9px] sm:text-sm font-bold tracking-wider text-white leading-tight">{team.title}</p>
                    <p className="text-[7px] sm:text-[10px] text-[#E1E7F0] mt-1">Feature {CHARACTERS.find((character) => character.id === team.leadId)?.name ?? 'hero'}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional controls stay available but are no longer hidden behind an ambiguous label. */}
        <div className="w-full flex flex-col items-center">
          <button type="button" onClick={() => setDockOpen((v) => !v)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#080D1B]/90 border border-white/10 text-[11px] font-medium text-[#A8B3C7] hover:text-white transition-colors cursor-pointer" aria-expanded={dockOpen}>
            {dockOpen ? <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />}
            {dockOpen ? 'Hide character selector' : 'Choose a different portal character'}
          </button>
          {dockOpen && (
            <div className="mt-2 w-full max-w-[900px] rounded-xl bg-[#070C18]/92 border border-white/10 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 text-left text-xs text-[#A8B3C7]">
                <span className="font-semibold text-white">{featuredCharacter.name}</span>
                <span> · {universe?.designation ?? featuredCharacter.continuityCategory} · {featuredCharacter.connectedMovieIds.length} connected films</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Choose the featured portal character">
                {featuredGateways.map((char) => (
                  <button key={char.id} type="button" aria-pressed={char.id === featuredCharacter.id} onClick={() => onSelectFeaturedCharacter(char)} className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${char.id === featuredCharacter.id ? 'bg-white text-[#04060B] font-semibold' : 'bg-white/5 text-[#C1CCDF] hover:bg-white/10 hover:text-white'}`}>
                    {char.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
