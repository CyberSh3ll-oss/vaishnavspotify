// vaishnavspotify — Personalized Musician & Mood Playlist Builder
// Works seamlessly alongside src/app.js by reading the live track catalog,
// matching user-selected musicians & music types, and playing curated playlists.

(function () {
  const STORAGE_TASTE = 'vaishnavspotify_taste_v1';
  const STORAGE_CUSTOM_PL = 'vaishnavspotify_custom_playlists_v1';

  const MUSICIANS = [
    'K. J. Yesudas',
    'K. S. Chithra',
    'Vidyasagar',
    'M. Jayachandran',
    'Gopi Sundar',
    'Shreya Ghoshal',
    'Vineeth Sreenivasan',
    'Vijay Yesudas',
    'Sujatha',
    'M. G. Sreekumar',
    'Sushin Shyam',
    'Hesham Abdul Wahab',
    'Bijibal',
    'A. R. Rahman',
    'Arijit Singh',
    'Anirudh',
    'Sid Sriram',
  ];

  const MUSIC_TYPES = [
    { id: 'romantic', label: 'Romantic Melodies', keywords: ['love', 'pranayam', 'mazha', 'nilave', 'swapna', 'hridayam', 'premam', 'anwar', 'romantic', 'melody', 'malare', 'darshana', 'jeevamshamayi'] },
    { id: 'classics', label: 'Evergreen Classics', keywords: ['yesudas', 'chithra', 'johnson', 'vidyasagar', 'sujatha', 'sreekumar', 'classic', 'old', '90s', '2000s', 'lion', 'classmates', 'summer'] },
    { id: 'monsoon', label: 'Monsoon & Chill', keywords: ['mazha', 'rain', 'chill', 'calm', 'breeze', 'athiran', 'kumbalangi', 'beautiful', 'salt', 'trivandrum', 'pavizha', 'uyiril'] },
    { id: 'energetic', label: 'Energetic & Fast', keywords: ['beat', 'fast', 'dance', 'party', 'aavesham', 'illuminati', 'bheeshma', 'parudeesa', 'rdx', 'kolaveri', 'adipoli', 'mass'] },
    { id: 'soulful', label: 'Soulful & Late Night', keywords: ['night', 'sad', 'soul', 'unplugged', 'mojo', 'acoustic', 'slow', 'tum hi ho', 'kalank', 'yellow', 'diamond'] },
    { id: 'indie', label: 'Modern & Indie', keywords: ['indie', 'sushin', 'hesham', 'rex', 'job kurian', 'thaikkudam', 'avial', 'dabzee', 'modern'] },
  ];

  let taste = loadTaste();
  let customPlaylists = loadCustomPlaylists();
  let catalog = [];
  let activePlaylist = null; // { name, songs: [...] }
  let activeIndex = -1;

  function loadTaste() {
    try {
      const raw = localStorage.getItem(STORAGE_TASTE);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      completed: false,
      musicians: ['Vidyasagar', 'K. S. Chithra', 'Shreya Ghoshal'],
      types: ['romantic', 'monsoon'],
    };
  }

  function saveTaste() {
    try {
      localStorage.setItem(STORAGE_TASTE, JSON.stringify(taste));
    } catch {}
  }

  function loadCustomPlaylists() {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_PL);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  }

  function saveCustomPlaylists() {
    try {
      localStorage.setItem(STORAGE_CUSTOM_PL, JSON.stringify(customPlaylists));
    } catch {}
  }

  // Read the live catalog rendered by app.js inside #playlist-items-scroll
  function scrapeCatalog() {
    const container = document.getElementById('playlist-items-scroll');
    if (!container) return [];
    const items = container.querySelectorAll('.playlist-item, [role="listitem"]');
    const found = [];
    items.forEach((el, domIndex) => {
      const titleEl = el.querySelector('.playlist-item-title, .song-title, strong');
      const artistEl = el.querySelector('.playlist-item-artist, .song-artist, small');
      const imgEl = el.querySelector('img');
      const title = (titleEl?.textContent || el.textContent || '').trim();
      const artist = (artistEl?.textContent || '').trim();
      if (!title) return;
      found.push({
        domIndex,
        title,
        artist,
        thumb: imgEl?.getAttribute('src') || '',
        searchBlob: `${title} ${artist}`.toLowerCase(),
      });
    });
    if (found.length > 0) {
      catalog = found;
    }
    return catalog;
  }

  function playCatalogSong(song) {
    const container = document.getElementById('playlist-items-scroll');
    if (!container) return;
    const items = container.querySelectorAll('.playlist-item, [role="listitem"]');
    // Match by title first in case list order shifted, fallback to domIndex
    let target = null;
    for (const el of items) {
      const t = (el.querySelector('.playlist-item-title, .song-title, strong')?.textContent || '').trim();
      if (t && t.toLowerCase() === song.title.toLowerCase()) {
        target = el;
        break;
      }
    }
    if (!target && items[song.domIndex]) {
      target = items[song.domIndex];
    }
    if (target) {
      target.click();
    }
  }

  function scoreSong(song) {
    let score = 0;
    const blob = song.searchBlob;

    for (const m of taste.musicians) {
      const parts = m.toLowerCase().split(/\s+/).filter((p) => p.length > 2);
      if (blob.includes(m.toLowerCase())) {
        score += 5;
      } else if (parts.some((p) => blob.includes(p))) {
        score += 2.5;
      }
    }

    for (const typeId of taste.types) {
      const def = MUSIC_TYPES.find((t) => t.id === typeId);
      if (!def) continue;
      for (const kw of def.keywords) {
        if (blob.includes(kw)) {
          score += 2;
          break;
        }
      }
    }

    // Small deterministic tie-breaker so lists feel varied
    let hash = 0;
    for (let i = 0; i < song.title.length; i++) hash = (hash * 31 + song.title.charCodeAt(i)) % 97;
    return score + (hash / 97) * 0.5;
  }

  function buildGeneratedPlaylists() {
    const all = scrapeCatalog();
    if (all.length === 0) return [];

    const scored = all.map((song) => ({ song, score: scoreSong(song) }));
    scored.sort((a, b) => b.score - a.score);

    const playlists = [];

    // 1. Your Daily Mix (Top matches across musicians + types)
    const dailyMix = scored.slice(0, 20).map((s) => s.song);
    playlists.push({
      id: 'gen-daily',
      name: 'Made for You · Daily Mix',
      subtitle: `${taste.musicians.slice(0, 2).join(', ') || 'Your top picks'} & more`,
      songs: dailyMix,
    });

    // 2. Favorite Musicians Mix
    const artistMatches = all.filter((song) =>
      taste.musicians.some((m) => {
        const parts = m.toLowerCase().split(/\s+/).filter((p) => p.length > 2);
        return song.searchBlob.includes(m.toLowerCase()) || parts.some((p) => song.searchBlob.includes(p));
      })
    );
    if (artistMatches.length > 0) {
      playlists.push({
        id: 'gen-artists',
        name: 'Your Favorite Musicians',
        subtitle: `${artistMatches.length} tracks by ${taste.musicians.slice(0, 3).join(', ')}`,
        songs: artistMatches.slice(0, 25),
      });
    }

    // 3. Mood / Music Type Mixes
    for (const typeId of taste.types.slice(0, 2)) {
      const def = MUSIC_TYPES.find((t) => t.id === typeId);
      if (!def) continue;
      const matched = all.filter((song) => def.keywords.some((kw) => song.searchBlob.includes(kw)));
      const finalSongs = matched.length >= 4 ? matched.slice(0, 22) : scored.slice(5, 22).map((s) => s.song);
      playlists.push({
        id: `gen-type-${typeId}`,
        name: `${def.label} Mix`,
        subtitle: `${finalSongs.length} curated tracks`,
        songs: finalSongs,
      });
    }

    return playlists;
  }

  function startPlaylist(pl, startIdx = 0) {
    if (!pl || !pl.songs || pl.songs.length === 0) return;
    activePlaylist = pl;
    activeIndex = Math.max(0, Math.min(startIdx, pl.songs.length - 1));
    playCatalogSong(pl.songs[activeIndex]);
    renderActiveBanner();
    showToast(`Playing "${pl.name}" (${pl.songs.length} songs)`);
  }

  function playNextInActivePlaylist() {
    if (!activePlaylist || activePlaylist.songs.length === 0) return false;
    activeIndex = (activeIndex + 1) % activePlaylist.songs.length;
    playCatalogSong(activePlaylist.songs[activeIndex]);
    renderActiveBanner();
    return true;
  }

  function playPrevInActivePlaylist() {
    if (!activePlaylist || activePlaylist.songs.length === 0) return false;
    activeIndex = (activeIndex - 1 + activePlaylist.songs.length) % activePlaylist.songs.length;
    playCatalogSong(activePlaylist.songs[activeIndex]);
    renderActiveBanner();
    return true;
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-visible');
    clearTimeout(t._vTimer);
    t._vTimer = setTimeout(() => t.classList.remove('is-visible'), 2400);
  }

  function renderActiveBanner() {
    const banner = document.getElementById('sp-active-pl-banner');
    if (!banner) return;
    if (!activePlaylist) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    const nameEl = document.getElementById('sp-active-pl-name');
    const posEl = document.getElementById('sp-active-pl-pos');
    if (nameEl) nameEl.textContent = activePlaylist.name;
    if (posEl) posEl.textContent = `Track ${activeIndex + 1} of ${activePlaylist.songs.length}`;
  }

  function renderTasteChips(containerId, list, selectedList, onToggle, isObj = false) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.innerHTML = '';
    list.forEach((item) => {
      const id = isObj ? item.id : item;
      const label = isObj ? item.label : item;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sp-chip ${selectedList.includes(id) ? 'selected' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        onToggle(id);
        btn.classList.toggle('selected', selectedList.includes(id));
      });
      wrap.appendChild(btn);
    });
  }

  function openTasteModal() {
    const modal = document.getElementById('sp-taste-modal');
    if (!modal) return;
    modal.hidden = false;

    const allMusicians = [...new Set([...MUSICIANS, ...taste.musicians])];

    renderTasteChips('sp-musician-chips', allMusicians, taste.musicians, (val) => {
      const idx = taste.musicians.indexOf(val);
      if (idx >= 0) taste.musicians.splice(idx, 1);
      else taste.musicians.push(val);
    });

    renderTasteChips(
      'sp-type-chips',
      MUSIC_TYPES,
      taste.types,
      (val) => {
        const idx = taste.types.indexOf(val);
        if (idx >= 0) taste.types.splice(idx, 1);
        else taste.types.push(val);
      },
      true
    );
  }

  function closeTasteModal() {
    const modal = document.getElementById('sp-taste-modal');
    if (modal) modal.hidden = true;
  }

  function renderPlaylistsDrawer() {
    const listWrap = document.getElementById('sp-playlists-body');
    if (!listWrap) return;

    const generated = buildGeneratedPlaylists();
    listWrap.innerHTML = '';

    if (generated.length === 0) {
      listWrap.innerHTML = `<p style="color:var(--sp-text-sub);font-size:13px;padding:12px;">Loading your song catalog… Tap Refresh in a moment.</p>`;
      return;
    }

    const renderGroup = (heading, playlists, isCustom = false) => {
      const h = document.createElement('div');
      h.className = 'sp-pl-section-title';
      h.textContent = heading;
      listWrap.appendChild(h);

      playlists.forEach((pl) => {
        const card = document.createElement('div');
        card.className = 'sp-pl-card';

        const header = document.createElement('div');
        header.className = 'sp-pl-card-head';

        const thumb = pl.songs[0]?.thumb || 'https://img.youtube.com/vi/IL4H0erw0Bk/hqdefault.jpg';
        header.innerHTML = `
          <img class="sp-pl-thumb" src="${thumb}" alt="" loading="lazy" />
          <div class="sp-pl-info">
            <div class="sp-pl-name">${pl.name}</div>
            <div class="sp-pl-sub">${pl.subtitle || `${pl.songs.length} songs`}</div>
          </div>
          <button type="button" class="sp-pl-play-btn" aria-label="Play ${pl.name}">▶</button>
        `;

        header.querySelector('.sp-pl-play-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          startPlaylist(pl, 0);
          closePlaylistsDrawer();
        });

        const tracksWrap = document.createElement('div');
        tracksWrap.className = 'sp-pl-tracks';
        tracksWrap.hidden = true;

        pl.songs.slice(0, 12).forEach((s, idx) => {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = 'sp-pl-track-row';
          row.innerHTML = `
            <span class="sp-pl-track-num">${idx + 1}</span>
            <span class="sp-pl-track-meta">
              <strong>${s.title}</strong>
              <small>${s.artist || 'vaishnavspotify'}</small>
            </span>
          `;
          row.addEventListener('click', () => {
            startPlaylist(pl, idx);
            closePlaylistsDrawer();
          });
          tracksWrap.appendChild(row);
        });

        if (isCustom) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'sp-pl-delete-btn';
          delBtn.textContent = 'Delete Playlist';
          delBtn.addEventListener('click', () => {
            customPlaylists = customPlaylists.filter((c) => c.id !== pl.id);
            saveCustomPlaylists();
            renderPlaylistsDrawer();
          });
          tracksWrap.appendChild(delBtn);
        }

        header.addEventListener('click', () => {
          tracksWrap.hidden = !tracksWrap.hidden;
        });

        card.appendChild(header);
        card.appendChild(tracksWrap);
        listWrap.appendChild(card);
      });
    };

    renderGroup('Made for You (Based on Your Taste)', generated, false);

    if (customPlaylists.length > 0) {
      renderGroup('Your Saved Playlists', customPlaylists, true);
    }
  }

  function openPlaylistsDrawer() {
    const wrap = document.getElementById('sp-playlists-drawer-wrap');
    if (!wrap) return;
    wrap.hidden = false;
    renderPlaylistsDrawer();
  }

  function closePlaylistsDrawer() {
    const wrap = document.getElementById('sp-playlists-drawer-wrap');
    if (wrap) wrap.hidden = true;
  }

  function wireUI() {
    // Open Playlists drawer
    document.getElementById('sp-playlists-open-btn')?.addEventListener('click', () => {
      if (!taste.completed) {
        openTasteModal();
      } else {
        openPlaylistsDrawer();
      }
    });

    document.getElementById('sp-playlists-close-btn')?.addEventListener('click', closePlaylistsDrawer);
    document.getElementById('sp-playlists-backdrop')?.addEventListener('click', closePlaylistsDrawer);

    // Edit taste button inside drawer
    document.getElementById('sp-edit-taste-btn')?.addEventListener('click', () => {
      closePlaylistsDrawer();
      openTasteModal();
    });

    // Taste modal custom musician add
    const addCustom = () => {
      const input = document.getElementById('sp-custom-musician-input');
      const val = (input?.value || '').trim();
      if (!val) return;
      if (!taste.musicians.includes(val)) taste.musicians.push(val);
      input.value = '';
      openTasteModal();
    };
    document.getElementById('sp-add-musician-btn')?.addEventListener('click', addCustom);
    document.getElementById('sp-custom-musician-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustom();
      }
    });

    // Build My Playlist button in Taste Modal
    document.getElementById('sp-save-taste-btn')?.addEventListener('click', () => {
      if (taste.musicians.length === 0) taste.musicians = ['Vidyasagar', 'K. S. Chithra'];
      if (taste.types.length === 0) taste.types = ['romantic'];
      taste.completed = true;
      saveTaste();
      closeTasteModal();
      const generated = buildGeneratedPlaylists();
      if (generated.length > 0) {
        startPlaylist(generated[0], 0);
      }
      openPlaylistsDrawer();
    });

    document.getElementById('sp-taste-close-btn')?.addEventListener('click', closeTasteModal);
    document.getElementById('sp-taste-backdrop')?.addEventListener('click', closeTasteModal);

    // Save current Daily Mix as a permanent custom playlist
    document.getElementById('sp-save-custom-pl-btn')?.addEventListener('click', () => {
      const generated = buildGeneratedPlaylists();
      if (generated.length === 0) return;
      const name = window.prompt('Name your playlist:', `${taste.musicians[0] || 'My'} Mix`);
      if (!name || !name.trim()) return;
      customPlaylists.unshift({
        id: `custom-${Date.now()}`,
        name: name.trim(),
        subtitle: `${generated[0].songs.length} songs · Custom`,
        songs: generated[0].songs,
      });
      saveCustomPlaylists();
      renderPlaylistsDrawer();
      showToast(`Saved playlist "${name.trim()}"`);
    });

    // Active playlist next/prev/exit controls
    document.getElementById('sp-active-pl-next')?.addEventListener('click', playNextInActivePlaylist);
    document.getElementById('sp-active-pl-prev')?.addEventListener('click', playPrevInActivePlaylist);
    document.getElementById('sp-active-pl-clear')?.addEventListener('click', () => {
      activePlaylist = null;
      activeIndex = -1;
      renderActiveBanner();
    });

    // Prompt new users to pick their favorite musicians & music type right after they click Start Listening
    const startBtn = document.getElementById('start-journey');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        setTimeout(() => {
          scrapeCatalog();
          if (!taste.completed) {
            openTasteModal();
          } else {
            const generated = buildGeneratedPlaylists();
            if (generated.length > 0 && !activePlaylist) {
              activePlaylist = generated[0];
              activeIndex = 0;
              renderActiveBanner();
            }
          }
        }, 900);
      });
    }
  }

  window.addEventListener('DOMContentLoaded', wireUI);
})();
