import React, { useState } from 'react';
import { LibraryProvider } from './context/LibraryContext';
import { PlayerProvider } from './context/PlayerContext';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext';
import { DetailView } from './components/DetailView';
import { FloatingTabBar } from './components/FloatingTabBar';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { MiniPlayer } from './components/MiniPlayer';
import { OnboardingView } from './components/OnboardingView';
import { PlayerView } from './components/PlayerView';
import { SearchView } from './components/SearchView';
import { SettingsModal } from './components/SettingsModal';
import { SongMenu } from './components/SongMenu';
import type { AppTab, MusicCollection, Song } from './types/music';

const RootShell: React.FC = () => {
  const { hydrated, tasteProfile } = usePreferences();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [showPlayer, setShowPlayer] = useState(false);
  const [activeCollection, setActiveCollection] = useState<MusicCollection | null>(null);
  const [menuSong, setMenuSong] = useState<Song | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [editingTaste, setEditingTaste] = useState(false);

  if (!hydrated) {
    return (
      <div className="app-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ color: 'var(--accent)' }} />
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Keep all 3 root tabs mounted like SwiftUI RootView ZStack for instant 60fps tab switching */}
      <main className={`tab-pane ${activeTab === 'home' ? 'active' : ''}`} aria-hidden={activeTab !== 'home'}>
        <HomeView
          onOpenCollection={setActiveCollection}
          onOpenMenu={setMenuSong}
          onOpenSettings={() => setShowSettings(true)}
        />
      </main>

      <main className={`tab-pane ${activeTab === 'search' ? 'active' : ''}`} aria-hidden={activeTab !== 'search'}>
        <SearchView onOpenCollection={setActiveCollection} onOpenMenu={setMenuSong} />
      </main>

      <main className={`tab-pane ${activeTab === 'library' ? 'active' : ''}`} aria-hidden={activeTab !== 'library'}>
        <LibraryView onOpenMenu={setMenuSong} />
      </main>

      {activeCollection && (
        <DetailView
          collection={activeCollection}
          onClose={() => setActiveCollection(null)}
          onOpenCollection={setActiveCollection}
          onOpenMenu={setMenuSong}
        />
      )}

      {/* Persistent Bottom Floating Chrome (MiniPlayer stacked 8px above FloatingTabBar) */}
      <div className="bottom-chrome">
        <MiniPlayer onOpenFull={() => setShowPlayer(true)} />
        <FloatingTabBar
          activeTab={activeTab}
          onSelect={(t) => {
            setActiveCollection(null);
            setActiveTab(t);
          }}
        />
      </div>

      <PlayerView
        open={showPlayer}
        onClose={() => setShowPlayer(false)}
        onOpenMenu={setMenuSong}
      />

      {menuSong && <SongMenu song={menuSong} onClose={() => setMenuSong(null)} />}

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onEditTaste={() => setEditingTaste(true)}
        />
      )}

      {(!tasteProfile.completedOnboarding || editingTaste) && (
        <OnboardingView
          isEditing={editingTaste}
          onFinish={() => setEditingTaste(false)}
        />
      )}
    </div>
  );
};

export function App() {
  return (
    <PreferencesProvider>
      <LibraryProvider>
        <PlayerProvider>
          <RootShell />
        </PlayerProvider>
      </LibraryProvider>
    </PreferencesProvider>
  );
}

export default App;
