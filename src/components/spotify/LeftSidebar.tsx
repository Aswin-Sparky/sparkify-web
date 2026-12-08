import React, { useState, useEffect } from 'react';
import {
  Library,
  Plus,
  Search,
  ListFilter,
  Heart,
  Pin,
  Music,
  Loader2,
  House,
} from 'lucide-react';
import type { Track } from '../../types/music';
import {
  getUserPlaylists,
  createPlaylist,
  type UserPlaylist,
} from '../../services/storageService';
import {
  isSpotifyAuthenticated,
  SPOTIFY_AUTH_UPDATED_EVENT,
} from '../../services/spotifyAuth';
import {
  getLikedSongs as getSpotifyLikedSongs,
  getUserPlaylists as getSpotifyUserPlaylists,
  getPlaylistTracks as getSpotifyPlaylistTracks,
} from '../../services/spotifyApi';
import type { SpotifyPlaylist } from '../../types/spotify';
import { useLikedSongs } from '../../hooks/useLikedSongs';

interface LeftSidebarProps {
  onPlayTrack: (track: Track) => void;
  currentTrackId?: string;
  onSelectPlaylist?: (playlistName: string, tracks: Track[]) => void;
  width: number;
  onWidthChange: (w: number) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  activeTab?: 'home' | 'search' | 'library' | 'settings';
  onSelectTab?: (tab: 'home' | 'search' | 'library' | 'settings') => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  onPlayTrack,
  onSelectPlaylist,
  width,
  onWidthChange,
  isCollapsed,
  onToggleCollapse,
  activeTab = 'home',
  onSelectTab,
}) => {
  const [filter, setFilter] = useState<'all' | 'playlists' | 'albums' | 'artists'>('playlists');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const { likedTracks } = useLikedSongs();
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  // Spotify Auth & Data
  const [isSpotifyAuth, setIsSpotifyAuth] = useState(isSpotifyAuthenticated());
  const [spotifyLikedSongs, setSpotifyLikedSongs] = useState<Track[]>([]);
  const [spotifyPlaylists, setSpotifyPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [isLoadingSpotify, setIsLoadingSpotify] = useState(false);
  const [loadingPlaylistId, setLoadingPlaylistId] = useState<string | null>(null);

  const refreshData = () => {
    setPlaylists(getUserPlaylists());
  };

  const syncSpotifyLibrary = async () => {
    const auth = isSpotifyAuthenticated();
    setIsSpotifyAuth(auth);

    if (auth) {
      setIsLoadingSpotify(true);
      try {
        const [likes, pls] = await Promise.allSettled([
          getSpotifyLikedSongs(50),
          getSpotifyUserPlaylists(50),
        ]);
        if (likes.status === 'fulfilled') {
          setSpotifyLikedSongs(likes.value);
        }
        if (pls.status === 'fulfilled') {
          setSpotifyPlaylists(pls.value);
        }
      } catch (err) {
        console.warn('Failed to load Spotify library:', err);
      } finally {
        setIsLoadingSpotify(false);
      }
    } else {
      setSpotifyLikedSongs([]);
      setSpotifyPlaylists([]);
    }
  };

  useEffect(() => {
    refreshData();
    syncSpotifyLibrary();

    window.addEventListener('bitchord_likes_updated', refreshData);
    window.addEventListener('bitchord_playlists_updated', refreshData);
    window.addEventListener(SPOTIFY_AUTH_UPDATED_EVENT, syncSpotifyLibrary);

    return () => {
      window.removeEventListener('bitchord_likes_updated', refreshData);
      window.removeEventListener('bitchord_playlists_updated', refreshData);
      window.removeEventListener(SPOTIFY_AUTH_UPDATED_EVENT, syncSpotifyLibrary);
    };
  }, []);

  const handleSpotifyPlaylistClick = async (pl: SpotifyPlaylist) => {
    setLoadingPlaylistId(pl.id);
    try {
      const tracks = await getSpotifyPlaylistTracks(pl.id);
      if (tracks.length > 0) {
        onSelectPlaylist?.(pl.name, tracks);
      }
    } catch (err) {
      console.error('Failed to load playlist tracks:', err);
    } finally {
      setLoadingPlaylistId(null);
    }
  };

  // Split-pane Drag Resizer Handler
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = width;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.max(220, Math.min(500, startWidth + delta));
      onWidthChange(newWidth);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    createPlaylist(newPlaylistName.trim());
    setNewPlaylistName('');
    setIsCreatingPlaylist(false);
    refreshData();
  };

  return (
    <aside
      className="area-left-sidebar relative hidden md:flex h-full flex-col rounded-2xl bg-[#121212] overflow-hidden text-white select-none transition-[width] duration-150 border border-white/[0.06]"
      style={{ width: isCollapsed ? '72px' : `${width}px` }}
      aria-label="Your Library"
    >
      {/* Top Primary Navigation Stack (Home, Search, Your Library) */}
      <div className="shrink-0 px-2.5 pt-2.5 pb-2 flex flex-col gap-0.5 border-b border-white/[0.06]">
        <button
          type="button"
          onClick={() => onSelectTab?.('home')}
          className={`flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-colors ${
            activeTab === 'home'
              ? 'bg-white/[0.08] text-white font-semibold'
              : 'text-white/65 hover:text-white hover:bg-white/[0.04] font-medium'
          }`}
        >
          <House className={`size-5 shrink-0 ${activeTab === 'home' ? 'fill-white' : ''}`} />
          {!isCollapsed && <span>Home</span>}
        </button>

        <button
          type="button"
          onClick={() => onSelectTab?.('search')}
          className={`flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-colors ${
            activeTab === 'search'
              ? 'bg-white/[0.08] text-white font-semibold'
              : 'text-white/65 hover:text-white hover:bg-white/[0.04] font-medium'
          }`}
        >
          <Search className="size-5 shrink-0" />
          {!isCollapsed && <span>Search</span>}
        </button>

        <button
          type="button"
          onClick={() => onSelectTab?.('library')}
          className={`flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-colors ${
            activeTab === 'library'
              ? 'bg-white/[0.08] text-white font-semibold'
              : 'text-white/65 hover:text-white hover:bg-white/[0.04] font-medium'
          }`}
        >
          <Library className="size-5 shrink-0" />
          {!isCollapsed && <span>Your Library</span>}
        </button>
      </div>

      {/* Your Library Header */}
      <div className="shrink-0 px-4 pt-3 pb-2">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
            title="Collapse or expand Your Library"
          >
            {!isCollapsed && (
              <span className="text-[15px] font-bold text-white tracking-tight">
                Your Library
              </span>
            )}
            {isCollapsed && <Library className="size-5 shrink-0" />}
          </button>

          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsCreatingPlaylist((prev) => !prev)}
              className="grid size-7 place-items-center rounded-full bg-white/[0.08] text-white/80 hover:text-white hover:bg-white/[0.14] transition-colors"
              title="Create playlist or folder"
            >
              <Plus className="size-4" />
            </button>
          )}
        </div>

        {/* Filter Pills (Green active pill matching reference) */}
        {!isCollapsed && (
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(['playlists', 'albums', 'artists'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(filter === cat ? 'all' : cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-all shrink-0 ${
                  filter === cat
                    ? 'bg-[#1ED760] text-black'
                    : 'bg-white/[0.08] text-white/85 hover:bg-white/[0.14]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Create playlist quick inline form */}
        {isCreatingPlaylist && !isCollapsed && (
          <form onSubmit={handleCreate} className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="Playlist name..."
              autoFocus
              className="flex-1 rounded-md bg-[#242424] px-2.5 py-1.5 text-xs text-white placeholder:text-spotify-muted focus:outline-none focus:ring-1 focus:ring-white/40"
            />
            <button
              type="submit"
              className="rounded-md bg-spotify-green px-2.5 py-1.5 text-xs font-bold text-black hover:bg-spotify-green-hover"
            >
              Add
            </button>
          </form>
        )}
      </div>

      {/* Search & Sort Controls */}
      {!isCollapsed && (
        <div className="flex items-center justify-between px-3 py-1 text-xs text-spotify-subdued">
          <div className="flex items-center gap-1.5 flex-1 mr-2">
            <button
              type="button"
              onClick={() => setIsSearching((prev) => !prev)}
              className="grid size-7 place-items-center rounded-full hover:text-white hover:bg-white/10 transition-colors"
              title="Search in Your Library"
            >
              <Search className="size-4" />
            </button>
            {isSearching && (
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in Library"
                autoFocus
                className="w-full bg-[#242424] rounded-md px-2 py-1 text-xs text-white focus:outline-none"
              />
            )}
          </div>

          <div className="flex items-center gap-1 cursor-pointer hover:text-white hover:scale-105 transition-all shrink-0">
            <span>Recents</span>
            <ListFilter className="size-3.5" />
          </div>
        </div>
      )}

      {/* Scrollable Playlist & Items List */}
      <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
        {/* Loading Spotify Indicator */}
        {isLoadingSpotify && !isCollapsed && (
          <div className="flex items-center gap-2 p-2 text-xs text-spotify-subdued">
            <Loader2 className="size-4 animate-spin text-spotify-green" />
            <span>Syncing Spotify library...</span>
          </div>
        )}

        {/* Pinned: Liked Songs (Spotify Liked Songs if logged in, local fallback otherwise) */}
        {(() => {
          const songsToUse = isSpotifyAuth && spotifyLikedSongs.length > 0 ? spotifyLikedSongs : likedTracks;
          const isFromSpotify = isSpotifyAuth && spotifyLikedSongs.length > 0;
          return (
            <div
              onClick={() => {
                if (songsToUse.length > 0) {
                  onSelectPlaylist?.('Liked Songs', songsToUse);
                }
              }}
              className="group flex items-center gap-3 p-2 rounded-md hover:bg-white/10 cursor-pointer transition-colors"
            >
              <div className="grid size-12 shrink-0 place-items-center rounded-md bg-gradient-to-br from-indigo-700 via-purple-600 to-emerald-400 text-white shadow-sm">
                <Heart className="size-5 fill-current" />
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white group-hover:text-spotify-green transition-colors">
                    Liked Songs
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-spotify-subdued mt-0.5">
                    <Pin className="size-3 text-spotify-green fill-current" />
                    <span>
                      {songsToUse.length} songs {isFromSpotify ? '• Spotify' : ''}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Genuine Spotify User Playlists (when authenticated) */}
        {isSpotifyAuth &&
          spotifyPlaylists.map((pl) => (
            <div
              key={`sp-pl-${pl.id}`}
              onClick={() => handleSpotifyPlaylistClick(pl)}
              className="group flex items-center gap-3 p-2 rounded-md hover:bg-white/10 cursor-pointer transition-colors"
            >
              {pl.coverUrl ? (
                <img
                  src={pl.coverUrl}
                  alt={pl.name}
                  className="size-12 shrink-0 rounded-md object-cover shadow-xs"
                />
              ) : (
                <div className="grid size-12 shrink-0 place-items-center rounded-md bg-[#242424] text-spotify-subdued group-hover:text-white">
                  <Music className="size-5" />
                </div>
              )}
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white group-hover:text-spotify-green transition-colors">
                    {pl.name}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-spotify-subdued mt-0.5">
                    {loadingPlaylistId === pl.id ? (
                      <span className="text-spotify-green flex items-center gap-1">
                        <Loader2 className="size-3 animate-spin" /> Loading tracks...
                      </span>
                    ) : (
                      <span>Playlist • {pl.tracksTotal} songs • Spotify</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

        {/* Local User Playlists */}
        {playlists.map((pl) => (
          <div
            key={pl.id}
            onClick={() => {
              if (pl.tracks.length > 0) {
                onSelectPlaylist?.(pl.name, pl.tracks);
                onPlayTrack(pl.tracks[0]);
              }
            }}
            className="group flex items-center gap-3 p-2 rounded-md hover:bg-white/10 cursor-pointer transition-colors"
          >
            <div className="grid size-12 shrink-0 place-items-center rounded-md bg-[#242424] text-spotify-subdued group-hover:text-white">
              <Music className="size-5" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white group-hover:text-spotify-green transition-colors">
                  {pl.name}
                </p>
                <p className="truncate text-xs text-spotify-subdued mt-0.5">
                  Playlist • {pl.tracks.length} songs
                </p>
              </div>
            )}
          </div>
        ))}

        {/* Curated Spotify Mixes */}
        {[
          {
            title: 'Top Hits 2026',
            author: 'Spotify',
            img: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80',
          },
          {
            title: 'Chill Vibes & Beats',
            author: 'Spotify',
            img: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format&fit=crop&q=80',
          },
          {
            title: 'Deep Focus Instrumental',
            author: 'Spotify',
            img: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80',
          },
          {
            title: 'Discover Weekly',
            author: 'Made for you',
            img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&auto=format&fit=crop&q=80',
          },
        ].map((item, i) => (
          <div
            key={`mix-${i}`}
            className="group flex items-center gap-3 p-2 rounded-md hover:bg-white/10 cursor-pointer transition-colors"
          >
            <img
              src={item.img}
              alt={item.title}
              className="size-12 shrink-0 rounded-md object-cover shadow-xs"
            />
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white group-hover:text-spotify-green transition-colors">
                  {item.title}
                </p>
                <p className="truncate text-xs text-spotify-subdued mt-0.5">
                  Playlist • {item.author}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer Legal links (OG Spotify style) */}
      {!isCollapsed && (
        <div className="px-4 py-3 border-t border-white/5 text-[11px] text-spotify-subdued flex flex-wrap gap-x-3 gap-y-1">
          <a href="/policy" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="/serviesies" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">YouTube Terms</a>
        </div>
      )}

      {/* Split-pane Resizer Handle */}
      {!isCollapsed && (
        <div
          onMouseDown={handleMouseDown}
          className="absolute top-0 right-0 bottom-0 w-2 cursor-col-resize hover:bg-white/20 transition-colors z-20 group"
          title="Drag to resize library"
        >
          <div className="h-full w-[1px] bg-transparent group-hover:bg-white/40 ml-auto" />
        </div>
      )}
    </aside>
  );
};
