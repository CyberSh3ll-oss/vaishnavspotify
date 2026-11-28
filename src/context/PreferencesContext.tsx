import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_WEIGHTS } from '../recommendations/types';
import { invalidateRecommendationCache } from '../recommendations/engine';
import { dbClearAll, dbGet, dbSet } from '../storage/db';
import type {
  BehaviorState,
  PrivacySettings,
  RecommendationWeights,
  Song,
  SourceSettings,
  TasteProfile,
} from '../types/music';

const DEFAULT_TASTE: TasteProfile = {
  completedOnboarding: false,
  languages: ['Malayalam', 'English', 'Hindi'],
  genres: ['Melody / Film', 'Pop', 'Indie'],
  artists: [],
  moods: ['Chill', 'Romantic'],
  discoveryLevel: 'balanced',
  preferFullStreams: true,
  updatedAt: 0,
};

const DEFAULT_BEHAVIOR: BehaviorState = {
  songStats: {},
  artistAffinity: {},
  recentSearches: [],
};

const DEFAULT_PRIVACY: PrivacySettings = {
  personalizationEnabled: true,
  trackListeningHistory: true,
  trackSearchActivity: true,
};

const DEFAULT_SOURCES: SourceSettings = {
  audiusEnabled: true,
  itunesEnabled: true,
  jamendoClientId: (import.meta.env.VITE_JAMENDO_CLIENT_ID as string | undefined) ?? '',
};

interface PreferencesContextValue {
  hydrated: boolean;
  tasteProfile: TasteProfile;
  behavior: BehaviorState;
  weights: RecommendationWeights;
  privacy: PrivacySettings;
  sources: SourceSettings;
  updateTasteProfile: (next: Partial<TasteProfile>) => void;
  updateWeights: (next: RecommendationWeights) => void;
  resetWeights: () => void;
  updatePrivacy: (next: Partial<PrivacySettings>) => void;
  updateSources: (next: Partial<SourceSettings>) => void;
  recordPlayStart: (song: Song) => void;
  recordCompletion: (song: Song) => void;
  recordSkip: (song: Song) => void;
  recordLikeSignal: (song: Song, liked: boolean) => void;
  recordPlaylistAddSignal: (song: Song) => void;
  recordSearchQuery: (query: string) => void;
  clearRecentSearches: () => void;
  resetRecommendationProfile: () => Promise<void>;
  deleteAllLocalData: () => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [tasteProfile, setTasteProfile] = useState<TasteProfile>(DEFAULT_TASTE);
  const [behavior, setBehavior] = useState<BehaviorState>(DEFAULT_BEHAVIOR);
  const [weights, setWeights] = useState<RecommendationWeights>(DEFAULT_WEIGHTS);
  const [privacy, setPrivacy] = useState<PrivacySettings>(DEFAULT_PRIVACY);
  const [sources, setSources] = useState<SourceSettings>(DEFAULT_SOURCES);

  const privacyRef = useRef(privacy);
  privacyRef.current = privacy;

