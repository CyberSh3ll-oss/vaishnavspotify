import type {
  DetailPage,
  MusicCollection,
  SearchFilter,
  Shelf,
  Song,
  SourceSettings,
  TasteProfile,
} from '../../types/music';
import {
  audiusDetail,
  audiusSearchArtists,
  audiusSearchPlaylists,
  audiusSearchTracks,
  audiusTrending,
} from './audiusProvider';
import {
  itunesDetail,
  itunesSearchAlbums,
  itunesSearchArtists,
  itunesSearchSongs,
} from './itunesProvider';
import { jamendoPopularTracks, jamendoSearchTracks } from './jamendoProvider';

const searchCache = new Map<string, { ts: number; shelves: Shelf[] }>();
const poolCache = new Map<string, { ts: number; songs: Song[] }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes to preserve battery & bandwidth

const LANGUAGE_SEED_QUERIES: Record<string, string[]> = {
  Malayalam: ['Malayalam hits', 'Sushin Shyam', 'Hesham Abdul Wahab'],
  Hindi: ['Bollywood melody', 'Arijit Singh', 'A R Rahman Hindi'],
  Tamil: ['Tamil hits', 'Anirudh Ravichander', 'A R Rahman Tamil'],
  Telugu: ['Telugu melody hits', 'Sid Sriram Telugu'],
  English: ['Pop hits', 'Indie chill'],
  Kannada: ['Kannada hits'],
  Punjabi: ['Punjabi hits'],
  Korean: ['K-Pop hits'],
  Spanish: ['Latin Pop'],
  Instrumental: ['Lo-Fi chill instrumental', 'Acoustic piano'],
};

function deduplicateSongs(songs: Song[]): Song[] {
  const seen = new Set<string>();
  const out: Song[] = [];
  for (const s of songs) {
    const key = `${s.title.toLowerCase().trim()}::${s.artist.toLowerCase().trim()}`;
    if (seen.has(s.id) || seen.has(key)) continue;
    seen.add(s.id);
    seen.add(key);
    out.push(s);
  }
  return out;
}

/**
 * Fetches a diverse candidate pool of legal playable tracks tailored to the user's
 * languages, genres, and artists, which the 5 recommendation algorithms score in parallel.
 */
export async function fetchCandidatePool(
  taste: TasteProfile,
  sources: SourceSettings
): Promise<Song[]> {
  const cacheKey = JSON.stringify({
    langs: taste.languages,
    genres: taste.genres,
    artists: taste.artists.slice(0, 4),
    sources,
  });
  const cached = poolCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.songs;
  }

  const tasks: Promise<Song[]>[] = [];

  // 1. Audius full-length trending & genre/artist queries
  if (sources.audiusEnabled) {
    tasks.push(audiusTrending(24));
    for (const genre of taste.genres.slice(0, 2)) {
      tasks.push(audiusSearchTracks(genre, 10));
    }
    for (const lang of taste.languages.slice(0, 2)) {
      if (lang !== 'English') {
        tasks.push(audiusSearchTracks(`${lang} music`, 8));
      }
    }
  }

  // 2. Jamendo full-length Creative Commons tracks (when free client_id is configured)
  if (sources.jamendoClientId.trim()) {
    tasks.push(jamendoPopularTracks(sources.jamendoClientId, 20));
    if (taste.genres[0]) {
      tasks.push(jamendoSearchTracks(sources.jamendoClientId, taste.genres[0], 10));
    }
  }

  // 3. iTunes Search API for rich multilingual catalog (Malayalam, Hindi, Tamil, Telugu, English, etc.)
  if (sources.itunesEnabled) {
    const selectedLangs = taste.languages.length > 0 ? taste.languages.slice(0, 3) : ['English', 'Malayalam', 'Hindi'];
    for (const lang of selectedLangs) {
      const seeds = LANGUAGE_SEED_QUERIES[lang] ?? [`${lang} music`];
      tasks.push(itunesSearchSongs(seeds[0], 14, 'IN', lang));
    }
    for (const artist of taste.artists.slice(0, 3)) {
      tasks.push(itunesSearchSongs(artist, 8, 'IN'));
    }
  }

  const settled = await Promise.allSettled(tasks);
  const combined: Song[] = [];
  for (const res of settled) {
    if (res.status === 'fulfilled') {
      combined.push(...res.value);
    }
  }

  const deduped = deduplicateSongs(combined);
  if (deduped.length > 0) {
    poolCache.set(cacheKey, { ts: Date.now(), songs: deduped });
  }
  return deduped;
}

