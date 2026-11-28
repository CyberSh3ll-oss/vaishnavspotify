import type { DetailPage, MusicCollection, Shelf, Song, TempoBucket } from '../../types/music';

const APP_NAME = 'EchoMusicPWA';
const FALLBACK_HOST = 'https://api.audius.co';
let cachedHost: string | null = null;

interface AudiusArtwork {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
}

interface AudiusUser {
  id: string;
  name: string;
  handle: string;
  profile_picture?: AudiusArtwork;
  track_count?: number;
  follower_count?: number;
}

interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  genre?: string;
  mood?: string;
  tags?: string;
  play_count?: number;
  permalink?: string;
  artwork?: AudiusArtwork;
  user: AudiusUser;
}

interface AudiusPlaylist {
  id: string;
  playlist_name: string;
  description?: string;
  artwork?: AudiusArtwork;
  user: AudiusUser;
  tracks?: AudiusTrack[];
}

async function getHost(): Promise<string> {
  if (cachedHost) return cachedHost;
  try {
    const resp = await fetch('https://api.audius.co', { signal: AbortSignal.timeout(6000) });
    if (resp.ok) {
      const json = (await resp.json()) as { data?: string[] };
      if (Array.isArray(json.data) && json.data.length > 0) {
        cachedHost = json.data[0].replace(/\/$/, '');
        return cachedHost;
      }
    }
  } catch {
    // use default API gateway
  }
  cachedHost = FALLBACK_HOST;
  return cachedHost;
}

function inferLanguage(track: AudiusTrack): string {
  const blob = `${track.title} ${track.user?.name ?? ''} ${track.tags ?? ''} ${track.genre ?? ''}`.toLowerCase();
  if (/malayalam|kerala|kochi|mallu/.test(blob)) return 'Malayalam';
  if (/hindi|bollywood|desihop|desi/.test(blob)) return 'Hindi';
  if (/tamil|kollywood|chennai/.test(blob)) return 'Tamil';
  if (/telugu|tollywood|hyderabad/.test(blob)) return 'Telugu';
  if (/kannada|sandalwood/.test(blob)) return 'Kannada';
  if (/punjabi|bhangra/.test(blob)) return 'Punjabi';
  if (/k-?pop|korean/.test(blob)) return 'Korean';
  if (/latin|spanish|reggaeton/.test(blob)) return 'Spanish';
  if (/instrumental|ambient|lo-?fi|classical/.test(blob)) return 'Instrumental';
  return 'English';
}

function inferTempo(genre?: string, mood?: string): TempoBucket {
  const g = `${genre ?? ''} ${mood ?? ''}`.toLowerCase();
  if (/chill|ambient|sleep|sad|melancholic|peaceful|acoustic|lo-?fi|sentimental/.test(g)) return 'slow';
  if (/electronic|edm|dance|drum|dubstep|workout|energetic|hyper|party|techno|house/.test(g)) return 'fast';
  return 'medium';
}

function mapTrack(t: AudiusTrack, host: string): Song {
  const art = t.artwork?.['480x480'] || t.artwork?.['1000x1000'] || t.artwork?.['150x150'];
  const tags = t.tags
    ? t.tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return {
    id: `audius:${t.id}`,
    source: 'audius',
    sourceId: t.id,
    title: t.title,
    artist: t.user?.name || 'Independent Artist',
    artistId: t.user?.id,
    duration: t.duration || 0,
    thumbnail: art,
    streamUrl: `${host}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=${APP_NAME}`,
    isPreview: false,
    externalUrl: t.permalink ? `https://audius.co${t.permalink}` : undefined,
    genre: t.genre || 'Electronic',
    language: inferLanguage(t),
    mood: t.mood || undefined,
    tempo: inferTempo(t.genre, t.mood),
    tags,
    playCount: t.play_count,
  };
}

