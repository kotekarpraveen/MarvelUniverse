export type RelationshipEdgeLike = {
  source: string;
  target: string;
};

/**
 * Returns the shortest undirected relationship path using only the supplied
 * edge layer. A null result means no supported path exists.
 */
export function findShortestRelationshipPath<T extends RelationshipEdgeLike>(
  edges: T[],
  start: string,
  end: string,
): T[] | null {
  if (start === end) return [];
  const adjacency = new Map<string, T[]>();
  edges.forEach((edge) => {
    adjacency.set(edge.source, [...(adjacency.get(edge.source) ?? []), edge]);
    adjacency.set(edge.target, [...(adjacency.get(edge.target) ?? []), edge]);
  });

  const queue = [start];
  let cursor = 0;
  const previous = new Map<string, { from: string; edge: T }>();
  const visited = new Set([start]);

  while (cursor < queue.length) {
    const current = queue[cursor++];
    for (const edge of adjacency.get(current) ?? []) {
      const next = edge.source === current ? edge.target : edge.source;
      if (visited.has(next)) continue;
      visited.add(next);
      previous.set(next, { from: current, edge });
      if (next === end) {
        const path: T[] = [];
        let node = end;
        while (node !== start) {
          const step = previous.get(node);
          if (!step) return null;
          path.unshift(step.edge);
          node = step.from;
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/**
 * Finds a bounded undirected neighborhood. The first hop remains visible as
 * context so a selected entity-type filter can still reveal matching nodes
 * on the outer ring without breaking their visual connection to the root.
 */
export function getRelationshipNeighborhood<T extends RelationshipEdgeLike>(
  edges: T[],
  start: string,
  maxDepth: number,
  getEntityType: (id: string) => string | undefined,
  typeFilter: 'all' | string,
) {
  const distance = new Map<string, number>([[start, 0]]);
  const queue = [start];
  let cursor = 0;

  while (cursor < queue.length) {
    const current = queue[cursor++];
    const depth = distance.get(current) ?? 0;
    if (depth >= maxDepth) continue;
    edges.forEach((edge) => {
      if (edge.source !== current && edge.target !== current) return;
      const next = edge.source === current ? edge.target : edge.source;
      if (distance.has(next)) return;
      distance.set(next, depth + 1);
      queue.push(next);
    });
  }

  const ids = new Set(
    [...distance.entries()]
      .filter(([id, depth]) =>
        depth === 0 || typeFilter === 'all' || getEntityType(id) === typeFilter ||
        (maxDepth > 1 && depth === 1),
      )
      .map(([id]) => id),
  );
  const visibleEdges = edges.filter((edge) =>
    ids.has(edge.source) && ids.has(edge.target) &&
    Math.min(distance.get(edge.source)!, distance.get(edge.target)!) < maxDepth,
  );

  return { ids, edges: visibleEdges, distance };
}

/** Returns shared immediate neighbors for two entities, excluding the endpoints. */
export function getCommonRelationshipConnections<T extends RelationshipEdgeLike>(
  edges: T[],
  firstId: string,
  secondId: string,
): string[] {
  if (firstId === secondId) return [];
  const neighborsOf = (id: string) => new Set(
    edges.flatMap((edge) => edge.source === id ? [edge.target] : edge.target === id ? [edge.source] : []),
  );
  const first = neighborsOf(firstId);
  const second = neighborsOf(secondId);
  return [...first].filter((id) => id !== firstId && id !== secondId && second.has(id)).sort();
}


export type EnsembleSourceLike = {
  id: string;
  title: string;
  kind: 'movie' | 'series';
  releaseYear: number;
  universeId: string;
  characterIds: string[];
};

export type RecurringEnsembleGroup = {
  id: string;
  universeId: string;
  characterIds: string[];
  sourceIds: string[];
  sourceTitles: string[];
  sourceCount: number;
};

/**
 * Finds recurring on-screen groups from overlapping cast lists.
 * A group is reported only when the same 3+ character intersection appears
 * in at least minSources distinct titles within the same universe.
 * This is co-appearance evidence, not a canonical team classification.
 */
export function getRecurringEnsembleGroups(
  sources: EnsembleSourceLike[],
  minMembers = 3,
  minSources = 2,
): RecurringEnsembleGroup[] {
  const groups = new Map<string, {
    universeId: string;
    characterIds: string[];
    sourceIds: Set<string>;
    sourceTitles: Map<string, string>;
  }>();

  for (let i = 0; i < sources.length; i += 1) {
    for (let j = i + 1; j < sources.length; j += 1) {
      const first = sources[i];
      const second = sources[j];
      if (first.universeId !== second.universeId) continue;
      const secondCast = new Set(second.characterIds);
      const sharedIds = [...new Set(first.characterIds)]
        .filter((id) => secondCast.has(id))
        .sort();
      if (sharedIds.length < minMembers) continue;

      const key = `${first.universeId}::${sharedIds.join('|')}`;
      let group = groups.get(key);
      if (!group) {
        group = {
          universeId: first.universeId,
          characterIds: sharedIds,
          sourceIds: new Set<string>(),
          sourceTitles: new Map<string, string>(),
        };
        groups.set(key, group);
      }
      [first, second].forEach((source) => {
        group!.sourceIds.add(source.id);
        group!.sourceTitles.set(source.id, source.title);
      });
    }
  }

  return [...groups.entries()]
    .map(([id, group]) => {
      const sourceIds = [...group.sourceIds].sort();
      return {
        id,
        universeId: group.universeId,
        characterIds: group.characterIds,
        sourceIds,
        sourceTitles: sourceIds.map((sourceId) => group.sourceTitles.get(sourceId) ?? sourceId),
        sourceCount: sourceIds.length,
      };
    })
    .filter((group) => group.sourceCount >= minSources)
    .sort((a, b) =>
      b.sourceCount - a.sourceCount ||
      b.characterIds.length - a.characterIds.length ||
      a.id.localeCompare(b.id),
    );
}
