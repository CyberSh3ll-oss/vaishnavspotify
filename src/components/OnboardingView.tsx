import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { TasteProfile } from '../types/music';

const LANGUAGES = [
  'Malayalam',
  'Hindi',
  'Tamil',
  'Telugu',
  'English',
  'Kannada',
  'Punjabi',
  'Korean',
  'Spanish',
  'Instrumental',
];

const GENRES = [
  'Melody / Film',
  'Pop',
  'Indie',
  'Lo-Fi & Chill',
  'Hip-Hop / Rap',
  'Electronic',
  'Rock',
  'Classical / Carnatic',
  'Acoustic',
  'R&B / Soul',
  'Ambient',
  'Folk',
];

const MOODS = [
  'Chill',
  'Romantic',
  'Energetic',
  'Focus',
  'Melancholic',
  'Happy',
  'Workout',
  'Late Night',
];

const ARTISTS_BY_LANGUAGE: Record<string, string[]> = {
  Malayalam: ['Sushin Shyam', 'Hesham Abdul Wahab', 'Shaan Rahman', 'Vineeth Sreenivasan', 'K.S. Chithra', 'Vidyasagar'],
  Hindi: ['Arijit Singh', 'A.R. Rahman', 'Shreya Ghoshal', 'Pritam', 'Amit Trivedi', 'Vishal-Shekhar'],
  Tamil: ['Anirudh Ravichander', 'A.R. Rahman', 'Sid Sriram', 'Yuvan Shankar Raja', 'Santhosh Narayanan', 'Ilaiyaraaja'],
  Telugu: ['Sid Sriram', 'Devi Sri Prasad', 'Thaman S', 'M.M. Keeravaani', 'Anirudh Ravichander'],
  English: ['The Weeknd', 'Taylor Swift', 'Billie Eilish', 'Coldplay', 'Daft Punk', 'Lana Del Rey'],
  Kannada: ['Vijay Prakash', 'Sanjith Hegde', 'Charan Raj'],
  Punjabi: ['Diljit Dosanjh', 'AP Dhillon', 'Karan Aujla'],
  Korean: ['BTS', 'NewJeans', 'IU'],
  Spanish: ['Bad Bunny', 'Rosalía'],
  Instrumental: ['Ludovico Einaudi', 'Nujabes', 'Ólafur Arnalds'],
};

