import React from 'react';
import { Trash2 } from 'lucide-react';
import { usePlayerState } from '../context/PlayerContext';
import { Artwork } from './Artwork';

export const QueueView: React.FC = () => {
  const { queue, index, jumpTo, removeFromQueue } = usePlayerState();

  return (
    <div className="queue-scroll">
      {queue.map((song, i) => {
        const isCurrent = i === index;
        return (
          <div
            key={`${song.id}-${i}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 6px',
              borderRadius: 10,
              background: isCurrent ? 'rgba(237, 85, 100, 0.14)' : 'transparent',
            }}
          >
            <button
              style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, textAlign: 'left' }}
              onClick={() => jumpTo(i)}
            >
              <Artwork src={song.thumbnail} alt={song.title} size={44} radius={8} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  className="line-clamp-1"
                  style={{
                    fontSize: 14,
                    fontWeight: isCurrent ? 700 : 500,
                    color: isCurrent ? 'var(--accent)' : '#ffffff',
                  }}
                >
                  {song.title}
                </div>
                <div className="line-clamp-1" style={{ fontSize: 12, color: 'rgba(255,255,255,0.62)' }}>
                  {song.artist}
                </div>
              </div>
            </button>
            {!isCurrent && (
              <button
                className="icon-btn"
                aria-label={`Remove ${song.title} from queue`}
                onClick={() => removeFromQueue(i)}
              >
                <Trash2 size={16} color="rgba(255,255,255,0.55)" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
