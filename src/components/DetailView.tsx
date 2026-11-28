import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, Play, Shuffle } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayerState } from '../context/PlayerContext';
import { fetchCollectionDetail } from '../services/music/musicService';
import {
  isShelfAllSongs,
  songItemsFromShelf,
  type DetailPage,
  type MusicCollection,
  type Song,
} from '../types/music';
import { Artwork } from './Artwork';
import { ShelfView } from './ShelfView';
import { SongRow } from './SongRow';
import { StateView } from './StateView';

interface DetailViewProps {
  collection: MusicCollection;
  onClose: () => void;
  onOpenCollection: (c: MusicCollection) => void;
  onOpenMenu: (song: Song) => void;
}

export const DetailView: React.FC<DetailViewProps> = ({
  collection,
  onClose,
  onOpenCollection,
  onOpenMenu,
}) => {
  const { currentSong, play } = usePlayerState();
  const { isFavourite } = useLibrary();

  const [page, setPage] = useState<DetailPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCollectionDetail(collection);
      if (!data || data.shelves.length === 0) {
        setError('Nothing to show for this item.');
        setPage(null);
      } else {
        setPage(data);
      }
    } catch {
      setError('Failed to load details.');
    } finally {
      setLoading(false);
    }
  }, [collection]);

  useEffect(() => {
    void load();
  }, [load]);

  const primarySongs = page
    ? songItemsFromShelf(page.shelves.find(isShelfAllSongs) ?? page.shelves[0])
    : [];

  return (
    <div className="detail-overlay">
      <div className="detail-topbar">
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ChevronLeft size={24} />
        </button>
        <span style={{ fontWeight: 700, fontSize: 16 }} className="line-clamp-1">
          {page?.title ?? collection.title}
        </span>
      </div>

      <div className="detail-hero">
        <Artwork
          src={page?.thumbnail ?? collection.thumbnail}
          alt={page?.title ?? collection.title}
          size={220}
          radius={18}
          circle={collection.kind === 'artist'}
        />
        <h2>{page?.title ?? collection.title}</h2>
        {(page?.subtitle || collection.subtitle) && <p>{page?.subtitle || collection.subtitle}</p>}

        {primarySongs.length > 0 && (
          <div className="action-row" style={{ width: '100%', maxWidth: 340, padding: '6px 0 0' }}>
            <button className="btn-primary" onClick={() => play(primarySongs, 0)}>
              <Play size={16} fill="currentColor" /> Play
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                const copy = [...primarySongs].sort(() => Math.random() - 0.5);
                play(copy, 0);
              }}
            >
              <Shuffle size={16} /> Shuffle
            </button>
          </div>
        )}
      </div>

      {page ? (
        page.shelves.map((shelf) => {
          if (isShelfAllSongs(shelf)) {
            const songs = songItemsFromShelf(shelf);
            return (
              <div key={shelf.id} className="grouped-section">
                <div className="grouped-section-title">{shelf.title}</div>
                <div className="grouped-card">
                  {songs.map((song, i) => (
                    <SongRow
                      key={song.id}
                      song={song}
                      isCurrent={currentSong?.id === song.id}
                      isFav={isFavourite(song.id)}
                      onTap={() => play(songs, i)}
                      onOpenMenu={onOpenMenu}
                    />
                  ))}
                </div>
              </div>
            );
          }
          return (
            <ShelfView
              key={shelf.id}
              shelf={shelf}
              onPlaySong={(song, list) => {
                const idx = list.findIndex((s) => s.id === song.id);
                play(list, Math.max(0, idx));
              }}
              onOpenCollection={onOpenCollection}
              onOpenMenu={onOpenMenu}
            />
          );
        })
      ) : (
        <StateView isLoading={loading} error={error} onRetry={() => void load()} />
      )}
    </div>
  );
};
