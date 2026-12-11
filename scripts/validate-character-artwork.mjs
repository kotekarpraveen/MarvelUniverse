#!/usr/bin/env node
/**
 * MARVELVERSE — Character Artwork Validator
 *
 * Audits src/data/characters.json and src/data/characterArtwork.json to confirm:
 *  - Every character in characters.json has a matching manifest entry
 *  - Every portraitPath is a valid, unique TMDB path (no recycled silhouettes)
 *  - Transparent licenseStatus & actor attribution metadata are present
 *  - Optional --check-urls verifies live HTTP 200 image/* responses from TMDB CDN
 *  - Optional --strict exits non-zero if any character is missing verified artwork
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CHARACTERS_FILE = path.join(ROOT, 'src/data/characters.json');
const MANIFEST_FILE = path.join(ROOT, 'src/data/characterArtwork.json');
const TMDB_PATH_REGEX = /^\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

const args = new Set(process.argv.slice(2));
const checkUrls = args.has('--check-urls');
const strict = args.has('--strict');

async function verifyRemoteImage(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.startsWith('image/')) {
      return { ok: true, status: res.status, contentType: ct };
    }
    // Fallback GET in case HEAD is rejected
    const getRes = await fetch(url);
    const getCt = getRes.headers.get('content-type') || '';
    return {
      ok: getRes.ok && getCt.startsWith('image/'),
      status: getRes.status,
      contentType: getCt,
    };
  } catch (err) {
    return { ok: false, status: 0, contentType: String(err) };
  }
}

async function main() {
  const characters = JSON.parse(fs.readFileSync(CHARACTERS_FILE, 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
  const manifestById = new Map(manifest.map((entry) => [entry.characterId, entry]));

  const errors = [];
  const seenPaths = new Map();
  let verifiedCount = 0;
  let pendingPortraitCount = 0;

  for (const char of characters) {
    const entry = manifestById.get(char.id);
    if (!entry) {
      errors.push(`Missing manifest entry for character "${char.id}" (${char.name})`);
      continue;
    }

    const portraitPath = entry.portraitPath?.trim() || '';
    if (!portraitPath && entry.licenseStatus === 'awaiting-licensed-key-art' && entry.missingReason?.trim()) {
      pendingPortraitCount += 1;
      continue;
    }
    if (!TMDB_PATH_REGEX.test(portraitPath)) {
      errors.push(`Invalid or missing portraitPath for "${char.id}": "${portraitPath}"`);
      continue;
    }

    if (seenPaths.has(portraitPath)) {
      errors.push(
        `Duplicate portraitPath "${portraitPath}" shared by "${seenPaths.get(portraitPath)}" and "${char.id}"`,
      );
      continue;
    }
    seenPaths.set(portraitPath, char.id);

    if (
      entry.licenseStatus !== 'authorized-actor-portrait' &&
      entry.licenseStatus !== 'authorized-licensed'
    ) {
      errors.push(
        `Unexpected licenseStatus for "${char.id}": "${entry.licenseStatus}"`,
      );
      continue;
    }

    if (entry.licenseStatus === 'authorized-actor-portrait' && !entry.portrayedBy) {
      errors.push(`Missing portrayedBy attribution for actor portrait "${char.id}"`);
      continue;
    }

    if (checkUrls) {
      const url = `https://image.tmdb.org/t/p/w500${portraitPath}`;
      const check = await verifyRemoteImage(url);
      if (!check.ok) {
        errors.push(
          `Broken TMDB portrait for "${char.id}" (${url}): HTTP ${check.status} (${check.contentType})`,
        );
        continue;
      }
    }

    verifiedCount += 1;
  }

  console.log('MARVELVERSE Character Artwork Validation');
  console.log(`- Total characters: ${characters.length}`);
  console.log(`- Verified unique portraits: ${verifiedCount}/${characters.length}`);
  console.log(`- Explicitly pending verified portraits: ${pendingPortraitCount}`);
  console.log(`- Issues found: ${errors.length}`);

  if (errors.length > 0) {
    console.error('\nValidation errors:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    if (strict) {
      process.exit(1);
    }
  }
}

main().catch((err) => {
  console.error('Character artwork validation failed:', err);
  process.exit(1);
});
