import React, { useCallback, useEffect, useState } from 'react';
import { ChevronRight, Clock, Search as SearchIcon, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePlayerState } from '../context/PlayerContext';
import { usePreferences } from '../context/PreferencesContext';
import { searchCatalog } from '../services/music/musicService';
import type { MusicCollection, SearchFilter, Shelf, Song } from '../types/music';
import { Artwork } from './Artwork';
import { SongRow } from './SongRow';
import { StateView } from './StateView';

const FILTERS: Array<{ id: SearchFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'songs', label: 'Songs' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'playlists', label: 'Playlists' },
];

interface SearchViewProps {
  onOpenCollection: (collection: MusicCollection) => void;
  onOpenMenu: (song: Song) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({ onOpenCollection, onOpenMenu }) => {
  const { currentSong, playWithRadio } = usePlayerState();
  const { isFavourite } = useLibrary();
  const { behavior, sources, recordSearchQuery, clearRecentSearches } = usePreferences();

  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [shelves, setShelves] = useState<Shelf[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(
    async (text: string, activeFilter: SearchFilter) => {
      const q = text.trim();
      if (!q) return;
      setSubmitted(q);
      recordSearchQuery(q);
      setLoading(true);
      setError(null);
      try {
        const res = await searchCatalog(q, activeFilter, sources);
        setShelves(res);
        if (res.length === 0) {
          setError(`No results for “${q}”.`);
        }
      } catch {
        setError('Search failed. Please check your connection and try again.');
      } finally {
        setLoading(false);
      }
    },
    [recordSearchQuery, sources]
  );

  useEffect(() => {
    if (submitted) {
      void runSearch(submitted, filter);
    }
  }, [filter, submitted, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, filter);
  };

  return (
    <div>
      <header className="nav-header">
        <h1 className="nav-title">Search</h1>
      </header>

      <form className="search-bar-wrap" onSubmit={handleSubmit}>
        <div className="search-bar">
          <SearchIcon size={18} color="var(--text-secondary)" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (!val.trim()) {
                setSubmitted('');
                setShelves([]);
                setError(null);
              }
            }}
            placeholder="Songs, albums, artists"
            enterKeyHint="search"
            aria-label="Search songs, albums, artists"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                setSubmitted('');
                setShelves([]);
                setError(null);
              }}
            >
              <X size={18} color="var(--text-secondary)" />
            </button>
          )}
        </div>
      </form>

      {!submitted ? (
        behavior.recentSearches.length > 0 && (
          <div className="grouped-section">
            <div className="grouped-section-title">Recent</div>
            <div className="grouped-card">
              {behavior.recentSearches.map((item) => (
                <button
                  key={item}
                  className="grouped-row"
                  onClick={() => {
                    setQuery(item);
                    void runSearch(item, filter);
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Clock size={16} color="var(--text-secondary)" />
                    {item}
                  </span>
                  <ChevronRight size={16} color="var(--text-tertiary)" />
                </button>
              ))}
              <button className="grouped-row" onClick={clearRecentSearches}>
                <span className="btn-danger">Clear Recent Searches</span>
              </button>
            </div>
          </div>
        )
      ) : (
        <>
          <div className="segmented" role="tablist" aria-label="Search filter">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                className={`segmented-btn ${filter === f.id ? 'active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {(loading || error) && (
            <StateView isLoading={loading} error={error} onRetry={() => void runSearch(submitted, filter)} />
          )}

          {!loading &&
            shelves.map((shelf) => (
              <div key={shelf.id} className="grouped-section">
                <div className="grouped-section-title">{shelf.title}</div>
                <div className="grouped-card">
                  {shelf.items.map((item) => {
                    if (item.type === 'song') {
                      const s = item.song;
                      return (
                        <SongRow
                          key={s.id}
                          song={s}
                          isCurrent={currentSong?.id === s.id}
                          isFav={isFavourite(s.id)}
                          onTap={() => playWithRadio(s)}
                          onOpenMenu={onOpenMenu}
                        />
                      );
                    }
                    const c = item.collection;
                    return (
                      <button
                        key={c.id}
                        className="grouped-row"
                        onClick={() => onOpenCollection(c)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                          <Artwork
                            src={c.thumbnail}
                            alt={c.title}
                            size={52}
                            radius={8}
                            circle={c.kind === 'artist'}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="line-clamp-1" style={{ fontWeight: 500, fontSize: 15 }}>
                              {c.title}
                            </div>
                            <div
                              className="line-clamp-1"
                              style={{ fontSize: 13, color: 'var(--text-secondary)' }}
                            >
                              {c.subtitle}
                            </div>
                          </div>
                        </div>
                        <ChevronRight size={18} color="var(--text-tertiary)" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </>
      )}
    </div>
  );
};
