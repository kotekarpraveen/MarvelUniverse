import { useRef, useState } from 'react';
import { Gem, BookOpen, Globe2, Film, Tv, Users, Network, Shield, Zap, Clapperboard, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import type { RouteName, RouteState } from '../../types/multiverse';

interface Props {
  currentRoute: RouteState;
  onNavigate: (route: RouteState) => void;
}

const items: { label: string; route: RouteName; icon: typeof Gem; hint: string; timeline?: 'guide' }[] = [
  { label: 'Infinity Stones', route: 'infinity-stones', icon: Gem, hint: 'Explore the six stones' },
  { label: 'Watch Guide', route: 'timelines', icon: BookOpen, hint: 'Find your viewing order', timeline: 'guide' },
  { label: 'Universes', route: 'universes', icon: Globe2, hint: 'Travel across realities' },
  { label: 'Movies', route: 'movies', icon: Film, hint: 'Explore the film collection' },
  { label: 'Series', route: 'series', icon: Tv, hint: 'Discover connected series' },
  { label: 'Characters', route: 'characters', icon: Users, hint: 'Meet the heroes and villains' },
  { label: 'Connections', route: 'relationship-graph', icon: Network, hint: 'Reveal character connections' },
  { label: 'Doomsday Prep', route: 'doomsday-prep', icon: Shield, hint: 'Prepare for what comes next' },
  { label: 'Doctor Doom', route: 'doctor-doom', icon: Zap, hint: 'Enter the Doom dossier' },
  { label: 'Post-Credit', route: 'post-credit-scenes', icon: Clapperboard, hint: 'Uncover what comes after' },
  { label: 'About', route: 'about', icon: Info, hint: 'About Marvelverse' },
];

export function RadialNavigationWheel({ currentRoute, onNavigate }: Props) {
  const [open, setOpen] = useState(true);
  const [selected, setSelected] = useState(() => Math.max(0, items.findIndex((item) => item.route === currentRoute.name)));
  const audioRef = useRef<AudioContext | null>(null);
  const lastSoundRef = useRef(0);
  const activeIndex = Math.max(0, items.findIndex((item) => item.route === currentRoute.name));
  const focused = items[selected] ?? items[0];

  const getAudioContext = () => {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
    const AudioContextClass = window.AudioContext;
    const context = audioRef.current ?? new AudioContextClass();
    audioRef.current = context;
    if (context.state === 'suspended') void context.resume();
    return context;
  };

  const playCinematicTone = (kind: 'hover' | 'select' = 'hover') => {
    // Layered, very short synthesized UI cue. No external audio files or autoplay.
    const now = Date.now();
    const cooldown = kind === 'hover' ? 150 : 90;
    if (kind === 'hover' && now - lastSoundRef.current < cooldown) return;
    lastSoundRef.current = now;
    try {
      const context = getAudioContext();
      if (!context) return;
      const time = context.currentTime;
      const master = context.createGain();
      master.gain.setValueAtTime(0.0001, time);
      master.gain.exponentialRampToValueAtTime(kind === 'hover' ? 0.012 : 0.019, time + 0.025);
      master.gain.exponentialRampToValueAtTime(0.0001, time + (kind === 'hover' ? 0.19 : 0.32));
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(kind === 'hover' ? 2600 : 1900, time);
      filter.Q.setValueAtTime(0.7, time);
      filter.connect(master);
      master.connect(context.destination);

      const shimmer = context.createOscillator();
      const shimmerGain = context.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(kind === 'hover' ? 720 : 520, time);
      shimmer.frequency.exponentialRampToValueAtTime(kind === 'hover' ? 1180 : 880, time + (kind === 'hover' ? 0.12 : 0.2));
      shimmerGain.gain.setValueAtTime(0.7, time);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(filter);
      shimmer.start(time);
      shimmer.stop(time + (kind === 'hover' ? 0.2 : 0.33));

      const body = context.createOscillator();
      const bodyGain = context.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(kind === 'hover' ? 180 : 130, time);
      body.frequency.exponentialRampToValueAtTime(kind === 'hover' ? 110 : 82, time + 0.16);
      bodyGain.gain.setValueAtTime(kind === 'hover' ? 0.16 : 0.24, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + (kind === 'hover' ? 0.17 : 0.29));
      body.connect(bodyGain);
      bodyGain.connect(filter);
      body.start(time);
      body.stop(time + (kind === 'hover' ? 0.18 : 0.3));
    } catch {
      // Audio is optional; navigation remains fully usable if the browser blocks it.
    }
  };

  const focusItem = (index: number) => {
    if (selected !== index) playCinematicTone('hover');
    setSelected(index);
  };

  const navigate = (index: number) => {
    const item = items[index];
    setSelected(index);
    playCinematicTone('select');
    onNavigate(item.timeline ? { name: item.route, timelineMode: item.timeline } : { name: item.route });
  };

  return (
    <>
    <aside onPointerDown={() => { try { getAudioContext(); } catch { /* Audio remains optional. */ } }} aria-label="Holographic Marvelverse navigation" className="fixed right-0 top-1/2 z-50 hidden -translate-y-1/2 xl:block">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
        className={`absolute top-1/2 z-40 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-emerald-300/55 bg-[#03120E]/95 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,.42)] backdrop-blur-xl transition-all duration-500 hover:scale-110 hover:shadow-[0_0_26px_rgba(52,211,153,.7)] ${open ? '-left-7' : 'right-3'}`}>
        {open ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        <span className="sr-only">{open ? 'Collapse navigation wheel' : 'Open navigation wheel'}</span>
      </button>

      <div className={`relative h-[410px] w-[260px] origin-right transition-all duration-500 ease-out ${open ? 'translate-x-0 scale-100 opacity-100' : 'pointer-events-none translate-x-[265px] scale-95 opacity-0'}`}>
        <div className="cosmic-wheel absolute inset-y-5 right-[-110px] w-[365px] rounded-full border border-emerald-300/20 bg-[radial-gradient(circle,rgba(2,20,15,.91)_0%,rgba(2,12,12,.78)_52%,rgba(0,0,0,0)_73%)] shadow-[0_0_34px_rgba(16,185,129,.17)]" />
        <div className="cosmic-wheel-ring absolute inset-y-10 right-[-82px] w-[310px] rounded-full border border-emerald-300/30 shadow-[inset_0_0_24px_rgba(16,185,129,.12),0_0_20px_rgba(16,185,129,.16)]" />
        <div className="cosmic-wheel-mist pointer-events-none absolute inset-y-14 right-[-68px] w-[280px] rounded-full" />
        <div className="absolute inset-y-[62px] right-[-57px] w-[260px] rounded-full border border-dashed border-emerald-200/20 motion-safe:animate-[spin_90s_linear_infinite]" />

        <div className="absolute right-0 top-1/2 z-10 flex h-[164px] w-[164px] -translate-y-1/2 flex-col items-center justify-center rounded-full border border-emerald-200/50 bg-[#020A09]/95 px-5 text-center shadow-[0_0_0_6px_rgba(16,185,129,.05),0_0_30px_rgba(16,185,129,.27),inset_0_0_24px_rgba(16,185,129,.14)] backdrop-blur-xl">
          <div className="mb-1 text-[8px] font-bold uppercase tracking-[.28em] text-emerald-300/80">Marvelverse</div>
          <div className="mb-1 h-px w-14 bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />
          <div className="text-sm font-semibold tracking-wide text-emerald-50">{focused.label}</div>
          <p className="mt-1.5 max-w-[125px] text-[9px] leading-relaxed text-emerald-100/60">{focused.hint}</p>
          <button type="button" onClick={() => navigate(selected)} className="mt-3 rounded-full border border-emerald-300/50 bg-emerald-300/10 px-3 py-1 text-[8px] font-bold uppercase tracking-[.18em] text-emerald-100 transition hover:bg-emerald-300/20">Enter section</button>
        </div>

        {items.map((item, index) => {
          const angle = (-132 + index * (264 / (items.length - 1))) * Math.PI / 180;
          const x = 130 + Math.cos(angle) * 105;
          const y = 205 + Math.sin(angle) * 174;
          const Icon = item.icon;
          const active = index === selected || index === activeIndex;
          return (
            <button key={item.route} type="button" onMouseEnter={() => focusItem(index)} onFocus={() => focusItem(index)} onClick={() => navigate(index)}
              aria-label={item.label} aria-current={index === activeIndex ? 'page' : undefined}
              style={{ left: x, top: y }}
              className={`cosmic-wheel-tile absolute z-20 flex h-[44px] w-[44px] -translate-x-1/2 -translate-y-1/2 rotate-[-12deg] items-center justify-center rounded-xl border backdrop-blur-lg transition-all duration-300 hover:scale-110 hover:rotate-0 ${active ? 'is-selected border-lime-300/90 bg-emerald-400/20 text-lime-200' : 'border-emerald-300/30 bg-[#061510]/95 text-emerald-100/70 hover:border-emerald-200/80 hover:text-emerald-100'}`}>
              <Icon size={18} strokeWidth={1.7} />
              <span className="sr-only">{item.label}</span>
            </button>
          );
        })}
        <div className="pointer-events-none absolute bottom-1 right-4 text-[7px] font-semibold uppercase tracking-[.28em] text-emerald-300/45">Select destination</div>
      </div>

      <style>{`
        .cosmic-wheel { animation: cosmic-breathe 5s ease-in-out infinite; }
        .cosmic-wheel-ring { animation: cosmic-ring-pulse 3.8s ease-in-out infinite; }
        .cosmic-wheel-mist {
          background:
            radial-gradient(ellipse at 30% 25%, rgba(110,255,210,.19), transparent 42%),
            radial-gradient(ellipse at 72% 62%, rgba(16,185,129,.2), transparent 48%),
            radial-gradient(ellipse at 40% 82%, rgba(52,211,153,.13), transparent 45%);
          filter: blur(13px);
          opacity: .45;
          animation: cosmic-mist-drift 8s ease-in-out infinite alternate;
        }
        .cosmic-wheel-tile:hover, .cosmic-wheel-tile:focus-visible {
          box-shadow: 0 0 12px rgba(52,211,153,.65), 0 0 28px rgba(16,185,129,.42), inset 0 0 14px rgba(167,243,208,.18);
          filter: drop-shadow(0 0 8px rgba(52,211,153,.7));
        }
        .cosmic-wheel-tile.is-selected {
          box-shadow: 0 0 12px rgba(163,230,53,.55), 0 0 24px rgba(16,185,129,.38), inset 0 0 12px rgba(167,243,208,.2);
        }
        @keyframes cosmic-breathe { 0%,100% { filter: brightness(.9); } 50% { filter: brightness(1.22); } }
        @keyframes cosmic-ring-pulse { 0%,100% { box-shadow: inset 0 0 18px rgba(16,185,129,.1), 0 0 12px rgba(16,185,129,.1); } 50% { box-shadow: inset 0 0 30px rgba(16,185,129,.2), 0 0 25px rgba(16,185,129,.3); } }
        @keyframes cosmic-mist-drift { from { transform: translate3d(-5px,4px,0) scale(.96); opacity:.28; } to { transform: translate3d(7px,-5px,0) scale(1.05); opacity:.62; } }
        @media (prefers-reduced-motion: reduce) {
          .cosmic-wheel, .cosmic-wheel-ring, .cosmic-wheel-mist { animation: none !important; }
        }
      `}</style>
    </aside>
    <MobileRadialNavigation currentRoute={currentRoute} onNavigate={onNavigate} />
    </>
  );
}


/** Compact touch-first navigation companion for phones and small tablets. */
function MobileRadialNavigation({ currentRoute, onNavigate }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(() =>
    Math.max(0, items.findIndex((item) => item.route === currentRoute.name)),
  );
  const audioRef = useRef<AudioContext | null>(null);
  const activeIndex = Math.max(0, items.findIndex((item) => item.route === currentRoute.name));
  const activeItem = items[activeIndex] ?? items[0];

  const playTouchTone = (kind: 'open' | 'select') => {
    try {
      if (typeof window === 'undefined' || !('AudioContext' in window)) return;
      const AudioContextClass = window.AudioContext;
      const context = audioRef.current ?? new AudioContextClass();
      audioRef.current = context;
      if (context.state === 'suspended') void context.resume();
      const time = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      oscillator.type = kind === 'open' ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(kind === 'open' ? 620 : 420, time);
      oscillator.frequency.exponentialRampToValueAtTime(kind === 'open' ? 980 : 240, time + 0.14);
      filter.type = 'lowpass';
      filter.frequency.value = 2200;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(kind === 'open' ? 0.009 : 0.014, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(context.destination);
      oscillator.start(time);
      oscillator.stop(time + 0.21);
    } catch {
      // Touch navigation must never depend on audio support.
    }
  };

  const toggle = () => {
    setOpen((value) => {
      playTouchTone(value ? 'select' : 'open');
      return !value;
    });
  };

  const navigate = (index: number) => {
    const item = items[index];
    setSelected(index);
    playTouchTone('select');
    setOpen(false);
    onNavigate(item.timeline ? { name: item.route, timelineMode: item.timeline } : { name: item.route });
  };

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-[60] xl:hidden">
      {open && (
        <div
          className="mb-3 w-[218px] rounded-2xl border border-emerald-300/30 bg-[#020D0B]/95 p-2.5 shadow-[0_0_28px_rgba(16,185,129,.24)] backdrop-blur-2xl"
          role="dialog"
          aria-label="Marvelverse quick navigation"
        >
          <div className="mb-2 flex items-center justify-between border-b border-emerald-200/15 px-1 pb-2">
            <div className="min-w-0">
              <div className="text-[8px] font-bold uppercase tracking-[.24em] text-emerald-300/70">Marvelverse</div>
              <div className="truncate text-[11px] font-semibold text-emerald-50">{items[selected]?.label ?? activeItem.label}</div>
            </div>
            <span className="rounded-full border border-emerald-300/20 px-2 py-0.5 text-[7px] uppercase tracking-wider text-emerald-200/60">Explore</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {items.map((item, index) => {
              const Icon = item.icon;
              const active = index === selected || index === activeIndex;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(index)}
                  aria-label={item.label}
                  aria-current={index === activeIndex ? 'page' : undefined}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 transition active:scale-95 ${active
                    ? 'border-lime-300/70 bg-emerald-300/15 text-lime-200 shadow-[0_0_12px_rgba(16,185,129,.2)]'
                    : 'border-emerald-200/10 bg-emerald-950/30 text-emerald-100/75 active:bg-emerald-300/10'}`}
                >
                  <Icon size={16} strokeWidth={1.8} />
                  <span className="max-w-full truncate text-[7px] leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={open ? 'Close Marvelverse quick navigation' : 'Open Marvelverse quick navigation'}
        aria-expanded={open}
        className="ml-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-300/65 bg-[#03120E]/95 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,.42),inset_0_0_12px_rgba(16,185,129,.12)] backdrop-blur-xl transition duration-300 active:scale-90"
      >
        {open ? <ChevronRight size={20} className="rotate-90" /> : <Gem size={21} />}
        <span className="sr-only">{open ? 'Close navigation' : 'Open navigation'}</span>
      </button>
    </div>
  );
}
