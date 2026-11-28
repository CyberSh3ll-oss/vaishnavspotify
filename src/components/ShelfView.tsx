import React from 'react';
import { songItemsFromShelf, type MusicCollection, type Shelf, type Song } from '../types/music';
import { ItemCard } from './ItemCard';

interface ShelfViewProps {
  shelf: Shelf;
  onPlaySong: (song: Song, shelfSongs: Song[]) => void;
  onOpenCollection: (collection: MusicCollection) => void;
  onOpenMenu?: (song: Song) => void;
}

export const ShelfView = React.memo(function ShelfView({
  shelf,
  onPlaySong,
  onOpenCollection,
  onOpenMenu,
}: ShelfViewProps) {
  const shelfSongs = songItemsFromShelf(shelf);

  return (
    <section className="shelf">
      <div className="shelf-header">
        <h2 className="shelf-title">{shelf.title}</h2>
        {shelf.subtitle && <span className="shelf-subtitle">{shelf.subtitle}</span>}
      </div>
      <div className="shelf-scroll">
        {shelf.items.map((item) => {
          const key = item.type === 'song' ? `s-${item.song.id}` : `c-${item.collection.id}`;
          return (
            <ItemCard
              key={key}
              item={item}
              onPlaySong={(song) => onPlaySong(song, shelfSongs)}
              onOpenCollection={onOpenCollection}
              onOpenMenu={onOpenMenu}
            />
          );
        })}
      </div>
    </section>
  );
});