interface OnboardingViewProps {
  isEditing?: boolean;
  onFinish: () => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ isEditing = false, onFinish }) => {
  const { tasteProfile, updateTasteProfile } = usePreferences();

  const [step, setStep] = useState(isEditing ? 1 : 0);
  const [languages, setLanguages] = useState<string[]>(tasteProfile.languages);
  const [genres, setGenres] = useState<string[]>(tasteProfile.genres);
  const [artists, setArtists] = useState<string[]>(tasteProfile.artists);
  const [customArtist, setCustomArtist] = useState('');
  const [moods, setMoods] = useState<string[]>(tasteProfile.moods);
  const [discoveryLevel, setDiscoveryLevel] = useState<TasteProfile['discoveryLevel']>(
    tasteProfile.discoveryLevel
  );
  const [preferFullStreams, setPreferFullStreams] = useState<boolean>(
    tasteProfile.preferFullStreams
  );

  const suggestedArtists = useMemo(() => {
    const pool = new Set<string>();
    const activeLangs = languages.length > 0 ? languages : ['Malayalam', 'Hindi', 'English'];
    for (const l of activeLangs) {
      for (const a of ARTISTS_BY_LANGUAGE[l] ?? []) pool.add(a);
    }
    for (const a of artists) pool.add(a);
    return [...pool];
  }, [languages, artists]);

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const addCustomArtist = () => {
    const trimmed = customArtist.trim();
    if (!trimmed) return;
    if (!artists.includes(trimmed)) setArtists([...artists, trimmed]);
    setCustomArtist('');
  };

  const finish = () => {
    updateTasteProfile({
      completedOnboarding: true,
      languages: languages.length > 0 ? languages : ['English'],
      genres: genres.length > 0 ? genres : ['Pop'],
      artists,
      moods: moods.length > 0 ? moods : ['Chill'],
      discoveryLevel,
      preferFullStreams,
    });
    onFinish();
  };

  const totalSteps = 5;

  return (
    <div className="onboarding-screen" role="dialog" aria-modal="true" aria-label="Echo Music Onboarding">
      <div className="onboarding-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.05em' }}>
            ECHO MUSIC · {step + 1} / {totalSteps}
          </span>
          {isEditing && (
            <button style={{ fontSize: 14, color: 'var(--text-secondary)' }} onClick={onFinish}>
              Cancel
            </button>
          )}
        </div>

        {step === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              className="glass-surface glass-circle"
              style={{
                width: 68,
                height: 68,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent)',
              }}
            >
              <Sparkles size={32} />
            </div>
            <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Welcome to Echo Music
            </h1>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: 'var(--text-secondary)' }}>
              An ad-free, privacy-first music player crafted for iPhone Safari and desktop. Let’s build
              your initial taste profile so our five on-device recommendation engines can tune your Home feed.
            </p>
            <div className="grouped-card" style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
              <ShieldCheck size={22} color="var(--accent)" />
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                <strong style={{ color: 'var(--text-primary)' }}>100% On-Device Personalization.</strong> Zero ads,
                zero trackers. Your taste profile and listening history stay in your browser’s IndexedDB.
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>Favorite Languages</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
              Choose the music languages you love listening to.
            </p>
            <div className="chip-grid">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  className={`chip ${languages.includes(lang) ? 'selected' : ''}`}
                  onClick={() => toggleItem(languages, setLanguages, lang)}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>Favorite Genres</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
              Pick a few styles to guide your Taste Profile & Content-Based recommendations.
            </p>
            <div className="chip-grid">
              {GENRES.map((genre) => (
                <button
                  key={genre}
                  className={`chip ${genres.includes(genre) ? 'selected' : ''}`}
                  onClick={() => toggleItem(genres, setGenres, genre)}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>Favorite Artists</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
              Select artists you enjoy or add your own.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Add any artist name..."
                value={customArtist}
                onChange={(e) => setCustomArtist(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomArtist()}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: 12,
                  border: '1px solid var(--separator)',
                  background: 'rgba(128,128,140,0.16)',
                  fontSize: 16,
                }}
              />
              <button
                className="btn-primary"
                style={{ flex: 'none', padding: '10px 14px' }}
                onClick={addCustomArtist}
                aria-label="Add artist"
              >
                <Plus size={18} />
              </button>
            </div>
            <div className="chip-grid">
              {suggestedArtists.map((artist) => (
                <button
                  key={artist}
                  className={`chip ${artists.includes(artist) ? 'selected' : ''}`}
                  onClick={() => toggleItem(artists, setArtists, artist)}
                >
                  {artist}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 26, fontWeight: 800 }}>Moods & Listening Style</h2>
            <div className="chip-grid">
              {MOODS.map((mood) => (
                <button
                  key={mood}
                  className={`chip ${moods.includes(mood) ? 'selected' : ''}`}
                  onClick={() => toggleItem(moods, setMoods, mood)}
                >
                  {mood}
                </button>
              ))}
            </div>

            <div className="grouped-card">
              <div className="grouped-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Discovery Balance</div>
                <div className="segmented" style={{ margin: 0 }}>
                  {(['familiar', 'balanced', 'adventurous'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      className={`segmented-btn ${discoveryLevel === lvl ? 'active' : ''}`}
                      onClick={() => setDiscoveryLevel(lvl)}
                    >
                      {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grouped-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Prioritize Full-Length Streams</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Boost full Audius & Jamendo tracks ahead of 30s catalog previews
                  </div>
                </div>
                <button
                  className={`toggle-switch ${preferFullStreams ? 'on' : ''}`}
                  role="switch"
                  aria-checked={preferFullStreams}
                  onClick={() => setPreferFullStreams((v) => !v)}
                >
                  <span className="toggle-knob" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, paddingTop: 10 }}>
          {step > (isEditing ? 1 : 0) && (
            <button className="btn-secondary" onClick={() => setStep((s) => s - 1)}>
              <ChevronLeft size={18} /> Back
            </button>
          )}
          {step < totalSteps - 1 ? (
            <button className="btn-primary" onClick={() => setStep((s) => s + 1)}>
              {step === 0 ? 'Get Started' : 'Continue'} <ChevronRight size={18} />
            </button>
          ) : (
            <button className="btn-primary" onClick={finish}>
              <Check size={18} /> {isEditing ? 'Save Preferences' : 'Start Listening'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
