import type { BehaviorState, Song } from '../types/music';
import type { AlgorithmScoreMap } from './types';

function norm(s?: string): string {
  return (s ?? '').toLowerCase().trim();
}

/**
 * Algorithm 2: Content-Based Recommendation (Default Weight: 25%)
 * Analyzes song metadata (genre, language, artist, mood, tempo) and scores candidates
 * by similarity to the user's favourited and most-completed songs.
 */
export async function scoreContentBased(
  candidates: Song[],
  favourites: Song[],
  behavior: BehaviorState
): Promise<AlgorithmScoreMap> {
  const scores: AlgorithmScoreMap = {};

  // Build weighted metadata feature vectors from favourites + highly completed tracks
  const genreWeights: Record<string, number> = {};
  const langWeights: Record<string, number> = {};
  const artistWeights: Record<string, number> = {};
  const moodWeights: Record<string, number> = {};
  const tempoWeights: Record<string, number> = {};

  const addFeature = (map: Record<string, number>, key: string | undefined, weight: number) => {
    const k = norm(key);
    if (!k) return;
    map[k] = (map[k] ?? 0) + weight;
  };

  for (const fav of favourites) {
    addFeature(genreWeights, fav.genre, 2.0);
    addFeature(langWeights, fav.language, 2.0);
    addFeature(artistWeights, fav.artist, 2.5);
    addFeature(moodWeights, fav.mood, 1.5);
    addFeature(tempoWeights, fav.tempo, 1.0);
  }

  for (const stat of Object.values(behavior.songStats)) {
    const positiveSignal = stat.completions * 1.2 + stat.replays * 1.5 + (stat.liked ? 2.0 : 0) - stat.skips * 0.8;
    if (positiveSignal <= 0) continue;
    const w = Math.min(3, positiveSignal * 0.4);
    addFeature(genreWeights, stat.genre, w);
    addFeature(langWeights, stat.language, w);
    addFeature(artistWeights, stat.artist, w * 1.2);
    addFeature(moodWeights, stat.mood, w * 0.8);
    addFeature(tempoWeights, stat.tempo, w * 0.6);
  }

  const maxOf = (m: Record<string, number>) => {
    let max = 0;
    for (const v of Object.values(m)) if (v > max) max = v;
    return max || 1;
  };

  const maxGenre = maxOf(genreWeights);
  const maxLang = maxOf(langWeights);
  const maxArtist = maxOf(artistWeights);
  const maxMood = maxOf(moodWeights);
  const maxTempo = maxOf(tempoWeights);

  const hasProfile =
    favourites.length > 0 ||
    Object.keys(genreWeights).length > 0 ||
    Object.keys(artistWeights).length > 0;

  for (const song of candidates) {
    if (!hasProfile) {
      scores[song.id] = 0.25;
      continue;
    }

    const gScore = (genreWeights[norm(song.genre)] ?? 0) / maxGenre;
    const lScore = (langWeights[norm(song.language)] ?? 0) / maxLang;
    const aScore = (artistWeights[norm(song.artist)] ?? 0) / maxArtist;
    const mScore = (moodWeights[norm(song.mood)] ?? 0) / maxMood;
    const tScore = (tempoWeights[norm(song.tempo)] ?? 0) / maxTempo;

    // Weighted metadata similarity
    const sim = aScore * 0.30 + gScore * 0.24 + lScore * 0.22 + mScore * 0.14 + tScore * 0.10;
    scores[song.id] = Math.min(1, sim);
  }

  return scores;
}
