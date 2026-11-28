import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { fetchLyrics } from '../services/lyricsService';
import { fetchRelatedTracks } from '../services/music/musicService';
import type { Lyrics, RepeatMode, Song } from '../types/music';
import { useLibrary } from './LibraryContext';
import { usePreferences } from './PreferencesContext';

/**
 * Split into two contexts for iPhone 17 / 60fps performance:
 * - PlayerStateContext: low-frequency metadata, queue, play/pause, lyrics, controls.
 * - PlaybackProgressContext: high-frequency currentTime & duration (consumed ONLY by Scrubber & Synced Lyrics).
 */
interface PlayerStateValue {
  queue: Song[];
  index: number;
  currentSong: Song | null;
  isPlaying: boolean;
  isBuffering: boolean;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  volume: number;
  lyrics: Lyrics | null;
  lyricsLoading: boolean;
  errorMessage: string | null;
  sessionTracks: Song[];
  play: (songs: Song[], startAt?: number) => void;
  playWithRadio: (song: Song) => void;
  enqueue: (song: Song) => void;
  playNext: (song: Song) => void;
  jumpTo: (index: number) => void;
  removeFromQueue: (index: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  previous: () => void;
  setVolume: (vol: number) => void;
}

interface PlaybackProgressValue {
  currentTime: number;
  duration: number;
}

const PlayerStateContext = createContext<PlayerStateValue | null>(null);
const PlaybackProgressContext = createContext<PlaybackProgressValue>({
  currentTime: 0,
  duration: 0,
});

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { addToHistory } = useLibrary();
  const { sources, recordPlayStart, recordCompletion, recordSkip } = usePreferences();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const originalQueueRef = useRef<Song[]>([]);
  const lyricsAbortRef = useRef<AbortController | null>(null);
  const completionLoggedRef = useRef<string | null>(null);

  const [queue, setQueue] = useState<Song[]>([]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState(1);
  const [lyrics, setLyrics] = useState<Lyrics | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sessionTracks, setSessionTracks] = useState<Song[]>([]);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const currentSong = queue[index] ?? null;

  // Refs for stable event listeners on persistent Audio element
  const queueRef = useRef(queue);
  const indexRef = useRef(index);
  const repeatRef = useRef(repeatMode);
  const currentSongRef = useRef(currentSong);
  const currentTimeRef = useRef(currentTime);
  const durationRef = useRef(duration);

  queueRef.current = queue;
  indexRef.current = index;
  repeatRef.current = repeatMode;
  currentSongRef.current = currentSong;
  currentTimeRef.current = currentTime;
  durationRef.current = duration;

  // Initialize persistent HTMLAudioElement once
  if (!audioRef.current && typeof Audio !== 'undefined') {
    const el = new Audio();
    el.preload = 'auto';
    el.setAttribute('playsinline', 'true');
    audioRef.current = el;
  }

  const updateMediaSession = useCallback((song: Song | null, playing: boolean) => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!song) {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.playbackState = 'none';
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: song.artist,
        album: song.album || 'Echo Music',
        artwork: song.thumbnail
          ? [
              { src: song.thumbnail, sizes: '512x512', type: 'image/jpeg' },
            ]
          : [{ src: './icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    } catch {
      // Safari minor quirk guard
    }
  }, []);

  const loadSong = useCallback(
    (song: Song) => {
      const audio = audioRef.current;
      if (!audio) return;

      // Check if previous track was skipped early (<30% played)
      const prevSong = currentSongRef.current;
      if (
        prevSong &&
        prevSong.id !== song.id &&
        durationRef.current > 8 &&
        currentTimeRef.current > 1 &&
        currentTimeRef.current / durationRef.current < 0.3 &&
        completionLoggedRef.current !== prevSong.id
      ) {
        recordSkip(prevSong);
      }

      completionLoggedRef.current = null;
      setErrorMessage(null);
      setIsBuffering(true);
      setCurrentTime(0);
      setDuration(song.duration || 0);

      // Only reload audio src if it actually changed
      if (audio.src !== song.streamUrl) {
        audio.src = song.streamUrl;
        audio.load();
      }

      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsBuffering(false);
          updateMediaSession(song, true);
        })
        .catch((err: unknown) => {
          setIsBuffering(false);
          setIsPlaying(false);
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Tap Play to start audio on Safari.'
              : 'Unable to stream this track. Try the next song.';
          setErrorMessage(msg);
        });

