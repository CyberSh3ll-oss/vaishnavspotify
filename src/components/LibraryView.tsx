import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayerState } from '../context/PlayerContext';
import type { Song } from '../types/music';
import { SongRow } from './SongRow';

type LibTab = 'favourites' | 'playlists' | 'history';

interface LibraryViewProps {
  onOpenMenu: (song: Song) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({ onOpenMenu }) => {
  const {
    favourites,
    history,
    playlists,
    isFavourite,
    clearHistory,
    createPlaylist,
    deletePlaylist,
    removeSongFromPlaylist,
    getPlaylist,
  } = useLibrary();
  const { currentSong, play } = usePlayerState();

  const [section, setSection] = useState<LibTab>('favourites');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');

  const shufflePlay = (songs: Song[]) => {
    if (songs.length === 0) return;
    const copy = [...songs];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    play(copy, 0);
  };

  const activePlaylist = selectedPlaylistId ? getPlaylist(selectedPlaylistId) : undefined;

  if (activePlaylist) {
    return (
      <div>
        <div className="detail-topbar">
          <button className="icon-btn" onClick={() => setSelectedPlaylistId(null)} aria-label="Back to Library">
            <ChevronLeft size={24} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 17 }} className="line-clamp-1">
            {activePlaylist.name}
          </span>
        </div>

        <div style={{ paddingTop: 14 }}>
          {activePlaylist.songs.length > 0 && (
            <div className="action-row">
              <button className="btn-primary" onClick={() => play(activePlaylist.songs, 0)}>
                <Play size={16} fill="currentColor" /> Play
              </button>
              <button className="btn-secondary" onClick={() => shufflePlay(activePlaylist.songs)}>
                <Shuffle size={16} /> Shuffle
              </button>
            </div>
          )}

          <div className="grouped-section">
            <div className="grouped-card">
              {activePlaylist.songs.length === 0 ? (
                <div className="grouped-row" style={{ color: 'var(--text-secondary)' }}>
                  No songs in this playlist yet. Tap “•••” on any track to add it here.
                </div>
              ) : (
                activePlaylist.songs.map((song, i) => (
                  <div key={`${song.id}-${i}`} style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <SongRow
                        song={song}
                        isCurrent={currentSong?.id === song.id}
                        isFav={isFavourite(song.id)}
                        onTap={() => play(activePlaylist.songs, i)}
                        onOpenMenu={onOpenMenu}
                      />
                    </div>
                    <button
                      className="icon-btn"
                      aria-label={`Remove ${song.title}`}
                      style={{ marginRight: 6 }}
                      onClick={() => removeSongFromPlaylist(activePlaylist.id, i)}
                    >
                      <Trash2 size={16} color="#ff453a" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const renderSongs = (songs: Song[], emptyMessage: string) => {
    if (songs.length === 0) {
      return (
        <div className="grouped-section">
          <div className="grouped-card">
            <div className="grouped-row" style={{ color: 'var(--text-secondary)' }}>
              {emptyMessage}
            </div>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="action-row">
          <button className="btn-primary" onClick={() => play(songs, 0)}>
            <Play size={16} fill="currentColor" /> Play
          </button>
          <button className="btn-secondary" onClick={() => shufflePlay(songs)}>
            <Shuffle size={16} /> Shuffle
          </button>
        </div>
        <div className="grouped-section">
          <div className="grouped-card">
            {songs.map((song, i) => (
              <SongRow
                key={`${song.id}-${i}`}
                song={song}
                isCurrent={currentSong?.id === song.id}
                isFav={isFavourite(song.id)}
                onTap={() => play(songs, i)}
                onOpenMenu={onOpenMenu}
              />
            ))}
          </div>
        </div>
      </>
    );
  };

  return (
    <div>
      <header className="nav-header">
        <h1 className="nav-title">Library</h1>
        {section === 'playlists' && (
          <button
            className="icon-btn glass-surface glass-circle glass-interactive"
            aria-label="New Playlist"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={20} />
          </button>
        )}
      </header>

      <div className="segmented" role="tablist" aria-label="Library sections">
        {(
          [
            ['favourites', 'Favourites'],
            ['playlists', 'Playlists'],
            ['history', 'History'],
          ] as Array<[LibTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={section === id}
            className={`segmented-btn ${section === id ? 'active' : ''}`}
            onClick={() => setSection(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'favourites' && renderSongs(favourites, 'Songs you heart will show up here.')}

      {section === 'history' && (
        <>
          {history.length > 0 && (
            <div className="grouped-section" style={{ marginBottom: 12 }}>
              <div className="grouped-card">
                <button className="grouped-row" onClick={clearHistory}>
                  <span className="btn-danger">Clear Listening History</span>
                </button>
              </div>
            </div>
          )}
          {renderSongs(history, 'Nothing played yet.')}
        </>
      )}

      {section === 'playlists' && (
        <div className="grouped-section">
          <div className="grouped-card">
            {playlists.length === 0 ? (
              <div className="grouped-row" style={{ color: 'var(--text-secondary)' }}>
                Create a playlist with the + button.
              </div>
            ) : (
              playlists.map((pl) => (
                <div key={pl.id} className="grouped-row">
                  <button
                    style={{ flex: 1, textAlign: 'left' }}
                    onClick={() => setSelectedPlaylistId(pl.id)}
                  >
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{pl.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {pl.songs.length} {pl.songs.length === 1 ? 'song' : 'songs'}
                    </div>
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={`Delete ${pl.name}`}
                    onClick={() => deletePlaylist(pl.id)}
                  >
                    <Trash2 size={16} color="#ff453a" />
                  </button>
                  <ChevronRight size={18} color="var(--text-tertiary)" />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 12px', fontSize: 18 }}>New Playlist</h3>
            <input
              type="text"
              placeholder="Playlist name"
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px solid var(--separator)',
                background: 'rgba(128,128,140,0.14)',
                fontSize: 16,
                marginBottom: 14,
              }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn-secondary"
                onClick={() => {
                  setNewName('');
                  setShowCreateModal(false);
                }}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={() => {
                  if (newName.trim()) {
                    createPlaylist(newName);
                  }
                  setNewName('');
                  setShowCreateModal(false);
                }}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
