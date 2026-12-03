import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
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
    <main className="relative z-10 min-h-screen flex flex-col justify-between pointer-events-none pt-20 pb-16 lg:pb-5 px-4 sm:px-8">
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

      {/* Desktop poster shelf — use real ensemble film artwork, not actor headshot grids. */}
      <div className="hidden sm:block mx-auto w-full max-w-[700px] pointer-events-auto -mt-1 mb-2">
        <div className="flex items-end justify-between gap-3 mb-3 px-1">
          <div className="text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E2B76E]">Avengers Assemble</p>
            <p className="text-xs text-[#B8C4D8] mt-1">Choose a saga poster to focus the 3D gateway</p>
          </div>
          <span className="text-[10px] uppercase tracking-[0.14em] text-[#8B98B0]">Explore the team</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {AVENGERS_POSTER_TEAMS.map((team) => {
            const movie = MOVIES.find((item) => item.id === team.movieId);
            const poster = movie ? resolveMoviePosterSrc(movie, 'md') : null;
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => {
                  const lead = CHARACTERS.find((character) => character.id === team.leadId);
                  if (lead) onSelectFeaturedCharacter(lead);
                }}
                aria-label={`Feature ${team.title} in the 3D gateway`}
                className="group relative aspect-[2/3] min-w-0 overflow-hidden rounded-xl border border-white/15 bg-[#080D1A] text-left shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-[#E2B76E]/70 hover:shadow-[0_16px_40px_rgba(0,0,0,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                {poster && <img src={poster} alt={`${movie?.title} theatrical poster`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030711] via-[#030711]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="font-display text-sm font-bold tracking-[0.12em] text-white leading-tight">{team.title}</p>
                  <p className="text-[10px] text-[#E1E7F0] mt-1">{team.subtitle}</p>
                  <p className="text-[9px] uppercase tracking-[0.12em] text-[#F5D58A] mt-2">Explore team ↗</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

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

      {/* Bottom Cinematic Action & Collapsible Gateway Selector Dock */}
      <div className="mx-auto w-full max-w-[900px] flex flex-col items-center gap-3">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 16 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center gap-3 pointer-events-auto"
        >
          <p className="text-sm sm:text-base text-[#D5DDEB] font-medium tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Every Reality Has a Story.
          </p>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2 sm:gap-3 w-full">
            <button
              type="button"
              onClick={onOpenWatchGuide}
              className="col-span-2 sm:col-span-1 group h-11 px-4 sm:px-6 inline-flex items-center justify-center gap-2.5 rounded-lg bg-[#38BDF8] text-[#04060B] font-semibold text-sm tracking-wide hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_28px_rgba(56,189,248,0.28)]"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Start Here: Watch Guide</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onOpenInfinityStones}
              className="h-11 px-2 sm:px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#080E1C]/90 border border-[#A855F7]/55 text-sm font-medium text-[#E9D5FF] hover:border-[#C084FC] hover:bg-[#A855F7]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
              <span>Infinity Stones</span>
            </button>

            <button
              type="button"
              onClick={onOpenDoomsdayPath}
              className="h-11 px-2 sm:px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#080E1C]/90 border border-[#E2B76E]/55 text-sm font-medium text-[#FDE68A] hover:border-[#E2B76E] hover:bg-[#E2B76E]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#E2B76E]" aria-hidden="true" />
              <span>Avengers: Doomsday Path</span>
            </button>

            <button
              type="button"
              onClick={onEnterMultiverse}
              className="h-11 px-2 sm:px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#080E1C]/90 border border-white/14 text-sm font-medium text-white hover:border-[#38BDF8]/70 hover:text-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Enter 3D Multiverse</span>
            </button>

            <button
              type="button"
              onClick={onStartGuidedJourney}
              className="h-11 px-2 sm:px-3.5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#080E1C]/90 border border-white/14 text-xs font-medium text-[#C8D3E6] hover:border-white/30 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>7-Stage Tour</span>
            </button>

            <button
              type="button"
              onClick={onToggleAudio}
              className={`h-11 px-2 sm:px-3.5 inline-flex items-center justify-center gap-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioEnabled
                  ? 'bg-[#E2B76E]/18 border-[#E2B76E]/60 text-[#FDE68A]'
                  : 'bg-[#080E1C]/90 border-[#38BDF8]/35 text-[#D5DDEB] hover:text-white hover:border-[#38BDF8]/70'
              }`}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute cinematic audio' : 'Enable cinematic audio'}
            >
              {audioEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-[#E2B76E]" aria-hidden="true" />
                  <span>Cinematic Audio On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  <span>Enable Cinematic Audio</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        {/* Mobile poster shelf follows the hero actions so it never blocks the central 3D gateway. */}
        <div className="sm:hidden w-full pointer-events-auto">
          <div className="flex items-end justify-between gap-2 mb-2 px-1">
            <div className="text-left">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E2B76E]">Avengers Assemble</p>
              <p className="text-[10px] text-[#B8C4D8] mt-0.5">Choose a saga poster</p>
            </div>
            <span className="text-[9px] text-[#8B98B0] uppercase tracking-wider">Swipe to explore</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x snap-mandatory">
            {AVENGERS_POSTER_TEAMS.map((team) => {
              const movie = MOVIES.find((item) => item.id === team.movieId);
              const poster = movie ? resolveMoviePosterSrc(movie, 'sm') : null;
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => {
                    const lead = CHARACTERS.find((character) => character.id === team.leadId);
                    if (lead) onSelectFeaturedCharacter(lead);
                  }}
                  aria-label={`Feature ${team.title} in the 3D gateway`}
                  className="group relative w-[104px] shrink-0 aspect-[2/3] overflow-hidden rounded-lg border border-white/15 bg-[#080D1A] text-left shadow-lg snap-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
                >
                  {poster && <img src={poster} alt={`${movie?.title} theatrical poster`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#030711] via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-2">
                    <p className="font-display text-[10px] font-bold tracking-wider text-white leading-tight">{team.title}</p>
                    <p className="text-[8px] text-[#E1E7F0] mt-1">{team.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: phase >= 3 ? 1 : 0, y: phase >= 3 ? 0 : 18 }}
          transition={{ duration: 0.7 }}
          className="w-full flex flex-col items-center pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#080D1B]/90 border border-b-0 border-white/10 text-[11px] font-medium text-[#A8B3C7] hover:text-white transition-colors cursor-pointer"
            aria-expanded={dockOpen}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide Portal Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show Portal Controls</span>
              </>
            )}
          </button>

          {dockOpen && (
            <div className="w-full rounded-xl bg-[#070C18]/92 border border-white/10 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-2 text-xs text-[#A8B3C7]">
                  <Sparkles className="w-3.5 h-3.5 text-[#E2B76E] shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => onInspectCharacter(featuredCharacter.id)}
                    className="font-semibold text-white hover:text-[#38BDF8] transition-colors truncate cursor-pointer"
                  >
                    {featuredCharacter.name}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{universe?.designation ?? featuredCharacter.continuityCategory}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular whitespace-nowrap">
                    {featuredCharacter.connectedMovieIds.length} films
                  </span>
                </div>
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0"
                role="tablist"
                aria-label="Select featured dimensional gateway character"
              >
                {featuredGateways.map((char) => {
                  const active = char.id === featuredCharacter.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectFeaturedCharacter(char)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#04060B] font-semibold'
                          : 'bg-white/5 text-[#C1CCDF] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {char.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </main>
  );
}
