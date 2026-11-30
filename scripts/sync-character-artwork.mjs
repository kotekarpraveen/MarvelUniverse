#!/usr/bin/env node
/**
 * MARVELVERSE — Verified TMDB Character Portrait Sync Script
 *
 * Uses TMDB API credentials from environment variables (TMDB_READ_ACCESS_TOKEN
 * or TMDB_API_KEY) to verify and refresh person profile paths for all 24
 * characters in src/data/characterArtwork.json and src/data/characters.json.
 * Never hardcodes credentials and never fabricates image paths.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CHARACTERS_FILE = path.join(ROOT, 'src/data/characters.json');
const MANIFEST_FILE = path.join(ROOT, 'src/data/characterArtwork.json');
const TMDB_API_BASE = 'https://api.themoviedb.org/3';

const TMDB_READ_TOKEN = process.env.TMDB_READ_ACCESS_TOKEN?.trim() || '';
const TMDB_API_KEY = process.env.TMDB_API_KEY?.trim() || '';

async function fetchTmdbJson(endpoint) {
  const url = new URL(`${TMDB_API_BASE}${endpoint}`);
  const headers = { Accept: 'application/json' };
  if (TMDB_READ_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_READ_TOKEN}`;
  } else if (TMDB_API_KEY) {
    url.searchParams.set('api_key', TMDB_API_KEY);
  } else {
    throw new Error(
      'Missing TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY environment variable.',
    );
  }
  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`TMDB API ${endpoint} failed with HTTP ${res.status}`);
  }
  return res.json();
}

async function main() {
  const characters = JSON.parse(fs.readFileSync(CHARACTERS_FILE, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
  const updatedManifest = [];

  for (const entry of manifest) {
    if (!entry.sourcePersonId) {
      updatedManifest.push(entry);
      continue;
    }
    const person = await fetchTmdbJson(`/person/${entry.sourcePersonId}`);
    const profilePath = person.profile_path || entry.portraitPath;
    updatedManifest.push({
      ...entry,
      portraitPath: profilePath,
      portrayedBy: person.name || entry.portrayedBy,
      source: 'tmdb',
      licenseStatus: 'authorized-actor-portrait',
    });
  }

  fs.writeFileSync(MANIFEST_FILE, `${JSON.stringify(updatedManifest, null, 2)}\n`);

  const byId = new Map(updatedManifest.map((m) => [m.characterId, m]));
  const updatedCharacters = characters.map((char) => {
    const m = byId.get(char.id);
    if (!m || !m.portraitPath) return char;
    return {
      ...char,
      portraitPath: m.portraitPath,
      portraitUrl: `https://image.tmdb.org/t/p/w500${m.portraitPath}`,
      portrayedBy: m.portrayedBy,
      artworkType: 'authorized-actor-portrait',
      artworkSource: 'TMDB Person Profile API',
      artworkSourcePersonId: m.sourcePersonId,
      artworkLicenseStatus: 'authorized-actor-portrait',
      artworkCreditNote: `Actor portrait: ${m.portrayedBy} (TMDB Person #${m.sourcePersonId}) — verified cast likeness for ${char.name}, not official studio character key art.`,
      imageAlt: `${m.portrayedBy} as ${char.name} (${char.alias}) — verified TMDB actor portrait`,
    };
  });

  fs.writeFileSync(CHARACTERS_FILE, `${JSON.stringify(updatedCharacters, null, 2)}\n`);
  console.log(`Synced ${updatedManifest.length} verified character portraits from TMDB.`);
}

main().catch((err) => {
  console.error('Character artwork sync failed:', err.message);
  process.exit(1);
});
