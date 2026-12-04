const TMDB_API_BASE = 'https://api.themoviedb.org/3';
const CACHE_SECONDS = 60 * 60 * 6;
const cache = new Map();

function getCredential() {
  return process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY || '';
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const movieId = String(req.query?.movieId || '');
  const country = String(req.query?.country || 'IN').toUpperCase();
  if (!/^\d{1,12}$/.test(movieId)) {
    return res.status(400).json({ error: 'A valid TMDB movie ID is required' });
  }
  if (!/^[A-Z]{2}$/.test(country)) {
    return res.status(400).json({ error: 'Country must be a two-letter ISO code' });
  }

  const credential = getCredential();
  if (!credential) {
    return res.status(503).json({ error: 'TMDB server credential is not configured' });
  }

  const cacheKey = movieId + ':' + country;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
    return res.status(200).json(cached.payload);
  }

  const url = new URL(TMBD_URL(movieId));
  url.searchParams.set('language', 'en-US');
  const headers = { Accept: 'application/json' };
  if (process.env.TMDB_READ_ACCESS_TOKEN) {
    headers.Authorization = 'Bearer ' + process.env.TMDB_READ_ACCESS_TOKEN;
  } else {
    url.searchParams.set('api_key', credential);
  }

  try {
    const upstream = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    if (upstream.status === 429) {
      res.setHeader('Retry-After', upstream.headers.get('retry-after') || '60');
      return res.status(429).json({ error: 'TMDB rate limit reached. Please retry shortly.' });
    }
    if (!upstream.ok) {
      return res.status(upstream.status >= 500 ? 502 : upstream.status)
        .json({ error: 'TMDB watch-provider lookup failed' });
    }
    const body = await upstream.json();
    const region = body?.results?.[country] || null;
    const payload = {
      movieId,
      country,
      providers: region,
      checkedAt: new Date().toISOString(),
      source: 'TMDB / JustWatch',
    };
    cache.set(cacheKey, { payload, expiresAt: Date.now() + CACHE_SECONDS * 1000 });
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
    return res.status(200).json(payload);
  } catch {
    return res.status(502).json({ error: 'Unable to reach TMDB. Please retry.' });
  }
}

function TMBD_URL(movieId) {
  return TMDB_API_BASE + '/movie/' + encodeURIComponent(movieId) + '/watch/providers';
}
