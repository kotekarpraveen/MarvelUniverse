import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioDirector } from '../engine/audio/AudioDirector';
import { ArrowLeftRight, Atom, Check, ChevronRight, CircleDot, Compass, Film, Network, Search, Share2, ShieldCheck, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import {
  CHARACTERS,
  CONNECTIONS,
  MOVIES,
  SERIES,
  UNIVERSES,
} from '../data';
import {
  resolveCharacterPortraitSrc,
  resolveMoviePosterSrc,
} from '../data/visualAssetRegistry';
import type { ConnectionLink } from '../types/multiverse';
import { findShortestRelationshipPath, getCommonRelationshipConnections, getRecurringEnsembleGroups, getRelationshipNeighborhood } from '../data/relationshipGraphAlgorithms';

type EntityType = 'character' | 'movie' | 'series' | 'universe';
type GraphEntity = {
  id: string;
  rawId: string;
  type: EntityType;
  name: string;
  subtitle: string;
  description: string;
  image?: string | null;
  continuity: string;
  destination?: 'character' | 'movie' | 'universe';
};
type GraphEdge = {
  id: string;
  source: string;
  target: string;
  label: string;
  description: string;
  kind: 'explicit' | 'appearance' | 'membership' | 'association';
};

const TYPE_META: Record<EntityType, { label: string; color: string; icon: typeof Users }> = {
  character: { label: 'Characters', color: '#60A5FA', icon: Users },
  movie: { label: 'Movies', color: '#F59E0B', icon: Film },
  series: { label: 'Series', color: '#C084FC', icon: Atom },
  universe: { label: 'Universes', color: '#34D399', icon: Network },
};

const entityKey = (type: EntityType, id: string) => `${type}:${id}`;

function buildGraph() {
  const entities: GraphEntity[] = [
    ...CHARACTERS.map((item) => ({
      id: entityKey('character', item.id), rawId: item.id, type: 'character' as const,
      name: item.name, subtitle: item.alias, description: item.summary,
      image: resolveCharacterPortraitSrc(item, 'w342'), continuity: item.continuityCategory,
      destination: 'character' as const,
    })),
    ...MOVIES.map((item) => ({
      id: entityKey('movie', item.id), rawId: item.id, type: 'movie' as const,
      name: item.title, subtitle: String(item.releaseYear), description: item.storySummary,
      image: resolveMoviePosterSrc(item, 'sm'), continuity: item.continuityCategory,
      destination: 'movie' as const,
    })),
    ...SERIES.map((item) => ({
      id: entityKey('series', item.id), rawId: item.id, type: 'series' as const,
      name: item.title, subtitle: `${item.releaseYear} · ${item.seasons}`, description: `${item.storySummary} Chronology: ${item.chronologyEra}. ${item.chronologyNote}`,
      continuity: item.continuityCategory,
    })),
    ...UNIVERSES.map((item) => ({
      id: entityKey('universe', item.id), rawId: item.id, type: 'universe' as const,
      name: item.name, subtitle: item.designation, description: item.description,
      continuity: item.continuityCategory, destination: 'universe' as const,
    })),
  ];
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const addEdge = (edge: GraphEdge) => {
    const dedupeKey = edge.kind === 'explicit'
      ? edge.id
      : `${edge.kind}:${[edge.source, edge.target].sort().join('::')}`;
    if (edge.source === edge.target || !byId.has(edge.source) || !byId.has(edge.target) || seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    edges.push(edge);
  };

  (CONNECTIONS as ConnectionLink[]).forEach((link) => {
    const source = entityKey(link.sourceType, link.sourceId);
    const target = entityKey(link.targetType, link.targetId);
    addEdge({
      id: link.id, source, target, label: link.relationship,
      description: link.description, kind: 'explicit',
    });
  });

  CHARACTERS.forEach((character) => {
    character.connectedMovieIds.forEach((movieId) => {
      addEdge({
        id: `appearance:${character.id}:${movieId}`,
        source: entityKey('character', character.id),
        target: entityKey('movie', movieId),
        label: 'Appears in',
        description: `The MARVELVERSE character dataset lists ${character.name} among the connected characters for this film.`,
        kind: 'appearance',
      });
    });
    addEdge({
      id: `universe-character:${character.id}`,
      source: entityKey('character', character.id),
      target: entityKey('universe', character.universeId),
      label: 'Belongs to universe',
      description: `The character dataset assigns ${character.name} to this continuity universe.`,
      kind: 'membership',
    });
  });

  MOVIES.forEach((movie) => {
    movie.mainCharacterIds.forEach((characterId) => {
      addEdge({
        id: `film-credit:${movie.id}:${characterId}`,
        source: entityKey('character', characterId),
        target: entityKey('movie', movie.id),
        label: 'Featured in',
        description: `The movie dataset lists this character in the main character IDs for ${movie.title}.`,
        kind: 'appearance',
      });
    });
    addEdge({
      id: `universe-movie:${movie.id}`,
      source: entityKey('movie', movie.id),
      target: entityKey('universe', movie.universeId),
      label: 'Takes place in',
      description: `The movie dataset assigns ${movie.title} to this continuity universe.`,
      kind: 'membership',
    });
  });

  SERIES.forEach((series) => {
    series.connectedMovieIds.forEach((movieId) => {
      addEdge({
        id: `series-film:${series.id}:${movieId}`,
        source: entityKey('series', series.id),
        target: entityKey('movie', movieId),
        label: 'Connected film in dataset',
        description: `The series dataset lists ${series.title} as connected to this film. This is a project-data association, not a claim that the series and film share a confirmed story event.`,
        kind: 'association',
      });
    });
    series.mainCharacterIds.forEach((characterId) => {
      addEdge({
        id: `series-cast:${series.id}:${characterId}`,
        source: entityKey('character', characterId),
        target: entityKey('series', series.id),
        label: 'Appears in series',
        description: `The series dataset lists this character among the main character IDs for ${series.title}.`,
        kind: 'appearance',
      });
    });
    addEdge({
      id: `universe-series:${series.id}`,
      source: entityKey('series', series.id),
      target: entityKey('universe', series.universeId),
      label: 'Takes place in',
      description: `The series dataset assigns ${series.title} to this continuity universe.`,
      kind: 'membership',
    });
  });

  return { entities, edges, byId };
}


export function RelationshipIntelligenceView({
  onOpenCharacter,
  onOpenMovie,
  onOpenUniverse,
}: {
  onOpenCharacter: (id: string) => void;
  onOpenMovie: (id: string) => void;
  onOpenUniverse: (id: string) => void;
}) {
  const graph = useMemo(() => buildGraph(), []);
  const [selectedId, setSelectedId] = useState('character:iron-man');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | EntityType>('all');
  const [relationshipFilter, setRelationshipFilter] = useState<'all' | GraphEdge['kind']>('all');
  const [fromId, setFromId] = useState('character:iron-man');
  const [toId, setToId] = useState('character:doctor-strange');
  const [characterAId, setCharacterAId] = useState('iron-man');
  const [characterBId, setCharacterBId] = useState('doctor-strange');
  const [showPath, setShowPath] = useState(false);
  const [networkDepth, setNetworkDepth] = useState<1 | 2>(1);
  const [shareCopied, setShareCopied] = useState(false);
  const hasRestoredUrlState = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const selected = params.get('entity');
    const from = params.get('from');
    const to = params.get('to');
    const characterA = params.get('characterA');
    const characterB = params.get('characterB');
    const type = params.get('type');
    const layer = params.get('layer');
    const depth = params.get('depth');
    const validTypes = ['all', 'character', 'movie', 'series', 'universe'];
    const validLayers = ['all', 'explicit', 'appearance', 'membership', 'association'];
    if (selected && graph.byId.has(selected)) setSelectedId(selected);
    if (from && graph.byId.has(from)) setFromId(from);
    if (to && graph.byId.has(to)) setToId(to);
    if (characterA && CHARACTERS.some((item) => item.id === characterA)) setCharacterAId(characterA);
    if (characterB && CHARACTERS.some((item) => item.id === characterB)) setCharacterBId(characterB);
    if (type && validTypes.includes(type)) setTypeFilter(type as 'all' | EntityType);
    if (layer && validLayers.includes(layer)) setRelationshipFilter(layer as 'all' | GraphEdge['kind']);
    if (depth === '1' || depth === '2') setNetworkDepth(Number(depth) as 1 | 2);
    if (params.get('path') === '1') setShowPath(true);
    hasRestoredUrlState.current = true;
  }, [graph.byId]);

  useEffect(() => {
    if (!hasRestoredUrlState.current) return;
    const params = new URLSearchParams();
    params.set('view', 'relationship-graph');
    params.set('entity', selectedId);
    params.set('type', typeFilter);
    params.set('layer', relationshipFilter);
    params.set('depth', String(networkDepth));
    params.set('from', fromId);
    params.set('to', toId);
    params.set('characterA', characterAId);
    params.set('characterB', characterBId);
    if (showPath) params.set('path', '1');
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [selectedId, typeFilter, relationshipFilter, networkDepth, fromId, toId, characterAId, characterBId, showPath]);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setPrefersReducedMotion(media.matches);
    syncPreference();
    media.addEventListener('change', syncPreference);
    return () => media.removeEventListener('change', syncPreference);
  }, []);

  const playGraphCue = (type: 'hover' | 'enter') => {
    if (!soundEffectsEnabled) return;
    // The first graph interaction is also the browser-approved audio unlock gesture.
    if (AudioDirector.unlockEffects()) AudioDirector.playPortalCue(type);
  };

  const selectEntity = (id: string) => {
    setSelectedId(id);
    setShowPath(false);
    playGraphCue('hover');
  };

  const selected = graph.byId.get(selectedId) ?? graph.entities[0];
  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return graph.entities.filter((entity) =>
      (typeFilter === 'all' || entity.type === typeFilter) &&
      `${entity.name} ${entity.subtitle} ${entity.continuity}`.toLowerCase().includes(term),
    ).slice(0, 8);
  }, [graph.entities, query, typeFilter]);

  const filteredEdges = useMemo(
    () => graph.edges.filter((edge) =>
      relationshipFilter === 'all' || edge.kind === relationshipFilter,
    ),
    [graph.edges, relationshipFilter],
  );

  const path = useMemo(
    () => showPath && fromId !== toId ? findShortestRelationshipPath(filteredEdges, fromId, toId) : null,
    [showPath, filteredEdges, fromId, toId],
  );

  const commonConnectionIds = useMemo(
    () => getCommonRelationshipConnections(filteredEdges, fromId, toId),
    [filteredEdges, fromId, toId],
  );

  const characterRelationship = useMemo(() => {
    const first = CHARACTERS.find((item) => item.id === characterAId);
    const second = CHARACTERS.find((item) => item.id === characterBId);
    if (!first || !second || first.id === second.id) {
      return { curated: [], sharedMovies: [], sharedEnsemble: [], sameUniverse: false };
    }
    const firstKey = entityKey('character', first.id);
    const secondKey = entityKey('character', second.id);
    const curated = graph.edges.filter((edge) =>
      edge.kind === 'explicit' &&
      ((edge.source === firstKey && edge.target === secondKey) ||
       (edge.source === secondKey && edge.target === firstKey)),
    );
    const firstMovies = new Set(first.connectedMovieIds);
    const sharedMovieIds = second.connectedMovieIds.filter((id) => firstMovies.has(id));
    const sharedMovies = sharedMovieIds
      .map((id) => MOVIES.find((movie) => movie.id === id))
      .filter((movie): movie is (typeof MOVIES)[number] => Boolean(movie))
      .sort((a, b) => a.releaseYear - b.releaseYear);
    const ensembleCounts = new Map<string, number>();
    sharedMovies.forEach((movie) => {
      movie.mainCharacterIds.forEach((id) => {
        if (id === first.id || id === second.id) return;
        ensembleCounts.set(id, (ensembleCounts.get(id) ?? 0) + 1);
      });
    });
    const sharedEnsemble = [...ensembleCounts.entries()]
      .map(([id, sharedFilmCount]) => ({
        character: CHARACTERS.find((item) => item.id === id),
        sharedFilmCount,
      }))
      .filter((item): item is { character: (typeof CHARACTERS)[number]; sharedFilmCount: number } => Boolean(item.character))
      .sort((a, b) => b.sharedFilmCount - a.sharedFilmCount || a.character.name.localeCompare(b.character.name));
    return { curated, sharedMovies, sharedEnsemble, sameUniverse: first.universeId === second.universeId };
  }, [characterAId, characterBId, graph.edges]);
  const commonConnections = commonConnectionIds
    .map((id) => graph.byId.get(id))
    .filter((entity): entity is GraphEntity => Boolean(entity));

  const recurringEnsembles = useMemo(() => getRecurringEnsembleGroups([
    ...MOVIES.map((movie) => ({
      id: movie.id, title: movie.title, kind: 'movie' as const,
      releaseYear: movie.releaseYear, universeId: movie.universeId,
      characterIds: movie.mainCharacterIds,
    })),
    ...SERIES.map((series) => ({
      id: series.id, title: series.title, kind: 'series' as const,
      releaseYear: series.releaseYear, universeId: series.universeId,
      characterIds: series.mainCharacterIds,
    })),
  ], 3, 2).map((group) => ({
    ...group,
    characters: group.characterIds
      .map((id) => CHARACTERS.find((character) => character.id === id))
      .filter((character): character is (typeof CHARACTERS)[number] => Boolean(character)),
    universe: UNIVERSES.find((universe) => universe.id === group.universeId),
  })), []);

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      setShareCopied(false);
    }
  };

  const connected = useMemo(
    () => getRelationshipNeighborhood(
      filteredEdges,
      selectedId,
      networkDepth,
      (id) => graph.byId.get(id)?.type,
      typeFilter,
    ),
    [selectedId, filteredEdges, typeFilter, graph.byId, networkDepth],
  );

  const displayNodes = useMemo(() => {
    const ids = showPath
      ? new Set<string>([fromId, toId])
      : new Set<string>([selectedId, ...connected.ids]);
    if (showPath && path) {
      path.forEach((edge) => { ids.add(edge.source); ids.add(edge.target); });
    }
    const nodes = [...ids].map((id) => graph.byId.get(id)).filter(Boolean) as GraphEntity[];
    return nodes.slice(0, 36);
  }, [selectedId, connected.ids, graph.byId, showPath, fromId, toId, path]);

  const pathNodeIds = useMemo(() => {
    const ids = new Set<string>([fromId, toId]);
    if (path) path.forEach((edge) => { ids.add(edge.source); ids.add(edge.target); });
    return ids;
  }, [fromId, toId, path]);

  const layoutCenterId = showPath ? fromId : selectedId;
  const positions = useMemo(() => {
    const center = { x: 500, y: 330 };
    const map = new Map<string, { x: number; y: number }>();
    const others = displayNodes.filter((item) => item.id !== selectedId);
    const ringSize = 12;
    displayNodes.forEach((node) => {
      if (node.id === layoutCenterId) {
        map.set(node.id, center);
        return;
      }
      const slot = others.findIndex((item) => item.id === node.id);
      const ringIndex = Math.floor(slot / ringSize);
      const ringSlot = slot % ringSize;
      const ringCount = Math.min(ringSize, others.length - ringIndex * ringSize);
      const ringRadius = ringIndex === 0 ? 180 : ringIndex === 1 ? 275 : 365;
      const angle = (Math.PI * 2 * ringSlot) / Math.max(ringCount, 1) - Math.PI / 2;
      map.set(node.id, {
        x: center.x + Math.cos(angle) * ringRadius,
        y: center.y + Math.sin(angle) * ringRadius * 0.76,
      });
    });
    return map;
  }, [displayNodes, layoutCenterId]);

  const displayEdges = (showPath ? (path ?? []) : connected.edges).filter((edge) =>
    positions.has(edge.source) && positions.has(edge.target),
  );

  const directRelationships = filteredEdges.filter((edge) =>
    edge.source === selectedId || edge.target === selectedId,
  );

  const openEntity = (entity: GraphEntity) => {
    if (entity.destination === 'character') onOpenCharacter(entity.rawId);
    if (entity.destination === 'movie') onOpenMovie(entity.rawId);
    if (entity.destination === 'universe') onOpenUniverse(entity.rawId);
  };

  const entityOptions = graph.entities;

  return (
    <main className="relative z-10 min-h-screen overflow-hidden bg-[#04060B] px-4 pb-16 pt-24 text-white sm:px-7 lg:px-10">
      <div className="pointer-events-none absolute inset-0 opacity-70" aria-hidden="true"
        style={{ background: 'radial-gradient(ellipse at 50% 44%, rgba(30,64,175,.22), transparent 42%), radial-gradient(ellipse at 85% 12%, rgba(124,58,237,.16), transparent 34%)' }} />
      <div className="pointer-events-none absolute inset-0 opacity-[.12]" aria-hidden="true"
        style={{ backgroundImage: 'radial-gradient(#93c5fd 0.7px, transparent 0.7px)', backgroundSize: '28px 28px' }} />

      <section className="relative mx-auto max-w-[1500px]">
        <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.34em] text-cyan-300">
              <Sparkles size={13} /> MARVELVERSE INTELLIGENCE DIVISION
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
              Relationship <span className="text-cyan-300">Intelligence</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Explore the connections linking Marvel characters, films, series and universes.
              Select an entity to reveal its network.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:min-w-[390px]">
            <button type="button" onClick={copyShareLink}
              className="ml-auto flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-300/[.06] px-3 py-2 text-[10px] uppercase tracking-wider text-violet-100 transition hover:bg-violet-300/[.12]">
              {shareCopied ? <Check size={13} /> : <Share2 size={13} />}
              {shareCopied ? 'Link copied' : 'Share graph'}
            </button>
            <button type="button" onClick={() => {
              const nextEnabled = !soundEffectsEnabled;
              setSoundEffectsEnabled(nextEnabled);
              if (nextEnabled && AudioDirector.unlockEffects()) AudioDirector.playPortalCue('enter');
            }}
              aria-pressed={soundEffectsEnabled}
              className="ml-auto flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/[.06] px-3 py-2 text-[10px] uppercase tracking-wider text-cyan-100 transition hover:bg-cyan-300/[.12]">
              {soundEffectsEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              SFX {soundEffectsEnabled ? 'On' : 'Off'}
            </button>
            <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Entities', value: graph.entities.length },
              { label: 'Connections', value: graph.edges.length },
              { label: 'Explicit links', value: graph.edges.filter((edge) => edge.kind === 'explicit').length },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/10 bg-white/[.035] px-3 py-3 backdrop-blur-xl">
                <div className="font-mono text-xl text-white">{stat.value}</div>
                <div className="mt-1 text-[9px] uppercase tracking-[.18em] text-slate-500">{stat.label}</div>
              </div>
            ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
          <aside className="order-2 rounded-2xl border border-white/10 bg-[#080D18]/90 p-4 backdrop-blur-xl xl:order-1">
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.2em] text-slate-300">
              <Compass size={15} className="text-cyan-300" /> Explore network
            </div>
            <label className="relative block">
              <Search size={15} className="absolute left-3 top-3 text-slate-500" />
              <input value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder="Find a character, film..." aria-label="Search relationship entities"
                className="w-full rounded-lg border border-white/10 bg-black/35 py-2.5 pl-9 pr-3 text-xs text-white outline-none transition focus:border-cyan-400/60" />
            </label>
            {searchResults.length > 0 && (
              <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-[#0B1424]">
                {searchResults.map((entity) => (
                  <button key={entity.id} type="button" onClick={() => { selectEntity(entity.id); setQuery(''); }}
                    className="flex w-full items-center gap-2 border-b border-white/5 px-3 py-2 text-left text-xs hover:bg-white/5">
                    <span className="h-2 w-2 rounded-full" style={{ background: TYPE_META[entity.type].color }} />
                    <span className="min-w-0 flex-1 truncate">{entity.name}</span>
                    <span className="text-[9px] uppercase text-slate-500">{entity.type}</span>
                  </button>
                ))}
              </div>
            )}
            {query.trim() && searchResults.length === 0 && (
              <p className="mt-2 rounded-lg border border-white/5 bg-white/[.025] px-3 py-2 text-[10px] text-slate-500">
                No matching entities in the selected type. Try another name or entity filter.
              </p>
            )}
            <div className="mt-5 text-[9px] font-semibold uppercase tracking-[.2em] text-slate-500">Entity type</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(['all', 'character', 'movie', 'series', 'universe'] as const).map((type) => (
                <button key={type} type="button" onClick={() => setTypeFilter(type)} aria-pressed={typeFilter === type}
                  className={`rounded-full border px-2.5 py-1.5 text-[10px] capitalize transition ${typeFilter === type ? 'border-cyan-300/50 bg-cyan-300/10 text-cyan-100' : 'border-white/10 text-slate-400 hover:border-white/25'}`}>
                  {type === 'all' ? 'All' : TYPE_META[type].label}
                </button>
              ))}
            </div>
            <div className="mt-5 text-[9px] font-semibold uppercase tracking-[.2em] text-slate-500">Connection layer</div>
            <div className="mt-2 space-y-1">
              {([
                ['all', 'All relationship types'],
                ['explicit', 'Curated relationships'],
                ['appearance', 'Appearances'],
                ['membership', 'Universe membership'],
                ['association', 'Series / film associations'],
              ] as const).map(([kind, label]) => (
                <button key={kind} type="button" onClick={() => { setRelationshipFilter(kind); setShowPath(false); }} aria-pressed={relationshipFilter === kind}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[11px] transition ${relationshipFilter === kind ? 'bg-white/[.08] text-white' : 'text-slate-500 hover:bg-white/[.04] hover:text-slate-200'}`}>
                  {label}{relationshipFilter === kind && <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />}
                </button>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-cyan-300/15 bg-cyan-300/[.04] p-3">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
                <ShieldCheck size={13} /> Data transparency
              </div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                Curated links come from the existing MARVELVERSE connection dataset. Appearance and universe links are generated from the project's entity records.
              </p>
            </div>
          </aside>

          <section className="order-1 min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#070D19]/85 shadow-[0_25px_100px_rgba(0,0,0,.35)] backdrop-blur-xl xl:order-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[.2em] text-slate-400">
                <Network size={14} className="text-cyan-300" /> Live relationship map
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[9px] text-slate-500">
                {Object.entries(TYPE_META).map(([type, meta]) => (
                  <span key={type} className="flex items-center gap-1.5">
                    <i className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />{type}
                  </span>
                ))}
                <span className="mx-1 h-3 w-px bg-white/10" aria-hidden="true" />
                <div className="flex items-center gap-1" role="group" aria-label="Network depth">
                  <button type="button" onClick={() => { setNetworkDepth(1); setShowPath(false); }}
                    aria-pressed={networkDepth === 1}
                    className={`rounded-md px-2 py-1 ${networkDepth === 1 ? 'bg-cyan-300/15 text-cyan-100' : 'text-slate-500 hover:text-white'}`}>1 hop</button>
                  <button type="button" onClick={() => { setNetworkDepth(2); setShowPath(false); }}
                    aria-pressed={networkDepth === 2}
                    className={`rounded-md px-2 py-1 ${networkDepth === 2 ? 'bg-cyan-300/15 text-cyan-100' : 'text-slate-500 hover:text-white'}`}>2 hops</button>
                </div>
              </div>
            </div>
            <div className="relative min-h-[490px] sm:min-h-[620px]">
              <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(circle at center, rgba(14,165,233,.10), transparent 52%)' }} />
              <svg viewBox="0 0 1000 660" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label="Interactive network connections around the selected entity">
                <defs>
                  <filter id="relationship-glow"><feGaussianBlur stdDeviation="3.5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
                  <linearGradient id="relationship-line" x1="0" x2="1"><stop offset="0%" stopColor="#38BDF8" stopOpacity=".08" /><stop offset="50%" stopColor="#A78BFA" stopOpacity=".8" /><stop offset="100%" stopColor="#38BDF8" stopOpacity=".08" /></linearGradient>
                </defs>
                {displayEdges.map((edge) => {
                  const a = positions.get(edge.source)!;
                  const b = positions.get(edge.target)!;
                  const active = showPath ? pathNodeIds.has(edge.source) && pathNodeIds.has(edge.target) : true;
                  return <g key={edge.id} className="transition-opacity duration-500" opacity={active ? 1 : .25}>
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                      stroke={edge.kind === 'explicit' ? 'url(#relationship-line)' : '#64748B'}
                      strokeWidth={edge.kind === 'explicit' ? 2 : 1.15}
                      strokeDasharray={edge.kind === 'membership' ? '4 7' : edge.kind === 'appearance' ? '2 6' : edge.kind === 'association' ? '1 4' : 'none'}
                      filter={edge.kind === 'explicit' ? 'url(#relationship-glow)' : undefined}>
                      {!prefersReducedMotion && <animate attributeName="stroke-dashoffset" from="0" to="-32" dur="4s" repeatCount="indefinite" />}
                    </line>
                    <circle r="3" fill="#67E8F9" opacity=".9">
                      {!prefersReducedMotion && <animateMotion dur="3.8s" repeatCount="indefinite" path={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} />}
                    </circle>
                  </g>;
                })}
              </svg>
              {displayNodes.map((entity) => {
                const point = positions.get(entity.id)!;
                const active = entity.id === selectedId;
                const color = TYPE_META[entity.type].color;
                return <button key={entity.id} onClick={() => selectEntity(entity.id)}
                  title={`${entity.name} · ${TYPE_META[entity.type].label}`}
                  aria-label={`Select ${entity.name}`}
                  className={`group absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 transition-all duration-700 ${active ? 'z-20 scale-110' : 'z-10 hover:z-20 hover:scale-110'}`}
                  style={{ left: `${point.x / 10}%`, top: `${point.y / 6.6}%` }}>
                  <span className={`relative grid h-14 w-14 place-items-center overflow-visible rounded-full border-2 sm:h-[68px] sm:w-[68px] ${entity.type === 'character' ? 'border-[#F87171]' : 'border-white/35'} ${active ? 'border-white shadow-[0_0_0_4px_rgba(56,189,248,.16),0_0_18px_rgba(248,113,113,.72),0_0_42px_rgba(56,189,248,.72)]' : 'shadow-[0_0_12px_rgba(15,23,42,.8)]'}`}
                    style={{ background: `radial-gradient(circle at 30% 20%, ${color}55, #0B1220 72%)` }}>
                    {entity.image ? (
                      <span
                        className="absolute inset-[2px] block overflow-hidden rounded-full"
                        style={{ borderRadius: '50%', clipPath: 'circle(50% at 50% 50%)', isolation: 'isolate' }}
                      >
                        <img
                          src={entity.image}
                          alt=""
                          loading="lazy"
                          draggable={false}
                          className="absolute inset-0 block max-w-none"
                          style={{
                            width: '100%',
                            height: '100%',
                            minWidth: '100%',
                            minHeight: '100%',
                            maxWidth: 'none',
                            objectFit: 'cover',
                            objectPosition: 'center',
                            borderRadius: '50%',
                            clipPath: 'circle(50% at 50% 50%)',
                          }}
                        />
                      </span>
                    ) : (
                      <span className="text-lg font-semibold" style={{ color }}>{entity.name.slice(0, 1)}</span>
                    )}
                    <span className={`pointer-events-none absolute -inset-[5px] rounded-full border ${entity.type === 'character' ? 'border-[#FCA5A5]/70 shadow-[0_0_14px_rgba(248,113,113,.42)]' : 'border-white/20'} ${active ? 'animate-pulse border-cyan-200/80 shadow-[0_0_22px_rgba(34,211,238,.75)] motion-reduce:animate-none' : ''}`} />
                    <span className="pointer-events-none absolute inset-0 rounded-full border border-white/25" />
                  </span>
                  <span className={`max-w-[112px] truncate rounded-md border px-2 py-1 text-[9px] shadow-lg backdrop-blur-md sm:text-[10px] ${active ? 'border-cyan-300/40 bg-[#0B1B2B] text-white' : 'border-white/10 bg-[#080D18]/90 text-slate-300 group-hover:text-white'}`}>
                    {entity.name}
                  </span>
                </button>;
              })}
              {displayNodes.length <= 1 && <div className="absolute inset-0 grid place-items-center text-sm text-slate-500">No connected entities found for this selection.</div>}
              <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[9px] text-slate-600">
                  {connected.ids.size > displayNodes.length
                    ? `Showing ${displayNodes.length} of ${connected.ids.size} matching and bridge nodes · narrow filters to inspect more`
                    : 'Select a node to refocus · Choose 1 or 2 hops to expand its network'}
                </span>
                <button type="button" onClick={() => { setSelectedId('character:iron-man'); setShowPath(false); setRelationshipFilter('all'); setTypeFilter('all'); setNetworkDepth(1); setQuery(''); setFromId('character:iron-man'); setToId('character:doctor-strange'); }}
                  className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-[10px] text-slate-300 hover:border-cyan-300/40 hover:text-white">
                  Reset network
                </button>
              </div>
            </div>
          </section>

          <aside className="order-3 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#080D18]/90 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Entity intelligence</div>
                <span className="rounded-full border border-white/10 px-2 py-1 text-[8px] uppercase tracking-wider" style={{ color: TYPE_META[selected.type].color }}>{selected.type}</span>
              </div>
              <div className="flex items-center gap-3">
                {selected.image ? <img src={selected.image} alt="" className="h-16 w-12 rounded-lg border border-white/10 object-cover" /> :
                  <div className="grid h-16 w-12 place-items-center rounded-lg border border-white/10 bg-white/5 text-xl">{selected.name.slice(0, 1)}</div>}
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold leading-tight">{selected.name}</h2>
                  <p className="mt-1 text-[10px] text-slate-500">{selected.subtitle}</p>
                  <p className="mt-1 line-clamp-2 text-[9px] text-slate-600">{selected.continuity}</p>
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-slate-400">{selected.description}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-white/[.04] p-2">
                  <div className="font-mono text-lg text-white">{directRelationships.length}</div>
                  <div className="text-[8px] uppercase tracking-wider text-slate-500">Direct links</div>
                </div>
                <div className="rounded-lg bg-white/[.04] p-2">
                  <div className="font-mono text-lg text-white">{connected.ids.size - 1}</div>
                  <div className="text-[8px] uppercase tracking-wider text-slate-500">Connected nodes</div>
                </div>
              </div>
              {selected.destination && <button onClick={() => openEntity(selected)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/[.07] px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-100 transition hover:bg-cyan-300/[.14]">
                Open full profile <ChevronRight size={13} />
              </button>}
              {directRelationships.length > 0 && (
                <div className="mt-4 border-t border-white/8 pt-3">
                  <div className="mb-2 text-[9px] font-semibold uppercase tracking-[.18em] text-slate-500">Direct relationships</div>
                  <div className="space-y-1.5">
                    {directRelationships.slice(0, 6).map((edge) => {
                      const otherId = edge.source === selectedId ? edge.target : edge.source;
                      const other = graph.byId.get(otherId);
                      if (!other) return null;
                      return (
                        <button key={edge.id} type="button" onClick={() => selectEntity(other.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/5 bg-white/[.025] px-2.5 py-2 text-left transition hover:border-cyan-300/25 hover:bg-cyan-300/[.05]">
                          <span className="min-w-0">
                            <span className="block truncate text-[10px] text-slate-200">{other.name}</span>
                            <span className="mt-0.5 block truncate text-[8px] text-slate-500">{edge.label}</span>
                          </span>
                          <ChevronRight size={12} className="shrink-0 text-slate-600" />
                        </button>
                      );
                    })}
                  </div>
                  {directRelationships.length > 6 && (
                    <p className="mt-2 text-[8px] text-slate-600">Showing 6 of {directRelationships.length} direct links</p>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#080D18]/90 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-300">
                <ArrowLeftRight size={14} className="text-violet-300" /> Discover a connection
              </div>
              <label className="mb-2 block text-[9px] uppercase tracking-wider text-slate-500">From</label>
              <select value={fromId} onChange={(event) => { setFromId(event.target.value); setShowPath(false); }}
                className="w-full rounded-lg border border-white/10 bg-[#0B1424] px-2.5 py-2 text-[10px] text-white outline-none focus:border-violet-300/50">
                {entityOptions.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
              <label className="mb-2 mt-3 block text-[9px] uppercase tracking-wider text-slate-500">To</label>
              <select value={toId} onChange={(event) => { setToId(event.target.value); setShowPath(false); }}
                className="w-full rounded-lg border border-white/10 bg-[#0B1424] px-2.5 py-2 text-[10px] text-white outline-none focus:border-violet-300/50">
                {entityOptions.map((entity) => <option key={entity.id} value={entity.id}>{entity.name}</option>)}
              </select>
              <button type="button" disabled={fromId === toId}
                title={fromId === toId ? 'Choose two different entities' : 'Trace the shortest supported relationship path'}
                onClick={() => { setShowPath(true); if (findShortestRelationshipPath(filteredEdges, fromId, toId)) playGraphCue('enter'); }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-400/15 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-violet-100 ring-1 ring-violet-300/25 transition hover:bg-violet-400/25 disabled:cursor-not-allowed disabled:opacity-40">
                <Sparkles size={13} /> Trace relationship
              </button>
              {fromId === toId && <p className="mt-2 text-[10px] leading-5 text-amber-200/80">Choose two different entities to trace a relationship.</p>}
              <div className="mt-4 border-t border-white/8 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Common connections</div>
                  <span className="text-[9px] text-violet-200">{commonConnections.length}</span>
                </div>
                {fromId === toId ? (
                  <p className="text-[9px] leading-4 text-slate-500">Choose two different entities to find shared connections.</p>
                ) : commonConnections.length ? (
                  <div className="space-y-1.5">
                    {commonConnections.slice(0, 8).map((entity) => (
                      <button key={entity.id} type="button" onClick={() => selectEntity(entity.id)}
                        className="flex w-full items-center justify-between rounded-lg border border-violet-300/10 bg-violet-300/[.035] px-2.5 py-2 text-left hover:border-violet-300/30 hover:bg-violet-300/[.08]">
                        <span className="min-w-0 truncate text-[10px] text-slate-200">{entity.name}</span>
                        <span className="ml-2 shrink-0 text-[8px] uppercase text-slate-500">{entity.type}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-[9px] leading-4 text-slate-500">No shared direct neighbor exists in this relationship layer.</p>
                )}
              </div>
              {showPath && (path ? (
                <div className="mt-3 space-y-2">
                  <div className="text-[9px] uppercase tracking-wider text-emerald-300">{path.length} relationship steps found</div>
                  {path.map((edge, index) => {
                    const a = graph.byId.get(edge.source);
                    const b = graph.byId.get(edge.target);
                    return <div key={edge.id} className="rounded-lg border border-white/8 bg-white/[.03] p-2.5">
                      <div className="text-[10px] text-white">{a?.name} <span className="text-violet-300">↔</span> {b?.name}</div>
                      <div className="mt-1 text-[9px] font-medium text-cyan-200">{edge.label}</div>
                      <p className="mt-1 text-[9px] leading-4 text-slate-500">{edge.description}</p>
                      <div className="mt-1 text-[8px] uppercase tracking-wider text-slate-600">Step {index + 1} · {edge.kind === 'explicit' ? 'Curated dataset link' : 'Dataset-derived link'}</div>
                    </div>;
                  })}
                </div>
              ) : <p className="mt-3 text-[10px] leading-5 text-amber-200/80">No connection path exists in the selected relationship layer. Try another layer or endpoint. No relationship has been invented.</p>)}
            </div>

            <div className="rounded-2xl border border-cyan-300/15 bg-[#080D18]/90 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-100">
                <Users size={14} className="text-cyan-300" /> Character relationship explorer
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="min-w-0 text-[9px] uppercase tracking-wider text-slate-500">
                  Character A
                  <select value={characterAId} onChange={(event) => setCharacterAId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B1424] px-2 py-2 text-[10px] normal-case text-white outline-none focus:border-cyan-300/50">
                    {CHARACTERS.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
                  </select>
                </label>
                <label className="min-w-0 text-[9px] uppercase tracking-wider text-slate-500">
                  Character B
                  <select value={characterBId} onChange={(event) => setCharacterBId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-[#0B1424] px-2 py-2 text-[10px] normal-case text-white outline-none focus:border-cyan-300/50">
                    {CHARACTERS.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
                  </select>
                </label>
              </div>
              {characterAId === characterBId ? (
                <p className="mt-3 text-[10px] text-amber-200/80">Choose two different characters to compare their relationship evidence.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-violet-200">Curated relationship records</div>
                    {characterRelationship.curated.length ? characterRelationship.curated.map((edge) => (
                      <div key={edge.id} className="rounded-lg border border-violet-300/15 bg-violet-300/[.04] p-2.5">
                        <div className="text-[10px] font-semibold text-white">{edge.label}</div>
                        <p className="mt-1 text-[9px] leading-4 text-slate-400">{edge.description}</p>
                        <div className="mt-1 text-[8px] uppercase tracking-wider text-violet-200/70">Project-curated dataset record</div>
                      </div>
                    )) : <p className="text-[9px] leading-4 text-slate-500">No direct curated relationship record exists for this pair in the current dataset. This does not prove that no story relationship exists.</p>}
                  </div>
                  <div>
                    <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-cyan-200">Shared film appearances · {characterRelationship.sharedMovies.length}</div>
                    {characterRelationship.sharedMovies.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {characterRelationship.sharedMovies.map((movie) => (
                          <button key={movie.id} type="button" onClick={() => selectEntity(entityKey('movie', movie.id))}
                            className="rounded-full border border-cyan-300/15 bg-cyan-300/[.04] px-2.5 py-1.5 text-[9px] text-cyan-100 hover:border-cyan-300/35">
                            {movie.title} ({movie.releaseYear})
                          </button>
                        ))}
                      </div>
                    ) : <p className="text-[9px] text-slate-500">No shared film appearance is recorded for this pair.</p>}
                  </div>
                  <div>
                    <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-emerald-200">Shared on-screen ensemble · {characterRelationship.sharedEnsemble.length}</div>
                    {characterRelationship.sharedEnsemble.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {characterRelationship.sharedEnsemble.slice(0, 10).map(({ character, sharedFilmCount }) => (
                          <button key={character.id} type="button" onClick={() => selectEntity(entityKey('character', character.id))}
                            className="rounded-full border border-emerald-300/15 bg-emerald-300/[.04] px-2.5 py-1.5 text-[9px] text-emerald-100 hover:border-emerald-300/35">
                            {character.name} · {sharedFilmCount} shared {sharedFilmCount === 1 ? 'film' : 'films'}
                          </button>
                        ))}
                      </div>
                    ) : <p className="text-[9px] text-slate-500">No additional cast members are recorded across the shared films.</p>}
                  </div>
                  <div className="text-[8px] leading-4 text-slate-600">
                    {characterRelationship.sameUniverse ? 'Both characters are assigned to the same universe in the project dataset.' : 'The project dataset assigns these characters to different universes.'}
                    {' '}Shared appearances indicate co-appearance only, not formal team membership or a specific personal bond.
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-emerald-300/15 bg-[#080D18]/90 p-4 backdrop-blur-xl">
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.2em] text-emerald-100">
                <Users size={14} className="text-emerald-300" /> Recurring ensemble discovery
              </div>
              <p className="mb-3 text-[9px] leading-4 text-slate-500">
                Groups of 3+ characters repeatedly listed together in two or more titles within the same universe.
              </p>
              {recurringEnsembles.length ? (
                <div className="space-y-2">
                  {recurringEnsembles.slice(0, 8).map((group) => (
                    <div key={group.id} className="rounded-xl border border-white/8 bg-white/[.025] p-3">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-[9px] font-semibold text-white">{group.characters.length} shared characters</span>
                        <span className="shrink-0 text-[8px] uppercase tracking-wider text-emerald-200">{group.sourceCount} titles</span>
                      </div>
                      {group.universe && <div className="mb-2 text-[8px] text-slate-500">{group.universe.name}</div>}
                      <div className="flex flex-wrap gap-1.5">
                        {group.characters.map((character) => (
                          <button key={character.id} type="button" onClick={() => selectEntity(entityKey('character', character.id))}
                            className="rounded-full border border-emerald-300/15 bg-emerald-300/[.04] px-2 py-1 text-[8px] text-emerald-100 hover:border-emerald-300/35">
                            {character.name}
                          </button>
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {group.sourceIds.map((sourceId, index) => {
                          const movie = MOVIES.find((item) => item.id === sourceId);
                          const series = SERIES.find((item) => item.id === sourceId);
                          const title = movie?.title ?? series?.title ?? group.sourceTitles[index];
                          const type = movie ? 'movie' : 'series';
                          return (
                            <button key={sourceId} type="button" onClick={() => selectEntity(entityKey(type, sourceId))}
                              className="rounded-full border border-white/10 px-2 py-1 text-[8px] text-slate-300 hover:border-cyan-300/30">
                              {title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p className="text-[9px] leading-4 text-slate-500">No recurring ensemble intersections meet the current evidence threshold.</p>}
              <p className="mt-3 text-[8px] leading-4 text-slate-600">
                These are recurring cast-list overlaps derived from project data, not verified official team rosters or proof of a canonical group.
              </p>
            </div>

            <div className="rounded-xl border border-white/8 bg-white/[.025] p-3">
              <div className="flex items-center gap-2 text-[9px] font-semibold uppercase tracking-wider text-slate-400"><CircleDot size={12} /> Relationship legend</div>
              <div className="mt-2 space-y-2 text-[9px] text-slate-500">
                <div className="flex items-center gap-2"><span className="h-[2px] w-7 bg-gradient-to-r from-cyan-400 to-violet-400" /> Curated relationship in source dataset</div>
                <div className="flex items-center gap-2"><span className="w-7 border-t border-dashed border-slate-500" /> Appearance / universe assignment</div>
                <div className="flex items-center gap-2"><span className="w-7 border-t border-dotted border-violet-300/70" /> Series / film dataset association</div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