export async function audiusTrending(limit = 20, genre?: string): Promise<Song[]> {
  const host = await getHost();
  const params = new URLSearchParams({ app_name: APP_NAME, limit: String(limit) });
  if (genre) params.set('genre', genre);
  try {
    const resp = await fetch(`${host}/v1/tracks/trending?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { data?: AudiusTrack[] };
    return (json.data ?? []).filter((t) => Boolean(t.id && t.title)).map((t) => mapTrack(t, host));
  } catch {
    return [];
  }
}

export async function audiusSearchTracks(query: string, limit = 16): Promise<Song[]> {
  const host = await getHost();
  const params = new URLSearchParams({
    query,
    app_name: APP_NAME,
    limit: String(limit),
  });
  try {
    const resp = await fetch(`${host}/v1/tracks/search?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { data?: AudiusTrack[] };
    return (json.data ?? []).filter((t) => Boolean(t.id && t.title)).map((t) => mapTrack(t, host));
  } catch {
    return [];
  }
}

export async function audiusSearchPlaylists(query: string, limit = 8): Promise<MusicCollection[]> {
  const host = await getHost();
  const params = new URLSearchParams({ query, app_name: APP_NAME, limit: String(limit) });
  try {
    const resp = await fetch(`${host}/v1/playlists/search?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { data?: AudiusPlaylist[] };
    return (json.data ?? []).map((p) => ({
      id: `audius-pl:${p.id}`,
      kind: 'playlist',
      source: 'audius',
      browseId: p.id,
      title: p.playlist_name,
      subtitle: p.user?.name ? `Playlist · ${p.user.name}` : 'Audius Playlist',
      thumbnail: p.artwork?.['480x480'] || p.artwork?.['150x150'],
    }));
  } catch {
    return [];
  }
}

export async function audiusSearchArtists(query: string, limit = 8): Promise<MusicCollection[]> {
  const host = await getHost();
  const params = new URLSearchParams({ query, app_name: APP_NAME, limit: String(limit) });
  try {
    const resp = await fetch(`${host}/v1/users/search?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { data?: AudiusUser[] };
    return (json.data ?? [])
      .filter((u) => (u.track_count ?? 0) > 0)
      .map((u) => ({
        id: `audius-ar:${u.id}`,
        kind: 'artist',
        source: 'audius',
        browseId: u.id,
        title: u.name,
        subtitle: `@${u.handle} · ${u.track_count ?? 0} tracks`,
        thumbnail: u.profile_picture?.['480x480'] || u.profile_picture?.['150x150'],
      }));
  } catch {
    return [];
  }
}

export async function audiusDetail(collection: MusicCollection): Promise<DetailPage | null> {
  const host = await getHost();
  try {
    if (collection.kind === 'playlist') {
      const resp = await fetch(
        `${host}/v1/playlists/${encodeURIComponent(collection.browseId)}/tracks?app_name=${APP_NAME}`
      );
      if (!resp.ok) return null;
      const json = (await resp.json()) as { data?: AudiusTrack[] };
      const songs = (json.data ?? []).map((t) => mapTrack(t, host));
      const shelves: Shelf[] = songs.length
        ? [{ id: 'tracks', title: 'Tracks', items: songs.map((song) => ({ type: 'song', song })) }]
        : [];
      return {
        title: collection.title,
        subtitle: collection.subtitle,
        thumbnail: collection.thumbnail,
        kind: 'playlist',
        shelves,
      };
    }

    if (collection.kind === 'artist') {
      const resp = await fetch(
        `${host}/v1/users/${encodeURIComponent(collection.browseId)}/tracks?app_name=${APP_NAME}&limit=30`
      );
      if (!resp.ok) return null;
      const json = (await resp.json()) as { data?: AudiusTrack[] };
      const songs = (json.data ?? []).map((t) => mapTrack(t, host));
      const shelves: Shelf[] = songs.length
        ? [{ id: 'tracks', title: 'Top Tracks', items: songs.map((song) => ({ type: 'song', song })) }]
        : [];
      return {
        title: collection.title,
        subtitle: collection.subtitle,
        thumbnail: collection.thumbnail,
        kind: 'artist',
        shelves,
      };
    }
  } catch {
    return null;
  }
  return null;
}
