import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dbGet, dbSet } from '../storage/db';
import type { Song, UserPlaylist } from '../types/music';
import { usePreferences } from './PreferencesContext';

interface LibrarySnapshot {
  favourites: Song[];
  history: Song[];
  playlists: UserPlaylist[];
}

interface LibraryContextValue {
  favourites: Song[];
  history: Song[];
  playlists: UserPlaylist[];
  isFavourite: (songId: string) => boolean;
  toggleFavourite: (song: Song) => void;
  addToHistory: (song: Song) => void;
  clearHistory: () => void;
  createPlaylist: (name: string) => UserPlaylist;
  addSongToPlaylist: (song: Song, playlistId: string) => void;
  removeSongFromPlaylist: (playlistId: string, index: number) => void;
  deletePlaylist: (playlistId: string) => void;
  getPlaylist: (playlistId: string) => UserPlaylist | undefined;
  clearLibraryMemory: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const { privacy, recordLikeSignal, recordPlaylistAddSignal } = usePreferences();
  const [favourites, setFavourites] = useState<Song[]>([]);
  const [history, setHistory] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);

  useEffect(() => {
    let active = true;
    dbGet<LibrarySnapshot>('library').then((snap) => {
      if (!active || !snap) return;
      setFavourites(snap.favourites ?? []);
      setHistory(snap.history ?? []);
      setPlaylists(snap.playlists ?? []);
    });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((f: Song[], h: Song[], p: UserPlaylist[]) => {
    void dbSet<LibrarySnapshot>('library', { favourites: f, history: h, playlists: p });
  }, []);

  const favIds = useMemo(() => new Set(favourites.map((s) => s.id)), [favourites]);

  const isFavourite = useCallback((songId: string) => favIds.has(songId), [favIds]);

  const toggleFavourite = useCallback(
    (song: Song) => {
      setFavourites((prev) => {
        const exists = prev.some((s) => s.id === song.id);
        const next = exists ? prev.filter((s) => s.id !== song.id) : [song, ...prev];
        persist(next, history, playlists);
        recordLikeSignal(song, !exists);
        return next;
      });
    },
    [history, playlists, persist, recordLikeSignal]
  );

  const addToHistory = useCallback(
    (song: Song) => {
      if (!privacy.trackListeningHistory) return;
      setHistory((prev) => {
        const filtered = prev.filter((s) => s.id !== song.id);
        const next = [song, ...filtered].slice(0, 300);
        persist(favourites, next, playlists);
        return next;
      });
    },
    [favourites, playlists, persist, privacy.trackListeningHistory]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    persist(favourites, [], playlists);
  }, [favourites, playlists, persist]);

  const createPlaylist = useCallback(
    (name: string): UserPlaylist => {
      const trimmed = name.trim() || 'Untitled Playlist';
      const pl: UserPlaylist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmed,
        songs: [],
        createdAt: Date.now(),
      };
      setPlaylists((prev) => {
        const next = [...prev, pl];
        persist(favourites, history, next);
        return next;
      });
      return pl;
    },
    [favourites, history, persist]
  );

  const addSongToPlaylist = useCallback(
    (song: Song, playlistId: string) => {
      setPlaylists((prev) => {
        const next = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          if (pl.songs.some((s) => s.id === song.id)) return pl;
          return { ...pl, songs: [...pl.songs, song] };
        });
        persist(favourites, history, next);
        return next;
      });
      recordPlaylistAddSignal(song);
    },
    [favourites, history, persist, recordPlaylistAddSignal]
  );

  const removeSongFromPlaylist = useCallback(
    (playlistId: string, index: number) => {
      setPlaylists((prev) => {
        const next = prev.map((pl) => {
          if (pl.id !== playlistId) return pl;
          const copy = [...pl.songs];
          copy.splice(index, 1);
          return { ...pl, songs: copy };
        });
        persist(favourites, history, next);
        return next;
      });
    },
    [favourites, history, persist]
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setPlaylists((prev) => {
        const next = prev.filter((pl) => pl.id !== playlistId);
        persist(favourites, history, next);
        return next;
      });
    },
    [favourites, history, persist]
  );

  const getPlaylist = useCallback(
    (playlistId: string) => playlists.find((p) => p.id === playlistId),
    [playlists]
  );

  const clearLibraryMemory = useCallback(() => {
    setFavourites([]);
    setHistory([]);
    setPlaylists([]);
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      favourites,
      history,
      playlists,
      isFavourite,
      toggleFavourite,
      addToHistory,
      clearHistory,
      createPlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      deletePlaylist,
      getPlaylist,
      clearLibraryMemory,
    }),
    [
      favourites,
      history,
      playlists,
      isFavourite,
      toggleFavourite,
      addToHistory,
      clearHistory,
      createPlaylist,
      addSongToPlaylist,
      removeSongFromPlaylist,
      deletePlaylist,
      getPlaylist,
      clearLibraryMemory,
    ]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within LibraryProvider');
  return ctx;
}
