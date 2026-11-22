import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ChevronDown, ChevronUp, FastForward, Sparkles } from 'lucide-react';
import { CHARACTERS, MOVIES, UNIVERSE_BY_ID } from '../data';
import type { HoveredPortalInfo } from '../engine/three/MultiverseSceneManager';
import type { Character } from '../types/multiverse';

interface CinematicHomeViewProps {
  featuredCharacter: Character;
  hoveredPortal: HoveredPortalInfo | null;
  reducedMotion: boolean;
  introCompleted: boolean;
  onCompleteIntro: () => void;
  onSelectFeaturedCharacter: (character: Character) => void;
  onEnterMultiverse: () => void;
  onInspectCharacter: (characterId: string) => void;
}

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
  onCompleteIntro,
  onSelectFeaturedCharacter,
  onEnterMultiverse,
  onInspectCharacter,
}: CinematicHomeViewProps) {
  const [phase, setPhase] = useState<number>(introCompleted || reducedMotion ? 3 : 0);
  const [dockOpen, setDockOpen] = useState(true);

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
    <main className="relative z-10 min-h-screen flex flex-col justify-between pointer-events-none pt-20 pb-5 px-4 sm:px-8">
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
          <p className="text-xs sm:text-sm tracking-[0.26em] uppercase text-[#A8B3C7]">
            Interactive Multiverse Observatory · {MOVIES.length} Films · Phases 1–6 · {CHARACTERS.length} Characters
          </p>
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[0.14em] text-white text-balance-safe drop-shadow-[0_4px_24px_rgba(4,6,11,0.9)]">
            MARVELVERSE
          </h1>
        </motion.div>
      </div>

      {/* Contextual Hover Tooltip strictly when hovering the 3D Portal */}
      <AnimatePresence>
        {hoveredPortal && phase >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.18 }}
            className="hidden sm:block fixed left-1/2 -translate-x-1/2 top-[24%] z-20 pointer-events-none px-4 py-2 rounded-lg bg-[#070C18]/90 border border-[#38BDF8]/35 text-center"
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
      <div className="mx-auto w-full max-w-[1040px] flex flex-col items-center gap-3">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, y: phase >= 2 ? 0 : 16 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center gap-3 pointer-events-auto"
        >
          <p className="text-sm sm:text-base text-[#D5DDEB] font-medium tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Every Reality Has a Story.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onEnterMultiverse}
              className="group h-11 px-6 inline-flex items-center gap-2.5 rounded-lg bg-[#38BDF8] text-[#04060B] font-semibold text-sm tracking-wide hover:bg-[#7DD3FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_28px_rgba(56,189,248,0.28)]"
            >
              <span>Enter the Multiverse</span>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onInspectCharacter(featuredCharacter.id)}
              className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[#080E1C]/90 border border-white/14 text-sm font-medium text-white hover:border-[#E2B76E]/70 hover:text-[#E2B76E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Inspect {featuredCharacter.name}</span>
            </button>
          </div>
        </motion.div>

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
                  <span className="font-semibold text-white truncate">
                    {featuredCharacter.name}
                  </span>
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
