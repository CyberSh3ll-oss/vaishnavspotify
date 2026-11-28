# Echo Music — Web & iOS Progressive Web App (PWA)

A complete, ad-free, privacy-first React + TypeScript + Vite conversion of the **Echo Music** SwiftUI iOS application, designed to run natively on **iPhone Safari (including iPhone 17)** via **Add to Home Screen** and responsive desktop browsers, with zero Mac or App Store requirement.

---

## Key Features

- **Faithful Echo Music UI**: Preserves the original SwiftUI `#ED5564` accent palette, frosted glass floating capsule Tab Bar (`Home`, `Search`, `Library`), frosted glass capsule Mini-Player, full-screen Player with blurred artwork backdrop, drag-to-dismiss gesture, Artwork / Synced Lyrics / Queue modes, and iOS inset-grouped lists.
- **Strictly Ad-Free & Tracker-Free**: Zero ad SDKs, zero banners, zero analytics, and zero monetization scripts. Verified via `npm run verify:no-ads`.
- **Legal, Reliable Music Playback**: Built on HTML5 Audio + Media Session API (lock-screen artwork & transport controls) using legal public APIs—no unofficial YouTube extraction:
  - **[Audius REST API](https://docs.audius.org/api/)**: Free, open, full-length legal audio streaming (no API key required).
  - **[iTunes Search API](https://performance-partners.apple.com/search-api)**: Free multilingual catalog (Malayalam, Hindi, Tamil, Telugu, English, and more) with 600×600 artwork and 30-second AAC previews.
  - **[Jamendo API v3.0](https://developer.jamendo.com/v3.0/tracks)** *(optional)*: Free Creative Commons full-length MP3 streaming when a free `client_id` is configured.
  - **[LRCLIB API](https://lrclib.net/docs)**: Free time-synced LRC and plain lyrics with tap-to-seek.
- **Personalized Onboarding**: Multi-step wizard capturing favorite languages (Malayalam, Hindi, Tamil, Telugu, English, Kannada, Punjabi, Korean, Spanish, Instrumental), genres, artists, moods, and discovery preferences—editable anytime in Settings.
- **5 Parallel Recommendation Algorithms (Web Worker)**:
  1. **Initial Taste Profile (25%)** — `src/recommendations/tasteProfileAlgo.ts`
  2. **Content-Based Similarity (25%)** — `src/recommendations/contentBasedAlgo.ts`
  3. **Listening Behavior (25%)** — `src/recommendations/listeningBehaviorAlgo.ts` (completions, replays, likes, playlist additions, search activity, and skip penalties)
  4. **Session Context (15%)** — `src/recommendations/sessionContextAlgo.ts`
  5. **Discovery & Exploration (10%)** — `src/recommendations/discoveryAlgo.ts`
  - Combined by `src/recommendations/aggregator.ts` using parallel execution (`Promise.all`), min-max normalization, configurable weights, and deduplication inside a dedicated Web Worker (`recommendation.worker.ts`). Uses deterministic heuristic & metadata scoring (no cloud ML claims).
- **Privacy & On-Device Storage**: All library data, playlists, history, taste profile, and behavior scores are stored locally in **IndexedDB** (`echo-music-db`) with `localStorage` fallback. Includes toggles to disable personalization, pause history, clear history, reset recommendation profile, and delete all local data.
- **iPhone 17 & Mobile Safari Optimization**:
  - Split `PlayerStateContext` and `PlaybackProgressContext` so 1-second playback updates never re-render Home, Search, Library, Tab Bar, or Mini-Player.
  - Persistent singleton `HTMLAudioElement` across tab navigation.
  - GPU-composited `transform` and `opacity` animations, lightweight single-layer glass blur, `content-visibility: auto`, lazy-loaded artwork, safe-area insets (`env(safe-area-inset-*)`), `touch-action: manipulation`, and `prefers-reduced-motion` support.

---

## Local Installation & Development

### Prerequisites

- **Node.js 18+** (Node 20 LTS recommended) and **npm**

### Setup

```bash
# 1. Unzip or enter the project folder
cd echo-music-pwa

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables
cp .env.example .env

# 4. Run the ad-free audit
npm run verify:no-ads

# 5. Start the local dev server
npm run dev
```

Open the local URL printed by Vite (e.g. `http://localhost:5173`).

### Optional API Credentials (Jamendo Full-Length Creative Commons)

Echo Music works immediately out of the box with **Audius** (full-length tracks), **iTunes Search** (multilingual previews), and **LRCLIB** (synced lyrics) with **zero API keys required**.

To also enable **Jamendo API v3.0** full-length Creative Commons tracks:
1. Register a free developer application at [https://devportal.jamendo.com/](https://devportal.jamendo.com/) and copy your `client_id`.
2. Either set `VITE_JAMENDO_CLIENT_ID=your_client_id` in `.env` (or as a GitHub Actions Repository Secret), **or** paste it directly inside the app under **Settings → Legal Music Sources → Jamendo Creative Commons**.

---

## Deploying to GitHub Pages

The project is pre-configured for GitHub Pages (`vite.config.ts` uses relative `base: './'`, and `.github/workflows/deploy.yml` automates builds and deployments).

### Option A: Automatic Deployment with GitHub Actions (Recommended)

1. Create a new repository on GitHub (e.g., `echo-music`).
2. Push this project to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial Echo Music PWA"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**:
   - Under **Build and deployment → Source**, select **GitHub Actions**.
4. *(Optional)* To include your Jamendo key in builds, add `VITE_JAMENDO_CLIENT_ID` under **Settings → Secrets and variables → Actions**.
5. Every push to `main` automatically runs `npm run verify:no-ads`, builds `dist/`, and publishes to:
   `https://<your-username>.github.io/<your-repo>/`

### Option B: Manual Build

```bash
npm run build
```
Upload the generated `dist/` folder to any static host (GitHub Pages, Cloudflare Pages, Netlify, or Vercel).

---

## Installing on iPhone (Safari — Add to Home Screen)

1. Open your deployed GitHub Pages URL in **Safari** on your iPhone.
2. Tap the **Share** button (square with upward arrow) at the bottom of Safari.
3. Scroll down and tap **Add to Home Screen**.
4. Confirm the name (**Echo Music**) and tap **Add**.
5. Launch **Echo Music** from your Home Screen—it opens in standalone full-screen mode with Dynamic Island and Home Indicator safe-area spacing, lock-screen media controls, and an offline-capable app shell.

---

## Privacy & Network Disclosure

Echo Music does **not** use a tracking backend, user accounts, cookies, or ad networks. Network requests are sent solely to:

| Endpoint | Purpose | Data Sent |
| :--- | :--- | :--- |
| `api.audius.co` (and Audius discovery nodes) | Search, trending, and full-length legal audio streams | Search query / track ID (`app_name=EchoMusicPWA`) |
| `itunes.apple.com` | Multilingual song/album/artist search & 30s previews | Search query / catalog ID |
| `api.jamendo.com` *(optional)* | Creative Commons full-length streams (only if `client_id` is set) | Search query / `client_id` |
| `lrclib.net` | Time-synced and plain song lyrics | Track title, artist name, album, duration |

All personal data (Taste Profile, Favourites, Playlists, Listening History, Behavior Scores, Recommendation Weights) is stored exclusively on your device in IndexedDB and can be reset or permanently deleted from **Settings → Privacy & Data Controls**.

---

## Project Structure

```text
echo-music-pwa/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD
├── public/
│   ├── manifest.webmanifest       # PWA manifest (standalone)
│   ├── sw.js                      # Offline shell & artwork Service Worker
│   └── icons/                     # 180px, 192px, 512px & maskable icons
├── scripts/verify-no-ads.sh       # Automated ad/tracker audit
└── src/
    ├── components/                # SwiftUI-faithful UI views & modals
    ├── context/                   # Split PlayerContext, LibraryContext, PreferencesContext
    ├── recommendations/           # 5 independent algorithms + aggregator + Web Worker
    ├── services/                  # Audius, iTunes, Jamendo & LRCLIB integrations
    ├── storage/                   # IndexedDB + localStorage fallback
    ├── styles/                    # Tokens, glassmorphism, responsive & iPhone safe-area CSS
    └── types/                     # Strict TypeScript domain models
```
