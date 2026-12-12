#!/usr/bin/env node
/**
 * MARVELVERSE — TMDB actor portrait verification.
 * A portrait is added only when TMDB confirms the actor's exact name,
 * a matching character credit, and a non-empty person profile image.
 * This displays actor likenesses, never claims studio character key art.
 */
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
dotenv.config();

const ROOT = process.cwd();
const CHARACTERS_FILE = path.join(ROOT, 'src/data/characters.json');
const MANIFEST_FILE = path.join(ROOT, 'src/data/characterArtwork.json');
const AUDIT_FILE = path.join(ROOT, 'public/_character-artwork-audit.json');
const TMDB_API_BASE = 'https://api.themoviedb.org/3';
const TOKEN = process.env.TMDB_READ_ACCESS_TOKEN?.trim() || '';
const API_KEY = process.env.TMDB_API_KEY?.trim() || '';

const CAST = {
  'bucky-barnes': { actor: 'Sebastian Stan', roles: ['Bucky Barnes', 'James Buchanan Barnes', 'Winter Soldier'] },
  'sam-wilson': { actor: 'Anthony Mackie', roles: ['Sam Wilson', 'Falcon', 'Captain America', 'Sam Wilson / Captain America', 'Sam Wilson / Falcon', 'Falcon / Captain America'] },
  'vision': { actor: 'Paul Bettany', roles: ['Vision', 'The Vision', 'White Vision'] },
  'kamala-khan': { actor: 'Iman Vellani', roles: ['Kamala Khan', 'Ms. Marvel'] },
  'maya-lopez': { actor: 'Alaqua Cox', roles: ['Maya Lopez', 'Echo'] },
  'marc-spector': { actor: 'Oscar Isaac', roles: ['Marc Spector', 'Steven Grant', 'Moon Knight', 'Jake Lockley', 'Marc Spector / Steven Grant / Moon Knight', 'Steven Grant / Marc Spector', 'Marc Spector / Moon Knight', 'Marc Spector / Steven Grant / Jake Lockley', 'Marc Spector / Steven Grant / Moon Knight (archive footage)'] },
  'kate-bishop': { actor: 'Hailee Steinfeld', roles: ['Kate Bishop'] },
  'riri-williams': { actor: 'Dominique Thorne', roles: ['Riri Williams', 'Ironheart'] },
  'agatha-harkness': { actor: 'Kathryn Hahn', roles: ['Agatha Harkness', 'Agatha', 'Agnes', 'Agatha Harkness / Agnes', 'Agatha Harkness / Agnes O Connor', 'Agnes / Agatha Harkness (archive footage)'] },
  'jessica-jones': { actor: 'Krysten Ritter', roles: ['Jessica Jones'] },
  'luke-cage': { actor: 'Mike Colter', roles: ['Luke Cage', 'Carl Lucas'] },
  'iron-fist': { actor: 'Finn Jones', roles: ['Danny Rand', 'Iron Fist'] },
  'groot': { actor: 'Vin Diesel', roles: ['Groot', 'Groot (voice)', 'Groot (uncredited)'] },
  'okoye': { actor: 'Danai Gurira', roles: ['Okoye'] },
  'wong': { actor: 'Benedict Wong', roles: ['Wong'] },
  'monica-rambeau': { actor: 'Teyonah Parris', roles: ['Monica Rambeau', 'Photon', 'Spectrum'] },
  'shuri': { actor: 'Letitia Wright', roles: ['Shuri'] },
  'john-walker': { actor: 'Wyatt Russell', roles: ['John Walker', 'U.S. Agent', 'US Agent'] },
  'sharon-carter': { actor: 'Emily VanCamp', roles: ['Sharon Carter', 'Agent 13', 'Power Broker'] },
  'wonder-man': { actor: 'Yahya Abdul-Mateen II', roles: ['Simon Williams', 'Wonder Man'] },
  'jack-russell': { actor: 'Gael García Bernal', roles: ['Jack Russell', 'Werewolf by Night'] },
  'peggy-carter': { actor: 'Hayley Atwell', roles: ['Peggy Carter', 'Margaret Carter'] },
  'daisy-johnson': { actor: 'Chloe Bennet', roles: ['Daisy Johnson', 'Quake', 'Skye', 'Daisy Johnson / Quake'] },
  'phil-coulson': { actor: 'Clark Gregg', roles: ['Phil Coulson', 'Agent Coulson'] },
  'melinda-may': { actor: 'Ming-Na Wen', roles: ['Melinda May', 'The Cavalry'] },
  'leo-fitz': { actor: 'Iain De Caestecker', roles: ['Leo Fitz', 'Leopold Fitz'] },
  'jemma-simmons': { actor: 'Elizabeth Henstridge', roles: ['Jemma Simmons', 'Agent Simmons'] },
  'black-bolt': { actor: 'Anson Mount', roles: ['Black Bolt', 'Blackagar Boltagon'] },
  'medusa': { actor: 'Serinda Swan', roles: ['Medusa'] },
  'nico-minoru': { actor: 'Lyrica Okano', roles: ['Nico Minoru'] },
  'karolina-dean': { actor: 'Virginia Gardner', roles: ['Karolina Dean'] },
  'alex-wilder': { actor: 'Rhenzy Feliz', roles: ['Alex Wilder'] },
  'tandy-bowen': { actor: 'Olivia Holt', roles: ['Tandy Bowen', 'Dagger'] },
  'tyrone-johnson': { actor: 'Aubrey Joseph', roles: ['Tyrone Johnson', 'Cloak'] },
  'david-haller': { actor: 'Dan Stevens', roles: ['David Haller', 'Legion', 'David', 'David Haller / Legion'] },
  'lauren-strucker': { actor: 'Natalie Alyn Lind', roles: ['Lauren Strucker'] },
  'andy-strucker': { actor: 'Percy Hynes White', roles: ['Andy Strucker'] },
  'lunella-lafayette': { actor: 'Diamond White', roles: ['Lunella Lafayette', 'Moon Girl', 'Lunella Lafayette (voice)', 'Moon Girl (voice)'] },
  'devil-dinosaur': { actor: 'Fred Tatasciore', roles: ['Devil Dinosaur', 'Devil Dinosaur (voice)'] },
  'hiro-hamada': { actor: 'Ryan Potter', roles: ['Hiro Hamada', 'Hiro Hamada (voice)'] },
  'baymax': { actor: 'Scott Adsit', roles: ['Baymax', 'Baymax (voice)'] },
  'modok-character': { actor: 'Patton Oswalt', roles: ['M.O.D.O.K.', 'MODOK', 'George Tarleton', 'M.O.D.O.K. (voice)', 'MODOK (voice)', 'M.O.D.O.K. / George Tarleton', 'M.O.D.O.K. / George Tarleton (voice)', 'MODOK / George Tarleton', 'George Tarleton / M.O.D.O.K. (voice)'] },
  'eternal-sersi': { actor: 'Gemma Chan', roles: ['Sersi'] },
  'eternal-ikaris': { actor: 'Richard Madden', roles: ['Ikaris'] },
  'eternal-ajak': { actor: 'Salma Hayek', roles: ['Ajak'] },
  'eternal-kingo': { actor: 'Kumail Nanjiani', roles: ['Kingo'] },
  'eternal-thena': { actor: 'Angelina Jolie', roles: ['Thena'] },
  'eternal-gilgamesh': { actor: 'Don Lee', roles: ['Gilgamesh'] },
  'eternal-makkari': { actor: 'Lauren Ridloff', roles: ['Makkari'] },
  'eternal-phastos': { actor: 'Brian Tyree Henry', roles: ['Phastos'] },
  'eternal-sprite': { actor: 'Lia McHugh', roles: ['Sprite'] },
  'eternal-druig': { actor: 'Barry Keoghan', roles: ['Druig'] }
};

