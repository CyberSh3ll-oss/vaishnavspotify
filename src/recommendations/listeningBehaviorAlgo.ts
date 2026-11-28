import type { BehaviorState, Song } from '../types/music';
import type { AlgorithmScoreMap } from './types';

function norm(s?: string): string {
  return (s ?? '').toLowerCase().trim();
}

/**
 * Algorithm 3: Listening Behavior (Default Weight: 25%)
 * Learns from explicit likes, completions, replays, playlist additions, search activity,
 * and applies strong negative penalties to songs/artists the user consistently skips.
 */
export async function scoreListeningBehavior(
  candidates: Song[],
  behavior: BehaviorState
): Promise<AlgorithmScoreMap> {
  const scores: AlgorithmScoreMap = {};
  const recentSearches = behavior.recentSearches.map(norm).filter(Boolean);

  for (const song of candidates) {
    const stat = behavior.songStats[song.id];
    const artistKey = norm(song.artist);
    const artistAff = behavior.artistAffinity[artistKey] ?? 0;

    let raw = 0.35; // neutral baseline for unseen tracks

    if (stat) {
      // Strong positive weights for explicit likes, replays, playlist additions, and completions
      raw += stat.liked ? 0.45 : 0;
      raw += Math.min(0.35, stat.replays * 0.14);
      raw += Math.min(0.28, stat.completions * 0.08);
      raw += Math.min(0.25, stat.playlistAdds * 0.15);

      // Strong negative penalty for consistent skips
      const skipRatio = stat.plays > 0 ? stat.skips / stat.plays : 0;
      if (stat.skips >= 2 && skipRatio >= 0.5) {
        raw -= 0.55;
      } else {
        raw -= Math.min(0.4, stat.skips * 0.16);
      }
    }

    // Artist-level affinity learned from past interactions
    raw += Math.max(-0.25, Math.min(0.28, artistAff * 0.06));

    // Search activity boost when track or artist matches recent searches
    const titleLower = norm(song.title);
    for (let i = 0; i < recentSearches.length; i++) {
      const q = recentSearches[i];
      if (q.length < 2) continue;
      if (titleLower.includes(q) || artistKey.includes(q)) {
        const recencyFactor = Math.max(0.4, 1 - i * 0.08);
        raw += 0.22 * recencyFactor;
        break;
      }
    }

    scores[song.id] = Math.max(0, Math.min(1, raw));
  }

  return scores;
}