      addToHistory(song);
      recordPlayStart(song);
      setSessionTracks((prev) => [song, ...prev.filter((s) => s.id !== song.id)].slice(0, 15));

      // Fetch synced lyrics from LRCLIB asynchronously
      lyricsAbortRef.current?.abort();
      const ctrl = new AbortController();
      lyricsAbortRef.current = ctrl;
      setLyrics(null);
      setLyricsLoading(true);
      fetchLyrics(song, ctrl.signal).then((res) => {
        if (ctrl.signal.aborted) return;
        setLyrics(res);
        setLyricsLoading(false);
      });
    },
    [addToHistory, recordPlayStart, recordSkip, updateMediaSession]
  );

  const advance = useCallback(
    (auto: boolean) => {
      const q = queueRef.current;
      const idx = indexRef.current;
      const rep = repeatRef.current;
      if (q.length === 0) return;

      if (idx + 1 < q.length) {
        const nextIdx = idx + 1;
        setIndex(nextIdx);
        loadSong(q[nextIdx]);
      } else if (rep === 'all' || !auto) {
        setIndex(0);
        loadSong(q[0]);
      } else {
        audioRef.current?.pause();
        if (audioRef.current) audioRef.current.currentTime = 0;
        setIsPlaying(false);
        setCurrentTime(0);
      }
    },
    [loadSong]
  );

  // Attach HTMLAudioElement listeners once
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlay = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      updateMediaSession(currentSongRef.current, true);
    };
    const onPause = () => {
      setIsPlaying(false);
      updateMediaSession(currentSongRef.current, false);
    };
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onTimeUpdate = () => {
      const t = audio.currentTime;
      setCurrentTime(t);
      const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : durationRef.current;
      if (d > 0 && d !== durationRef.current) {
        setDuration(d);
      }
      // Log completion once when >= 80% listened
      const activeSong = currentSongRef.current;
      if (activeSong && d > 5 && t / d >= 0.8 && completionLoggedRef.current !== activeSong.id) {
        completionLoggedRef.current = activeSong.id;
        recordCompletion(activeSong);
      }
    };
    const onEnded = () => {
      const activeSong = currentSongRef.current;
      if (activeSong && completionLoggedRef.current !== activeSong.id) {
        completionLoggedRef.current = activeSong.id;
        recordCompletion(activeSong);
      }
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        void audio.play();
      } else {
        advance(true);
      }
    };
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setErrorMessage('Stream unavailable for this track.');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [advance, recordCompletion, updateMediaSession]);

  const play = useCallback(
    (songs: Song[], startAt = 0) => {
      if (songs.length === 0) return;
      const safeStart = Math.max(0, Math.min(startAt, songs.length - 1));
      originalQueueRef.current = songs;

      let nextQueue = songs;
      let nextIdx = safeStart;
      if (shuffleEnabled) {
        const chosen = songs[safeStart];
        const rest = shuffleArray(songs.filter((s) => s.id !== chosen.id));
        nextQueue = [chosen, ...rest];
        nextIdx = 0;
      }

      setQueue(nextQueue);
      setIndex(nextIdx);
      loadSong(nextQueue[nextIdx]);
    },
    [loadSong, shuffleEnabled]
  );

  const playWithRadio = useCallback(
    (song: Song) => {
      play([song], 0);
      void fetchRelatedTracks(song, sources).then((related) => {
        if (currentSongRef.current?.id !== song.id || related.length === 0) return;
        const extras = shuffleEnabled ? shuffleArray(related) : related;
        originalQueueRef.current = [...originalQueueRef.current, ...extras];
        setQueue((prev) => {
          const existing = new Set(prev.map((s) => s.id));
          return [...prev, ...extras.filter((s) => !existing.has(s.id))];
        });
      });
    },
    [play, shuffleEnabled, sources]
  );

  const enqueue = useCallback(
    (song: Song) => {
      if (queueRef.current.length === 0) {
        play([song], 0);
        return;
      }
      originalQueueRef.current = [...originalQueueRef.current, song];
      setQueue((prev) => [...prev, song]);
    },
    [play]
  );

  const playNext = useCallback(
    (song: Song) => {
      if (queueRef.current.length === 0) {
        play([song], 0);
        return;
      }
      const at = Math.min(indexRef.current + 1, queueRef.current.length);
      originalQueueRef.current = [...originalQueueRef.current, song];
      setQueue((prev) => {
        const copy = [...prev];
        copy.splice(at, 0, song);
        return copy;
      });
    },
    [play]
  );

  const jumpTo = useCallback(
    (target: number) => {
      const q = queueRef.current;
      if (target < 0 || target >= q.length) return;
      setIndex(target);
      loadSong(q[target]);
    },
    [loadSong]
  );

  const removeFromQueue = useCallback((target: number) => {
    setQueue((prev) => {
      if (target < 0 || target >= prev.length || target === indexRef.current) return prev;
      const copy = [...prev];
      copy.splice(target, 1);
      return copy;
    });
    if (target < indexRef.current) {
      setIndex((i) => Math.max(0, i - 1));
    }
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffleEnabled((prev) => {
      const nextShuffle = !prev;
      const cur = currentSongRef.current;
      if (!cur) return nextShuffle;
      if (nextShuffle) {
        const rest = shuffleArray(queueRef.current.filter((s) => s.id !== cur.id));
        setQueue([cur, ...rest]);
        setIndex(0);
      } else {
        const restored = originalQueueRef.current.length > 0 ? originalQueueRef.current : queueRef.current;
        setQueue(restored);
        const found = restored.findIndex((s) => s.id === cur.id);
        setIndex(found >= 0 ? found : 0);
      }
      return nextShuffle;
    });
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.src && currentSongRef.current) {
      loadSong(currentSongRef.current);
      return;
    }
    void audio.play().catch(() => {
      setErrorMessage('Tap Play to resume audio.');
    });
  }, [loadSong]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      pause();
    } else {
      resume();
    }
  }, [pause, resume]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, durationRef.current || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const next = useCallback(() => advance(false), [advance]);

  const previous = useCallback(() => {
    if (currentTimeRef.current > 3 || indexRef.current === 0) {
      seek(0);
    } else {
      const prevIdx = indexRef.current - 1;
      setIndex(prevIdx);
      loadSong(queueRef.current[prevIdx]);
    }
  }, [loadSong, seek]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  // Register iOS Lock Screen & Control Center Media Session handlers
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', resume);
      ms.setActionHandler('pause', pause);
      ms.setActionHandler('nexttrack', next);
      ms.setActionHandler('previoustrack', previous);
      ms.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seek(details.seekTime);
      });
    } catch {
      // ignore unsupported action handlers
    }
  }, [resume, pause, next, previous, seek]);

  const stateValue = useMemo<PlayerStateValue>(
    () => ({
      queue,
      index,
      currentSong,
      isPlaying,
      isBuffering,
      shuffleEnabled,
      repeatMode,
      volume,
      lyrics,
      lyricsLoading,
      errorMessage,
      sessionTracks,
      play,
      playWithRadio,
      enqueue,
      playNext,
      jumpTo,
      removeFromQueue,
      toggleShuffle,
      cycleRepeat,
      togglePlay,
      pause,
      resume,
      seek,
      next,
      previous,
      setVolume,
    }),
    [
      queue,
      index,
      currentSong,
      isPlaying,
      isBuffering,
      shuffleEnabled,
      repeatMode,
      volume,
      lyrics,
      lyricsLoading,
      errorMessage,
      sessionTracks,
      play,
      playWithRadio,
      enqueue,
      playNext,
      jumpTo,
      removeFromQueue,
      toggleShuffle,
      cycleRepeat,
      togglePlay,
      pause,
      resume,
      seek,
      next,
      previous,
      setVolume,
    ]
  );

  const progressValue = useMemo<PlaybackProgressValue>(
    () => ({ currentTime, duration }),
    [currentTime, duration]
  );

  return (
    <PlayerStateContext.Provider value={stateValue}>
      <PlaybackProgressContext.Provider value={progressValue}>
        {children}
      </PlaybackProgressContext.Provider>
    </PlayerStateContext.Provider>
  );
}

export function usePlayerState(): PlayerStateValue {
  const ctx = useContext(PlayerStateContext);
  if (!ctx) throw new Error('usePlayerState must be used within PlayerProvider');
  return ctx;
}

export function usePlaybackProgress(): PlaybackProgressValue {
  return useContext(PlaybackProgressContext);
}
