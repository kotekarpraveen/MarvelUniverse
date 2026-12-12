import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const movies = JSON.parse(fs.readFileSync(path.join(root, 'src/data/movies.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/data/movieArtwork.json'), 'utf8'));
const targetIds = new Set([
  'howard-the-duck-1986',
  'captain-america-1990',
  'generation-x-1996',
  'nick-fury-agent-of-shield-1998',
  'elektra-2005',
  'man-thing-2005',
  'punisher-war-zone-2008',
  'ghost-rider-spirit-of-vengeance-2012',
  'ultimate-avengers-2006',
  'ultimate-avengers-2-2006',
  'invincible-iron-man-2007',
  'doctor-strange-sorcerer-supreme-2007',
  'next-avengers-2008',
  'hulk-vs-2009',
  'planet-hulk-2010',
  'thor-tales-of-asgard-2011'
]);
const movieById = new Map(movies.map(movie => [movie.id, movie]));
const entries = manifest.filter(entry => targetIds.has(entry.movieId)).map(entry => {
  const movie = movieById.get(entry.movieId);
  return {
    movieId: entry.movieId,
    title: movie?.title ?? entry.movieId,
    releaseYear: movie?.releaseYear ?? null,
    posterPath: entry.posterPath ?? null,
    backdropPath: entry.backdropPath ?? null,
    source: entry.source ?? null,
    sourceMovieId: entry.sourceMovieId ?? null,
    licenseStatus: entry.licenseStatus ?? null,
    missingReason: entry.missingReason ?? null
  };
});
fs.mkdirSync(path.join(root, 'public'), { recursive: true });
fs.writeFileSync(path.join(root, 'public/_artwork-audit.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  targetCount: entries.length,
  populatedCount: entries.filter(entry => entry.posterPath && entry.sourceMovieId && entry.licenseStatus === 'authorized-licensed').length,
  entries
}, null, 2) + '\n');
console.log('Exported temporary artwork audit JSON for ' + entries.length + ' target titles.');
