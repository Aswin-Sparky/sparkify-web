<div align="center">
  <img src="public/logo.png" alt="Sparkify Web Logo" width="110" height="110" style="border-radius: 24px;" />
  <h1>Sparkify Web</h1>
  <p><strong>A high-fidelity, dual-provider music streaming web app &amp; Progressive Web App (PWA)</strong></p>
  <p>
    Built with liquid-glass mobile navigation, a three-column desktop studio layout, true dual-deck overlapping crossfade, and real-time synced lyrics.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/PWA-Ready-1ED760?style=for-the-badge&logo=pwa&logoColor=black" alt="PWA Ready" />
    <img src="https://img.shields.io/badge/PM2-Fork_Mode-2B037A?style=for-the-badge&logo=pm2&logoColor=white" alt="PM2" />
    <img src="https://img.shields.io/badge/License-Attribution_Required-1ED760?style=for-the-badge" alt="License: Attribution Required" />
  </p>

  <p>
    <a href="#features">Features</a> •
    <a href="#architecture">Architecture</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#production-deployment">Production</a> •
    <a href="#keyboard-shortcuts">Shortcuts</a> •
    <a href="#developer">Developer</a> •
    <a href="#license">License</a>
  </p>
</div>

---

## Overview

**Sparkify Web** delivers a native-feeling music streaming experience in the browser across **Desktop**, **iOS**, and **Android**. It combines a responsive liquid-glass interface with a resilient dual-catalog audio engine (JioSaavn 320kbps + YouTube fallback), algorithmic radio recommendations, and system-level lock screen media controls.

---

## Features

### Adaptive Mobile & Desktop Experience
| Surface | Highlights |
| :--- | :--- |
| **Desktop Studio UI** | Three-column layout with collapsible Library sidebar, warm ambient Home feed, Search & Browse view, and a Right Sidebar **Now Playing** card with scrubber, controls, queue, and lyrics preview. |
| **Mobile Liquid-Glass UI** | Floating translucent bottom navigation pill (**Home**, **Search**, **Your Library**), floating **`+`** Quick Actions sheet, floating mini-player with live audio output device detection, and full-screen Now Playing modal. |
| **Appearance Engine** | Switchable **Glass** (Glisse native DOM glass), **Tinted** (CSS blur), and **Default** (solid dark) themes in Settings. |

### High-Fidelity Audio & Playback
- **Dual-Catalog Streaming**: Resolves 320kbps audio streams via JioSaavn with automatic YouTube fallback when a stream is unavailable.
- **True Dual-Deck Crossfade (`0s`–`12s`)**: Hands off the outgoing track to a secondary audio deck while fading in the next track simultaneously for gapless overlapping transitions.
- **Level Loudness**: Normalizes playback volume across loud and quiet tracks.
- **Algorithmic Radio Autoplay**: Playing any track from Search automatically fetches and queues matching recommendations.
- **Sleep Timer**: Pause playback automatically at the **End of song** or after **15m / 30m / 45m / 1h** with a live countdown.
- **Background-Friendly Audio & Lock Screen Controls**: Syncs `MediaSession` metadata, artwork, live position state, and **Previous / Play-Pause / Next** controls on iOS, Android, and Desktop.
- **Real-Time Synced Lyrics**: Live time-synced lyrics powered by **LRCLIB** across Desktop and Mobile Now Playing views.

### Library, Search & PWA
- **Smart Search History**: Automatically records songs you play from Search results for instant one-tap replay.
- **Personal Collection**: Persistent **Liked Songs**, **Recently Played**, local playlists, and URL-based playlist import (**YouTube / Spotify** links).
- **Installable PWA**: Configured with `public/manifest.json` and in-app **Add to Home Screen** support (`beforeinstallprompt` + iOS Safari guide).

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 UI<br/>(Desktop + Mobile Glass)"] --> Player["useAudioPlayer Hook<br/>(Dual-Deck Crossfade & MediaSession)"]
    Player --> MusicSvc["musicService.ts"]
    MusicSvc --> JioSaavn["JioSaavn 320kbps<br/>(/api/jiosaavn)"]
    MusicSvc --> YouTube["YouTube Fallback<br/>(/api/youtube)"]
    UI --> Lyrics["lyricsService.ts<br/>(LRCLIB Synced Lyrics)"]
    UI --> Storage["storageService.ts<br/>(Likes, History, Playlists, Settings)"]
