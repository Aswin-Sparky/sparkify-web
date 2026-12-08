import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Check,
  RefreshCw,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Layers,
  Palette,
  Radio,
  AlertCircle,
  Scale,
  FileText,
  Sliders,
  Volume2,
  Moon,
  Bell,
  Smartphone,
  Download,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useGoogleLogin } from '@react-oauth/google';
import { Glass } from 'glisse';
import {
  isYouTubeAuthenticated,
  logoutYouTube,
  getCurrentYouTubeUser,
  getCachedYouTubeUser,
} from '../../services/youtubeApi';
import type { YouTubeUser } from '../../types/youtube';
import {
  getPlaybackSettings,
  savePlaybackSettings,
  PLAYBACK_SETTINGS_UPDATED_EVENT,
  type PlaybackSettings,
  type SleepTimerMode,
} from '../../services/storageService';

export const SettingsView: React.FC = () => {
  const { appearanceMode, setAppearanceMode } = useTheme();

  // YouTube Authentication State
  const [isYouTubeConnected, setIsYouTubeConnected] = useState(isYouTubeAuthenticated());
  const [youtubeUser, setYouTubeUser] = useState<YouTubeUser | null>(null);
  const [youtubeError, setYouTubeError] = useState<string | null>(null);

  // Other Settings
  const [preferredProvider, setPreferredProvider] = useState<'jiosaavn' | 'youtube'>('jiosaavn');
  const [autoFallback, setAutoFallback] = useState(true);
  const [cacheCleared, setCacheCleared] = useState(false);

  // Playback, Crossfade, Sleep Timer, Loudness & Notifications
  const [playbackSettings, setPlaybackSettings] = useState<PlaybackSettings>(() =>
    getPlaybackSettings()
  );
  const [sleepRemainingLabel, setSleepRemainingLabel] = useState<string | null>(null);
  const [installPromptReady, setInstallPromptReady] = useState<boolean>(() =>
    Boolean((window as any).__pwaInstallPrompt)
  );
  const [installMessage, setInstallMessage] = useState<string | null>(null);

  useEffect(() => {
    const syncPlayback = () => setPlaybackSettings(getPlaybackSettings());
    window.addEventListener(PLAYBACK_SETTINGS_UPDATED_EVENT, syncPlayback);

    const onInstallAvail = () => setInstallPromptReady(true);
    window.addEventListener('pwa_install_available', onInstallAvail);

    return () => {
      window.removeEventListener(PLAYBACK_SETTINGS_UPDATED_EVENT, syncPlayback);
      window.removeEventListener('pwa_install_available', onInstallAvail);
    };
  }, []);

  // Live countdown label for active minute sleep timer
  useEffect(() => {
    const endsAt = playbackSettings.sleepTimerEndsAt;
    if (!endsAt) {
      setSleepRemainingLabel(null);
      return;
    }
    const updateLabel = () => {
      const diffMs = Math.max(0, endsAt - Date.now());
      const mins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      setSleepRemainingLabel(`${mins}:${secs.toString().padStart(2, '0')}`);
    };
    updateLabel();
    const timer = setInterval(updateLabel, 1000);
    return () => clearInterval(timer);
  }, [playbackSettings.sleepTimerEndsAt]);

  const updatePlaybackSetting = (partial: Partial<PlaybackSettings>) => {
    setPlaybackSettings(savePlaybackSettings(partial));
  };

  const handleSelectSleepTimer = (mode: SleepTimerMode) => {
    if (mode === 'off' || mode === 'end_of_track') {
      updatePlaybackSetting({ sleepTimerMode: mode, sleepTimerEndsAt: null });
    } else {
      const minutes = parseInt(mode, 10);
      updatePlaybackSetting({
        sleepTimerMode: mode,
        sleepTimerEndsAt: Date.now() + minutes * 60 * 1000,
      });
    }
  };

  const handleToggleNotifications = async () => {
    const nextVal = !playbackSettings.osNotifications;
    if (nextVal && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {}
    }
    updatePlaybackSetting({ osNotifications: nextVal });
  };

  const handleInstallApp = async () => {
    const promptEvent = (window as any).__pwaInstallPrompt;
    if (promptEvent && typeof promptEvent.prompt === 'function') {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          (window as any).__pwaInstallPrompt = null;
          setInstallPromptReady(false);
          setInstallMessage('Sparkify Web has been added to your home screen!');
        }
      } catch {}
      return;
    }

    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as any).standalone === true;

    if (isStandalone) {
      setInstallMessage('Sparkify Web is already installed on your device.');
    } else if (isIOS) {
      setInstallMessage('On iOS Safari: tap the Share button, then tap "Add to Home Screen".');
    } else {
      setInstallMessage('Open your browser menu (⋮) and select "Install app" or "Add to Home Screen".');
    }
  };

  // Sync YouTube Auth & Profile
  useEffect(() => {
    const syncYouTubeAuth = async () => {
      const auth = isYouTubeAuthenticated();
      setIsYouTubeConnected(auth);

      if (auth) {
        try {
          const cached = getCachedYouTubeUser();
          if (cached) {
            setYouTubeUser(cached);
          } else {
            const user = await getCurrentYouTubeUser();
            setYouTubeUser(user);
          }
        } catch (err) {
          console.warn('Failed to load YouTube profile:', err);
          setYouTubeError('Failed to load YouTube profile');
        }
      } else {
        setYouTubeUser(null);
      }
    };

    syncYouTubeAuth();
    window.addEventListener('youtube_auth_updated', syncYouTubeAuth);

    return () => {
      window.removeEventListener('youtube_auth_updated', syncYouTubeAuth);
    };
  }, []);

  // YouTube OAuth hook - redirect mode for mobile & PWA compatibility
  const youtubeLogin = useGoogleLogin({
    flow: 'auth-code',
    ux_mode: 'redirect',
    redirect_uri: `${window.location.origin}/callback`,
    scope: 'https://www.googleapis.com/auth/youtube.readonly',
    onError: (error) => {
      console.error('YouTube login error:', error);
      setYouTubeError(error?.error_description || error?.error || 'YouTube login failed');
    },
  });

  const handleYouTubeLogin = () => {
    setYouTubeError(null);
    youtubeLogin();
  };

  const handleYouTubeLogout = () => {
    logoutYouTube();
    setIsYouTubeConnected(false);
    setYouTubeUser(null);
  };

  const handleClearCache = () => {
    localStorage.removeItem('spotify_clone_player_state');
    setCacheCleared(true);
    setTimeout(() => setCacheCleared(false), 2500);
  };

  return (
    <div className="flex flex-col gap-8 pb-24 text-white select-none max-w-4xl mx-auto pt-2 px-1">
      {/* Developer Profile Banner (Aswin Sparky) */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1f241c] via-[#18181a] to-[#181818] p-5 border border-white/10 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src="https://avatars.githubusercontent.com/u/113657908?v=4"
            alt="Aswin Sparky"
            className="size-14 rounded-full object-cover border-2 border-[#1ED760]/70 shadow-lg shrink-0"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/user.png';
            }}
          />
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1ED760]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1ED760]">
              Developer
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight mt-1 truncate">
              Aswin Sparky
            </h2>
            <p className="text-xs text-spotify-subdued truncate">
              Creator &amp; Maintainer of Sparkify Web
            </p>
          </div>
        </div>

        <a
          href="https://github.com/Aswin-Sparky"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-white/90 px-4 py-2 text-xs font-bold shadow-md transition-transform hover:scale-105 active:scale-95 shrink-0"
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
          <span>GitHub Profile</span>
          <ExternalLink className="size-3.5" />
        </a>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-spotify-subdued mt-1">
          Configure Sparkify Web appearance, playback, connected accounts, and app installation
        </p>
      </div>

      {/* SECTION 0.5: Playback, Audio & Device Controls */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
          <Sliders className="size-4 text-spotify-green" />
          <span>Playback, Audio &amp; System</span>
        </div>

        <div className="rounded-2xl bg-[#181818] p-5 border border-white/5 shadow-md flex flex-col gap-5 divide-y divide-white/5">
          {/* 1. Crossfade Slider & Toggle */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white">Crossfade</p>
                <p className="text-xs text-spotify-subdued mt-0.5">
                  Smoothly fades out the ending of a track and fades in the next song
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-[#1ED760] tabular-nums">
                  {playbackSettings.crossfadeSec === 0
                    ? 'Off'
                    : `${playbackSettings.crossfadeSec}s`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updatePlaybackSetting({
                      crossfadeSec: playbackSettings.crossfadeSec > 0 ? 0 : 5,
                    })
                  }
                  className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center shrink-0 ${
                    playbackSettings.crossfadeSec > 0
                      ? 'bg-spotify-green justify-end'
                      : 'bg-white/20 justify-start'
                  }`}
                  aria-label="Toggle Crossfade"
                >
                  <div className="size-4 rounded-full bg-white shadow-md" />
                </button>
              </div>
            </div>

            {/* Custom visible slider (always-visible thumb & green fill) */}
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold text-spotify-subdued w-6">Off</span>
              <div className="relative flex-1 h-6 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-[#1ED760] rounded-full transition-all duration-100"
                    style={{ width: `${(playbackSettings.crossfadeSec / 12) * 100}%` }}
                  />
                </div>
                <div
                  className="pointer-events-none absolute size-4 rounded-full bg-white shadow-md border border-black/20 transition-all duration-100 -translate-x-1/2"
                  style={{ left: `${(playbackSettings.crossfadeSec / 12) * 100}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={1}
                  value={playbackSettings.crossfadeSec}
                  onChange={(e) =>
                    updatePlaybackSetting({ crossfadeSec: parseInt(e.target.value, 10) })
                  }
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  aria-label="Crossfade duration in seconds"
                />
              </div>
              <span className="text-[11px] font-semibold text-spotify-subdued w-7 text-right">
                12s
              </span>
            </div>

            {/* Quick presets */}
            <div className="flex flex-wrap gap-2">
              {[0, 3, 5, 8, 12].map((sec) => {
                const isActive = playbackSettings.crossfadeSec === sec;
                return (
                  <button
                    key={`cf-${sec}`}
                    type="button"
                    onClick={() => updatePlaybackSetting({ crossfadeSec: sec })}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-all active:scale-95 ${
                      isActive
                        ? 'bg-[#1ED760] text-black'
                        : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.15]'
                    }`}
                  >
                    {sec === 0 ? 'Off' : `${sec}s`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Level Loudness */}
          <div className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                <Volume2 className="size-4 text-spotify-green" />
                <span>Level Loudness (Normalize Volume)</span>
              </p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Balances loudness across loud and quiet tracks for a consistent listening level
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updatePlaybackSetting({
                  normalizeLoudness: !playbackSettings.normalizeLoudness,
                })
              }
              className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center shrink-0 ${
                playbackSettings.normalizeLoudness
                  ? 'bg-spotify-green justify-end'
                  : 'bg-white/20 justify-start'
              }`}
              aria-label="Toggle Level Loudness"
            >
              <div className="size-4 rounded-full bg-white shadow-md" />
            </button>
          </div>

          {/* 3. Background-Friendly Audio */}
          <div className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                <Smartphone className="size-4 text-spotify-green" />
                <span>Background-Friendly Audio</span>
              </p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Keeps audio playing smoothly in the background even when your screen is locked
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updatePlaybackSetting({
                  backgroundAudio: !playbackSettings.backgroundAudio,
                })
              }
              className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center shrink-0 ${
                playbackSettings.backgroundAudio
                  ? 'bg-spotify-green justify-end'
                  : 'bg-white/20 justify-start'
              }`}
              aria-label="Toggle Background-Friendly Audio"
            >
              <div className="size-4 rounded-full bg-white shadow-md" />
            </button>
          </div>

          {/* 4. Sleep Timer */}
          <div className="flex flex-col gap-3 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Moon className="size-4 text-spotify-green" />
                  <span>Sleep Timer</span>
                </p>
                <p className="text-xs text-spotify-subdued mt-0.5">
                  Automatically pause playback at the end of the current song or after a timer
                </p>
              </div>
              {sleepRemainingLabel && (
                <span className="rounded-full bg-[#1ED760]/15 px-3 py-1 text-xs font-bold text-[#1ED760] tabular-nums shrink-0">
                  {sleepRemainingLabel} left
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'end_of_track', label: 'End of song' },
                  { id: '15', label: '15 min' },
                  { id: '30', label: '30 min' },
                  { id: '45', label: '45 min' },
                  { id: '60', label: '1 hour' },
                ] as const
              ).map((opt) => {
                const isActive = playbackSettings.sleepTimerMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectSleepTimer(opt.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all active:scale-95 ${
                      isActive
                        ? 'bg-[#1ED760] text-black'
                        : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.15]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Now Playing System Notification (iOS / Android / Desktop) */}
          <div className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                <Bell className="size-4 text-spotify-green" />
                <span>Now Playing Lock Screen &amp; Notification Controls</span>
              </p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Displays current song artwork with Previous, Play/Pause, and Next buttons on Android, iOS &amp; Desktop
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleNotifications}
              className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center shrink-0 ${
                playbackSettings.osNotifications
                  ? 'bg-spotify-green justify-end'
                  : 'bg-white/20 justify-start'
              }`}
              aria-label="Toggle Now Playing Notifications"
            >
              <div className="size-4 rounded-full bg-white shadow-md" />
            </button>
          </div>

          {/* 6. Install App (Add to Home Screen) */}
          <div className="flex flex-col gap-2 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Download className="size-4 text-spotify-green" />
                  <span>Install App (Add to Home Screen)</span>
                </p>
                <p className="text-xs text-spotify-subdued mt-0.5">
                  Install Sparkify Web as a standalone app on iOS, Android, or Desktop
                </p>
              </div>
              <button
                type="button"
                onClick={handleInstallApp}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#1ED760] hover:bg-[#3be477] text-black transition-all active:scale-95 flex items-center gap-1.5 shrink-0 shadow-md"
              >
                <Download className="size-3.5" />
                <span>{installPromptReady ? 'Install Now' : 'Add to Home'}</span>
              </button>
            </div>
            {installMessage && (
              <p className="text-xs text-[#1ED760] bg-[#1ED760]/10 border border-[#1ED760]/20 rounded-xl px-3 py-2">
                {installMessage}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 1: Appearance & Glass Engine Controls */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
          <Palette className="size-4 text-spotify-green" />
          <span>Interface Appearance & Glass Engine</span>
        </div>

        <div className="rounded-2xl bg-[#181818] p-5 border border-white/5 shadow-md flex flex-col gap-5">
          <div>
            <p className="text-sm font-bold text-white">Glass Effect Mode</p>
            <p className="text-xs text-spotify-subdued mt-0.5">
              Select between native DOM liquid glass (Glisse), standard CSS blur, or solid dark
            </p>
          </div>

          {/* Segmented Control */}
          <div className="grid grid-cols-3 gap-2 p-1.5 rounded-full bg-[#121212] border border-white/10">
            {(
              [
                { id: 'glass', label: 'Glass', desc: 'Glisse Native' },
                { id: 'tinted', label: 'Tinted', desc: 'Tailwind Blur' },
                { id: 'default', label: 'Default', desc: 'Solid Surface' },
              ] as const
            ).map((opt) => {
              const isActive = appearanceMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAppearanceMode(opt.id)}
                  className={`flex flex-col items-center justify-center py-2 px-3 rounded-full text-xs font-bold transition-all active:scale-95 ${
                    isActive
                      ? 'bg-spotify-green text-black shadow-md'
                      : 'text-spotify-subdued hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className={`text-[10px] font-normal ${isActive ? 'text-black/80' : 'text-white/40'}`}>
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live Preview Card */}
          <div className="p-4 rounded-xl overflow-hidden relative border border-white/10">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-30 blur-xs"
              style={{
                backgroundImage:
                  'url(https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80)',
              }}
            />
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-spotify-green" />
                  <span>Live Appearance Preview</span>
                </p>
                <p className="text-[11.5px] text-spotify-subdued mt-0.5">
                  Floating mini-player and tab bar render in{' '}
                  <strong className="text-white capitalize">{appearanceMode}</strong> mode.
                </p>
              </div>

              {/* Sample Glass Pill */}
              {appearanceMode === 'glass' ? (
                <Glass className="px-5 py-2 rounded-full border border-white/20 text-xs font-bold text-white shadow-xl flex items-center gap-2 bg-[#282828]/60 backdrop-blur-xl">
                  <span className="size-2 rounded-full bg-spotify-green animate-pulse" />
                  <span>Glisse Glass Pill Active</span>
                </Glass>
              ) : appearanceMode === 'tinted' ? (
                <div className="px-5 py-2 rounded-full bg-zinc-900/60 backdrop-blur-md border border-white/10 text-xs font-bold text-white shadow-lg flex items-center gap-2">
                  <span className="size-2 rounded-full bg-spotify-green" />
                  <span>Tinted Blur Pill</span>
                </div>
              ) : (
                <div className="px-5 py-2 rounded-full bg-zinc-900 border border-white/10 text-xs font-bold text-white shadow-md flex items-center gap-2">
                  <span className="size-2 rounded-full bg-spotify-green" />
                  <span>Solid Pill</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Connected Accounts (Spotify & YouTube) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
          <Layers className="size-4 text-spotify-green" />
          <span>Connected Accounts</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Spotify Account Card (Disabled) */}
          <div className="rounded-2xl bg-[#181818]/60 backdrop-blur-xl p-5 border border-white/10 shadow-xl flex flex-col justify-between gap-4 opacity-70">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid size-12 place-items-center rounded-xl bg-white/10 text-white/50 shrink-0">
                  <svg className="size-7" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.627.627 0 0 1-.86.208c-2.355-1.439-5.32-1.764-8.812-.966a.627.627 0 1 1-.28-1.223c3.823-.873 7.098-.506 9.744 1.121.314.192.411.606.208.86zm1.226-2.723a.784.784 0 0 1-1.077.26c-2.695-1.657-6.804-2.137-9.99-1.169a.784.784 0 1 1-.462-1.498c3.636-1.103 8.163-.574 11.27 1.33.364.223.48.7.259 1.077zm.106-2.836C14.693 8.94 8.358 8.73 4.673 9.848a.942.942 0 1 1-.55-1.802c4.225-1.282 11.233-1.037 15.656 1.588a.942.942 0 1 1-.986 1.607z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-white truncate">Spotify</h3>
                  <p className="text-xs text-spotify-subdued truncate">
                    Disabled
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-spotify-subdued shrink-0">
                Disabled
              </span>
            </div>

            <p className="text-xs text-spotify-subdued leading-relaxed">
              Spotify account connection is currently disabled. Use YouTube or URL playlist import in Quick Actions.
            </p>

            <button
              type="button"
              disabled
              className="w-full py-2.5 px-4 rounded-full text-xs font-bold flex items-center justify-center gap-2 bg-white/10 text-white/40 cursor-not-allowed"
            >
              <span>Connect Spotify (Disabled)</span>
            </button>
          </div>

          {/* 2. YouTube Account Card */}
          <div className="rounded-2xl bg-[#181818]/80 backdrop-blur-xl p-5 border border-white/10 shadow-xl flex flex-col justify-between gap-4 transition-all hover:border-white/20">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {isYouTubeConnected && youtubeUser?.avatarUrl ? (
                  <img
                    src={youtubeUser.avatarUrl}
                    alt={youtubeUser.displayName}
                    className="size-12 rounded-xl object-cover ring-2 ring-red-500/40 shrink-0"
                  />
                ) : (
                  <div className="grid size-12 place-items-center rounded-xl bg-red-500/15 text-red-500 shrink-0">
                    <svg className="size-7" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-white truncate">YouTube</h3>
                  <p className="text-xs text-spotify-subdued truncate">
                    {isYouTubeConnected && youtubeUser
                      ? `Connected as ${youtubeUser.displayName}`
                      : isYouTubeConnected
                        ? 'Google / YouTube Account'
                        : 'Not Connected'}
                  </p>
                </div>
              </div>

              {isYouTubeConnected ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2.5 py-0.5 text-[10px] font-bold text-red-400 shrink-0">
                  <Check className="size-3 stroke-[3]" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-spotify-subdued shrink-0">
                  Not Connected
                </span>
              )}
            </div>

            <p className="text-xs text-spotify-subdued leading-relaxed">
              {youtubeUser?.displayName
                ? `Access your YouTube channel, personal playlists, and liked videos directly with ${youtubeUser.displayName}.`
                : 'Connect your Google account via full-page redirect to access your YouTube channel, playlists, and library.'}
            </p>

            {youtubeError && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span className="break-words flex-1">{youtubeError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={isYouTubeConnected ? handleYouTubeLogout : handleYouTubeLogin}
              className={`w-full py-2.5 px-4 rounded-full text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-2 ${
                isYouTubeConnected
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-[#ff0000] hover:bg-[#cc0000] text-white shadow-lg'
              }`}
            >
              {isYouTubeConnected ? (
                <>
                  <LogOut className="size-4" />
                  <span>Disconnect</span>
                </>
              ) : (
                <>
                  <ExternalLink className="size-4" />
                  <span>Connect YouTube</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: Audio & Streaming Quality */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
          <Radio className="size-4 text-spotify-green" />
          <span>Audio Playback & Engine</span>
        </div>

        <div className="rounded-2xl bg-[#181818] p-5 border border-white/5 shadow-md flex flex-col gap-4 divide-y divide-white/5">
          {/* Primary Source */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4">
            <div>
              <p className="text-sm font-bold text-white">Preferred Audio Provider</p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                JioSaavn provides 320kbps AAC studio masters; YouTube provides maximum catalog coverage.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-[#121212] p-1 rounded-full border border-white/10">
              <button
                type="button"
                onClick={() => setPreferredProvider('jiosaavn')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  preferredProvider === 'jiosaavn'
                    ? 'bg-spotify-green text-black shadow-sm'
                    : 'text-spotify-subdued hover:text-white'
                }`}
              >
                JioSaavn (320k)
              </button>
              <button
                type="button"
                onClick={() => setPreferredProvider('youtube')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  preferredProvider === 'youtube'
                    ? 'bg-white text-black shadow-sm'
                    : 'text-spotify-subdued hover:text-white'
                }`}
              >
                YouTube HQ
              </button>
            </div>
          </div>

          {/* Auto Fallback */}
          <div className="flex items-center justify-between gap-3 py-4">
            <div>
              <p className="text-sm font-bold text-white">Dual-Provider Auto-Fallback</p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Automatically switches to YouTube if JioSaavn stream is blocked or unavailable
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAutoFallback((prev) => !prev)}
              className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center ${
                autoFallback ? 'bg-spotify-green justify-end' : 'bg-white/20 justify-start'
              }`}
            >
              <div className="size-4 rounded-full bg-white shadow-md" />
            </button>
          </div>

          {/* State Persistence */}
          <div className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-spotify-green" />
                <span>Persistent Playback State</span>
              </p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Remembers last track, active queue, and exact scrub position across browser restarts
              </p>
            </div>

            <button
              type="button"
              onClick={handleClearCache}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 flex items-center gap-1.5"
            >
              <RefreshCw className={`size-3.5 ${cacheCleared ? 'text-spotify-green animate-spin' : ''}`} />
              <span>{cacheCleared ? 'Reset Complete' : 'Reset Storage'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 4: Legal & Compliance (Google Verification) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
          <Scale className="size-4 text-spotify-green" />
          <span>Legal & Compliance</span>
        </div>

        <div className="rounded-2xl bg-[#181818] p-5 border border-white/5 shadow-md flex flex-col gap-4 divide-y divide-white/5">
          {/* Privacy Policy */}
          <div className="flex items-center justify-between gap-3 pb-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-spotify-green" />
                <span>Privacy Policy</span>
              </p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                How Sparkify Web securely handles YouTube API and Spotify data strictly client-side.
              </p>
            </div>

            <a
              href="/policy"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 flex items-center gap-1.5"
            >
              <span>View Policy</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>

          {/* Terms of Service */}
          <div className="flex items-center justify-between gap-3 pt-4">
            <div>
              <p className="text-sm font-bold text-white flex items-center gap-1.5">
                <FileText className="size-4 text-spotify-green" />
                <span>Terms of Service</span>
              </p>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Terms governing usage of Sparkify Web, YouTube Terms of Service, and Google Policies.
              </p>
            </div>

            <a
              href="/serviesies"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-all active:scale-95 flex items-center gap-1.5"
            >
              <span>View Terms</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default SettingsView;