/**
 * Unified legal search across Audius, iTunes, and optional Jamendo.
 */
export async function searchCatalog(
  query: string,
  filter: SearchFilter,
  sources: SourceSettings
): Promise<Shelf[]> {
  const q = query.trim();
  if (!q) return [];
  const cacheKey = `${q.toLowerCase()}::${filter}::${sources.audiusEnabled}:${sources.itunesEnabled}:${Boolean(sources.jamendoClientId)}`;
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.shelves;
  }

  const shelves: Shelf[] = [];

  const wantSongs = filter === 'all' || filter === 'songs';
  const wantAlbums = filter === 'all' || filter === 'albums';
  const wantArtists = filter === 'all' || filter === 'artists';
  const wantPlaylists = filter === 'all' || filter === 'playlists';

  const [audiusSongs, itunesSongs, jamendoSongs, itunesAlbums, audiusArtists, itunesArtists, audiusPlaylists] =
    await Promise.all([
      wantSongs && sources.audiusEnabled ? audiusSearchTracks(q, 14) : Promise.resolve([]),
      wantSongs && sources.itunesEnabled ? itunesSearchSongs(q, 16) : Promise.resolve([]),
      wantSongs && sources.jamendoClientId.trim()
        ? jamendoSearchTracks(sources.jamendoClientId, q, 10)
        : Promise.resolve([]),
      wantAlbums && sources.itunesEnabled ? itunesSearchAlbums(q, 10) : Promise.resolve([]),
      wantArtists && sources.audiusEnabled ? audiusSearchArtists(q, 6) : Promise.resolve([]),
      wantArtists && sources.itunesEnabled ? itunesSearchArtists(q, 8) : Promise.resolve([]),
      wantPlaylists && sources.audiusEnabled ? audiusSearchPlaylists(q, 8) : Promise.resolve([]),
    ]);

  // Prioritize full-length tracks first, then multilingual previews
  const mergedSongs = deduplicateSongs([...audiusSongs, ...jamendoSongs, ...itunesSongs]);
  if (mergedSongs.length > 0) {
    shelves.push({
      id: 'songs',
      title: 'Songs',
      items: mergedSongs.map((song) => ({ type: 'song', song })),
    });
  }

  if (itunesAlbums.length > 0) {
    shelves.push({
      id: 'albums',
      title: 'Albums',
      items: itunesAlbums.map((collection) => ({ type: 'collection', collection })),
    });
  }

  const mergedArtists = [...audiusArtists, ...itunesArtists];
  if (mergedArtists.length > 0) {
    shelves.push({
      id: 'artists',
      title: 'Artists',
      items: mergedArtists.map((collection) => ({ type: 'collection', collection })),
    });
  }

  if (audiusPlaylists.length > 0) {
    shelves.push({
      id: 'playlists',
      title: 'Playlists',
      items: audiusPlaylists.map((collection) => ({ type: 'collection', collection })),
    });
  }

  searchCache.set(cacheKey, { ts: Date.now(), shelves });
  return shelves;
}

export async function fetchCollectionDetail(collection: MusicCollection): Promise<DetailPage | null> {
  if (collection.source === 'audius') {
    return audiusDetail(collection);
  }
  if (collection.source === 'itunes') {
    return itunesDetail(collection);
  }
  return null;
}

/**
 * Legal radio/related-track fetcher replacing YouTube Music's radio endpoint.
 */
export async function fetchRelatedTracks(
  song: Song,
  sources: SourceSettings
): Promise<Song[]> {
  const query = `${song.artist} ${song.genre ?? ''}`.trim();
  const [a, i] = await Promise.all([
    sources.audiusEnabled ? audiusSearchTracks(query, 8) : Promise.resolve([]),
    sources.itunesEnabled ? itunesSearchSongs(song.artist, 10) : Promise.resolve([]),
  ]);
  return deduplicateSongs([...a, ...i]).filter((s) => s.id !== song.id).slice(0, 12);
}