```

---

## Getting Started

### Prerequisites
- **Node.js** `20+` and **npm**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root (optional, required only for Google/YouTube OAuth):

```env
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

### 3. Start Development Server
```bash
npm run dev
```
The app will be available at `http://localhost:5173`.

---

## Production Deployment

### Build Optimized Bundles
```bash
npm run build
```
Runs `tsc -b` type-checking followed by `vite build`, splitting vendor libraries into a dedicated cacheable chunk inside `dist/`.

### Run with PM2 (`fork` mode)
[ecosystem.config.cjs](ecosystem.config.cjs) runs `vite preview` on `0.0.0.0:4173` in **`fork`** mode so live stdout/stderr logs stream cleanly:

| Command | Action |
| :--- | :--- |
| `npm start` | Start `sparkify` via PM2 in `fork` mode |
| `npm run logs` | Stream live PM2 logs (`pm2 logs sparkify`) |
| `npm run restart` | Restart the running PM2 process |
| `npm run stop` | Stop the PM2 process |
| `npm run lint` | Run ESLint across the codebase |

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `⌘ K` / `Ctrl K` | Focus Search bar |
| `Space` | Play / Pause |
| `←` / `→` | Seek backward / forward 5 seconds |
| `↑` / `↓` | Volume up / down 5% |
| `M` | Mute / Unmute |
| `L` | Open Synced Lyrics panel |
| `F` | Toggle Full-Screen Now Playing |

---

## Project Structure

```text
websparkify/
├── public/
│   ├── logo.png                # App icon & brand logo
│   ├── default-cover.png       # Fallback track artwork
│   ├── user.png                # Default profile avatar
│   └── manifest.json           # PWA manifest
├── src/
│   ├── components/
│   │   ├── auth/               # OAuth callback handlers
│   │   ├── common/             # LikeButton, PlayerIcons
│   │   ├── layout/             # TopBar, Sidebar, MobileTopBar, SidePanel
│   │   ├── modals/             # ImportModal (URL playlist importer)
│   │   ├── player/             # NowPlayingModal, FullScreenPlayer, QueueView, PlayerPill
│   │   ├── spotify/            # LeftSidebar, MainView, RightSidebar, BottomPlayer, MobileNav
│   │   └── views/              # HomeView, LibraryView, SettingsView, PlaylistDetailView, Legal
│   ├── context/                # ThemeContext (Glass / Tinted / Default)
│   ├── hooks/                  # useAudioPlayer, useLikedSongs, usePlayHistory
│   ├── services/               # musicService, jiosaavn, youtube, lyricsService, storageService
│   ├── types/                  # TypeScript definitions
│   ├── App.tsx                 # Root layout, routing & global shortcuts
│   └── main.tsx                # Application entry point
├── ecosystem.config.cjs        # PM2 production config (fork mode)
├── vite.config.ts              # Vite proxy & Rolldown chunking config
└── package.json
```

---

## Developer

<div align="left">
  <table>
    <tr>
      <td align="center">
        <a href="https://github.com/Aswin-Sparky">
          <img src="https://avatars.githubusercontent.com/u/113657908?v=4" width="80" height="80" alt="Aswin Sparky" style="border-radius: 50%;" />
        </a>
      </td>
      <td>
        <strong>Aswin Sparky</strong><br />
        Creator &amp; Maintainer of Sparkify Web<br />
        <a href="https://github.com/Aswin-Sparky">github.com/Aswin-Sparky</a>
      </td>
    </tr>
  </table>
</div>

---

## License

This project is open source under the **[MIT License with Mandatory Attribution](LICENSE)**.

> **Mandatory Credit Requirement**: You are free to use, modify, and distribute this project, **provided you strictly give clear and visible credit to Aswin Sparky ([github.com/Aswin-Sparky](https://github.com/Aswin-Sparky))** in your repository, documentation, and deployed app. Removing or omitting author credits terminates your license and will result in an immediate takedown request.

