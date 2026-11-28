import React, { useEffect, useMemo, useRef } from 'react';
import { MessageSquareQuote } from 'lucide-react';
import { usePlaybackProgress, usePlayerState } from '../context/PlayerContext';

export const LyricsView: React.FC = () => {
  const { lyrics, lyricsLoading, seek } = usePlayerState();
  const { currentTime } = usePlaybackProgress();
  const activeRef = useRef<HTMLButtonElement | null>(null);

  const activeIndex = useMemo(() => {
    if (!lyrics || !lyrics.synced) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.lines.length; i++) {
      const t = lyrics.lines[i].time;
      if (t !== null && t <= currentTime + 0.25) {
        idx = i;
      }
    }
    return idx;
  }, [lyrics, currentTime]);

  useEffect(() => {
    if (activeIndex >= 0 && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  if (lyricsLoading) {
    return (
      <div className="state-view" style={{ color: '#fff' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!lyrics) {
    return (
      <div className="state-view" style={{ color: 'rgba(255,255,255,0.65)' }}>
        <MessageSquareQuote size={34} />
        <p style={{ margin: 0, fontSize: 14 }}>No lyrics found for this track</p>
      </div>
    );
  }

  return (
    <div className="lyrics-scroll">
      {lyrics.lines.map((line, idx) => {
        const isActive = !lyrics.synced || idx === activeIndex;
        return (
          <button
            key={line.id}
            ref={idx === activeIndex ? activeRef : null}
            className={`lyric-line ${isActive ? 'active' : ''}`}
            onClick={() => {
              if (line.time !== null) seek(line.time);
            }}
          >
            {line.text || '♪'}
          </button>
        );
      })}
      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.42)', paddingTop: 18 }}>
        Lyrics from {lyrics.source}
      </div>
    </div>
  );
};
