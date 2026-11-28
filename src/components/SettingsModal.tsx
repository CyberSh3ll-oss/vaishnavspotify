import React, { useState } from 'react';
import { RotateCcw, Shield, Sliders, Sparkles, Trash2, X } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext';
import { usePreferences } from '../context/PreferencesContext';
import type { RecommendationWeights } from '../types/music';

interface SettingsModalProps {
  onClose: () => void;
  onEditTaste: () => void;
}

const WEIGHT_LABELS: Array<{ key: keyof RecommendationWeights; label: string; desc: string }> = [
  { key: 'tasteProfile', label: '1. Initial Taste Profile', desc: 'Languages, genres, artists & moods' },
  { key: 'contentBased', label: '2. Content-Based Similarity', desc: 'Metadata similarity to favourites' },
  { key: 'listeningBehavior', label: '3. Listening Behavior', desc: 'Completions, replays, likes & skip penalties' },
  { key: 'sessionContext', label: '4. Session Context', desc: 'Current listening session & queue vibe' },
  { key: 'discovery', label: '5. Discovery & Exploration', desc: 'Fresh songs & unfamiliar artists' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onEditTaste }) => {
  const {
    tasteProfile,
    weights,
    privacy,
    sources,
    updateWeights,
    resetWeights,
    updatePrivacy,
    updateSources,
    resetRecommendationProfile,
    deleteAllLocalData,
  } = usePreferences();
  const { clearHistory, clearLibraryMemory } = useLibrary();

  const [jamendoInput, setJamendoInput] = useState(sources.jamendoClientId);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const totalWeight =
    weights.tasteProfile +
    weights.contentBased +
    weights.listeningBehavior +
    weights.sessionContext +
    weights.discovery || 1;

  const handleWeightChange = (key: keyof RecommendationWeights, pct: number) => {
    updateWeights({ ...weights, [key]: pct / 100 });
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Echo Music Settings">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Echo Settings</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={20} />
          </button>
        </div>

        {statusMsg && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {statusMsg}
          </div>
        )}

        {/* Taste Profile */}
        <div className="grouped-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={14} /> Taste Profile
        </div>
        <div className="grouped-card" style={{ marginBottom: 18 }}>
          <div className="grouped-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Languages & Preferences</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {tasteProfile.languages.join(', ') || 'Not set'} · {tasteProfile.moods.join(', ')}
              </div>
            </div>
            <button
              className="btn-primary"
              style={{ flex: 'none', padding: '7px 14px', fontSize: 13 }}
              onClick={() => {
                onClose();
                onEditTaste();
              }}
            >
              Edit
            </button>
          </div>
        </div>

        {/* 5-Algorithm Weights */}
        <div
          className="grouped-section-title"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sliders size={14} /> Recommendation Weights (5 Algorithms)
          </span>
          <button
            style={{ fontSize: 12, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={() => {
              resetWeights();
              setStatusMsg('Weights reset to default 25 / 25 / 25 / 15 / 10.');
            }}
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
        <div className="grouped-card" style={{ marginBottom: 18, padding: '8px 14px' }}>
          {WEIGHT_LABELS.map(({ key, label, desc }) => {
            const normalizedPct = Math.round((weights[key] / totalWeight) * 100);
            return (
              <div key={key} style={{ padding: '8px 0', borderBottom: '1px solid var(--separator)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                  <span>{label}</span>
                  <span className="tabular-nums" style={{ color: 'var(--accent)' }}>
                    {normalizedPct}%
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 6 }}>{desc}</div>
                <input
                  type="range"
                  className="range-slider"
                  min={0}
                  max={60}
                  step={5}
                  value={Math.round(weights[key] * 100)}
                  onChange={(e) => handleWeightChange(key, Number(e.target.value))}
                />
              </div>
            );
          })}
          <div style={{ fontSize: 11, color: 'var(--text-secondary)', paddingTop: 8 }}>
            Calculated off-thread in a Web Worker using deterministic metadata & interaction scoring (no cloud tracking).
          </div>
        </div>

        {/* Legal Music Sources */}
        <div className="grouped-section-title">Legal Music Sources (Ad-Free)</div>
        <div className="grouped-card" style={{ marginBottom: 18 }}>
          <div className="grouped-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Audius Open Catalog</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Free, full-length legal streams (no API key needed)
              </div>
            </div>
            <button
              className={`toggle-switch ${sources.audiusEnabled ? 'on' : ''}`}
              role="switch"
              aria-checked={sources.audiusEnabled}
              onClick={() => updateSources({ audiusEnabled: !sources.audiusEnabled })}
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="grouped-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>iTunes Multilingual Catalog</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Malayalam, Hindi, Tamil, Telugu, English 30s previews
              </div>
            </div>
            <button
              className={`toggle-switch ${sources.itunesEnabled ? 'on' : ''}`}
              role="switch"
              aria-checked={sources.itunesEnabled}
              onClick={() => updateSources({ itunesEnabled: !sources.itunesEnabled })}
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="grouped-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Jamendo Creative Commons (Optional)</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Add a free Client ID from devportal.jamendo.com for full-length CC tracks
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Jamendo client_id"
                value={jamendoInput}
                onChange={(e) => setJamendoInput(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--separator)',
                  background: 'rgba(128,128,140,0.14)',
                  fontSize: 14,
                }}
              />
              <button
                className="btn-primary"
                style={{ flex: 'none', padding: '8px 14px', fontSize: 13 }}
                onClick={() => {
                  updateSources({ jamendoClientId: jamendoInput.trim() });
                  setStatusMsg('Saved Jamendo Client ID.');
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>

        {/* Privacy & Data Controls */}
        <div className="grouped-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Shield size={14} /> Privacy & Data Controls
        </div>
        <div className="grouped-card" style={{ marginBottom: 12 }}>
          <div className="grouped-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Personalized Recommendations</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Use on-device listening behavior to rank your Home feed
              </div>
            </div>
            <button
              className={`toggle-switch ${privacy.personalizationEnabled ? 'on' : ''}`}
              role="switch"
              aria-checked={privacy.personalizationEnabled}
              onClick={() =>
                updatePrivacy({ personalizationEnabled: !privacy.personalizationEnabled })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <div className="grouped-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Save Listening History</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Stored strictly locally in IndexedDB
              </div>
            </div>
            <button
              className={`toggle-switch ${privacy.trackListeningHistory ? 'on' : ''}`}
              role="switch"
              aria-checked={privacy.trackListeningHistory}
              onClick={() =>
                updatePrivacy({ trackListeningHistory: !privacy.trackListeningHistory })
              }
            >
              <span className="toggle-knob" />
            </button>
          </div>
          <button
            className="grouped-row"
            onClick={() => {
              clearHistory();
              setStatusMsg('Listening history cleared.');
            }}
          >
            <span className="btn-danger">Clear Listening History</span>
            <Trash2 size={16} color="#ff453a" />
          </button>
          <button
            className="grouped-row"
            onClick={async () => {
              await resetRecommendationProfile();
              setStatusMsg('Recommendation profile & weights reset.');
            }}
          >
            <span className="btn-danger">Reset Recommendation Profile</span>
            <RotateCcw size={16} color="#ff453a" />
          </button>
          <button
            className="grouped-row"
            onClick={async () => {
              await deleteAllLocalData();
              clearLibraryMemory();
              setStatusMsg('All local Echo Music data deleted.');
              onClose();
            }}
          >
            <span className="btn-danger">Delete All Local Data</span>
            <Trash2 size={16} color="#ff453a" />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 11, lineHeight: 1.5, color: 'var(--text-secondary)' }}>
          Echo Music has no user accounts, no ads, and no analytics trackers. External requests go only to
          api.audius.co, itunes.apple.com, lrclib.net, and (if configured) api.jamendo.com.
        </p>
      </div>
    </div>
  );
};