  useEffect(() => {
    let active = true;
    (async () => {
      const [savedTaste, savedBehavior, savedWeights, savedPrivacy, savedSources] = await Promise.all([
        dbGet<TasteProfile>('tasteProfile'),
        dbGet<BehaviorState>('behavior'),
        dbGet<RecommendationWeights>('weights'),
        dbGet<PrivacySettings>('privacy'),
        dbGet<SourceSettings>('sources'),
      ]);
      if (!active) return;
      if (savedTaste) setTasteProfile({ ...DEFAULT_TASTE, ...savedTaste });
      if (savedBehavior) setBehavior({ ...DEFAULT_BEHAVIOR, ...savedBehavior });
      if (savedWeights) setWeights({ ...DEFAULT_WEIGHTS, ...savedWeights });
      if (savedPrivacy) setPrivacy({ ...DEFAULT_PRIVACY, ...savedPrivacy });
      if (savedSources) {
        setSources({
          ...DEFAULT_SOURCES,
          ...savedSources,
          jamendoClientId: savedSources.jamendoClientId || DEFAULT_SOURCES.jamendoClientId,
        });
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateTasteProfile = useCallback((next: Partial<TasteProfile>) => {
    setTasteProfile((prev) => {
      const updated: TasteProfile = { ...prev, ...next, updatedAt: Date.now() };
      void dbSet('tasteProfile', updated);
      invalidateRecommendationCache();
      return updated;
    });
  }, []);

  const updateWeights = useCallback((next: RecommendationWeights) => {
    setWeights(next);
    void dbSet('weights', next);
    invalidateRecommendationCache();
  }, []);

  const resetWeights = useCallback(() => {
    setWeights(DEFAULT_WEIGHTS);
    void dbSet('weights', DEFAULT_WEIGHTS);
    invalidateRecommendationCache();
  }, []);

  const updatePrivacy = useCallback((next: Partial<PrivacySettings>) => {
    setPrivacy((prev) => {
      const updated = { ...prev, ...next };
      void dbSet('privacy', updated);
      invalidateRecommendationCache();
      return updated;
    });
  }, []);

  const updateSources = useCallback((next: Partial<SourceSettings>) => {
    setSources((prev) => {
      const updated = { ...prev, ...next };
      void dbSet('sources', updated);
      invalidateRecommendationCache();
      return updated;
    });
  }, []);

  const mutateBehavior = useCallback((updater: (prev: BehaviorState) => BehaviorState) => {
    if (!privacyRef.current.personalizationEnabled) return;
    setBehavior((prev) => {
      const next = updater(prev);
      void dbSet('behavior', next);
      return next;
    });
  }, []);

  const ensureStat = (prev: BehaviorState, song: Song) => {
    const existing = prev.songStats[song.id];
    return (
      existing ?? {
        songId: song.id,
        title: song.title,
        artist: song.artist,
        genre: song.genre,
        language: song.language,
        mood: song.mood,
        tempo: song.tempo,
        plays: 0,
        completions: 0,
        replays: 0,
        skips: 0,
        liked: false,
        playlistAdds: 0,
        lastPlayedAt: 0,
      }
    );
  };

  const recordPlayStart = useCallback(
    (song: Song) => {
      mutateBehavior((prev) => {
        const cur = ensureStat(prev, song);
        const now = Date.now();
        const isReplay = cur.plays > 0 && now - cur.lastPlayedAt < 24 * 60 * 60 * 1000;
        const nextStat = {
          ...cur,
          plays: cur.plays + 1,
          replays: cur.replays + (isReplay ? 1 : 0),
          lastPlayedAt: now,
        };
        const artistKey = song.artist.toLowerCase().trim();
        return {
          ...prev,
          songStats: { ...prev.songStats, [song.id]: nextStat },
          artistAffinity: {
            ...prev.artistAffinity,
            [artistKey]: (prev.artistAffinity[artistKey] ?? 0) + (isReplay ? 1.5 : 0.4),
          },
        };
      });
    },
    [mutateBehavior]
  );

  const recordCompletion = useCallback(
    (song: Song) => {
      mutateBehavior((prev) => {
        const cur = ensureStat(prev, song);
        const artistKey = song.artist.toLowerCase().trim();
        return {
          ...prev,
          songStats: {
            ...prev.songStats,
            [song.id]: { ...cur, completions: cur.completions + 1 },
          },
          artistAffinity: {
            ...prev.artistAffinity,
            [artistKey]: (prev.artistAffinity[artistKey] ?? 0) + 1.2,
          },
        };
      });
    },
    [mutateBehavior]
  );

  const recordSkip = useCallback(
    (song: Song) => {
      mutateBehavior((prev) => {
        const cur = ensureStat(prev, song);
        const artistKey = song.artist.toLowerCase().trim();
        return {
          ...prev,
          songStats: {
            ...prev.songStats,
            [song.id]: { ...cur, skips: cur.skips + 1 },
          },
          artistAffinity: {
            ...prev.artistAffinity,
            [artistKey]: (prev.artistAffinity[artistKey] ?? 0) - 0.8,
          },
        };
      });
    },
    [mutateBehavior]
  );

  const recordLikeSignal = useCallback(
    (song: Song, liked: boolean) => {
      mutateBehavior((prev) => {
        const cur = ensureStat(prev, song);
        const artistKey = song.artist.toLowerCase().trim();
        return {
          ...prev,
          songStats: {
            ...prev.songStats,
            [song.id]: { ...cur, liked },
          },
          artistAffinity: {
            ...prev.artistAffinity,
            [artistKey]: (prev.artistAffinity[artistKey] ?? 0) + (liked ? 2.5 : -1.5),
          },
        };
      });
    },
    [mutateBehavior]
  );

  const recordPlaylistAddSignal = useCallback(
    (song: Song) => {
      mutateBehavior((prev) => {
        const cur = ensureStat(prev, song);
        const artistKey = song.artist.toLowerCase().trim();
        return {
          ...prev,
          songStats: {
            ...prev.songStats,
            [song.id]: { ...cur, playlistAdds: cur.playlistAdds + 1 },
          },
          artistAffinity: {
            ...prev.artistAffinity,
            [artistKey]: (prev.artistAffinity[artistKey] ?? 0) + 1.8,
          },
        };
      });
    },
    [mutateBehavior]
  );

  const recordSearchQuery = useCallback((query: string) => {
    const q = query.trim();
    if (!q || !privacyRef.current.trackSearchActivity) return;
    setBehavior((prev) => {
      const filtered = prev.recentSearches.filter((r) => r.toLowerCase() !== q.toLowerCase());
      const next = { ...prev, recentSearches: [q, ...filtered].slice(0, 10) };
      void dbSet('behavior', next);
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setBehavior((prev) => {
      const next = { ...prev, recentSearches: [] };
      void dbSet('behavior', next);
      return next;
    });
  }, []);

  const resetRecommendationProfile = useCallback(async () => {
    const freshTaste = { ...DEFAULT_TASTE, completedOnboarding: true, updatedAt: Date.now() };
    setBehavior(DEFAULT_BEHAVIOR);
    setWeights(DEFAULT_WEIGHTS);
    setTasteProfile(freshTaste);
    await Promise.all([
      dbSet('behavior', DEFAULT_BEHAVIOR),
      dbSet('weights', DEFAULT_WEIGHTS),
      dbSet('tasteProfile', freshTaste),
    ]);
    invalidateRecommendationCache();
  }, []);

  const deleteAllLocalData = useCallback(async () => {
    await dbClearAll();
    invalidateRecommendationCache();
    setTasteProfile(DEFAULT_TASTE);
    setBehavior(DEFAULT_BEHAVIOR);
    setWeights(DEFAULT_WEIGHTS);
    setPrivacy(DEFAULT_PRIVACY);
    setSources(DEFAULT_SOURCES);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      hydrated,
      tasteProfile,
      behavior,
      weights,
      privacy,
      sources,
      updateTasteProfile,
      updateWeights,
      resetWeights,
      updatePrivacy,
      updateSources,
      recordPlayStart,
      recordCompletion,
      recordSkip,
      recordLikeSignal,
      recordPlaylistAddSignal,
      recordSearchQuery,
      clearRecentSearches,
      resetRecommendationProfile,
      deleteAllLocalData,
    }),
    [
      hydrated,
      tasteProfile,
      behavior,
      weights,
      privacy,
      sources,
      updateTasteProfile,
      updateWeights,
      resetWeights,
      updatePrivacy,
      updateSources,
      recordPlayStart,
      recordCompletion,
      recordSkip,
      recordLikeSignal,
      recordPlaylistAddSignal,
      recordSearchQuery,
      clearRecentSearches,
      resetRecommendationProfile,
      deleteAllLocalData,
    ]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
