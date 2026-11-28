import React from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { usePlayerState } from '../context/PlayerContext';
import { Artwork } from './Artwork';

interface MiniPlayerProps {
  onOpenFull: () => void;
}

export const MiniPlayer = React.memo(function MiniPlayer({ onOpenFull }: MiniPlayerProps) {
  const { currentSong, isPlaying, isBuffering, errorMessage, togglePlay, next } = usePlayerState();

  if (!currentSong) return null;

  return (
    <div
      className="mini-player glass-surface glass-capsule glass-interactive no-select"
      onClick={onOpenFull}
      role="button"
      tabIndex={0}
      aria-label={`Now playing ${currentSong.title} by ${currentSong.artist}. Tap to expand player.`}
      onKeyDown={(e) => e.key === 'Enter' && onOpenFull()}
    >
      <Artwork src={currentSong.thumbnail} alt={currentSong.title} size={44} circle />
      <div className="mini-player-meta">
        <div className="mini-player-title line-clamp-1">{currentSong.title}</div>
        <div className={`mini-player-sub line-clamp-1 ${errorMessage ? 'error' : ''}`}>
          {errorMessage ?? currentSong.artist}
        </div>
      </div>

      {isBuffering ? (
        <div className="mini-player-btn" aria-label="Buffering">
          <div className="spinner" style={{ width: 18, height: 18 }} />
        </div>
      ) : (
        <button
          className="mini-player-btn"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
        >
          {isPlaying ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
        </button>
      )}

      <button
        className="mini-player-btn"
        aria-label="Next track"
        onClick={(e) => {
          e.stopPropagation();
          next();
        }}
      >
        <SkipForward size={21} fill="currentColor" />
      </button>
    </div>
  );
});
