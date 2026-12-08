import React, { useState, useEffect } from 'react';
import {
  Heart,
  Music,
  Play,
  Clock,
  Plus,
  Loader2,
  RefreshCw,
  DownloadCloud,
  Download,
  MoreVertical,
  Search,
  List,
  BarChart3,
} from 'lucide-react';
import type { Track } from '../../types/music';
import {
  getRecentTracks,
  getRankedPlayHistory,
  PLAY_COUNTS_UPDATED_EVENT,
  getUserPlaylists as getLocalPlaylists,
  createPlaylist,
  getImportedPlaylists,
  type UserPlaylist,
  type PlayCountEntry,
} from '../../services/storageService';
import {
  isSpotifyAuthenticated,
  SPOTIFY_AUTH_UPDATED_EVENT,
} from '../../services/spotifyAuth';
import {
  getUserPlaylists as getSpotifyUserPlaylists,
  getPlaylistTracks as getSpotifyPlaylistTracks,
} from '../../services/spotifyApi';
import {
  isYouTubeAuthenticated,
  getUserYouTubePlaylists,
  getYouTubePlaylistTracks,
  YOUTUBE_AUTH_UPDATED_EVENT,
} from '../../services/youtubeApi';
import type { SpotifyPlaylist } from '../../types/spotify';
import type { YouTubePlaylist } from '../../types/youtube';
import { ImportModal } from '../modals/ImportModal';
import { useLikedSongs } from '../../hooks/useLikedSongs';
import { LikeButton } from '../common/LikeButton';

