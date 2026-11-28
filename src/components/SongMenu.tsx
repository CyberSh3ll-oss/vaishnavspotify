import React, { useState } from 'react';
import { ExternalLink, Heart, ListMusic, ListPlus, ListStart, Plus } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayerState } from '../context/PlayerContext';
import type { Song } from '../types/music';
import { Artwork } from './Artwork';

interface SongMenuProps {
  song: Song;
  onClose: () => void;
}

export const SongMenu: React.FC<SongMenuProps> = ({ song, onClose }) => {
  const { playNext, enqueue } = usePlayerState();
  const { isFavourite, toggleFavourite, playlists, addSongToPlaylist, createPlaylist } = useLibrary();
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [newPlName, setNewPlName] = useState('');

  const fav = isFavourite(song.id);

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Track options">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <Artwork src={song.thumbnail} alt={song.title} size={48} radius={10} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="line-clamp-1" style={{ fontWeight: 700, fontSize: 15 }}>
              {song.title}
            </div>
            <div className="line-clamp-1" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {song.artist}
            </div>
          </div>
          <span className="source-pill">{song.isPreview ? `${song.source} preview` : song.source}</span>
        </div>

        {!showPlaylists ? (
          <div className="grouped-card">
            <button
              className="grouped-row"
              onClick={() => {
                playNext(song);
                onClose();
              }}
            >
              <span>Play Next</span>
              <ListStart size={18} />
            </button>
            <button
              className="grouped-row"
              onClick={() => {
                enqueue(song);
                onClose();
              }}
            >
              <span>Add to Queue</span>
              <ListPlus size={18} />
            </button>
            <button
              className="grouped-row"
              onClick={() => {
                toggleFavourite(song);
                onClose();
              }}
            >
              <span>{fav ? 'Remove from Favourites' : 'Add to Favourites'}</span>
              <Heart size={18} fill={fav ? 'var(--accent)' : 'none'} color={fav ? 'var(--accent)' : 'currentColor'} />
            </button>
            <button className="grouped-row" onClick={() => setShowPlaylists(true)}>
              <span>Add to Playlist</span>
              <ListMusic size={18} />
            </button>
            {song.externalUrl && (
              <a
                className="grouped-row"
                href={song.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none', color: 'inherit' }}
                onClick={onClose}
              >
                <span>Open on {song.source === 'itunes' ? 'Apple Music' : song.source}</span>
                <ExternalLink size={18} />
              </a>
            )}
          </div>
        ) : (
          <div>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>Add to Playlist</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                type="text"
                placeholder="New playlist name"
                value={newPlName}
                onChange={(e) => setNewPlName(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--separator)',
                  background: 'rgba(128,128,140,0.14)',
                  fontSize: 15,
                }}
              />
              <button
                className="btn-primary"
                style={{ flex: 'none', padding: '10px 14px' }}
                onClick={() => {
                  if (!newPlName.trim()) return;
                  const pl = createPlaylist(newPlName);
                  addSongToPlaylist(song, pl.id);
                  onClose();
                }}
              >
                <Plus size={18} />
              </button>
            </div>
            <div className="grouped-card">
              {playlists.length === 0 ? (
                <div className="grouped-row" style={{ color: 'var(--text-secondary)' }}>
                  No playlists yet. Create one above.
                </div>
              ) : (
                playlists.map((pl) => (
                  <button
                    key={pl.id}
                    className="grouped-row"
                    onClick={() => {
                      addSongToPlaylist(song, pl.id);
                      onClose();
                    }}
                  >
                    <span>{pl.name}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {pl.songs.length} songs
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