function normalize(value) {
  return String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
async function tmdb(endpoint) {
  const url = new URL(TMDB_API_BASE + endpoint);
  const headers = { Accept: 'application/json' };
  if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
  else if (API_KEY) url.searchParams.set('api_key', API_KEY);
  else throw new Error('Missing TMDB_READ_ACCESS_TOKEN or TMDB_API_KEY.');
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error('TMDB HTTP ' + response.status + ' for ' + endpoint);
  return response.json();
}
async function main() {
  const characters = JSON.parse(fs.readFileSync(CHARACTERS_FILE, 'utf8'));
  const original = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
  const characterIds = new Set(characters.map(character => character.id));
  const manifest = original.filter(entry => characterIds.has(entry.characterId));
  const byId = new Map(manifest.map(entry => [entry.characterId, entry]));
  const audit = [];
  for (const character of characters) {
    const entry = byId.get(character.id) || {
      characterId: character.id, portraitPath: null, portrayedBy: null,
      creditedRole: character.name, source: null, sourcePersonId: null,
      sourceMovieId: null, referenceMovieId: character.firstAppearanceMovieId || null,
      licenseStatus: 'awaiting-licensed-key-art',
      missingReason: 'No verified TMDB actor portrait is attached.'
    };
    const cast = CAST[character.id];
    if (!cast) {
      audit.push({ characterId: character.id, status: entry.portraitPath ? 'verified-existing' : 'no-cast-mapping' });
      if (!byId.has(character.id)) { manifest.push(entry); byId.set(character.id, entry); }
      continue;
    }
    try {
      let person = null;
      let matchedCredit = null;
      if (entry.sourcePersonId) {
        const existing = await tmdb('/person/' + encodeURIComponent(entry.sourcePersonId) + '?language=en-US');
        if (normalize(existing.name) === normalize(cast.actor)) person = existing;
      }
      if (!person) {
        const search = await tmdb('/search/person?query=' + encodeURIComponent(cast.actor) + '&include_adult=false&language=en-US&page=1');
        person = (search.results || []).find(result => normalize(result.name) === normalize(cast.actor) || normalize(result.name).startsWith(normalize(cast.actor) + ' ')) || null;
      }
      if (!person) {
        audit.push({ characterId: character.id, actor: cast.actor, status: 'actor-not-found' });
        if (!byId.has(character.id)) { manifest.push(entry); byId.set(character.id, entry); }
        continue;
      }
      const credits = await tmdb('/person/' + encodeURIComponent(person.id) + '/combined_credits?language=en-US');
      const expected = new Set(cast.roles.map(normalize));
      const candidates = (credits.cast || []).filter(credit => {
        const roles = [credit.character, ...(credit.roles || []).map(role => role.character)].filter(Boolean);
        return roles.some(role => expected.has(normalize(role)));
      });
      matchedCredit = candidates.find(credit => credit.media_type === 'movie' || credit.media_type === 'tv') || null;
      if (!matchedCredit || !person.profile_path) {
        audit.push({ characterId: character.id, actor: cast.actor, personId: String(person.id),
          status: !matchedCredit ? 'character-credit-not-verified' : 'no-profile-image',
          creditSamples: !matchedCredit ? (character.id === 'modok-character'
            ? (credits.cast || []).filter(credit => /modok|m\.o\.d\.o\.k/i.test((credit.title || credit.name || '') + ' ' + (credit.character || '') + ' ' + (credit.roles || []).map(role => role.character).join(' ')))
            : (credits.cast || []).slice(0, 30)).map(credit => ({
            title: credit.title || credit.name,
            mediaType: credit.media_type,
            character: credit.character || null,
            roles: (credit.roles || []).map(role => role.character)
          })) : [] });
        if (!byId.has(character.id)) { manifest.push(entry); byId.set(character.id, entry); }
        continue;
      }
      const updated = {
        ...entry,
        portraitPath: person.profile_path,
        portrayedBy: person.name,
        creditedRole: matchedCredit.character || cast.roles[0],
        source: 'tmdb',
        sourcePersonId: String(person.id),
        sourceMovieId: matchedCredit.media_type === 'movie' ? String(matchedCredit.id) : null,
        sourceCreditId: String(matchedCredit.id),
        sourceMediaType: matchedCredit.media_type,
        licenseStatus: 'authorized-actor-portrait'
      };
      byId.set(character.id, updated);
      audit.push({ characterId: character.id, actor: person.name, personId: String(person.id),
        matchedRole: updated.creditedRole, mediaType: matchedCredit.media_type,
        creditTitle: matchedCredit.title || matchedCredit.name, status: 'verified' });
    } catch (error) {
      audit.push({ characterId: character.id, actor: cast.actor, status: 'lookup-error', error: error.message });
      if (!byId.has(character.id)) { manifest.push(entry); byId.set(character.id, entry); }
    }
  }
  const updatedManifest = characters.map(character => byId.get(character.id)).filter(Boolean);
  const finalCharacters = characters.map(character => {
    const entry = byId.get(character.id);
    if (!entry || !entry.portraitPath || !entry.sourcePersonId) return character;
    return {
      ...character,
      portraitPath: entry.portraitPath,
      portraitUrl: 'https://image.tmdb.org/t/p/w500' + entry.portraitPath,
      portrayedBy: entry.portrayedBy,
      artworkType: 'authorized-actor-portrait',
      artworkSource: 'TMDB Person Profile API',
      artworkSourcePersonId: entry.sourcePersonId,
      artworkLicenseStatus: 'authorized-actor-portrait',
      artworkCreditNote: 'Actor portrait: ' + entry.portrayedBy + ' (TMDB Person #' + entry.sourcePersonId + ') — verified cast likeness for ' + character.name + ', not official studio character key art.',
      imageAlt: entry.portrayedBy + ' as ' + character.name + ' (' + character.alias + ') — verified TMDB actor portrait'
    };
  });
  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(updatedManifest, null, 2) + '\n');
  fs.writeFileSync(CHARACTERS_FILE, JSON.stringify(finalCharacters, null, 2) + '\n');
  fs.mkdirSync(path.dirname(AUDIT_FILE), { recursive: true });
  fs.writeFileSync(AUDIT_FILE, JSON.stringify({
    generatedAt: new Date().toISOString(),
    totalCharacters: finalCharacters.length,
    verifiedPortraits: updatedManifest.filter(entry => entry.portraitPath && entry.sourcePersonId).length,
    pending: updatedManifest.filter(entry => !entry.portraitPath || !entry.sourcePersonId).map(entry => ({
      characterId: entry.characterId, creditedRole: entry.creditedRole, reason: entry.missingReason || 'No exact actor/character credit with a profile image was verified.'
    })),
    audit,
    artworkManifest: updatedManifest,
    characters: finalCharacters
  }, null, 2) + '\n');
  console.log('Verified ' + updatedManifest.filter(entry => entry.portraitPath && entry.sourcePersonId).length +
    '/' + finalCharacters.length + ' character actor portraits. Removed orphan manifest records: ' +
    (original.length - updatedManifest.length) + '.');
}
main().catch(error => { console.error('Character artwork sync failed:', error.message); process.exit(1); });
