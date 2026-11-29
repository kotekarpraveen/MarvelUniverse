/**
 * Vercel Serverless Edge-Cached Image Proxy for verified TMDB artwork paths.
 *
 * Ensures theatrical posters and widescreen backdrops load reliably even on
 * regional ISPs that throttle or reset direct connections to image.tmdb.org.
 * Strictly allowlists TMDB image sizes and relative file path format (zero SSRF).
 */

const ALLOWED_SIZES = new Set(['w185', 'w342', 'w500', 'w780', 'w1280']);
const TMDB_PATH_REGEX = /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawSize = Array.isArray(req.query?.size) ? req.query.size[0] : req.query?.size;
  const rawPath = Array.isArray(req.query?.path) ? req.query.path[0] : req.query?.path;

  const size = typeof rawSize === 'string' && ALLOWED_SIZES.has(rawSize) ? rawSize : 'w500';
  const imagePath = typeof rawPath === 'string' ? rawPath.trim() : '';

  if (!TMDB_PATH_REGEX.test(imagePath)) {
    res.status(400).json({ error: 'Invalid TMDB image path' });
    return;
  }

  const upstreamUrl = `https://image.tmdb.org/t/p/${size}${imagePath}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Cache-Control',
      'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400',
    );

    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.status(200).send(buffer);
  } catch {
    res.status(502).json({ error: 'Upstream artwork fetch failed' });
  }
}
