import type { Song, TempoBucket } from '../../types/music';

interface JamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_id: string;
  artist_name: string;
  album_name?: string;
  album_id?: string;
  image?: string;
  album_image?: string;
  audio: string;
  shareurl?: string;
  musicinfo?: {
    speed?: string;
    lang?: string;
    tags?: {
      genres?: string[];
      vartags?: string[];
    };
  };
}

function mapSpeed(speed?: string): TempoBucket {
  if (!speed) return 'medium';
  const s = speed.toLowerCase();
  if (s === 'verylow' || s === 'low') return 'slow';
  if (s === 'high' || s === 'veryhigh') return 'fast';
  return 'medium';
}

function mapLang(code?: string): string {
  const map: Record<string, string> = {
    en: 'English',
    hi: 'Hindi',
    ml: 'Malayalam',
    ta: 'Tamil',
    te: 'Telugu',
    es: 'Spanish',
    ko: 'Korean',
    fr: 'French',
  };
  if (!code) return 'Instrumental';
  return map[code.toLowerCase()] || 'English';
}

function mapTrack(t: JamendoTrack): Song {
  const genres = t.musicinfo?.tags?.genres ?? [];
  const moods = t.musicinfo?.tags?.vartags ?? [];
  return {
    id: `jamendo:${t.id}`,
    source: 'jamendo',
    sourceId: t.id,
    title: t.name,
    artist: t.artist_name,
    artistId: t.artist_id,
    album: t.album_name,
    albumId: t.album_id,
    duration: t.duration || 0,
    thumbnail: t.album_image || t.image,
    streamUrl: t.audio,
    isPreview: false,
    externalUrl: t.shareurl,
    genre: genres[0] || 'Indie',
    language: mapLang(t.musicinfo?.lang),
    mood: moods[0] || 'Chill',
    tempo: mapSpeed(t.musicinfo?.speed),
    tags: [...genres, ...moods],
  };
}

/**
 * Legal Creative Commons full-length music streaming via Jamendo API v3.0.
 * Requires a free client_id from https://devportal.jamendo.com/
 */
export async function jamendoSearchTracks(
  clientId: string,
  query: string,
  limit = 14
): Promise<Song[]> {
  if (!clientId.trim()) return [];
  const params = new URLSearchParams({
    client_id: clientId.trim(),
    format: 'json',
    limit: String(limit),
    search: query,
    include: 'musicinfo',
    audioformat: 'mp32',
  });
  try {
    const resp = await fetch(`https://api.jamendo.com/v3.0/tracks/?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { results?: JamendoTrack[] };
    return (json.results ?? []).filter((t) => Boolean(t.audio)).map(mapTrack);
  } catch {
    return [];
  }
}

export async function jamendoPopularTracks(clientId: string, limit = 20): Promise<Song[]> {
  if (!clientId.trim()) return [];
  const params = new URLSearchParams({
    client_id: clientId.trim(),
    format: 'json',
    limit: String(limit),
    order: 'popularity_week',
    include: 'musicinfo',
    audioformat: 'mp32',
  });
  try {
    const resp = await fetch(`https://api.jamendo.com/v3.0/tracks/?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { results?: JamendoTrack[] };
    return (json.results ?? []).filter((t) => Boolean(t.audio)).map(mapTrack);
  } catch {
    return [];
  }
}
