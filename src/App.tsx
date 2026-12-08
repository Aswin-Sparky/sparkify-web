import React, { useState, useEffect } from 'react';
import { TopBar } from './components/layout/TopBar';
import { LeftSidebar } from './components/spotify/LeftSidebar';
import { MainView, type SelectedPlaylist } from './components/spotify/MainView';
import { RightSidebar, type RightSidebarTab } from './components/spotify/RightSidebar';
import { BottomPlayer } from './components/spotify/BottomPlayer';
import { MobileNav, type MobileNavTab } from './components/spotify/MobileNav';
import { NowPlayingModal } from './components/player/NowPlayingModal';
import { UnifiedCallback } from './components/auth/UnifiedCallback';
import { PrivacyPolicyView } from './components/views/PrivacyPolicyView';
import { TermsOfServiceView } from './components/views/TermsOfServiceView';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { usePlayHistory } from './hooks/usePlayHistory';
import { ThemeProvider } from './context/ThemeContext';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { searchMusic, getHomeFeed } from './services/musicService';
import { fetchLyrics } from './services/lyricsService';
import type { Track, LyricLine, ProviderSource } from './types/music';

export const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MobileNavTab>(() => {
    if (window.location.pathname.includes('/settings')) return 'settings';
    if (window.location.pathname.includes('/library')) return 'library';
    if (window.location.pathname.includes('/search')) return 'search';
    return 'home';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<ProviderSource>('all');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [homeTracks, setHomeTracks] = useState<Track[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<SelectedPlaylist | null>(null);

  // Layout Resizer State
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(280);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(320);
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(true);
  const [rightSidebarTab, setRightSidebarTab] = useState<RightSidebarTab>('info');

  // Full Screen / Lyrics State
  const [isFullScreenOpen, setIsFullScreenOpen] = useState(false);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);

  // Unified OAuth Callback Interceptor (Spotify PKCE & Google YouTube)
  const [isProcessingAuth, setIsProcessingAuth] = useState(() => {
    return (
      window.location.pathname.includes('/callback') ||
      window.location.search.includes('code=') ||
      window.location.search.includes('access_token=') ||
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('error=') ||
      window.location.hash.includes('error=')
    );
  });

  // Listen for navigation requests (e.g. from sidebar to settings)
  useEffect(() => {
    const handleNavigate = (e: Event) => {
      const customEvent = e as CustomEvent<MobileNavTab>;
      if (customEvent.detail) {
        setSelectedPlaylist(null);
        setActiveTab(customEvent.detail);
        if (customEvent.detail === 'home') {
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('navigate_tab', handleNavigate);
    return () => window.removeEventListener('navigate_tab', handleNavigate);
  }, []);

  // Capture PWA Install Prompt for SettingsView "Install App" button
  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      (window as any).__pwaInstallPrompt = e;
      window.dispatchEvent(new Event('pwa_install_available'));
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  }, []);

  // Persistent audio player (remembers last track, queue, volume & exact timestamp)
  const player = useAudioPlayer();

  // Automatic play history tracking (> 10s playback pushes to history for recommendations)
  usePlayHistory(player.currentTrack, player.currentTime, player.status === 'playing');

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        player.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        player.seek(Math.min(player.duration, player.currentTime + 5));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        player.seek(Math.max(0, player.currentTime - 5));
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        player.setVolume(Math.min(1, player.volume + 0.05));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        player.setVolume(Math.max(0, player.volume - 0.05));
      } else if (e.key === 'm' || e.key === 'M') {
        player.toggleMute();
      } else if (e.key === 'l' || e.key === 'L') {
        setIsRightSidebarOpen(true);
        setRightSidebarTab('lyrics');
      } else if (e.key === 'f' || e.key === 'F') {
        setIsFullScreenOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player]);

  // Load dynamic Home feed
  useEffect(() => {
    let mounted = true;
    getHomeFeed()
      .then((feed) => {
        if (!mounted) return;
        const allFeed = [...feed.trending, ...feed.topHits, ...feed.quickPicks];
        if (allFeed.length > 0) {
          setHomeTracks(allFeed);
        }
      })
      .catch((err) => console.warn('Home feed fetch failed:', err));

    return () => {
      mounted = false;
    };
  }, []);

  // Live search debounce
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const handler = setTimeout(async () => {
      try {
        const results = await searchMusic(searchQuery, sourceFilter);
        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(handler);
  }, [searchQuery, sourceFilter]);

  // Reactive synced lyrics loader
  useEffect(() => {
    setLyrics([]);
    if (!player.currentTrack) {
      return;
    }

    let isCurrent = true;
    fetchLyrics(
      player.currentTrack.title,
      player.currentTrack.artists[0]?.name,
      player.currentTrack.album?.name || undefined,
      player.currentTrack.durationSec
    ).then((liveLines) => {
      if (isCurrent) {
        setLyrics(liveLines || []);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [player.currentTrack]);

  const handlePlayTrack = (track: Track, allTracks?: Track[], index?: number) => {
    if (allTracks && allTracks.length > 0) {
      player.setQueue(allTracks, typeof index === 'number' ? index : 0);
    } else {
      player.play(track);
    }
  };

  const handleSelectPlaylist = (name: string, tracks: Track[]) => {
    setSelectedPlaylist({
      title: name,
      tracks,
    });
  };

  const handleSelectTab = (tab: MobileNavTab) => {
    setSelectedPlaylist(null);
    setActiveTab(tab);
    if (tab === 'home') {
      setSearchQuery('');
    }
  };

  const effectiveLeftWidth = isLeftCollapsed ? 72 : leftSidebarWidth;

  return (
    <div
      className="relative flex flex-col h-screen supports-[height:100dvh]:h-dvh w-full overflow-hidden bg-black text-white select-none md:grid md:grid-rows-[56px_1fr_auto] lg:grid-rows-[56px_1fr] md:p-2 md:gap-2"
      style={{
        gridTemplateAreas: `
          "top-bar top-bar top-bar"
          "left-sidebar main-view right-sidebar"
          "bottom-player bottom-player bottom-player"
        `,
        gridTemplateColumns: `${effectiveLeftWidth}px 1fr ${
          isRightSidebarOpen ? `${rightSidebarWidth}px` : '0px'
        }`,
      }}
    >
      {/* 1. Spotify Top Bar (Desktop Only) */}
      <TopBar
        query={searchQuery}
        onQueryChange={(q) => {
          setSearchQuery(q);
          if (q.trim()) {
            setSelectedPlaylist(null);
          }
        }}
        activeTab={activeTab === 'search' ? 'search' : activeTab === 'settings' ? 'settings' : 'home'}
        onSelectTab={handleSelectTab}
        isRightSidebarOpen={isRightSidebarOpen}
        onToggleRightSidebar={() => setIsRightSidebarOpen((prev) => !prev)}
      />

      {/* 2. Left Sidebar (Your Library) - Hidden on mobile (< md) */}
      <LeftSidebar
        onPlayTrack={handlePlayTrack}
        currentTrackId={player.currentTrack?.id}
        onSelectPlaylist={handleSelectPlaylist}
        width={leftSidebarWidth}
        onWidthChange={setLeftSidebarWidth}
        isCollapsed={isLeftCollapsed}
        onToggleCollapse={() => setIsLeftCollapsed((prev) => !prev)}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      {/* 3. Main View - Takes full width on mobile */}
      <MainView
        currentTrack={player.currentTrack}
        isPlaying={player.status === 'playing'}
        onPlayTrack={handlePlayTrack}
        onAddToQueue={player.addToQueue}
        onTogglePlay={player.togglePlay}
        activeTab={activeTab}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        searchResults={searchResults}
        isSearching={isSearching}
        sourceFilter={sourceFilter}
        onSourceFilterChange={setSourceFilter}
        homeTracks={homeTracks}
        selectedPlaylist={selectedPlaylist}
        onClearSelectedPlaylist={() => setSelectedPlaylist(null)}
        onSelectPlaylist={(pl) => {
          setSelectedPlaylist(pl);
        }}
        onPlayPlaylistTrack={(_track, tracks, index) => {
          player.setQueue(tracks, index);
        }}
      />

      {/* 4. Right Sidebar (Now Playing & Credits) - Hidden on mobile & tablet (< lg) */}
      {isRightSidebarOpen && (
        <RightSidebar
          currentTrack={player.currentTrack}
          lyrics={lyrics}
          currentTime={player.currentTime}
          duration={player.duration}
          status={player.status}
          shuffle={player.shuffle}
          repeat={player.repeat}
          queue={player.queue}
          queueIndex={player.queueIndex}
          onClose={() => setIsRightSidebarOpen(false)}
          width={rightSidebarWidth}
          onWidthChange={setRightSidebarWidth}
          tab={rightSidebarTab}
          onTabChange={setRightSidebarTab}
          onPlayTrack={handlePlayTrack}
          onRemoveFromQueue={player.removeFromQueue}
          onSeek={player.seek}
          onTogglePlay={player.togglePlay}
          onPrevious={player.previous}
          onNext={player.next}
          onToggleShuffle={player.toggleShuffle}
          onCycleRepeat={player.cycleRepeat}
          onOpenFullScreen={() => setIsFullScreenOpen(true)}
        />
      )}

      {/* 5. Bottom Player Bar (Adapts between Mobile Floating Mini-Player and Desktop Fixed Bar) */}
      <BottomPlayer
        currentTrack={player.currentTrack}
        status={player.status}
        currentTime={player.currentTime}
        duration={player.duration}
        shuffle={player.shuffle}
        repeat={player.repeat}
        autoplay={player.autoplay}
        volume={player.volume}
        isMuted={player.isMuted}
        isRightSidebarOpen={isRightSidebarOpen}
        onTogglePlay={player.togglePlay}
        onPrevious={player.previous}
        onNext={player.next}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeat}
        onToggleAutoplay={player.toggleAutoplay}
        onSeek={player.seek}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onToggleRightSidebar={() => {
          setIsRightSidebarOpen((prev) => !prev);
          setRightSidebarTab('info');
        }}
        onOpenFullScreen={() => setIsFullScreenOpen(true)}
      />

      {/* 6. Mobile Bottom Navigation Bar (Hidden on desktop md: and up) */}
      <MobileNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      {/* Immersive Mobile & Full Screen Now Playing Modal (1:1 with iOS Spotify) */}
      <NowPlayingModal
        isOpen={isFullScreenOpen}
        onClose={() => setIsFullScreenOpen(false)}
        currentTrack={player.currentTrack}
        status={player.status}
        currentTime={player.currentTime}
        duration={player.duration}
        shuffle={player.shuffle}
        repeat={player.repeat}
        autoplay={player.autoplay}
        lyrics={lyrics}
        playlistContext="Liked Songs"
        onTogglePlay={player.togglePlay}
        onPrevious={player.previous}
        onNext={player.next}
        onToggleShuffle={player.toggleShuffle}
        onCycleRepeat={player.cycleRepeat}
        onToggleAutoplay={player.toggleAutoplay}
        onSeek={player.seek}
        queue={player.queue}
        queueIndex={player.queueIndex}
        onPlayIndex={player.playQueueIndex}
        onRemoveFromQueue={player.removeFromQueue}
        onClearQueue={player.clearUpcomingQueue}
        isFetchingRecommendations={player.isFetchingRecommendations}
        onOpenQueue={() => {
          if (window.innerWidth >= 1024) {
            setIsRightSidebarOpen(true);
            setRightSidebarTab('queue');
          }
        }}
      />

      {/* Unified OAuth Callback Modal (Handles both Spotify and YouTube redirects) */}
      {isProcessingAuth && (
        <UnifiedCallback
          onComplete={(targetTab = 'settings') => {
            setIsProcessingAuth(false);
            handleSelectTab(targetTab);
          }}
        />
      )}
    </div>
  );
};

export const AppRouter: React.FC = () => {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname.toLowerCase());

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname.toLowerCase());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (
    currentPath === '/policy' ||
    currentPath.startsWith('/policy/') ||
    currentPath === '/privacy' ||
    currentPath.startsWith('/privacy/')
  ) {
    return <PrivacyPolicyView />;
  }

  if (
    currentPath === '/serviesies' ||
    currentPath.startsWith('/serviesies/') ||
    currentPath === '/services' ||
    currentPath.startsWith('/services/') ||
    currentPath === '/terms' ||
    currentPath.startsWith('/terms/')
  ) {
    return <TermsOfServiceView />;
  }

  return <AppContent />;
};

export const App: React.FC = () => {
  const googleClientId =
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    '342355858238-dasleafjjfe1p4345jm2648l19sp9jml.apps.googleusercontent.com';

  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <ThemeProvider>
        <AppRouter />
      </ThemeProvider>
    </GoogleOAuthProvider>
  );
};

export default App;
