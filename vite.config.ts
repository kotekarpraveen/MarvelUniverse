import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import {createHash} from 'node:crypto';
import type {IncomingMessage, ServerResponse} from 'http';
import path from 'path';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import tmdbImageHandler from './api/tmdb-image.js';

const configDir = path.dirname(fileURLToPath(import.meta.url));

async function handleLocalTmdbImageProxy(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const query: Record<string, string> = {};
  parsedUrl.searchParams.forEach((value, key) => {
    query[key] = value;
  });

  const vercelReq = {
    method: req.method || 'GET',
    query,
  };

  let statusCode = 200;
  const vercelRes = {
    setHeader(name: string, value: string) {
      res.setHeader(name, value);
    },
    status(code: number) {
      statusCode = code;
      res.statusCode = code;
      return vercelRes;
    },
    json(payload: unknown) {
      res.statusCode = statusCode;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(payload));
    },
    send(body: Buffer | string) {
      res.statusCode = statusCode;
      res.end(body);
    },
    end() {
      res.statusCode = statusCode;
      res.end();
    },
  };

  await tmdbImageHandler(vercelReq, vercelRes);
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(configDir, 'dist');
          const srcAssets = path.resolve(configDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'marvelverse-pwa-precache',
        apply: 'build',
        generateBundle(_options, bundle) {
          const htmlAsset = bundle['index.html'];
          const html = htmlAsset?.type === 'asset'
            ? Buffer.from(htmlAsset.source).toString('utf8')
            : '';
          const urls = new Set(['/','/manifest.webmanifest','/marvelverse-icon.svg']);
          const queue: string[] = [];

          for (const match of html.matchAll(/<script[^>]+src=["']([^"']+\.js)["']/g)) {
            const assetUrl = match[1];
            if (assetUrl.startsWith('/')) queue.push(assetUrl.slice(1).split('?')[0]);
          }
          for (const match of html.matchAll(/<link[^>]+href=["']([^"']+\.css)["']/g)) {
            const assetUrl = match[1];
            if (assetUrl.startsWith('/')) urls.add(assetUrl);
          }

          // Include the first route's lazy chunk in the install-time shell cache.
          const homeChunk = Object.values(bundle).find(
            (item) => item.type === 'chunk' &&
              String(item.facadeModuleId || '').replace(/\\/g, '/').endsWith('/src/views/CinematicHomeView.tsx'),
          );
          if (homeChunk && homeChunk.type === 'chunk') queue.push(homeChunk.fileName);

          const visited = new Set<string>();
          while (queue.length) {
            const fileName = queue.shift()!;
            if (visited.has(fileName)) continue;
            visited.add(fileName);
            const item = bundle[fileName];
            if (!item || item.type !== 'chunk') continue;
            urls.add('/' + fileName);
            for (const cssFile of item.viteMetadata?.importedCss ?? []) urls.add('/' + cssFile);
            queue.push(...item.imports);
          }

          const precacheUrls = [...urls];
          const templatePath = path.resolve(configDir, 'public/sw.js');
          const template = fs.readFileSync(templatePath, 'utf8');
          const buildVersion = createHash('sha256')
            .update(template)
            .update(precacheUrls.join('\n'))
            .digest('hex')
            .slice(0, 12);
          this.emitFile({
            type: 'asset',
            fileName: '__marvelverse_sw_build_marker.txt',
            source: JSON.stringify({buildVersion, precacheUrls}),
          });
        },
        closeBundle(error?: Error) {
          if (error) return;
          const distDir = path.resolve(configDir, 'dist');
          const swPath = path.resolve(distDir, 'sw.js');
          if (!fs.existsSync(swPath)) return;
          const template = fs.readFileSync(swPath, 'utf8');
          const markerPath = path.resolve(distDir, '__marvelverse_sw_build_marker.txt');
          const marker = fs.existsSync(markerPath)
            ? JSON.parse(fs.readFileSync(markerPath, 'utf8')) as {buildVersion: string; precacheUrls: string[]}
            : {buildVersion: 'dev-build', precacheUrls: [] as string[]};
          const buildVersion = marker.buildVersion;
          const precacheUrls = marker.precacheUrls;
          const built = template
            .replace("const VERSION = '__BUILD_VERSION__';", `const VERSION = '${buildVersion}';`)
            .replace('const PRECACHE_URLS = [];', `const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};`);
          fs.writeFileSync(swPath, built, 'utf8');
          if (fs.existsSync(markerPath)) fs.unlinkSync(markerPath);
        },
      },
      // Mirrors the Vercel `/api/tmdb-image` serverless proxy during local `vite dev` and `vite preview`
      {
        name: 'tmdb-image-local-proxy',
        configureServer(server) {
          server.middlewares.use('/sw.js', (_req, res, next) => {
            res.setHeader('Cache-Control', 'no-store, max-age=0');
            next();
          });
          server.middlewares.use('/api/tmdb-image', async (req, res) => {
            await handleLocalTmdbImageProxy(req, res);
          });
        },
        configurePreviewServer(server) {
          server.middlewares.use('/api/tmdb-image', async (req, res) => {
            await handleLocalTmdbImageProxy(req, res);
          });
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'three-vendor',
                test: /node_modules[\\/]three[\\/]/,
                minSize: 20000,
                maxSize: 300000,
                priority: 25,
              },
              {
                // JSON content catalogs are stable across UI changes and can be
                // cached independently from the React route/application code.
                name: 'marvel-data',
                test: /src[\\/]data[\\/].*\.json$/,
                entriesAware: true,
                minSize: 20000,
                maxSize: 120000,
                priority: 24,
              },
              {
                name: 'motion-vendor',
                test: /node_modules[\\/](motion|framer-motion)[\\/]/,
                priority: 20,
              },
              {
                // Split icons by the entry points that actually use them, keeping
                // the initial home-route icon payload from pulling every page's icons.
                name: 'lucide-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                entriesAware: true,
                minSize: 16000,
                maxSize: 90000,
                priority: 15,
              },
              {
                name: 'gsap-vendor',
                test: /node_modules[\\/]gsap[\\/]/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'motion/react',
        'gsap',
        'gsap/ScrollTrigger',
        'three',
        'three/addons/environments/RoomEnvironment.js',
        'three/addons/postprocessing/EffectComposer.js',
        'three/addons/postprocessing/RenderPass.js',
        'three/addons/postprocessing/ShaderPass.js',
        'three/addons/postprocessing/UnrealBloomPass.js',
        'three/addons/shaders/VignetteShader.js',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': configDir,
      },
    },
    server: {
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true,
    },
  };
});
