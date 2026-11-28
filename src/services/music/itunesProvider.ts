import type { DetailPage, MusicCollection, Shelf, Song, TempoBucket } from '../../types/music';

interface ITunesResult {
  wrapperType?: string;
  kind?: string;
  trackId?: number;
  collectionId?: number;
  artistId?: number;
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  trackViewUrl?: string;
  collectionViewUrl?: string;
  artistViewUrl?: string;
  trackCount?: number;
  country?: string;
}

function hiResArtwork(url?: string, size = 600): string | undefined {
  if (!url) return undefined;
  return url.replace(/100x100bb/i, `${size}x${size}bb`);
}

function inferLanguage(r: ITunesResult, hint?: string): string {
  if (hint) return hint;
  const blob = `${r.trackName ?? ''} ${r.collectionName ?? ''} ${r.artistName ?? ''} ${r.primaryGenreName ?? ''}`.toLowerCase();
  if (/malayalam|sushin|hesham|vineeth|yesudas|chithra|shaan rahman|gopi sundar|vidyasagar|bijibal|rex vijayan/.test(blob)) {
    return 'Malayalam';
  }
  if (/hindi|bollywood|arijit|pritam|shreya|vishal|amit trivedi|atif/.test(blob)) return 'Hindi';
  if (/tamil|anirudh|ilayaraja|yuvan|harris jayaraj|sid sriram|santhosh narayanan|gv prakash/.test(blob)) {
    return 'Tamil';
  }
  if (/telugu|thaman|devi sri prasad|keeravani|tollywood/.test(blob)) return 'Telugu';
  if (/kannada|punjabi|korean|k-pop/.test(blob)) {
    if (/kannada/.test(blob)) return 'Kannada';
    if (/punjabi/.test(blob)) return 'Punjabi';
    return 'Korean';
  }
  if (/indian|regional indian|tamil|telugu|malayalam/.test(blob)) return 'Hindi';
  return 'English';
}

function inferMood(genre?: string, title?: string): string {
  const s = `${genre ?? ''} ${title ?? ''}`.toLowerCase();
  if (/chill|acoustic|lo-?fi|ambient|unplugged/.test(s)) return 'Chill';
  if (/love|romance|romantic|melody|soul|r&b|ballad/.test(s)) return 'Romantic';
  if (/dance|electronic|edm|hip-hop|rap|workout|party/.test(s)) return 'Energetic';
  if (/classical|instrumental|piano|focus|study/.test(s)) return 'Focus';
  if (/sad|blue|rain|night|heart/.test(s)) return 'Melancholic';
  return 'Happy';
}

function inferTempo(genre?: string): TempoBucket {
  const g = (genre ?? '').toLowerCase();
  if (/classical|ambient|acoustic|jazz|ballad/.test(g)) return 'slow';
  if (/dance|electronic|hip-hop|rock|metal|pop/.test(g)) return 'fast';
  return 'medium';
}

function mapSong(r: ITunesResult, languageHint?: string): Song | null {
  if (!r.trackId || !r.trackName || !r.previewUrl) return null;
  const genre = r.primaryGenreName || 'Pop';
  return {
    id: `itunes:${r.trackId}`,
    source: 'itunes',
    sourceId: String(r.trackId),
    title: r.trackName,
    artist: r.artistName || 'Unknown Artist',
    artistId: r.artistId ? String(r.artistId) : undefined,
    album: r.collectionName,
    albumId: r.collectionId ? String(r.collectionId) : undefined,
    duration: r.trackTimeMillis ? Math.round(r.trackTimeMillis / 1000) : 30,
    thumbnail: hiResArtwork(r.artworkUrl100, 600),
    streamUrl: r.previewUrl,
    isPreview: true,
    externalUrl: r.trackViewUrl,
    genre,
    language: inferLanguage(r, languageHint),
    mood: inferMood(genre, r.trackName),
    tempo: inferTempo(genre),
    tags: [genre, inferLanguage(r, languageHint)].filter(Boolean),
  };
}

export async function itunesSearchSongs(
  query: string,
  limit = 18,
  country = 'IN',
  languageHint?: string
): Promise<Song[]> {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'song',
    country,
    limit: String(limit),
  });
  try {
    const resp = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { results?: ITunesResult[] };
    const songs: Song[] = [];
    for (const r of json.results ?? []) {
      const mapped = mapSong(r, languageHint);
      if (mapped) songs.push(mapped);
    }
    return songs;
  } catch {
    return [];
  }
}

export async function itunesSearchAlbums(query: string, limit = 10, country = 'IN'): Promise<MusicCollection[]> {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'album',
    country,
    limit: String(limit),
  });
  try {
    const resp = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { results?: ITunesResult[] };
    return (json.results ?? [])
      .filter((r) => Boolean(r.collectionId && r.collectionName))
      .map((r) => ({
        id: `itunes-al:${r.collectionId}`,
        kind: 'album',
        source: 'itunes',
        browseId: String(r.collectionId),
        title: r.collectionName!,
        subtitle: `${r.artistName ?? 'Album'}${r.trackCount ? ` · ${r.trackCount} songs` : ''}`,
        thumbnail: hiResArtwork(r.artworkUrl100, 600),
      }));
  } catch {
    return [];
  }
}

export async function itunesSearchArtists(query: string, limit = 8, country = 'IN'): Promise<MusicCollection[]> {
  const params = new URLSearchParams({
    term: query,
    media: 'music',
    entity: 'musicArtist',
    country,
    limit: String(limit),
  });
  try {
    const resp = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
    if (!resp.ok) return [];
    const json = (await resp.json()) as { results?: ITunesResult[] };
    return (json.results ?? [])
      .filter((r) => Boolean(r.artistId && r.artistName))
      .map((r) => ({
        id: `itunes-ar:${r.artistId}`,
        kind: 'artist',
        source: 'itunes',
        browseId: String(r.artistId),
        title: r.artistName!,
        subtitle: r.primaryGenreName ? `Artist · ${r.primaryGenreName}` : 'Artist',
        thumbnail: undefined,
      }));
  } catch {
    return [];
  }
}

export async function itunesDetail(collection: MusicCollection): Promise<DetailPage | null> {
  const entity = collection.kind === 'album' ? 'song' : 'song';
  const params = new URLSearchParams({
    id: collection.browseId,
    entity,
    limit: '30',
    country: 'IN',
  });
  try {
    const resp = await fetch(`https://itunes.apple.com/lookup?${params.toString()}`);
    if (!resp.ok) return null;
    const json = (await resp.json()) as { results?: ITunesResult[] };
    const results = json.results ?? [];
    if (results.length === 0) return null;

    const header = results[0];
    const songs: Song[] = [];
    for (const r of results.slice(1)) {
      const mapped = mapSong(r);
      if (mapped) songs.push(mapped);
    }

    const art =
      collection.thumbnail ||
      hiResArtwork(header.artworkUrl100, 600) ||
      songs[0]?.thumbnail;

    const shelves: Shelf[] = songs.length
      ? [
          {
            id: 'songs',
            title: collection.kind === 'album' ? 'Songs' : 'Top Songs',
            items: songs.map((song) => ({ type: 'song', song })),
          },
        ]
      : [];

    return {
      title: header.collectionName || header.artistName || collection.title,
      subtitle:
        collection.kind === 'album'
          ? `${header.artistName ?? ''} · ${songs.length} songs`
          : header.primaryGenreName || collection.subtitle,
      thumbnail: art,
      kind: collection.kind,
      shelves,
    };
  } catch {
    return null;
  }
}
