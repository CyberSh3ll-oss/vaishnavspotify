<div align="center">

<img src="./apple-touch-icon.png" alt="VOTIFY logo" width="96" height="96" />

# VOTIFY

### Vaishnav's Spotify

**Ad-free music in your browser. Build playlists from the artists you love, search any song or YouTube link, and keep listening with the screen locked.**

[![Live site](https://img.shields.io/badge/Live%20site-vaishnavspotifys.netlify.app-f2b134?style=for-the-badge&logo=netlify&logoColor=0f1e26&labelColor=16303b)](https://vaishnavspotifys.netlify.app/)
[![Netlify](https://img.shields.io/badge/Hosted%20on-Netlify-16303b?style=for-the-badge&logo=netlify&logoColor=f2b134)](https://vaishnavspotifys.netlify.app/)
[![PWA](https://img.shields.io/badge/PWA-Installable-e86a92?style=for-the-badge&logo=pwa&logoColor=white&labelColor=16303b)](#-install-it-on-your-phone)
[![License: MIT](https://img.shields.io/badge/License-MIT-f3efe6?style=for-the-badge&labelColor=16303b)](LICENSE)

**[Open VOTIFY →](https://vaishnavspotifys.netlify.app/)**

</div>

---

<!-- Add a screenshot: put an image at docs/screenshot.png and uncomment the next line -->
<!-- <p align="center"><img src="./docs/screenshot.png" alt="VOTIFY player screen" width="820" /></p> -->

## 🎧 What is VOTIFY?

VOTIFY is a personal music streaming web app made by **Vaishnav Rajeev**. It runs in the browser on iPhone, Android and desktop, has no ads and needs no account.

Tell it which artists and moods you like and it builds playlists for you. Or just search for a song, an artist, or paste a YouTube link and press play.

## 🌴 The story

It started as a tribute to **Kerala's private bus journeys**: the window seat, the roads rolling past, and the Malayalam songs blasting from the bus speakers. The first version recreated that ride, with bus sounds, rain and a nostalgic Malayalam playlist.

VOTIFY grew out of that idea into a full music player. The Malayalam heart is still there (Malayalam radio is the first thing you see in Screen-off mode), but now you can listen to anything.

## ✨ Features

### 🎵 Listen to anything
- **Search** by song name, artist, or by pasting a **YouTube link**.
- **Full playback controls:** play, pause, next, previous, seek and volume.
- **Album art and track details** for whatever is playing.
- **Fullscreen mode** for a distraction-free player.

### 📝 Playlists made for you
- Pick your **favourite artists** (add any singer or composer) and the **kinds of music** you like.
- VOTIFY builds **personal playlists** from your choices.
- **Save mixes** you like and come back to them later.
- Add songs to the **shared library** so everyone using VOTIFY can hear them.

### 🔒 Screen-off mode
Most web players stop when your phone locks. Screen-off mode uses the phone's native audio so music keeps going in your pocket.
- **Live radio** in Malayalam, Hindi, Tamil, Telugu, English and Lo-fi.
- **Full songs from Audius**, a free and open music platform.
- **Your own MP3 / M4A files** straight from your phone.

### 📱 Feels like an app
- **Installable** on your Home Screen (PWA).
- **Live listener count** shows how many people are listening right now.
- Warns you when it is opened inside **Instagram or other in-app browsers** (which block background audio) and offers to open it in Safari or Chrome.

## 📲 Install it on your phone

You don't need the App Store or Play Store.

**iPhone (Safari)**
1. Open [vaishnavspotifys.netlify.app](https://vaishnavspotifys.netlify.app/) in **Safari**.
2. Tap the **Share** button.
3. Tap **Add to Home Screen**, then **Add**.

**Android (Chrome)**
1. Open the site in **Chrome**.
2. Tap the **⋮** menu.
3. Tap **Install app** or **Add to Home screen**.

> 💡 For background playback, use Safari or Chrome directly, not the browser inside Instagram, WhatsApp or other apps.

## 🛠️ Built with

| Part | Technology |
| --- | --- |
| Structure | HTML5 |
| Styling | CSS3 (custom VOTIFY theme, responsive, safe-area aware) |
| Logic | JavaScript (ES6 modules) |
| Song playback | YouTube IFrame Player API |
| Screen-off mode | HTML5 Audio, Audius API, live radio streams |
| Install | Web App Manifest (PWA) |
| Hosting | Netlify |

## 📁 Project structure

```
vaishnavspotify/
├── index.html            # Main app
├── pocket.html           # Screen-off radio page
├── src/
│   ├── app.js            # Player and search logic
│   ├── vaishnav-playlists.js   # Personal playlists
│   ├── vaishnav-pocket.js      # Screen-off mode
│   ├── styles.css        # Base styles
│   └── votify.css        # VOTIFY theme
├── assets/               # Images and media
├── icons/                # App icons
├── scripts/              # Helper scripts
├── manifest.webmanifest  # PWA settings
└── netlify.toml          # Netlify settings
```

## 🚀 Run it locally

```bash
git clone https://github.com/CyberSh3ll-oss/vaishnavspotify.git
cd vaishnavspotify
npm install
npm start
```

Then open the local address shown in your terminal.

No Node.js? Any static server works too:

```bash
npx serve .
```

## 🗺️ Ideas for the future

- [ ] Synced lyrics
- [ ] Offline playback for saved songs
- [ ] Share a playlist with a link
- [ ] Light theme

## ⚠️ Disclaimer

VOTIFY does not host or store any music. Songs play through the official YouTube player, Audius and public radio streams, or from files you choose on your own device. All music belongs to its artists and rights holders.

VOTIFY is a personal student project. It is **not affiliated with Spotify**, YouTube or Audius.

## 👤 Author

**Vaishnav Rajeev**
B.Tech Computer Science and Engineering (Cyber Security)

[![GitHub](https://img.shields.io/badge/GitHub-CyberSh3ll--oss-16303b?style=flat-square&logo=github)](https://github.com/CyberSh3ll-oss)

Thanks to everyone who contributed to this repo. ⭐ If you enjoy VOTIFY, a star on GitHub means a lot!

<div align="center">

---

**VOTIFY** · Made with ❤️ in Kerala

</div>
