import React, { useRef, useState } from 'react';
import {
  Heart,
  ListMusic,
  MessageSquareQuote,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlaybackProgress, usePlayerState } from '../context/PlayerContext';
import { formatDuration, type Song } from '../types/music';
import { Artwork } from './Artwork';
import { LyricsView } from './LyricsView';
import { QueueView } from './QueueView';

type PlayerMode = 'artwork' | 'lyrics' | 'queue';

interface PlayerViewProps {
  open: boolean;
  onClose: () => void;
  onOpenMenu: (song: Song) => void;
}

/** Isolated Scrubber so only this small component re-renders on audio timeupdate */
const PlayerScrubber: React.FC = () => {
  const { seek } = usePlayerState();
  const { currentTime, duration } = usePlaybackProgress();
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubVal, setScrubVal] = useState(0);

  const max = Math.max(duration, 1);
  const val = scrubbing ? scrubVal : Math.min(currentTime, max);
  const pct = Math.min(100, Math.max(0, (val / max) * 100));

  return (
    <div className="scrubber-wrap">
      <input
        type="range"
        className="range-slider"
        aria-label="Seek audio position"
        min={0}
        max={max}
        step={0.5}
        value={val}
        style={{
          background: `linear-gradient(to right, #ffffff ${pct}%, rgba(255,255,255,0.25) ${pct}%)`,
        }}
        onPointerDown={() => {
          setScrubVal(currentTime);
          setScrubbing(true);
        }}
        onChange={(e) => {
          const next = Number(e.target.value);
          setScrubVal(next);
          if (!scrubbing) seek(next);
        }}
        onPointerUp={() => {
          seek(scrubVal);
          setScrubbing(false);
        }}
      />
      <div className="scrubber-times tabular-nums">
        <span>{formatDuration(val)}</span>
        <span>{formatDuration(duration)}</span>
      </div>
    </div>
  );
};

export const PlayerView: React.FC<PlayerViewProps> = ({ open, onClose, onOpenMenu }) => {
  const {
    currentSong,
    isPlaying,
    isBuffering,
    shuffleEnabled,
    repeatMode,
    volume,
    errorMessage,
    togglePlay,
    next,
    previous,
    toggleShuffle,
    cycleRepeat,
    setVolume,
  } = usePlayerState();
  const { isFavourite, toggleFavourite } = useLibrary();

  const [mode, setMode] = useState<PlayerMode>('artwork');
  const [showVolume, setShowVolume] = useState(false);
  const touchStartY = useRef<number | null>(null);

  const fav = currentSong ? isFavourite(currentSong.id) : false;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartY.current;
    if (endY - touchStartY.current > 65) {
      onClose();
    }
    touchStartY.current = null;
  };

  return (
    <div
      className={`player-modal player-dark no-select ${open ? 'open' : ''}`}
      aria-hidden={!open}
      role="dialog"
      aria-label="Full screen music player"
    >
      <div className="player-backdrop">
        {currentSong?.thumbnail && <img src={currentSong.thumbnail} alt="" />}
        <div className="player-backdrop-scrim" />
      </div>

      <div className="player-inner">
        <div
          className="player-grabber-wrap"
          onClick={onClose}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          role="button"
          aria-label="Dismiss player"
        >
          <div className="player-grabber" />
        </div>

        <div className="player-stage">
          {mode === 'artwork' && (
            <div className={`player-art-wrap ${isPlaying ? 'playing' : 'paused'}`}>
              <Artwork src={currentSong?.thumbnail} alt={currentSong?.title ?? 'Artwork'} radius={24} />
            </div>
          )}
          {mode === 'lyrics' && <LyricsView />}
          {mode === 'queue' && <QueueView />}
        </div>

        <div className="player-title-row">
          <div className="player-title-meta">
            <h2 className="player-song-title line-clamp-1">
              {currentSong?.title ?? 'Not Playing'}
            </h2>
            <p
              className="player-song-artist line-clamp-2"
              style={errorMessage ? { color: '#ff453a' } : undefined}
            >
              {errorMessage ??
                (currentSong
                  ? `${currentSong.artist}${currentSong.isPreview ? ' · 30s Preview' : ''}`
                  : '')}
            </p>
          </div>

          {currentSong && (
            <>
              <button
                className="player-circle-btn glass-surface glass-circle glass-interactive"
                aria-label={fav ? 'Remove from Favourites' : 'Add to Favourites'}
                onClick={() => toggleFavourite(currentSong)}
              >
                <Heart
                  size={20}
                  fill={fav ? 'var(--accent)' : 'none'}
                  color={fav ? 'var(--accent)' : '#ffffff'}
                />
              </button>
              <button
                className="player-circle-btn glass-surface glass-circle glass-interactive"
                aria-label="More track options"
                onClick={() => onOpenMenu(currentSong)}
              >
                <MoreHorizontal size={20} />
              </button>
            </>
          )}
        </div>

        <PlayerScrubber />

        <div className="player-controls">
          <button
            className={`ctrl-btn ${shuffleEnabled ? 'active' : ''}`}
            aria-label="Toggle shuffle"
            onClick={toggleShuffle}
          >
            <Shuffle size={20} />
          </button>
          <button className="ctrl-btn" aria-label="Previous track" onClick={previous}>
            <SkipBack size={26} fill="currentColor" />
          </button>
          <button
            className="ctrl-play-btn glass-surface glass-circle glass-interactive"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlay}
          >
            {isBuffering ? (
              <div className="spinner" style={{ width: 26, height: 26 }} />
            ) : isPlaying ? (
              <Pause size={32} fill="currentColor" />
            ) : (
              <Play size={32} fill="currentColor" style={{ marginLeft: 3 }} />
            )}
          </button>
          <button className="ctrl-btn" aria-label="Next track" onClick={next}>
            <SkipForward size={26} fill="currentColor" />
          </button>
          <button
            className={`ctrl-btn ${repeatMode !== 'off' ? 'active' : ''}`}
            aria-label={`Repeat mode: ${repeatMode}`}
            onClick={cycleRepeat}
          >
            {repeatMode === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
          </button>
        </div>

        {showVolume && (
          <div className="volume-popover glass-surface">
            <button onClick={() => setVolume(volume > 0 ? 0 : 1)} aria-label="Mute or unmute">
              {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              className="range-slider"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </div>
        )}

        <div className="player-bottom-bar-wrap">
          <div className="player-bottom-bar glass-surface glass-capsule">
            <button
              className={`ctrl-btn ${mode === 'lyrics' ? 'active' : ''}`}
              style={{ width: 36, height: 36 }}
              aria-label="Toggle lyrics"
              onClick={() => setMode((m) => (m === 'lyrics' ? 'artwork' : 'lyrics'))}
            >
              <MessageSquareQuote size={20} />
            </button>
            <button
              className={`ctrl-btn ${showVolume ? 'active' : ''}`}
              style={{ width: 36, height: 36 }}
              aria-label="Toggle volume control"
              onClick={() => setShowVolume((v) => !v)}
            >
              {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <button
              className={`ctrl-btn ${mode === 'queue' ? 'active' : ''}`}
              style={{ width: 36, height: 36 }}
              aria-label="Toggle queue"
              onClick={() => setMode((m) => (m === 'queue' ? 'artwork' : 'queue'))}
            >
              <ListMusic size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
