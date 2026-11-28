import type {
  BehaviorState,
  RecommendationWeights,
  Shelf,
  Song,
  TasteProfile,
} from '../types/music';

export const DEFAULT_WEIGHTS: RecommendationWeights = {
  tasteProfile: 0.25,
  contentBased: 0.25,
  listeningBehavior: 0.25,
  sessionContext: 0.15,
  discovery: 0.10,
};

export interface RecommendationInput {
  candidates: Song[];
  tasteProfile: TasteProfile;
  favourites: Song[];
  behavior: BehaviorState;
  sessionTracks: Song[];
  activeQueue: Song[];
  weights: RecommendationWeights;
  personalizationEnabled: boolean;
}

export interface AlgorithmScoreMap {
  [songId: string]: number;
}

export interface RankedSong {
  song: Song;
  totalScore: number;
  breakdown: {
    tasteProfile: number;
    contentBased: number;
    listeningBehavior: number;
    sessionContext: number;
    discovery: number;
  };
  reason: string;
}

export interface RecommendationOutput {
  ranked: RankedSong[];
  shelves: Shelf[];
  computedAt: number;
  usedWorker: boolean;
}
