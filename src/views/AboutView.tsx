import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { RouteState } from '../types/multiverse';

interface AboutViewProps {
  onNavigate: (route: RouteState) => void;
}

export function AboutView({ onNavigate }: AboutViewProps) {
  return (
    <main className="relative z-10 min-h-screen pt-24 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[1040px] space-y-10">
        <header className="rounded-2xl bg-[#070C18]/92 border border-white/12 p-6 sm:p-10 space-y-4">
          <p className="text-xs tracking-[0.22em] uppercase text-[#E2B76E]">
            About the Platform
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-wide">
            MARVELVERSE
          </h1>
          <p className="text-base text-[#D5DDEB] leading-relaxed max-w-3xl">
            Every Reality Has a Story. MARVELVERSE is an independent, fan-made interactive 3D multiverse discovery platform crafted to let fans explore Marvel film continuities, characters, release orders, and chronological debates inside a living spatial cosmos rather than a static movie catalogue.
          </p>
        </header>

        {/* Independent Disclaimer & IP Stewardship */}
        <section className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#38BDF8]" aria-hidden="true" />
            <h2 className="font-display text-xl text-white">
              Independent Fan Project & Intellectual Property Notice
            </h2>
          </div>
          <div className="space-y-3 text-sm text-[#C1CCDF] leading-relaxed">
            <p>
              MARVELVERSE is an independent fan-created educational and discovery project. It is <strong className="text-white">not</strong> affiliated with, endorsed by, sponsored by, or connected to Marvel Entertainment, Marvel Studios, Sony Pictures, 20th Century Studios, or The Walt Disney Company.
            </p>
            <p>
              All character portraits displayed inside the 3D dimensional portals are <strong className="text-white">original stylized placeholder concept artworks</strong> generated specifically to demonstrate the 3D composition and lighting architecture without infringing upon copyrighted film stills or official promotional posters. Ambient soundtracks are synthesized procedurally in real time via the Web Audio API without extracting or rehosting copyrighted film scores.
            </p>
            <p>
              Official trailers link directly out to public trailer searches rather than rehosting video footage, and no unverified streaming or OTT availability claims are invented.
            </p>
          </div>
        </section>

        {/* Continuity Classification Methodology */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-3">
            <h2 className="font-display text-lg text-white">
              Continuity Boundaries
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#C1CCDF]">
              <li>
                <strong className="text-white">MCU Continuity:</strong> Primary Marvel Studios theatrical canon (Earth-199999 / 616).
              </li>
              <li>
                <strong className="text-white">X-Men & Spider-Man Continuities:</strong> Preserved in their own distinct universe records (Earth-10005, Earth-96283, Earth-120703, Earth-1610B) rather than mislabeled as MCU canon.
              </li>
              <li>
                <strong className="text-white">Alternate Realities:</strong> Earth-838, the Void, and crossover incursion zones explicitly marked as divergent realities.
              </li>
              <li>
                <strong className="text-white">Chronology Honesty:</strong> Approximate or disputed story chronology placements are explicitly tagged and annotated instead of presented as absolute fact.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[#070C18]/92 border border-white/10 p-6 space-y-3">
            <h2 className="font-display text-lg text-white">
              Architecture & Future Phases
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#C1CCDF]">
              <li>
                <strong className="text-white">Persistent 3D Engine:</strong> Single shared Three.js WebGL scene with custom GLSL portal & nebula shaders, PBR `RoomEnvironment` IBL, GSAP camera choreography, instanced depth particles, and automatic WebGL/software-rendering resilience.
              </li>
              <li>
                <strong className="text-white">Local-First Privacy:</strong> Watchlist, watched status, favourite characters, and rendering preferences persist entirely in browser LocalStorage with zero login or backend database required.
              </li>
              <li>
                <strong className="text-white">Reserved Future Placement:</strong> Free access model with clean architectural placement slots reserved for future non-intrusive sponsorship—no fake ads or ad trackers are present in this release.
              </li>
            </ul>
          </div>
        </section>

        {/* Subtle Architectural Future Placement Slot (Cleanly Reserved, Zero Fake Ads) */}
        <section
          aria-label="Reserved future partner placement"
          className="rounded-xl border border-dashed border-white/12 bg-[#060A14]/70 px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="text-xs text-[#8B98B0]">
            <span className="text-[#C1CCDF] font-medium">Future Sustainability Slot:</span>{' '}
            Architectural container reserved for future non-intrusive sponsorship in Phase 2. No third-party ad scripts are loaded.
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'universes' })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Return to Multiverse Explorer</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      </div>
    </main>
  );
}
