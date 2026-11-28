export type MusicSource = 'audius' | 'itunes' | 'jamendo';

export type TempoBucket = 'slow' | 'medium' | 'fast';

export interface Song {
  id: string;
  source: MusicSource;
  sourceId: string;
  title: string;
  artist: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  duration: number; // seconds
  thumbnail?: string;
  streamUrl: string;
  isPreview?: boolean;
  externalUrl?: string;
  // Metadata used by the 5 recommendation algorithms
  genre?: string;
  language?: string;
  mood?: string;
  tempo?: TempoBucket;
  bpm?: number;
  tags?: string[];
  playCount?: number;
}

export type CollectionKind = 'album' | 'artist' | 'playlist';

export interface MusicCollection {
  id: string;
  kind: CollectionKind;
  source: MusicSource;
  browseId: string;
  title: string;
  subtitle: string;
  thumbnail?: string;
}

export type MusicItem =
  | { type: 'song'; song: Song }
  | { type: 'collection'; collection: MusicCollection };

export interface Shelf {
  id: string;
  title: string;
  subtitle?: string;
  items: MusicItem[];
}

export interface DetailPage {
  title: string;
  subtitle: string;
  thumbnail?: string;
  kind: CollectionKind;
  shelves: Shelf[];
}

export interface UserPlaylist {
  id: string;
  name: string;
  songs: Song[];
  createdAt: number;
}

export type SearchFilter = 'all' | 'songs' | 'albums' | 'artists' | 'playlists';

export type RepeatMode = 'off' | 'all' | 'one';

export type AppTab = 'home' | 'search' | 'library';

export interface LyricLine {
  id: number;
  time: number | null;
  text: string;
}

export interface Lyrics {
  lines: LyricLine[];
  synced: boolean;
  source: string;
}

export interface TasteProfile {
  completedOnboarding: boolean;
  languages: string[];
  genres: string[];
  artists: string[];
  moods: string[];
  discoveryLevel: 'familiar' | 'balanced' | 'adventurous';
  preferFullStreams: boolean;
  updatedAt: number;
}

export interface SongBehaviorStats {
  songId: string;
  title: string;
  artist: string;
  genre?: string;
  language?: string;
  mood?: string;
  tempo?: TempoBucket;
  plays: number;
  completions: number;
  replays: number;
  skips: number;
  liked: boolean;
  playlistAdds: number;
  lastPlayedAt: number;
}

export interface BehaviorState {
  songStats: Record<string, SongBehaviorStats>;
  artistAffinity: Record<string, number>;
  recentSearches: string[];
}

export interface RecommendationWeights {
  tasteProfile: number; // default 0.25
  contentBased: number; // default 0.25
  listeningBehavior: number; // default 0.25
  sessionContext: number; // default 0.15
  discovery: number; // default 0.10
}

export interface PrivacySettings {
  personalizationEnabled: boolean;
  trackListeningHistory: boolean;
  trackSearchActivity: boolean;
}

export interface SourceSettings {
  audiusEnabled: boolean;
  itunesEnabled: boolean;
  jamendoClientId: string;
}

export function formatDuration(seconds: number | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = s < 10 ? `0${s}` : `${s}`;
  if (h > 0) {
    const mm = m < 10 ? `0${m}` : `${m}`;
    return `${h}:${mm}:${ss}`;
  }
  return `${m}:${ss}`;
}

export function songItemsFromShelf(shelf: Shelf): Song[] {
  const out: Song[] = [];
  for (const item of shelf.items) {
    if (item.type === 'song') out.push(item.song);
  }
  return out;
}

export function isShelfAllSongs(shelf: Shelf): boolean {
  return shelf.items.length > 0 && shelf.items.every((i) => i.type === 'song');
}
