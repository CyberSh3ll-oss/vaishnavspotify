// vaishnavspotify — Pocket Mode (True iOS Screen-Off Native <audio> Player)
// Plays Live Malayalam/Hindi/Tamil/Telugu/English Radio (Radio Browser API),
// Full-Length Audius Tracks, and Local MP3/M4A files via native <audio> + Media Session API
// so audio keeps playing when you turn off your iPhone screen!

(function () {
  const RADIO_HOSTS = [
    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info',
  ];
  const AUDIUS_HOST = 'https://api.audius.co';

  let audioEl = null;
  let activeTab = 'radio'; // 'radio' | 'audius' | 'local'
  let activeLang = 'malayalam';
  let pocketQueue = []; // [{ id, title, subtitle, streamUrl, artwork, isLive }]
  let pocketIndex = -1;
  let localTracks = [];

  function ensureAudio() {
    if (!audioEl) {
      audioEl = document.getElementById('pocket-native-audio');
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.id = 'pocket-native-audio';
        audioEl.preload = 'none';
        audioEl.setAttribute('playsinline', 'true');
        document.body.appendChild(audioEl);
      }

      audioEl.addEventListener('play', () => updatePocketBar(true));
      audioEl.addEventListener('pause', () => updatePocketBar(false));
      audioEl.addEventListener('ended', () => {
        if (pocketQueue.length > 1 && !pocketQueue[pocketIndex]?.isLive) {
          playPocketAt((pocketIndex + 1) % pocketQueue.length);
        } else {
          updatePocketBar(false);
        }
      });
      audioEl.addEventListener('error', () => {
        showToast('Stream unavailable — try another station or track');
        updatePocketBar(false);
      });
    }
    return audioEl;
  }

  function pauseYouTubeIfPlaying() {
    const playBtn = document.getElementById('play');
    if (playBtn && playBtn.classList.contains('is-playing')) {
      playBtn.click();
    }
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-visible');
    clearTimeout(t._pTimer);
    t._pTimer = setTimeout(() => t.classList.remove('is-visible'), 2600);
  }

  function updateMediaSession(item, playing) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: item.title,
        artist: item.subtitle || 'vaishnavspotify Pocket Mode',
        album: 'vaishnavspotify',
        artwork: [
          {
            src: item.artwork || './icons/icon-512.png?v=2',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => ensureAudio().play());
      navigator.mediaSession.setActionHandler('pause', () => ensureAudio().pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (pocketQueue.length > 1) playPocketAt((pocketIndex + 1) % pocketQueue.length);
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (pocketQueue.length > 1) {
          playPocketAt((pocketIndex - 1 + pocketQueue.length) % pocketQueue.length);
        }
      });
    } catch {}
  }

  function updatePocketBar(isPlaying) {
    const bar = document.getElementById('sp-pocket-now-bar');
    const titleEl = document.getElementById('sp-pocket-now-title');
    const subEl = document.getElementById('sp-pocket-now-sub');
    const toggleBtn = document.getElementById('sp-pocket-toggle-btn');
    if (!bar) return;

    const current = pocketQueue[pocketIndex];
    if (!current) {
      bar.hidden = true;
      return;
    }

    bar.hidden = false;
    if (titleEl) titleEl.textContent = current.title;
    if (subEl) subEl.textContent = current.subtitle || 'Screen-Off Ready';
    if (toggleBtn) toggleBtn.textContent = isPlaying ? '❚❚' : '▶';
    updateMediaSession(current, isPlaying);
  }

  function playPocketAt(idx) {
    const item = pocketQueue[idx];
    if (!item) return;
    pocketIndex = idx;
    pauseYouTubeIfPlaying();
    const audio = ensureAudio();
    audio.src = item.streamUrl;
    audio.load();
    audio
      .play()
      .then(() => {
        updatePocketBar(true);
        showToast(`Pocket Mode: ${item.title} (Screen-Off Ready)`);
      })
      .catch(() => {
        showToast('Tap ▶ on the Pocket Mode bar to start audio');
        updatePocketBar(false);
      });
  }

  async function fetchRadioStations(langOrQuery, isSearch = false) {
    const params = new URLSearchParams({
      hidebroken: 'true',
      order: 'clickcount',
      reverse: 'true',
      limit: '24',
    });
    if (isSearch) {
      params.set('name', langOrQuery);
    } else if (langOrQuery === 'lofi') {
      params.set('tag', 'lofi');
    } else {
      params.set('language', langOrQuery);
    }

    for (const host of RADIO_HOSTS) {
      try {
        const resp = await fetch(`${host}/json/stations/search?${params.toString()}`);
        if (!resp.ok) continue;
        const data = await resp.json();
        // Keep HTTPS streams so iOS Safari never blocks mixed-content audio
        return (data || [])
          .filter((s) => s.url_resolved && s.url_resolved.startsWith('https://'))
          .map((s) => ({
            id: `radio:${s.stationuuid}`,
            title: (s.name || 'Live Radio').trim(),
            subtitle: `${s.language || langOrQuery} · ${s.bitrate ? s.bitrate + ' kbps' : 'Live FM'}`,
            streamUrl: s.url_resolved,
            artwork: s.favicon && s.favicon.startsWith('https://') ? s.favicon : './icons/icon-192.png?v=2',
            isLive: true,
          }));
      } catch {
        // try next mirror
      }
    }
    return [];
  }

  async function fetchAudiusTracks(query) {
    try {
      const endpoint = query
        ? `${AUDIUS_HOST}/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=vaishnavspotify&limit=20`
        : `${AUDIUS_HOST}/v1/tracks/trending?app_name=vaishnavspotify&limit=20`;
      const resp = await fetch(endpoint);
      if (!resp.ok) return [];
      const json = await resp.json();
      return (json.data || []).map((t) => ({
        id: `audius:${t.id}`,
        title: t.title,
        subtitle: `${t.user?.name || 'Artist'} · Full Track`,
        streamUrl: `${AUDIUS_HOST}/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=vaishnavspotify`,
        artwork: t.artwork?.['480x480'] || t.artwork?.['150x150'] || './icons/icon-192.png?v=2',
        isLive: false,
      }));
    } catch {
      return [];
    }
  }

  function renderPocketList(items, emptyText) {
    const body = document.getElementById('sp-pocket-list');
    if (!body) return;
    body.innerHTML = '';

    if (!items || items.length === 0) {
      body.innerHTML = `<div style="padding:20px;text-align:center;color:var(--sp-text-sub);font-size:13px;">${emptyText}</div>`;
      return;
    }

    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'playlist-item';
      btn.innerHTML = `
        <img class="playlist-item-thumb" src="${item.artwork || './icons/icon-192.png?v=2'}" alt="" loading="lazy" onerror="this.src='./icons/icon-192.png?v=2'" />
        <div class="playlist-item-info">
          <div class="playlist-item-title">${item.title}</div>
          <div class="playlist-item-artist">${item.subtitle}</div>
        </div>
        <span class="sp-pl-play-btn" style="width:34px;height:34px;font-size:13px;">▶</span>
      `;
      btn.addEventListener('click', () => {
        pocketQueue = items;
        playPocketAt(idx);
      });
      body.appendChild(btn);
    });
  }

  async function loadActiveTab(query = '') {
    const body = document.getElementById('sp-pocket-list');
    const langBar = document.getElementById('sp-pocket-langs');
    const fileBar = document.getElementById('sp-pocket-local-bar');
    const searchWrap = document.getElementById('sp-pocket-search-wrap');

    if (langBar) langBar.hidden = activeTab !== 'radio';
    if (fileBar) fileBar.hidden = activeTab !== 'local';
    if (searchWrap) searchWrap.hidden = activeTab === 'local';

    if (activeTab === 'local') {
      renderPocketList(
        localTracks,
        'Tap "Choose MP3 / M4A Files" above to play songs from your iPhone Files app with the screen off.'
      );
      return;
    }

    if (body) {
      body.innerHTML = `<div style="padding:24px;text-align:center;color:var(--sp-text-sub);font-size:13px;">Loading screen-off streams…</div>`;
    }

    if (activeTab === 'radio') {
      const stations = await fetchRadioStations(query || activeLang, Boolean(query));
      renderPocketList(stations, 'No HTTPS radio stations found. Try another language or keyword.');
    } else if (activeTab === 'audius') {
      const tracks = await fetchAudiusTracks(query);
      renderPocketList(tracks, 'No Audius tracks found. Try another search.');
    }
  }

  function wirePocketUI() {
    const wrap = document.getElementById('sp-pocket-drawer-wrap');
    const openBtn = document.getElementById('sp-pocket-open-btn');
    const closeBtn = document.getElementById('sp-pocket-close-btn');
    const backdrop = document.getElementById('sp-pocket-backdrop');
    const searchInput = document.getElementById('sp-pocket-search');
    const fileInput = document.getElementById('sp-pocket-file-input');

    const openDrawer = () => {
      if (!wrap) return;
      wrap.hidden = false;
      void loadActiveTab(searchInput?.value.trim() || '');
    };
    const closeDrawer = () => {
      if (wrap) wrap.hidden = true;
    };

    openBtn?.addEventListener('click', openDrawer);
    closeBtn?.addEventListener('click', closeDrawer);
    backdrop?.addEventListener('click', closeDrawer);

    // Tab buttons
    document.querySelectorAll('[data-pocket-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-pocket-tab') || 'radio';
        document.querySelectorAll('[data-pocket-tab]').forEach((b) => b.classList.toggle('selected', b === btn));
        if (searchInput) searchInput.value = '';
        void loadActiveTab('');
      });
    });

    // Language pills for Live Radio
    document.querySelectorAll('[data-pocket-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeLang = btn.getAttribute('data-pocket-lang') || 'malayalam';
        document.querySelectorAll('[data-pocket-lang]').forEach((b) => b.classList.toggle('selected', b === btn));
        if (searchInput) searchInput.value = '';
        void loadActiveTab('');
      });
    });

    // Search form
    document.getElementById('sp-pocket-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      void loadActiveTab(searchInput?.value.trim() || '');
    });

    // Local MP3 / M4A file picker
    fileInput?.addEventListener('change', () => {
      const files = Array.from(fileInput.files || []);
      if (files.length === 0) return;
      const added = files.map((file, i) => ({
        id: `local:${Date.now()}-${i}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        subtitle: 'On-Device Audio · Screen-Off Ready',
        streamUrl: URL.createObjectURL(file),
        artwork: './icons/icon-192.png?v=2',
        isLive: false,
      }));
      localTracks = [...added, ...localTracks];
      renderPocketList(localTracks, '');
      pocketQueue = localTracks;
      playPocketAt(0);
    });

    // Mini Pocket Mode transport controls
    document.getElementById('sp-pocket-toggle-btn')?.addEventListener('click', () => {
      const audio = ensureAudio();
      if (audio.paused) {
        void audio.play();
      } else {
        audio.pause();
      }
    });

    document.getElementById('sp-pocket-next-btn')?.addEventListener('click', () => {
      if (pocketQueue.length > 1) {
        playPocketAt((pocketIndex + 1) % pocketQueue.length);
      }
    });

    document.getElementById('sp-pocket-stop-btn')?.addEventListener('click', () => {
      const audio = ensureAudio();
      audio.pause();
      audio.src = '';
      pocketIndex = -1;
      updatePocketBar(false);
    });

    // If user starts YouTube playback, pause Pocket Mode audio cleanly
    document.getElementById('play')?.addEventListener('click', () => {
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
    });
  }

  window.addEventListener('DOMContentLoaded', wirePocketUI);
})();
