import type { RecommendationWeights, Shelf, Song } from '../types/music';
import { scoreContentBased } from './contentBasedAlgo';
import { scoreDiscovery } from './discoveryAlgo';
import { scoreListeningBehavior } from './listeningBehaviorAlgo';
import { scoreSessionContext } from './sessionContextAlgo';
import { scoreTasteProfile } from './tasteProfileAlgo';
import type {
  AlgorithmScoreMap,
  RankedSong,
  RecommendationInput,
  RecommendationOutput,
} from './types';

function normalizeMap(map: AlgorithmScoreMap): AlgorithmScoreMap {
  const values = Object.values(map);
  if (values.length === 0) return {};
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const range = max - min;
  const out: AlgorithmScoreMap = {};
  for (const [id, v] of Object.entries(map)) {
    out[id] = range > 1e-6 ? (v - min) / range : v;
  }
  return out;
}

function normalizeWeights(w: RecommendationWeights): RecommendationWeights {
  const sum =
    Math.max(0, w.tasteProfile) +
    Math.max(0, w.contentBased) +
    Math.max(0, w.listeningBehavior) +
    Math.max(0, w.sessionContext) +
    Math.max(0, w.discovery);
  if (sum <= 0) {
    return {
      tasteProfile: 0.25,
      contentBased: 0.25,
      listeningBehavior: 0.25,
      sessionContext: 0.15,
      discovery: 0.10,
    };
  }
  return {
    tasteProfile: Math.max(0, w.tasteProfile) / sum,
    contentBased: Math.max(0, w.contentBased) / sum,
    listeningBehavior: Math.max(0, w.listeningBehavior) / sum,
    sessionContext: Math.max(0, w.sessionContext) / sum,
    discovery: Math.max(0, w.discovery) / sum,
  };
}

function deduplicateCandidates(songs: Song[]): Song[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const unique: Song[] = [];
  for (const s of songs) {
    const key = `${s.title.toLowerCase().trim()}::${s.artist.toLowerCase().trim()}`;
    if (seenIds.has(s.id) || seenKeys.has(key)) continue;
    seenIds.add(s.id);
    seenKeys.add(key);
    unique.push(s);
  }
  return unique;
}

function pickReason(song: Song, b: RankedSong['breakdown']): string {
  const entries: Array<[keyof RankedSong['breakdown'], number]> = [
    ['tasteProfile', b.tasteProfile],
    ['contentBased', b.contentBased],
    ['listeningBehavior', b.listeningBehavior],
    ['sessionContext', b.sessionContext],
    ['discovery', b.discovery],
  ];
  entries.sort((a, z) => z[1] - a[1]);
  const top = entries[0][0];
  switch (top) {
    case 'tasteProfile':
      return `Matches ${song.language ?? song.genre ?? 'your taste'}`;
    case 'contentBased':
      return `Similar to your favourites`;
    case 'listeningBehavior':
      return `Based on your listening`;
    case 'sessionContext':
      return `Fits your current session`;
    case 'discovery':
      return `Fresh discovery for you`;
  }
}

/**
 * Runs all 5 independent recommendation algorithms in parallel, normalizes scores,
 * applies configurable weighted ranking (default 25/25/25/15/10), removes duplicates,
 * and builds curated Home shelves.
 */