export interface LibraryViewProps {
  tracks: Track[];
  onPlayTrack: (track: Track, allTracks?: Track[], index?: number) => void;
  currentTrackId?: string;
  onSelectPlaylist?: (playlist: {
    id?: string;
    title: string;
    coverUrl?: string;
    tracks: Track[];
    description?: string;
    subtitle?: string;
    owner?: string;
  }) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  onPlayTrack,
  currentTrackId,
  onSelectPlaylist,
}) => {
  const { likedTracks } = useLikedSongs();
  const [tab, setTab] = useState<'liked' | 'recents' | 'playlists' | 'history'>('liked');
  const [recentTracks, setRecentTracks] = useState<Track[]>([]);
  const [rankedHistory, setRankedHistory] = useState<PlayCountEntry[]>([]);
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);

  // Spotify & YouTube Library State
  const [, setIsSpotifyAuth] = useState(isSpotifyAuthenticated());
  const [, setIsYouTubeAuth] = useState(isYouTubeAuthenticated());
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [youtubePlaylists, setYouTubePlaylists] = useState<YouTubePlaylist[]>([]);
  const [isLoadingProviders, setIsLoadingProviders] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [loadingPlaylistId, setLoadingPlaylistId] = useState<string | null>(null);
  const [selectedPlaylistTracks, setSelectedPlaylistTracks] = useState<{
    title: string;
    tracks: Track[];
    loading: boolean;
  } | null>(null);
  const [libraryFilterText, setLibraryFilterText] = useState('');
  const [isLibrarySearchOpen, setIsLibrarySearchOpen] = useState(false);

  const loadLocalData = () => {
    setRecentTracks(getRecentTracks());
    setRankedHistory(getRankedPlayHistory());
    setPlaylists(getLocalPlaylists());

    // Load cached Spotify playlists
    try {
      const rawSp = localStorage.getItem('bitchord_spotify_playlists');
      if (rawSp) setSpotifyPlaylists(JSON.parse(rawSp));
    } catch {
      // ignore
    }

    // Load cached YouTube playlists
    try {
      const rawYt = localStorage.getItem('bitchord_youtube_playlists');
      if (rawYt) setYouTubePlaylists(JSON.parse(rawYt));
    } catch {
      // ignore
    }
  };

  const syncProviderPlaylists = async () => {
    const spAuth = isSpotifyAuthenticated();
    const ytAuth = isYouTubeAuthenticated();
    setIsSpotifyAuth(spAuth);
    setIsYouTubeAuth(ytAuth);

    if (spAuth || ytAuth) {
      setIsLoadingProviders(true);
      try {
        if (spAuth) {
          const pls = await getSpotifyUserPlaylists(50);
          setSpotifyPlaylists(pls);
          localStorage.setItem('bitchord_spotify_playlists', JSON.stringify(pls));
        }
        if (ytAuth) {
          const ytPls = await getUserYouTubePlaylists();
          setYouTubePlaylists(ytPls);
          localStorage.setItem('bitchord_youtube_playlists', JSON.stringify(ytPls));
        }
      } catch (err) {
        console.warn('Failed to sync provider playlists:', err);
      } finally {
        setIsLoadingProviders(false);
      }
    }
  };

  useEffect(() => {
    loadLocalData();
    syncProviderPlaylists();

    const onRecentsChange = () => {
      setRecentTracks(getRecentTracks());
      setRankedHistory(getRankedPlayHistory());
    };
    const onPlayCountsChange = () => setRankedHistory(getRankedPlayHistory());
    const onPlaylistsChange = () => loadLocalData();

    window.addEventListener('bitchord_recents_updated', onRecentsChange);
    window.addEventListener(PLAY_COUNTS_UPDATED_EVENT, onPlayCountsChange);
    window.addEventListener('bitchord_playlists_updated', onPlaylistsChange);
    window.addEventListener(SPOTIFY_AUTH_UPDATED_EVENT, syncProviderPlaylists);
    window.addEventListener(YOUTUBE_AUTH_UPDATED_EVENT, syncProviderPlaylists);

    return () => {
      window.removeEventListener('bitchord_recents_updated', onRecentsChange);
      window.removeEventListener(PLAY_COUNTS_UPDATED_EVENT, onPlayCountsChange);
      window.removeEventListener('bitchord_playlists_updated', onPlaylistsChange);
      window.removeEventListener(SPOTIFY_AUTH_UPDATED_EVENT, syncProviderPlaylists);
      window.removeEventListener(YOUTUBE_AUTH_UPDATED_EVENT, syncProviderPlaylists);
    };
  }, []);

  // Open Liked Songs detail view without auto-playing
  const handleOpenLikedSongs = () => {
    if (likedTracks.length === 0) return;

    if (onSelectPlaylist) {
      onSelectPlaylist({
        id: 'liked-songs',
        title: 'Liked Songs',
        coverUrl: likedTracks[0]?.artworkUrl || '/default-cover.png',
        tracks: likedTracks,
        subtitle: 'Auto-playlist of your saved tracks',
        owner: 'You',
      });
    } else {
      setTab('liked');
      setSelectedPlaylistId(null);
      setSelectedPlaylistTracks(null);
    }
  };

  // Direct play Liked Songs (from explicit play button)
  const handleDirectPlayLikedSongs = () => {
    if (likedTracks.length === 0) return;
    onPlayTrack(likedTracks[0], likedTracks, 0);
  };

  // Open Spotify playlist detail view without auto-playing
  const handleOpenSpotifyPlaylist = async (pl: SpotifyPlaylist) => {
    // Check if pre-cached in imported playlists
    const cached = getImportedPlaylists().find((p) => p.sourceId === pl.id || p.id === pl.id);
    if (cached && cached.tracks.length > 0) {
      if (onSelectPlaylist) {
        onSelectPlaylist({
          id: pl.id,
          title: pl.name,
          coverUrl: pl.coverUrl,
          tracks: cached.tracks,
          owner: pl.ownerName || pl.owner,
        });
      }
      return;
    }

    setLoadingPlaylistId(pl.id);
    try {
      const tracks = await getSpotifyPlaylistTracks(pl.id);
      if (tracks.length > 0 && onSelectPlaylist) {
        onSelectPlaylist({
          id: pl.id,
          title: pl.name,
          coverUrl: pl.coverUrl,
          tracks,
          owner: pl.ownerName || pl.owner,
        });
      }
    } catch (err) {
      console.error('Failed to import tracks from Spotify playlist:', err);
    } finally {
      setLoadingPlaylistId(null);
    }
  };

  // Direct play Spotify playlist (from hover play button)
  const handleDirectPlaySpotifyPlaylist = async (pl: SpotifyPlaylist) => {
    const cached = getImportedPlaylists().find((p) => p.sourceId === pl.id || p.id === pl.id);
    if (cached && cached.tracks.length > 0) {
      onPlayTrack(cached.tracks[0]);
      return;
    }

    setLoadingPlaylistId(pl.id);
    try {
      const tracks = await getSpotifyPlaylistTracks(pl.id);
      if (tracks.length > 0) {
        onPlayTrack(tracks[0]);
      }
    } catch (err) {
      console.error('Failed to play Spotify playlist:', err);
    } finally {
      setLoadingPlaylistId(null);
    }
  };

  // Open YouTube playlist detail view without auto-playing
  const handleOpenYouTubePlaylist = async (pl: YouTubePlaylist) => {
    // Check if pre-cached in imported playlists
    const cached = getImportedPlaylists().find((p) => p.sourceId === pl.id || p.id === pl.id);
    if (cached && cached.tracks.length > 0) {
      if (onSelectPlaylist) {
        onSelectPlaylist({
          id: pl.id,
          title: pl.title,
          coverUrl: pl.thumbnailUrl,
          tracks: cached.tracks,
          owner: pl.channelTitle || 'YouTube',
        });
      }
      return;
    }

    setLoadingPlaylistId(pl.id);
    try {
      const tracks = await getYouTubePlaylistTracks(pl.id);
      if (tracks.length > 0 && onSelectPlaylist) {
        onSelectPlaylist({
          id: pl.id,
          title: pl.title,
          coverUrl: pl.thumbnailUrl,
          tracks,
          owner: pl.channelTitle || 'YouTube',
        });
      }
    } catch (err) {
      console.error('Failed to import tracks from YouTube playlist:', err);
    } finally {
      setLoadingPlaylistId(null);
    }
  };

  // Direct play YouTube playlist (from hover play button)
  const handleDirectPlayYouTubePlaylist = async (pl: YouTubePlaylist) => {
    const cached = getImportedPlaylists().find((p) => p.sourceId === pl.id || p.id === pl.id);
    if (cached && cached.tracks.length > 0) {
      onPlayTrack(cached.tracks[0]);
      return;
    }

    setLoadingPlaylistId(pl.id);
    try {
      const tracks = await getYouTubePlaylistTracks(pl.id);
      if (tracks.length > 0) {
        onPlayTrack(tracks[0]);
      }
    } catch (err) {
      console.error('Failed to play YouTube playlist:', err);
    } finally {
      setLoadingPlaylistId(null);
    }
  };

  // Prominent action button handler: Import via URL modal
  const handleImportFromProviders = () => {
    setIsImportModalOpen(true);
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    const pl = createPlaylist(newPlaylistName.trim());
    setNewPlaylistName('');
    setIsCreatingPlaylist(false);
    setSelectedPlaylistId(pl.id);
  };

  const selectedLocalPlaylist = playlists.find((p) => p.id === selectedPlaylistId);

  const displayedTracks =
    tab === 'liked'
      ? likedTracks
      : tab === 'recents'
      ? recentTracks
      : tab === 'history'
      ? rankedHistory.map((e) => e.track)
      : tab === 'playlists' && selectedPlaylistTracks
      ? selectedPlaylistTracks.tracks
      : tab === 'playlists' && selectedLocalPlaylist
      ? selectedLocalPlaylist.tracks
      : [];

  const filteredRankedHistory = libraryFilterText.trim()
    ? rankedHistory.filter(
        (entry) =>
          entry.track.title.toLowerCase().includes(libraryFilterText.toLowerCase()) ||
          entry.track.artists.some((a) =>
            a.name.toLowerCase().includes(libraryFilterText.toLowerCase())
          )
      )
    : rankedHistory;

  const filteredDisplayedTracks = libraryFilterText.trim()
    ? displayedTracks.filter(
        (t) =>
          t.title.toLowerCase().includes(libraryFilterText.toLowerCase()) ||
          t.artists.some((a) => a.name.toLowerCase().includes(libraryFilterText.toLowerCase()))
      )
    : displayedTracks;

  return (
    <div className="flex flex-col gap-5 pb-14 text-white select-none">
      {/* Header + Top-Right Download & Menu Buttons */}
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white leading-tight">
            Your Library
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleImportFromProviders}
              className="grid size-9 place-items-center rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-white transition-colors active:scale-95"
              title="Import playlist"
              aria-label="Import playlist"
            >
              <Download className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('navigate_tab', { detail: 'settings' }))
              }
              className="grid size-9 place-items-center rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-white transition-colors active:scale-95"
              title="Settings"
              aria-label="Settings"
            >
              <MoreVertical className="size-4.5" />
            </button>
          </div>
        </div>

        <p className="text-[13px] text-white/60 -mt-1.5">
          Personal music collection, liked songs, playlists, and history
        </p>

        {/* Full-Width Emerald Gradient Import Button */}
        <button
          type="button"
          onClick={handleImportFromProviders}
          className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#5bf08c] via-[#1ED760] to-[#1ab854] text-black text-[14px] font-bold flex items-center justify-center gap-2 shadow-lg hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
          title="Import playlist via Spotify or YouTube URL"
        >
          <DownloadCloud className="size-4.5 text-black" />
          <span>Import from Spotify / YouTube</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => {
            setTab('liked');
            setSelectedPlaylistId(null);
            setSelectedPlaylistTracks(null);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-bold transition-all shrink-0 active:scale-95 ${
            tab === 'liked'
              ? 'bg-[#1ED760] text-black shadow-sm'
              : 'bg-[#1e1e20] border border-white/[0.08] text-white/90 hover:bg-[#2a2a2d]'
          }`}
        >
          <Heart className="size-3.5 fill-current" />
          <span>Liked ({likedTracks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('recents');
            setSelectedPlaylistId(null);
            setSelectedPlaylistTracks(null);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all shrink-0 active:scale-95 ${
            tab === 'recents'
              ? 'bg-[#1ED760] text-black shadow-sm'
              : 'bg-[#1e1e20] border border-white/[0.08] text-white/90 hover:bg-[#2a2a2d]'
          }`}
        >
          <Clock className="size-3.5" />
          <span>Recents</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('playlists')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all shrink-0 active:scale-95 ${
            tab === 'playlists'
              ? 'bg-[#1ED760] text-black shadow-sm'
              : 'bg-[#1e1e20] border border-white/[0.08] text-white/90 hover:bg-[#2a2a2d]'
          }`}
        >
          <Music className="size-3.5" />
          <span>Playlists ({playlists.length + spotifyPlaylists.length + youtubePlaylists.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('history');
            setSelectedPlaylistId(null);
            setSelectedPlaylistTracks(null);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all shrink-0 active:scale-95 ${
            tab === 'history'
              ? 'bg-[#1ED760] text-black shadow-sm'
              : 'bg-[#1e1e20] border border-white/[0.08] text-white/90 hover:bg-[#2a2a2d]'
          }`}
        >
          <BarChart3 className="size-3.5" />
          <span>History</span>
        </button>
      </div>

      {/* 1. LIKED SONGS HERO CARD (Purple Wave Theme) */}
      <div
        onClick={handleOpenLikedSongs}
        className="group relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br from-[#371494] via-[#5d26d6] to-[#7e34f5] text-white shadow-xl cursor-pointer transition-all duration-300 hover:brightness-105 border border-white/10"
      >
        {/* Decorative Flowing Wave */}
        <svg
          className="pointer-events-none absolute -bottom-2 -right-4 w-[75%] h-[85%] opacity-45"
          viewBox="0 0 400 180"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0 140 C 80 110, 140 165, 220 110 C 290 60, 340 100, 400 40 L 400 180 L 0 180 Z"
            fill="url(#likedWaveGrad)"
          />
          <defs>
            <linearGradient id="likedWaveGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c084fc" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#e879f9" stopOpacity="0.7" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="grid size-13 sm:size-16 shrink-0 place-items-center rounded-xl bg-white/20 backdrop-blur-md shadow-inner text-white">
              <Heart className="size-6 sm:size-8 fill-white text-white drop-shadow-md" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                AUTO-PLAYLIST
              </span>
              <h2 className="text-[22px] sm:text-[26px] font-bold text-white tracking-tight leading-tight truncate">
                Liked Songs
              </h2>
              <p className="text-[12.5px] text-white/85 font-normal mt-0.5">
                {likedTracks.length} {likedTracks.length === 1 ? 'track' : 'tracks'} saved to local storage
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDirectPlayLikedSongs();
              }}
              disabled={likedTracks.length === 0}
              className={`grid size-10 place-items-center rounded-full bg-white/20 backdrop-blur-md text-white shadow-lg transition-all hover:scale-105 active:scale-95 ${
                likedTracks.length === 0 ? 'opacity-70' : 'hover:bg-[#1ED760] hover:text-black'
              }`}
              title="Play Liked Songs"
              aria-label="Play Liked Songs"
            >
              <Play className="size-4.5 fill-current ml-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. PLAYLISTS SHELF (Local, Added, Spotify & YouTube) */}
      {(playlists.length > 0 || spotifyPlaylists.length > 0 || youtubePlaylists.length > 0) && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Playlists
              </h2>
              <span className="text-xs text-spotify-subdued font-normal">
                ({playlists.length + spotifyPlaylists.length + youtubePlaylists.length})
              </span>
            </div>

            <button
              type="button"
              onClick={handleImportFromProviders}
              disabled={isLoadingProviders}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white transition-all active:scale-95"
            >
              {isLoadingProviders ? (
                <Loader2 className="size-3.5 animate-spin text-spotify-green" />
              ) : (
                <RefreshCw className="size-3.5" />
              )}
              <span>Import URL</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
            {/* Local / Normal Playlists (no provider tag) */}
            {playlists.map((pl) => (
              <div
                key={`local-pl-${pl.id}`}
                onClick={() => {
                  if (onSelectPlaylist) {
                    onSelectPlaylist({
                      id: pl.id,
                      title: pl.name,
                      coverUrl: pl.tracks[0]?.artworkUrl,
                      tracks: pl.tracks,
                      owner: 'You',
                    });
                  } else {
                    setTab('playlists');
                    setSelectedPlaylistId(pl.id);
                    setSelectedPlaylistTracks(null);
                  }
                }}
                className="group relative p-3 rounded-xl bg-[#181818] hover:bg-[#282828] border border-white/5 hover:border-white/10 cursor-pointer transition-all flex flex-col gap-2.5"
              >
                <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#242424] shadow-md">
                  {pl.tracks[0]?.artworkUrl ? (
                    <img
                      src={pl.tracks[0].artworkUrl}
                      alt={pl.name}
                      className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                      }}
                    />
                  ) : (
                    <div className="size-full grid place-items-center text-spotify-subdued">
                      <Music className="size-10" />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (pl.tracks.length > 0) {
                        onPlayTrack(pl.tracks[0]);
                      }
                    }}
                    className="absolute bottom-2 right-2 grid size-10 place-items-center rounded-full bg-spotify-green text-black shadow-xl opacity-0 group-hover:opacity-100 sm:translate-y-2 group-hover:translate-y-0 transition-all duration-200 hover:scale-105"
                    title={`Play ${pl.name}`}
                  >
                    <Play className="size-5 fill-current ml-0.5 text-black" />
                  </button>
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white truncate group-hover:text-spotify-green transition-colors">
                    {pl.name}
                  </h4>
                  <p className="text-[11px] text-spotify-subdued mt-0.5 truncate">
                    {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'} • Playlist
                  </p>
                </div>
              </div>
            ))}

            {/* Spotify Playlists */}
            {spotifyPlaylists.map((pl) => {
              const isLoadingThis = loadingPlaylistId === pl.id;
              return (
                <div
                  key={`sp-pl-${pl.id}`}
                  onClick={() => handleOpenSpotifyPlaylist(pl)}
                  className="group relative p-3 rounded-xl bg-[#181818] hover:bg-[#282828] border border-white/5 hover:border-white/10 cursor-pointer transition-all flex flex-col gap-2.5"
                >
                  <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#242424] shadow-md">
                    {pl.coverUrl ? (
                      <img
                        src={pl.coverUrl}
                        alt={pl.name}
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                        }}
                      />
                    ) : (
                      <div className="size-full grid place-items-center text-spotify-subdued">
                        <Music className="size-10" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 rounded-full bg-black/60 backdrop-blur-md px-1.5 py-0.5 text-[9px] font-bold text-[#1ed760] border border-white/10">
                      Spotify
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDirectPlaySpotifyPlaylist(pl);
                      }}
                      className="absolute bottom-2 right-2 grid size-10 place-items-center rounded-full bg-spotify-green text-black shadow-xl opacity-0 group-hover:opacity-100 sm:translate-y-2 group-hover:translate-y-0 transition-all duration-200 hover:scale-105"
                      title={`Play ${pl.name}`}
                    >
                      {isLoadingThis ? (
                        <Loader2 className="size-5 animate-spin text-black" />
                      ) : (
                        <Play className="size-5 fill-current ml-0.5 text-black" />
                      )}
                    </button>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate group-hover:text-spotify-green transition-colors">
                      {pl.name}
                    </h4>
                    <p className="text-[11px] text-spotify-subdued mt-0.5 truncate">
                      {pl.tracksTotal} tracks • {pl.ownerName || pl.owner || 'Spotify'}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* YouTube Playlists */}
            {youtubePlaylists.map((pl) => {
              const isLoadingThis = loadingPlaylistId === pl.id;
              return (
                <div
                  key={`yt-pl-${pl.id}`}
                  onClick={() => handleOpenYouTubePlaylist(pl)}
                  className="group relative p-3 rounded-xl bg-[#181818] hover:bg-[#282828] border border-white/5 hover:border-white/10 cursor-pointer transition-all flex flex-col gap-2.5"
                >
                  <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[#242424] shadow-md">
                    {pl.thumbnailUrl ? (
                      <img
                        src={pl.thumbnailUrl}
                        alt={pl.title}
                        className="size-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                        }}
                      />
                    ) : (
                      <div className="size-full grid place-items-center text-spotify-subdued">
                        <Music className="size-10" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 rounded-full bg-black/60 backdrop-blur-md px-1.5 py-0.5 text-[9px] font-bold text-red-400 border border-white/10">
                      YouTube
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDirectPlayYouTubePlaylist(pl);
                      }}
                      className="absolute bottom-2 right-2 grid size-10 place-items-center rounded-full bg-spotify-green text-black shadow-xl opacity-0 group-hover:opacity-100 sm:translate-y-2 group-hover:translate-y-0 transition-all duration-200 hover:scale-105"
                      title={`Play ${pl.title}`}
                    >
                      {isLoadingThis ? (
                        <Loader2 className="size-5 animate-spin text-black" />
                      ) : (
                        <Play className="size-5 fill-current ml-0.5 text-black" />
                      )}
                    </button>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate group-hover:text-spotify-green transition-colors">
                      {pl.title}
                    </h4>
                    <p className="text-[11px] text-spotify-subdued mt-0.5 truncate">
                      {pl.videoCount} videos • {pl.channelTitle || 'YouTube'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Playlist Creation Inline Form */}
      {isCreatingPlaylist && tab === 'playlists' && (
        <form
          onSubmit={handleCreatePlaylist}
          className="flex items-center gap-3 p-3.5 rounded-lg bg-[#242424] border border-spotify-green/40 shadow-lg"
        >
          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder="Enter playlist name..."
            autoFocus
            className="flex-1 rounded-md bg-[#181818] px-3.5 py-2 text-sm text-white placeholder-spotify-subdued border border-white/10 focus:outline-none focus:ring-1 focus:ring-spotify-green"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-spotify-green px-4 py-2 text-xs font-bold text-black hover:scale-105 active:scale-95 transition-transform"
          >
            <Plus className="size-4" />
            <span>Create</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreatingPlaylist(false)}
            className="rounded-full px-3 py-2 text-xs font-medium text-spotify-subdued hover:text-white transition-colors"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Track List Section (hidden when on Playlists tab with no inline playlist selected) */}
      {(tab !== 'playlists' || selectedLocalPlaylist || selectedPlaylistTracks) && (
      <div>
        <div className="flex items-center justify-between pb-3 text-white px-1">
          <div className="flex items-center gap-1.5 text-[17px]">
            <span className="font-bold text-white">
              {tab === 'liked'
                ? 'Liked Songs'
                : tab === 'recents'
                ? 'Recently Played'
                : tab === 'history'
                ? 'Listening History'
                : selectedPlaylistTracks
                ? selectedPlaylistTracks.title
                : selectedLocalPlaylist?.name || 'Playlist'}
            </span>
            <span className="text-white/55 font-normal">({filteredDisplayedTracks.length})</span>
          </div>

          <div className="flex items-center gap-3 text-white/75">
            <button
              type="button"
              onClick={() => setIsLibrarySearchOpen((prev) => !prev)}
              className="hover:text-white transition-colors"
              aria-label="Search in Library"
            >
              <Search className="size-4.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (filteredDisplayedTracks.length > 0) {
                  if (tab === 'liked') {
                    handleDirectPlayLikedSongs();
                  } else {
                    onPlayTrack(filteredDisplayedTracks[0]);
                  }
                }
              }}
              className="hover:text-white transition-colors"
              aria-label="List view"
            >
              <List className="size-4.5" />
            </button>
          </div>
        </div>

        {isLibrarySearchOpen && (
          <div className="mb-3 flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/10 px-3.5 py-2">
            <Search className="size-4 text-white/60 shrink-0" />
            <input
              type="text"
              value={libraryFilterText}
              onChange={(e) => setLibraryFilterText(e.target.value)}
              placeholder="Filter tracks..."
              className="w-full bg-transparent text-sm text-white placeholder:text-white/50 outline-none"
              autoFocus
            />
          </div>
        )}

        {filteredDisplayedTracks.length === 0 ? (
          <div className="relative overflow-hidden flex flex-col items-center justify-center p-12 text-center text-spotify-subdued rounded-2xl bg-[#161618] mt-1 border border-white/[0.08] shadow-lg">
            {/* Subtle Emerald Wave at Bottom */}
            <svg
              className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-24 opacity-45"
              viewBox="0 0 400 100"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M0 70 C 100 30, 180 95, 280 50 C 340 25, 375 55, 400 40 L 400 100 L 0 100 Z"
                fill="url(#emptyWaveGrad)"
              />
              <defs>
                <linearGradient id="emptyWaveGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.15" />
                  <stop offset="50%" stopColor="#1ed760" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.15" />
                </linearGradient>
              </defs>
            </svg>

            <div className="relative z-10 flex flex-col items-center">
              {tab === 'liked' ? (
                <>
                  <Heart className="size-11 mb-3 stroke-[2] text-[#1ED760]" />
                  <p className="text-[16px] font-bold text-white">No liked songs yet</p>
                  <p className="text-[12.5px] text-white/55 mt-1 max-w-xs">
                    Click the heart icon in the player or track list to add songs here.
                  </p>
                </>
              ) : tab === 'recents' || tab === 'history' ? (
                <>
                  <Clock className="size-11 mb-3 stroke-[1.75] text-white/40" />
                  <p className="text-[16px] font-bold text-white">No listening history</p>
                  <p className="text-[12.5px] text-white/55 mt-1 max-w-xs">
                    {tab === 'history'
                      ? 'Play songs to see your #1, #2, #3 most-listened rankings and play counts here.'
                      : 'Songs you play for more than 10 seconds will automatically appear here.'}
                  </p>
                </>
              ) : (
                <>
                  <Music className="size-11 mb-3 stroke-[1.75] text-white/40" />
                  <p className="text-[16px] font-bold text-white">Empty playlist</p>
                  <p className="text-[12.5px] text-white/55 mt-1 max-w-xs">
                    Add songs to this playlist from search or home feed.
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-white/5 mt-2 rounded-2xl bg-[#161618] border border-white/[0.08] overflow-hidden">
            {filteredDisplayedTracks.map((track, idx) => {
              const isCurrent = track.id === currentTrackId;
              const historyEntry = tab === 'history' ? filteredRankedHistory[idx] : null;
              const rank = idx + 1;
              return (
                <div
                  key={`${track.id}-${idx}`}
                  onClick={() => onPlayTrack(track, filteredDisplayedTracks, idx)}
                  className={`group flex items-center justify-between p-3 hover:bg-white/10 cursor-pointer transition-colors ${
                    isCurrent ? 'bg-white/10' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 pr-2 flex-1">
                    <span
                      className={`w-6 text-center text-xs font-bold tabular-nums shrink-0 ${
                        tab === 'history' && rank === 1
                          ? 'text-amber-400'
                          : tab === 'history' && rank === 2
                          ? 'text-zinc-200'
                          : tab === 'history' && rank === 3
                          ? 'text-amber-600'
                          : 'font-normal text-spotify-subdued'
                      }`}
                    >
                      {tab === 'history' ? `#${rank}` : rank}
                    </span>
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      className="size-11 rounded object-cover shrink-0 shadow-sm"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-sm font-semibold truncate ${
                            isCurrent ? 'text-spotify-green' : 'text-white'
                          }`}
                        >
                          {track.title}
                        </p>
                        {track.audioQuality && (
                          <span className="rounded bg-white/10 px-1.5 py-0.2 text-[9px] font-bold text-emerald-400 shrink-0">
                            {track.provider === 'youtube'
                              ? 'YT'
                              : track.audioQuality.includes('320')
                              ? '320k'
                              : 'AAC'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-spotify-subdued truncate mt-0.5">
                        {track.artists.map((a) => a.name).join(', ')} •{' '}
                        {track.album?.name || 'Single'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {historyEntry && (
                      <span className="rounded-full bg-white/[0.08] border border-white/[0.08] px-2 py-0.5 text-[11px] font-semibold text-spotify-green tabular-nums">
                        {historyEntry.count} {historyEntry.count === 1 ? 'play' : 'plays'}
                      </span>
                    )}
                    <LikeButton track={track} size="sm" />

                    <span className="text-xs text-spotify-subdued tabular-nums">
                      {Math.floor(track.durationSec / 60)}:
                      {(track.durationSec % 60).toString().padStart(2, '0')}
                    </span>

                    <button
                      type="button"
                      className="grid size-8 place-items-center rounded-full bg-white/10 text-white hover:bg-spotify-green hover:text-black transition-all shadow-xs"
                      aria-label="Play track"
                    >
                      <Play className="size-3.5 fill-current ml-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* URL-Based Playlist Import Modal */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportSuccess={() => loadLocalData()}
      />
    </div>
  );
};

export default LibraryView;
