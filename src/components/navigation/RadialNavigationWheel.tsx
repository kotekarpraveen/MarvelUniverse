import { useState } from 'react';
import { Gem, BookOpen, Globe2, Film, Tv, Users, Network, Shield, Zap, Clapperboard, Info, ChevronLeft, ChevronRight, X } from 'lucide-react';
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
  const activeIndex = Math.max(0, items.findIndex((item) => item.route === currentRoute.name));
  const focused = items[selected] ?? items[0];
  const navigate = (index: number) => {
    const item = items[index];
    setSelected(index);
    onNavigate(item.timeline ? { name: item.route, timelineMode: item.timeline } : { name: item.route });
  };

  return (
    <aside aria-label="Holographic Marvelverse navigation" className="fixed right-0 top-1/2 z-50 hidden -translate-y-1/2 xl:block">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}
        className="absolute -left-10 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-emerald-300/50 bg-[#03120E]/95 text-emerald-200 shadow-[0_0_22px_rgba(16,185,129,.45)] backdrop-blur-xl hover:bg-emerald-900/80">
        {open ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        <span className="sr-only">{open ? 'Collapse navigation wheel' : 'Open navigation wheel'}</span>
      </button>
      <div className={`relative h-[510px] w-[330px] origin-right transition-all duration-500 ${open ? 'translate-x-0 opacity-100' : 'translate-x-[275px] opacity-70'}`}>
        <div className="absolute inset-y-8 right-[-150px] w-[480px] rounded-full border border-emerald-300/15 bg-[radial-gradient(circle,rgba(2,20,15,.94)_0%,rgba(2,12,12,.84)_55%,rgba(0,0,0,0)_72%)] shadow-[0_0_45px_rgba(16,185,129,.14)]" />
        <div className="absolute inset-y-12 right-[-112px] w-[405px] rounded-full border border-emerald-300/25 shadow-[inset_0_0_28px_rgba(16,185,129,.12),0_0_24px_rgba(16,185,129,.13)]" />
        <div className="absolute inset-y-[78px] right-[-78px] w-[335px] rounded-full border border-dashed border-emerald-200/20 motion-safe:animate-[spin_90s_linear_infinite]" />
        <div className="absolute right-0 top-1/2 z-10 flex h-[220px] w-[220px] -translate-y-1/2 flex-col items-center justify-center rounded-full border border-emerald-200/45 bg-[#020A09]/95 px-7 text-center shadow-[0_0_0_8px_rgba(16,185,129,.05),0_0_42px_rgba(16,185,129,.28),inset_0_0_30px_rgba(16,185,129,.12)] backdrop-blur-xl">
          <div className="mb-2 text-[9px] font-bold uppercase tracking-[.35em] text-emerald-300/80">Marvelverse interface</div>
          <div className="mb-2 h-px w-20 bg-gradient-to-r from-transparent via-emerald-300 to-transparent" />
          <div className="text-lg font-semibold tracking-wide text-emerald-50">{focused.label}</div>
          <p className="mt-2 max-w-[150px] text-[10px] leading-relaxed text-emerald-100/60">{focused.hint}</p>
          <button type="button" onClick={() => navigate(selected)} className="mt-4 rounded-full border border-emerald-300/50 bg-emerald-300/10 px-4 py-1.5 text-[9px] font-bold uppercase tracking-[.2em] text-emerald-100 transition hover:bg-emerald-300/20">Enter section</button>
        </div>
        {items.map((item, index) => {
          const angle = (-132 + index * (264 / (items.length - 1))) * Math.PI / 180;
          const x = 164 + Math.cos(angle) * 132;
          const y = 255 + Math.sin(angle) * 220;
          const Icon = item.icon;
          const active = index === selected || index === activeIndex;
          return (
            <button key={item.route} type="button" onMouseEnter={() => setSelected(index)} onFocus={() => setSelected(index)} onClick={() => navigate(index)}
              aria-label={item.label} aria-current={index === activeIndex ? 'page' : undefined}
              style={{ left: x, top: y }}
              className={`absolute z-20 flex h-[54px] w-[54px] -translate-x-1/2 -translate-y-1/2 rotate-[-12deg] items-center justify-center rounded-xl border backdrop-blur-lg transition-all duration-300 hover:scale-110 hover:rotate-0 ${active ? 'border-lime-300/90 bg-emerald-400/20 text-lime-200 shadow-[0_0_22px_rgba(163,230,53,.42)]' : 'border-emerald-300/25 bg-[#061510]/90 text-emerald-100/65 hover:border-emerald-200/70 hover:text-emerald-100'}`}>
              <Icon size={21} strokeWidth={1.7} />
              <span className="sr-only">{item.label}</span>
            </button>
          );
        })}
        <div className="pointer-events-none absolute bottom-2 right-5 text-[8px] font-semibold uppercase tracking-[.32em] text-emerald-300/45">Select a destination</div>
      </div>
    </aside>
  );
}
