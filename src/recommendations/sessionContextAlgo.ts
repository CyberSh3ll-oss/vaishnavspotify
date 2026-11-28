import type { Song } from '../types/music';
import type { AlgorithmScoreMap } from './types';

function norm(s?: string): string {
  return (s ?? '').toLowerCase().trim();
}

/**
 * Algorithm 4: Session Context (Default Weight: 15%)
 * Adapts recommendations in real time based on recently played songs in the active session
 * and the current queue/playlist's genre, mood, language, and tempo trajectory.
 */
export async function scoreSessionContext(
  candidates: Song[],
  sessionTracks: Song[],
  activeQueue: Song[]
): Promise<AlgorithmScoreMap> {
  const scores: AlgorithmScoreMap = {};
  const recent = sessionTracks.slice(0, 8);
  const queueSample = activeQueue.slice(0, 12);

  if (recent.length === 0 && queueSample.length === 0) {
    for (const song of candidates) {
      scores[song.id] = 0.5;
    }
    return scores;
  }

  const genreScore: Record<string, number> = {};
  const moodScore: Record<string, number> = {};
  const langScore: Record<string, number> = {};
  const tempoScore: Record<string, number> = {};
  const recentIds = new Set(recent.map((s) => s.id));

  // Recency-decayed weights for current session tracks (most recent track matters most)
  recent.forEach((track, idx) => {
    const decay = Math.pow(0.78, idx);
    const g = norm(track.genre);
    const m = norm(track.mood);
    const l = norm(track.language);
    const t = norm(track.tempo);
    if (g) genreScore[g] = (genreScore[g] ?? 0) + decay;
    if (m) moodScore[m] = (moodScore[m] ?? 0) + decay;
    if (l) langScore[l] = (langScore[l] ?? 0) + decay;
    if (t) tempoScore[t] = (tempoScore[t] ?? 0) + decay;
  });

  // Lighter contribution from active queue/playlist context
  for (const track of queueSample) {
    const g = norm(track.genre);
    const m = norm(track.mood);
    const l = norm(track.language);
    if (g) genreScore[g] = (genreScore[g] ?? 0) + 0.25;
    if (m) moodScore[m] = (moodScore[m] ?? 0) + 0.25;
    if (l) langScore[l] = (langScore[l] ?? 0) + 0.20;
  }

  const maxOf = (map: Record<string, number>) => {
    let m = 0;
    for (const v of Object.values(map)) if (v > m) m = v;
    return m || 1;
  };

  const mg = maxOf(genreScore);
  const mm = maxOf(moodScore);
  const ml = maxOf(langScore);
  const mt = maxOf(tempoScore);

  for (const song of candidates) {
    const g = (genreScore[norm(song.genre)] ?? 0) / mg;
    const m = (moodScore[norm(song.mood)] ?? 0) / mm;
    const l = (langScore[norm(song.language)] ?? 0) / ml;
    const t = (tempoScore[norm(song.tempo)] ?? 0) / mt;

    let total = g * 0.32 + m * 0.28 + l * 0.24 + t * 0.16;

    // Slight cooldown for tracks played literally minutes ago in the same session
    if (recentIds.has(song.id)) {
      total *= 0.45;
    }

    scores[song.id] = Math.min(1, total);
  }

  return scores;
}
