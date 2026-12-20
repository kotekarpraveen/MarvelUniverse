export type PublishedComicSeries = {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  content_category: 'original' | 'fan_fiction';
  published_at: string | null;
};

export type ComicsCatalogResult =
  | { configured: false; series: [] }
  | { configured: true; series: PublishedComicSeries[] };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim();
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

export function isComicsCatalogConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

/**
 * Public-only catalogue read. RLS remains the source of truth: this request
 * cannot access creator drafts and does not use a service-role credential.
 */
export async function fetchPublishedComicSeries(
  signal?: AbortSignal,
): Promise<ComicsCatalogResult> {
  if (!isComicsCatalogConfigured()) {
    return { configured: false, series: [] };
  }

  const baseUrl = SUPABASE_URL!.replace(/\/+$/, '');
  const endpoint = new URL('/rest/v1/comic_series', baseUrl);
  endpoint.searchParams.set(
    'select',
    'id,slug,title,synopsis,content_category,published_at',
  );
  endpoint.searchParams.set('status', 'eq.published');
  endpoint.searchParams.set('order', 'published_at.desc');

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY!,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY!}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Supabase catalogue request failed (HTTP ${response.status})`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('Supabase returned an invalid comics catalogue response');
  }

  const series = payload.filter((item): item is PublishedComicSeries => {
    if (!item || typeof item !== 'object') return false;
    const record = item as Record<string, unknown>;
    return (
      typeof record.id === 'string' &&
      typeof record.slug === 'string' &&
      typeof record.title === 'string' &&
      typeof record.synopsis === 'string' &&
      (record.content_category === 'original' ||
        record.content_category === 'fan_fiction') &&
      (typeof record.published_at === 'string' || record.published_at === null)
    );
  });

  return { configured: true, series };
}
