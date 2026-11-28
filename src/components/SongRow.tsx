import React from 'react';
import { Heart, MoreHorizontal } from 'lucide-react';
import { formatDuration, type Song } from '../types/music';
import { Artwork } from './Artwork';

interface SongRowProps {
  song: Song;
  isCurrent: boolean;
  isFav: boolean;
  onTap: () => void;
  onOpenMenu: (song: Song) => void;
}

export const SongRow = React.memo(function SongRow({
  song,
  isCurrent,
  isFav,
  onTap,
  onOpenMenu,
}: SongRowProps) {
  return (
    <div className="song-row" onClick={onTap} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onTap()}>
      <Artwork src={song.thumbnail} alt={song.title} size={52} radius={8} />
      <div className="song-row-meta">
        <div className={`song-row-title line-clamp-1 ${isCurrent ? 'playing' : ''}`}>
          {song.title}
        </div>
        <div className="song-row-artist line-clamp-1">
          {song.artist}
          {song.isPreview ? ' · 30s Preview' : ''}
        </div>
      </div>
      <div className="song-row-right">
        {isFav && <Heart size={14} fill="var(--accent)" color="var(--accent)" />}
        {song.duration > 0 && (
          <span className="song-row-duration tabular-nums">{formatDuration(song.duration)}</span>
        )}
        <button
          className="icon-btn"
          aria-label={`More options for ${song.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu(song);
          }}
        >
          <MoreHorizontal size={18} color="var(--text-secondary)" />
        </button>
      </div>
    </div>
  );
});
