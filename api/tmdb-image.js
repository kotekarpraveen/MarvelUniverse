/**
 * Vercel Serverless Edge-Cached Image Proxy for verified TMDB artwork paths.
 *
 * Ensures theatrical posters and widescreen backdrops load reliably even on
 * regional ISPs that throttle or reset direct connections to image.tmdb.org.
 * Strictly allowlists TMDB image sizes and relative file path format (zero SSRF).
 */

const ALLOWED_SIZES = new Set(['w185', 'w342', 'w500', 'w780', 'w1280']);
const TMDB_PATH_REGEX = /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;
const MAX_UPSTREAM_ATTEMPTS = 3;
const UPSTREAM_TIMEOUT_MS = 10000;

function normalizeTmdbImagePath(rawPath) {
  if (typeof rawPath !== 'string') return '';
  let candidate = rawPath.trim();
  // Guard against double-encoded paths (e.g. %2Ffile.jpg arriving still percent-encoded)
  if (candidate.startsWith('%2F') || candidate.startsWith('%2f')) {
    try {
      candidate = decodeURIComponent(candidate).trim();
    } catch {
      return '';
    }
  }
  return candidate;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchUpstreamWithRetry(url, method) {
  let lastError = null;
  let lastStatus = 502;

  for (let attempt = 1; attempt <= MAX_UPSTREAM_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        method,
        headers: {
          Accept: 'image/avif,image/webp,image/jpeg,image/png,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      if (response.ok) {
        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!contentType.startsWith('image/')) {
          lastStatus = 502;
          lastError = new Error(`Upstream returned non-image content-type: ${contentType || 'missing'}`);
        } else {
          return { response, contentType };
        }
      } else {
        lastStatus = response.status;
        // Do not retry permanent 4xx client errors (except 429 rate-limit)
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          return { response, contentType: null };
        }
      }
    } catch (err) {
      lastError = err;
      lastStatus = 502;
    }

    if (attempt < MAX_UPSTREAM_ATTEMPTS) {
      await sleep(250 * attempt);
    }
  }

  return { response: null, contentType: null, lastStatus, lastError };
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Cache-Control', 'no-store');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawSize = Array.isArray(req.query?.size) ? req.query.size[0] : req.query?.size;
  const rawPath = Array.isArray(req.query?.path) ? req.query.path[0] : req.query?.path;

  const size = typeof rawSize === 'string' && ALLOWED_SIZES.has(rawSize.trim()) ? rawSize.trim() : 'w500';
  const imagePath = normalizeTmdbImagePath(rawPath);

  if (!TMDB_PATH_REGEX.test(imagePath)) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(400).json({ error: 'Invalid TMDB image path' });
    return;
  }

  const upstreamUrl = `https://image.tmdb.org/t/p/${size}${imagePath}`;
  const method = req.method === 'HEAD' ? 'HEAD' : 'GET';

  const result = await fetchUpstreamWithRetry(upstreamUrl, method);

  if (!result.response || !result.response.ok || !result.contentType) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.response?.status || result.lastStatus || 502).json({
      error: 'Upstream artwork fetch failed',
    });
    return;
  }

  res.setHeader('Content-Type', result.contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Cache-Control',
    'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400',
  );

  if (method === 'HEAD') {
    res.status(200).end();
    return;
  }

  const buffer = Buffer.from(await result.response.arrayBuffer());
  if (buffer.length === 0) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'Upstream returned empty image payload' });
    return;
  }

  res.setHeader('Content-Length', String(buffer.length));
  res.status(200).send(buffer);
}

