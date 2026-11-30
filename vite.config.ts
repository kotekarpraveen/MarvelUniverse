import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type {IncomingMessage, ServerResponse} from 'http';
import path from 'path';
import {defineConfig} from 'vite';
import tmdbImageHandler from './api/tmdb-image.js';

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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Mirrors the Vercel `/api/tmdb-image` serverless proxy during local `vite dev` and `vite preview`
      {
        name: 'tmdb-image-local-proxy',
        configureServer(server) {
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
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
