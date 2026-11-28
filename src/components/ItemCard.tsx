import React from 'react';
import type { MusicCollection, MusicItem, Song } from '../types/music';
import { Artwork } from './Artwork';

interface ItemCardProps {
  item: MusicItem;
  onPlaySong: (song: Song) => void;
  onOpenCollection: (collection: MusicCollection) => void;
  onOpenMenu?: (song: Song) => void;
}

export const ItemCard = React.memo(function ItemCard({
  item,
  onPlaySong,
  onOpenCollection,
  onOpenMenu,
}: ItemCardProps) {
  if (item.type === 'song') {
    const { song } = item;
    return (
      <button
        className="item-card"
        onClick={() => onPlaySong(song)}
        onContextMenu={(e) => {
          if (onOpenMenu) {
            e.preventDefault();
            onOpenMenu(song);
          }
        }}
      >
        <Artwork src={song.thumbnail} alt={song.title} size={150} radius={14} />
        <div className="item-card-title line-clamp-1">{song.title}</div>
        <div className="item-card-sub line-clamp-1">{song.artist}</div>
      </button>
    );
  }

  const { collection } = item;
  return (
    <button className="item-card" onClick={() => onOpenCollection(collection)}>
      <Artwork
        src={collection.thumbnail}
        alt={collection.title}
        size={150}
        radius={14}
        circle={collection.kind === 'artist'}
      />
      <div className="item-card-title line-clamp-1">{collection.title}</div>
      <div className="item-card-sub line-clamp-1">{collection.subtitle}</div>
    </button>
  );
});
