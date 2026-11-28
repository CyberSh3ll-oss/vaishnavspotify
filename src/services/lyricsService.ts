import type { LyricLine, Lyrics, Song } from '../types/music';

interface LrcLibRecord {
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
}

const lyricsCache = new Map<string, Lyrics | null>();

export function parseLRC(raw: string): LyricLine[] {
  const regex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  const entries: Array<{ time: number; text: string }> = [];

  for (const line of raw.split(/\r?\n/)) {
    const matches = [...line.matchAll(regex)];
    if (matches.length === 0) continue;
    const last = matches[matches.length - 1];
    const lastEnd = (last.index ?? 0) + last[0].length;
    const text = line.slice(lastEnd).trim();

    for (const m of matches) {
      const mins = Number(m[1]) || 0;
      const secs = Number(m[2]) || 0;
      const fracStr = m[3] ? `0.${m[3]}` : '0';
      const frac = Number(fracStr) || 0;
      entries.push({ time: mins * 60 + secs + frac, text });
    }
  }

  entries.sort((a, b) => a.time - b.time);
  return entries.map((entry, idx) => ({
    id: idx,
    time: entry.time,
    text: entry.text,
  }));
}

function buildLyrics(record: LrcLibRecord): Lyrics | null {
  if (record.syncedLyrics && record.syncedLyrics.trim().length > 0) {
    const lines = parseLRC(record.syncedLyrics);
    if (lines.length > 0) {
      return { lines, synced: true, source: 'LRCLIB' };
    }
  }
  if (record.plainLyrics && record.plainLyrics.trim().length > 0) {
    const lines = record.plainLyrics.split(/\r?\n/).map((text, idx) => ({
      id: idx,
      time: null,
      text,
    }));
    return { lines, synced: false, source: 'LRCLIB' };
  }
  return null;
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  try {
    const resp = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Fetches time-synced or plain lyrics from LRCLIB (https://lrclib.net) — free, open, no API key required.
 * Ported directly from EchoMusic/Core/LyricsService.swift.
 */
export async function fetchLyrics(song: Song, signal?: AbortSignal): Promise<Lyrics | null> {
  if (lyricsCache.has(song.id)) {
    return lyricsCache.get(song.id) ?? null;
  }

  const primaryArtist = song.artist.split(',')[0].trim();
  const cleanTitle = song.title.replace(/\s*\(.*?\)\s*/g, ' ').trim();

  const exactParams = new URLSearchParams({
    track_name: cleanTitle || song.title,
    artist_name: primaryArtist,
  });
  if (song.album) exactParams.set('album_name', song.album);
  if (song.duration > 0 && !song.isPreview) {
    exactParams.set('duration', String(Math.round(song.duration)));
  }

  const exact = await fetchJson<LrcLibRecord>(
    `https://lrclib.net/api/get?${exactParams.toString()}`,
    signal
  );
  if (exact) {
    const built = buildLyrics(exact);
    if (built) {
      lyricsCache.set(song.id, built);
      return built;
    }
  }

  const searchParams = new URLSearchParams({
    track_name: cleanTitle || song.title,
    artist_name: primaryArtist,
  });
  const hits = await fetchJson<LrcLibRecord[]>(
    `https://lrclib.net/api/search?${searchParams.toString()}`,
    signal
  );
  if (Array.isArray(hits) && hits.length > 0) {
    const best = hits.find((h) => Boolean(h.syncedLyrics && h.syncedLyrics.trim())) ?? hits[0];
    const built = buildLyrics(best);
    lyricsCache.set(song.id, built);
    return built;
  }

  lyricsCache.set(song.id, null);
  return null;
}
