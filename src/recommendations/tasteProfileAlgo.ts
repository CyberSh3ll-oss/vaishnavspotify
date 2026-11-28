import type { Song, TasteProfile } from '../types/music';
import type { AlgorithmScoreMap } from './types';

function norm(s?: string): string {
  return (s ?? '').toLowerCase().trim();
}

/**
 * Algorithm 1: Initial Taste Profile (Default Weight: 25%)
 * Scores candidates by matching user-selected languages, genres, artists, and moods.
 */
export async function scoreTasteProfile(
  candidates: Song[],
  taste: TasteProfile
): Promise<AlgorithmScoreMap> {
  const langs = new Set(taste.languages.map(norm));
  const genres = new Set(taste.genres.map(norm));
  const artists = taste.artists.map(norm).filter(Boolean);
  const moods = new Set(taste.moods.map(norm));

  const scores: AlgorithmScoreMap = {};

  for (const song of candidates) {
    let score = 0;
    const songLang = norm(song.language);
    const songGenre = norm(song.genre);
    const songArtist = norm(song.artist);
    const songMood = norm(song.mood);
    const songTags = (song.tags ?? []).map(norm);
    const titleBlob = `${norm(song.title)} ${songGenre} ${songTags.join(' ')}`;

    // Language match (strongest baseline anchor)
    if (songLang && langs.has(songLang)) {
      score += 0.36;
    } else if (langs.size > 0) {
      for (const l of langs) {
        if (titleBlob.includes(l)) {
          score += 0.22;
          break;
        }
      }
    }

    // Favorite artist match
    if (artists.some((a) => songArtist.includes(a) || a.includes(songArtist))) {
      score += 0.34;
    }

    // Genre match
    if (songGenre) {
      for (const g of genres) {
        if (songGenre.includes(g) || g.includes(songGenre) || songTags.some((t) => t.includes(g))) {
          score += 0.22;
          break;
        }
      }
    }

    // Mood match
    if (songMood && moods.has(songMood)) {
      score += 0.16;
    } else {
      for (const m of moods) {
        if (songTags.some((t) => t.includes(m)) || titleBlob.includes(m)) {
          score += 0.10;
          break;
        }
      }
    }

    // Respect full-length stream preference lightly
    if (taste.preferFullStreams && !song.isPreview) {
      score += 0.08;
    }

    scores[song.id] = Math.min(1, score);
  }

  return scores;
}
