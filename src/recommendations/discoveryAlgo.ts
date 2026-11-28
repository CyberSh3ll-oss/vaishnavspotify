import type { BehaviorState, Song, TasteProfile } from '../types/music';
import type { AlgorithmScoreMap } from './types';

function norm(s?: string): string {
  return (s ?? '').toLowerCase().trim();
}

/**
 * Algorithm 5: Discovery & Exploration (Default Weight: 10%)
 * Introduces fresh songs and unfamiliar artists that remain compatible with the user's
 * language/mood/genre taste profile, avoiding echo-chamber repetition.
 */
export async function scoreDiscovery(
  candidates: Song[],
  taste: TasteProfile,
  behavior: BehaviorState,
  favourites: Song[]
): Promise<AlgorithmScoreMap> {
  const scores: AlgorithmScoreMap = {};
  const favIds = new Set(favourites.map((s) => s.id));
  const knownArtists = new Set<string>([
    ...favourites.map((s) => norm(s.artist)),
    ...taste.artists.map(norm),
    ...Object.values(behavior.songStats).map((st) => norm(st.artist)),
  ]);
  const preferredLangs = new Set(taste.languages.map(norm));
  const preferredGenres = new Set(taste.genres.map(norm));
  const preferredMoods = new Set(taste.moods.map(norm));

  const explorationMultiplier =
    taste.discoveryLevel === 'adventurous'
      ? 1.15
      : taste.discoveryLevel === 'familiar'
        ? 0.75
        : 1.0;

  for (const song of candidates) {
    const stat = behavior.songStats[song.id];
    const artistLower = norm(song.artist);
    const isUnplayed = !stat || stat.plays === 0;
    const isNewArtist = !knownArtists.has(artistLower);

    // Strongly penalize overplayed or explicitly skipped tracks in discovery
    if (stat && stat.skips >= 2) {
      scores[song.id] = 0;
      continue;
    }

    let novelty = 0;
    if (isUnplayed && !favIds.has(song.id)) {
      novelty += 0.45;
    } else if (stat && stat.plays <= 2) {
      novelty += 0.18;
    }

    if (isNewArtist) {
      novelty += 0.30;
    }

    // Bridge novelty to user's taste so discoveries stay relevant
    let relevanceBridge = 0;
    if (preferredLangs.has(norm(song.language))) relevanceBridge += 0.16;
    if (preferredGenres.has(norm(song.genre))) relevanceBridge += 0.12;
    if (preferredMoods.has(norm(song.mood))) relevanceBridge += 0.10;

    // Deterministic gentle variety jitter based on song ID (no Math.random flicker between renders)
    let hash = 0;
    for (let i = 0; i < song.id.length; i++) {
      hash = (hash * 31 + song.id.charCodeAt(i)) % 997;
    }
    const variety = (hash / 997) * 0.08;

    scores[song.id] = Math.min(1, (novelty + relevanceBridge + variety) * explorationMultiplier);
  }

  return scores;
}