export async function aggregateRecommendations(
  input: RecommendationInput,
  usedWorker = false
): Promise<RecommendationOutput> {
  const candidates = deduplicateCandidates(input.candidates);

  if (!input.personalizationEnabled) {
    const neutralRanked: RankedSong[] = candidates.map((song) => ({
      song,
      totalScore: 0.5,
      breakdown: {
        tasteProfile: 0,
        contentBased: 0,
        listeningBehavior: 0,
        sessionContext: 0,
        discovery: 0,
      },
      reason: 'Personalization paused',
    }));

    const fullLength = candidates.filter((s) => !s.isPreview);
    const shelves: Shelf[] = [];
    if (fullLength.length > 0) {
      shelves.push({
        id: 'trending-open',
        title: 'Trending Full Tracks',
        items: fullLength.slice(0, 16).map((song) => ({ type: 'song', song })),
      });
    }
    if (candidates.length > 0) {
      shelves.push({
        id: 'explore-catalog',
        title: 'Explore Music',
        items: candidates.slice(0, 20).map((song) => ({ type: 'song', song })),
      });
    }

    return {
      ranked: neutralRanked,
      shelves,
      computedAt: Date.now(),
      usedWorker,
    };
  }

  // Execute all 5 recommendation algorithms concurrently
  const [rawTaste, rawContent, rawBehavior, rawSession, rawDiscovery] = await Promise.all([
    scoreTasteProfile(candidates, input.tasteProfile),
    scoreContentBased(candidates, input.favourites, input.behavior),
    scoreListeningBehavior(candidates, input.behavior),
    scoreSessionContext(candidates, input.sessionTracks, input.activeQueue),
    scoreDiscovery(candidates, input.tasteProfile, input.behavior, input.favourites),
  ]);

  const normTaste = normalizeMap(rawTaste);
  const normContent = normalizeMap(rawContent);
  const normBehavior = normalizeMap(rawBehavior);
  const normSession = normalizeMap(rawSession);
  const normDiscovery = normalizeMap(rawDiscovery);

  const w = normalizeWeights(input.weights);

  const ranked: RankedSong[] = candidates.map((song) => {
    const breakdown = {
      tasteProfile: normTaste[song.id] ?? 0,
      contentBased: normContent[song.id] ?? 0,
      listeningBehavior: normBehavior[song.id] ?? 0,
      sessionContext: normSession[song.id] ?? 0,
      discovery: normDiscovery[song.id] ?? 0,
    };

    const totalScore =
      breakdown.tasteProfile * w.tasteProfile +
      breakdown.contentBased * w.contentBased +
      breakdown.listeningBehavior * w.listeningBehavior +
      breakdown.sessionContext * w.sessionContext +
      breakdown.discovery * w.discovery;

    return {
      song,
      totalScore,
      breakdown,
      reason: pickReason(song, breakdown),
    };
  });

  ranked.sort((a, b) => b.totalScore - a.totalScore);

  const shelves: Shelf[] = [];

  // Shelf 1: Top Aggregated Mix
  const topMix = ranked.slice(0, 16);
  if (topMix.length > 0) {
    shelves.push({
      id: 'for-you',
      title: 'Picked for You',
      subtitle: 'Combined 5-algorithm ranking',
      items: topMix.map((r) => ({ type: 'song', song: r.song })),
    });
  }

  // Shelf 2: Full-Length Streams (Audius & Jamendo)
  const fullStreams = ranked.filter((r) => !r.song.isPreview).slice(0, 16);
  if (fullStreams.length > 0) {
    shelves.push({
      id: 'full-length',
      title: 'Full-Length Streams',
      subtitle: 'Ad-free open streaming',
      items: fullStreams.map((r) => ({ type: 'song', song: r.song })),
    });
  }

  // Shelf 3: Language-focused shelf for user's primary selected language
  const primaryLang = input.tasteProfile.languages[0];
  if (primaryLang) {
    const langSongs = ranked
      .filter((r) => (r.song.language ?? '').toLowerCase() === primaryLang.toLowerCase())
      .slice(0, 14);
    if (langSongs.length >= 3) {
      shelves.push({
        id: `lang-${primaryLang.toLowerCase()}`,
        title: `${primaryLang} Picks`,
        items: langSongs.map((r) => ({ type: 'song', song: r.song })),
      });
    }
  }

  // Shelf 4: Session Mix (highest Algorithm 4 scores)
  if (input.sessionTracks.length > 0) {
    const sessionSorted = [...ranked]
      .sort((a, b) => b.breakdown.sessionContext - a.breakdown.sessionContext)
      .slice(0, 14);
    shelves.push({
      id: 'session-mix',
      title: 'In Your Current Vibe',
      items: sessionSorted.map((r) => ({ type: 'song', song: r.song })),
    });
  }

  // Shelf 5: Fresh Discoveries (highest Algorithm 5 scores)
  const discoveries = [...ranked]
    .sort((a, b) => b.breakdown.discovery - a.breakdown.discovery)
    .slice(0, 14);
  if (discoveries.length > 0) {
    shelves.push({
      id: 'fresh-discoveries',
      title: 'Fresh Discoveries',
      items: discoveries.map((r) => ({ type: 'song', song: r.song })),
    });
  }

  return {
    ranked,
    shelves,
    computedAt: Date.now(),
    usedWorker,
  };
}
