import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Tv } from 'lucide-react';

interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority?: number;
}
interface ProviderRegion {
  link?: string;
  flatrate?: Provider[];
  free?: Provider[];
  ads?: Provider[];
  rent?: Provider[];
  buy?: Provider[];
}
interface ProviderResponse {
  movieId: string;
  country: string;
  providers: ProviderRegion | null;
  checkedAt: string;
}
interface WhereToWatchProps {
  tmdbMovieId?: string | null;
}

const COUNTRIES = [
  ['IN', 'India'], ['US', 'United States'], ['GB', 'United Kingdom'],
  ['CA', 'Canada'], ['AU', 'Australia'], ['DE', 'Germany'],
  ['FR', 'France'], ['JP', 'Japan'], ['BR', 'Brazil'], ['KR', 'South Korea'],
] as const;

const GROUPS = [
  { key: 'flatrate', title: 'STREAMING / SUBSCRIPTION' },
  { key: 'free', title: 'FREE STREAMING' },
  { key: 'ads', title: 'AD-SUPPORTED STREAMING' },
  { key: 'rent', title: 'RENT' },
  { key: 'buy', title: 'BUY' },
] as const;

export function WhereToWatch({ tmdbMovieId }: WhereToWatchProps) {
  const [country, setCountry] = useState('IN');
  const [data, setData] = useState<ProviderResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!tmdbMovieId) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `/api/tmdb-watch-providers?movieId=${encodeURIComponent(tmdbMovieId)}&country=${country}`,
        { signal, headers: { Accept: 'application/json' } },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error || 'Provider lookup failed');
      setData(body as ProviderResponse);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to load availability');
      setData(null);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [tmdbMovieId, country]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, attempt]);

  const providers = data?.providers;
  const hasAny = Boolean(providers && GROUPS.some((group) => {
    const list = providers[group.key as keyof ProviderRegion];
    return Array.isArray(list) && list.length > 0;
  }));
  const countryName = COUNTRIES.find(([code]) => code === country)?.[1] || country;

  return (
    <section aria-labelledby="where-to-watch-title" className="rounded-2xl border border-[#38BDF8]/25 bg-gradient-to-br from-[#0B1629] via-[#080E1C] to-[#090B15] p-5 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1.5">
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#E2B76E]">Streaming availability · JustWatch</p>
          <h2 id="where-to-watch-title" className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-wide">WHERE TO WATCH</h2>
          <p className="text-xs text-[#A8B3C7]">Find legal viewing options for this movie in your region</p>
        </div>
        <label className="flex flex-col gap-1 text-[10px] uppercase tracking-[0.16em] text-[#9AA8C0]">
          Country / Region
          <select value={country} onChange={(event) => setCountry(event.target.value)} className="min-w-44 rounded-lg border border-white/15 bg-[#0B1222] px-3 py-2.5 text-sm normal-case tracking-normal text-white outline-none focus:border-[#38BDF8]">
            {COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      </div>

      {!tmdbMovieId ? (
        <p className="rounded-xl border border-white/10 bg-[#0B1222]/80 p-4 text-sm text-[#A8B3C7]">Watch availability is not linked to a verified TMDB movie ID for this title.</p>
      ) : loading ? (
        <div className="flex items-center gap-3 py-6 text-sm text-[#A8B3C7]" role="status">
          <span className="h-5 w-5 rounded-full border-2 border-[#38BDF8]/30 border-t-[#38BDF8] animate-spin" />
          Checking providers for {countryName}…
        </div>
      ) : error ? (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#E7D3A5]">{error}</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)} className="inline-flex items-center gap-2 text-xs font-semibold text-[#7DD3FC] hover:text-white">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : !hasAny ? (
        <p className="rounded-xl border border-white/10 bg-[#0B1222]/80 p-4 text-sm leading-relaxed text-[#A8B3C7]">Streaming availability is currently unavailable for this title in your selected region.</p>
      ) : (
        <div className="space-y-6">
          {GROUPS.map((group) => {
            const list = providers?.[group.key] || [];
            if (!list.length) return null;
            return (
              <div key={group.key} className="space-y-3">
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E2B76E]">{group.title}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {list.map((provider) => (
                    <a key={provider.provider_id} href={providers?.link || undefined} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B1222]/85 p-3 transition-colors hover:border-[#38BDF8]/45 hover:bg-[#10203A]">
                      {provider.logo_path ? <img src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`} alt="" loading="lazy" className="h-11 w-11 rounded-lg object-contain bg-white p-1" /> : <span className="h-11 w-11 rounded-lg bg-white/10 flex items-center justify-center"><Tv className="h-5 w-5 text-[#7DD3FC]" /></span>}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-white leading-snug">{provider.provider_name}</span>
                        <span className="mt-1 block text-[10px] text-[#8B98B0]">View availability</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC] opacity-70 group-hover:opacity-100" />
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {data?.checkedAt && !loading && (
        <p className="text-[10px] text-[#718099]">Last checked: {new Date(data.checkedAt).toLocaleString()}</p>
      )}
      <p className="border-t border-white/10 pt-3 text-[10px] leading-relaxed text-[#718099]">Streaming availability data provided by JustWatch. Provider listings may change; confirm final availability with the service.</p>
    </section>
  );
}
