import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, SlidersHorizontal } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayerState } from '../context/PlayerContext';
import { usePreferences } from '../context/PreferencesContext';
import { computeRecommendations, invalidateRecommendationCache } from '../recommendations/engine';
import { fetchCandidatePool } from '../services/music/musicService';
import type { MusicCollection, Shelf, Song } from '../types/music';
import { ShelfView } from './ShelfView';
import { StateView } from './StateView';

interface HomeViewProps {
  onOpenCollection: (collection: MusicCollection) => void;
  onOpenMenu: (song: Song) => void;
  onOpenSettings: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenCollection,
  onOpenMenu,
  onOpenSettings,
}) => {
  const { history, favourites } = useLibrary();
  const { play, playWithRadio, sessionTracks, queue } = usePlayerState();
  const { tasteProfile, behavior, weights, privacy, sources } = usePreferences();

  const [candidates, setCandidates] = useState<Song[]>([]);
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recomputeTimerRef = useRef<number | null>(null);

  const loadCandidates = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setError(null);
      if (forceRefresh) invalidateRecommendationCache();
      try {
        const pool = await fetchCandidatePool(tasteProfile, sources);
        if (pool.length === 0) {
          setError('Could not reach music sources. Check your internet connection and try again.');
        } else {
          setCandidates(pool);
        }
      } catch {
        setError('Unable to load recommendations right now.');
      } finally {
        setLoading(false);
      }
    },
    [tasteProfile, sources]
  );

  // Initial load & reload when taste profile or enabled sources change
  useEffect(() => {
    void loadCandidates(false);
  }, [loadCandidates]);

  // Run the 5 parallel recommendation algorithms in the Web Worker (debounced to preserve battery)
  useEffect(() => {
    if (candidates.length === 0) return;

    if (recomputeTimerRef.current) {
      window.clearTimeout(recomputeTimerRef.current);
    }

    recomputeTimerRef.current = window.setTimeout(() => {
      void computeRecommendations({
        candidates,
        tasteProfile,
        favourites,
        behavior,
        sessionTracks,
        activeQueue: queue,
        weights,
        personalizationEnabled: privacy.personalizationEnabled,
      }).then((out) => {
        setShelves(out.shelves);
      });
    }, 180);

    return () => {
      if (recomputeTimerRef.current) {
        window.clearTimeout(recomputeTimerRef.current);
      }
    };
  }, [
    candidates,
    tasteProfile,
    favourites,
    behavior,
    sessionTracks,
    queue,
    weights,
    privacy.personalizationEnabled,
  ]);

  const recentShelf: Shelf | null =
    history.length > 0
      ? {
          id: 'recently-played',
          title: 'Recently Played',
          items: history.slice(0, 15).map((song) => ({ type: 'song', song })),
        }
      : null;

  const handlePlayShelfSong = useCallback(
    (song: Song, shelfSongs: Song[]) => {
      const idx = shelfSongs.findIndex((s) => s.id === song.id);
      if (idx >= 0 && shelfSongs.length > 1) {
        play(shelfSongs, idx);
      } else {
        playWithRadio(song);
      }
    },
    [play, playWithRadio]
  );

  return (
    <div>
      <header className="nav-header">
        <h1 className="nav-title">Echo</h1>
        <div className="nav-actions">
          <button
            className="icon-btn glass-surface glass-circle glass-interactive"
            aria-label="Refresh Home Feed"
            onClick={() => void loadCandidates(true)}
          >
            <RefreshCw size={18} className={loading ? 'spinner-icon' : ''} />
          </button>
          <button
            className="icon-btn glass-surface glass-circle glass-interactive"
            aria-label="Preferences, Recommendation Weights & Privacy"
            onClick={onOpenSettings}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </header>

      <div className="home-content">
        {recentShelf && (
          <ShelfView
            shelf={recentShelf}
            onPlaySong={(song) => play([song], 0)}
            onOpenCollection={onOpenCollection}
            onOpenMenu={onOpenMenu}
          />
        )}

        {shelves.map((shelf) => (
          <ShelfView
            key={shelf.id}
            shelf={shelf}
            onPlaySong={handlePlayShelfSong}
            onOpenCollection={onOpenCollection}
            onOpenMenu={onOpenMenu}
          />
        ))}

        {shelves.length === 0 && (
          <StateView isLoading={loading} error={error} onRetry={() => void loadCandidates(true)} />
        )}
      </div>
    </div>
  );
};
