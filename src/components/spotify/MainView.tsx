import React, { useState, useEffect } from 'react';
import {
  Play,
  Clock,
  Loader2,
  Search,
  X,
  History,
  Sparkles,
  Music,
  Radio,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import type { Track, ProviderSource } from '../../types/music';
import {
  getSearchHistory,
  addSearchHistory,
  removeSearchHistoryItem,
  clearSearchHistory,
  SEARCH_HISTORY_UPDATED_EVENT,
  type SearchHistoryItem,
} from '../../services/storageService';
import { HomeView } from '../views/HomeView';
import { LibraryView } from '../views/LibraryView';
import { SettingsView } from '../views/SettingsView';
import { PlaylistDetailView, type PlaylistDetailData } from '../views/PlaylistDetailView';
import { LikeButton } from '../common/LikeButton';
import { TrackOptionsMenu } from '../common/TrackOptionsMenu';

export type SelectedPlaylist = PlaylistDetailData;

interface MainViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, allTracks?: Track[], index?: number) => void;
  onPlayPlaylistTrack?: (track: Track, allTracks: Track[], index: number) => void;
  onAddToQueue?: (track: Track | Track[]) => void;
  onTogglePlay: () => void;
  activeTab: 'home' | 'search' | 'library' | 'settings';
  searchQuery: string;
  onSearchQueryChange?: (q: string) => void;
  searchResults: Track[];
  isSearching: boolean;
  sourceFilter: ProviderSource;
  onSourceFilterChange: (s: ProviderSource) => void;
  homeTracks: Track[];
  selectedPlaylist?: SelectedPlaylist | null;
  onClearSelectedPlaylist?: () => void;
  onSelectPlaylist?: (playlist: SelectedPlaylist) => void;
}


const EqualizerIcon: React.FC = () => (
  <div className="flex items-end justify-center gap-[2px] size-4">
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-1" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-2" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-3" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-4" />
  </div>
);



// Mobile & Desktop "Browse all" Atmospheric Cards (matching reference)
const BROWSE_CARDS = [
  {
    id: 'made-for-you',
    name: 'Made for you',
    query: 'Top Hits',
    gradient: 'linear-gradient(135deg, #2a0a3d 0%, #6d1b8f 65%, #a12cc9 100%)',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'new-releases',
    name: 'New releases',
    query: 'New Releases',
    gradient: 'linear-gradient(135deg, #3a0710 0%, #8f1126 65%, #b81d38 100%)',
    image: 'https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'charts',
    name: 'Charts',
    query: 'Trending Charts',
    gradient: 'linear-gradient(135deg, #07261f 0%, #0d5747 65%, #16856e 100%)',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'live-events',
    name: 'Live events',
    query: 'Live Concert',
    gradient: 'linear-gradient(135deg, #2e1d08 0%, #784c14 65%, #a86c1e 100%)',
    image: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'podcasts',
    name: 'Podcasts',
    query: 'Podcasts',
    gradient: 'linear-gradient(135deg, #1b0a33 0%, #4d1c87 65%, #7330bf 100%)',
    image: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'audiobooks',
    name: 'Audiobooks',
    query: 'Audiobooks',
    gradient: 'linear-gradient(135deg, #2b1b0a 0%, #6b471f 65%, #996932 100%)',
    image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'genres',
    name: 'Genres',
    query: 'Pop Hits',
    gradient: 'linear-gradient(135deg, #081e3b 0%, #12488f 65%, #1d6bc9 100%)',
    image: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'mood',
    name: 'Mood',
    query: 'Chill Mood',
    gradient: 'linear-gradient(135deg, #2b0f2e 0%, #7a2468 65%, #bd4077 100%)',
    image: 'https://images.unsplash.com/photo-1517483000871-1dbf64a6e1c6?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'discover',
    name: 'Discover',
    query: 'Discover Weekly',
    gradient: 'linear-gradient(135deg, #062115 0%, #0d5935 65%, #179e5e 100%)',
    image: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=400&auto=format&fit=crop&q=80',
  },
  {
    id: 'global',
    name: 'Global',
    query: 'Global Top 50',
    gradient: 'linear-gradient(135deg, #091826 0%, #173c5e 65%, #276094 100%)',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&auto=format&fit=crop&q=80',
  },
];

export const MainView: React.FC<MainViewProps> = ({
  currentTrack,
  isPlaying,
  onPlayTrack,
  onPlayPlaylistTrack,
  onAddToQueue,
  onTogglePlay,
  activeTab,
  searchQuery,
  onSearchQueryChange,
  searchResults,
  isSearching,
  homeTracks,
  selectedPlaylist,
  onClearSelectedPlaylist,
  onSelectPlaylist,
}) => {
  const [searchCategory, setSearchCategory] = useState<'all' | 'music' | 'podcasts' | 'audiobooks'>('all');
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() =>
    getSearchHistory()
  );

  useEffect(() => {
    const syncHistory = () => setSearchHistory(getSearchHistory());
    window.addEventListener(SEARCH_HISTORY_UPDATED_EVENT, syncHistory);
    return () => window.removeEventListener(SEARCH_HISTORY_UPDATED_EVENT, syncHistory);
  }, []);

  return (
    <main
      id="main-view"
      className="area-main-view relative flex-1 md:flex h-full flex-col rounded-panel md:rounded-2xl bg-[#121212] md:border md:border-white/[0.06] overflow-x-hidden overflow-y-auto text-white select-none"
    >
      {/* Ambient Top Gradient (Emerald Aurora on Mobile Search, Warm Olive otherwise) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{
          background:
            activeTab === 'search' || searchQuery
              ? 'radial-gradient(ellipse 110% 70% at 80% 0%, rgba(16, 163, 107, 0.42) 0%, rgba(12, 72, 52, 0.32) 45%, rgba(18, 18, 18, 0) 100%)'
              : 'radial-gradient(ellipse 110% 75% at 28% 0%, rgba(102, 92, 62, 0.5) 0%, rgba(44, 41, 30, 0.32) 48%, rgba(18, 18, 18, 0) 100%)',
        }}
      />

      {/* Main View Content: Extra pb-[172px] on mobile to clear mini-player and floating bottom nav */}
      <div className="relative z-10 flex flex-col gap-6 md:gap-8 px-4 pt-3 sm:p-4 md:p-6 pb-[172px] md:pb-6">
        {/* VIEW 0: Settings Tab */}
        {activeTab === 'settings' ? (
          <SettingsView />
        ) : selectedPlaylist ? (
          /* VIEW 1: Dedicated OG Spotify Playlist Detail View */
          <PlaylistDetailView
            playlist={selectedPlaylist}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayTrack={(track, allTracks, index) => {
              if (onPlayPlaylistTrack) {
                onPlayPlaylistTrack(track, allTracks, index);
              } else {
                onPlayTrack(track);
              }
            }}
            onAddToQueue={onAddToQueue}
            onTogglePlay={onTogglePlay}
            onBack={() => onClearSelectedPlaylist?.()}
          />
        ) : activeTab === 'library' && !searchQuery ? (
          <LibraryView
            tracks={homeTracks}
            onPlayTrack={onPlayTrack}
            currentTrackId={currentTrack?.id}
            onSelectPlaylist={onSelectPlaylist}
          />
        ) : activeTab === 'search' || searchQuery ? (
          /* VIEW 3: Search Results Mode */
          <section className="flex flex-col gap-5 pt-1">
            {/* Search Header (Mobile + Desktop) */}
            <div className="flex flex-col gap-4 pt-1">
              <div>
                <h1 className="text-[32px] font-bold tracking-tight text-white leading-tight">
                  Search
                </h1>
                <p className="text-[14.5px] text-white/60 mt-0.5">
                  Find your next favorite
                </p>
              </div>

              {/* Translucent Glass Search Bar */}
              <div className="flex items-center gap-3 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/[0.18] px-4 py-3 shadow-lg max-w-2xl">
                <Search className="size-5 text-white/80 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange?.(e.target.value)}
                  placeholder="What do you want to listen to?"
                  className="w-full bg-transparent text-[15px] text-white placeholder:text-white/60 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange?.('')}
                    className="text-white/65 hover:text-white shrink-0"
                    aria-label="Clear search"
                  >
                    <X className="size-4.5" />
                  </button>
                )}
              </div>

              {/* Icon Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                {(
                  [
                    { id: 'all', label: 'All', icon: Sparkles },
                    { id: 'music', label: 'Music', icon: Music },
                    { id: 'podcasts', label: 'Podcasts', icon: Radio },
                    { id: 'audiobooks', label: 'Audiobooks', icon: BookOpen },
                  ] as const
                ).map((pill) => {
                  const Icon = pill.icon;
                  const isActive = searchCategory === pill.id;
                  return (
                    <button
                      key={`search-pill-${pill.id}`}
                      type="button"
                      onClick={() => setSearchCategory(pill.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] shrink-0 transition-all active:scale-95 ${
                        isActive
                          ? 'bg-white text-black font-semibold shadow-sm'
                          : 'bg-white/[0.09] border border-white/[0.08] text-white/90 font-medium backdrop-blur-md hover:bg-white/[0.15]'
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span>{pill.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {isSearching ? (
              <div className="flex flex-col items-center justify-center p-16 text-spotify-subdued">
                <Loader2 className="size-8 animate-spin text-spotify-green mb-3" />
                <p className="text-sm font-medium">Searching music catalogs...</p>
              </div>
            ) : searchResults.length === 0 ? (
              !searchQuery ? (
                <div className="flex flex-col gap-6 pt-1">
                  {/* Recent Searches (PC + Mobile) */}
                  {searchHistory.length > 0 && (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                          Recent searches
                        </h2>
                        <button
                          type="button"
                          onClick={() => clearSearchHistory()}
                          className="text-xs font-semibold text-spotify-subdued hover:text-white transition-colors"
                        >
                          Clear all
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {searchHistory.map((item) => (
                          <div
                            key={`${item.track?.id || item.query}-${item.timestamp}`}
                            onClick={() => {
                              if (item.track) {
                                onPlayTrack(item.track);
                              } else {
                                onSearchQueryChange?.(item.query);
                              }
                            }}
                            className="group flex items-center gap-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] p-2.5 cursor-pointer transition-colors"
                          >
                            {item.track?.artworkUrl ? (
                              <img
                                src={item.track.artworkUrl}
                                alt={item.track.title}
                                className="size-11 rounded-md object-cover shrink-0 bg-zinc-800"
                              />
                            ) : (
                              <div className="grid size-11 place-items-center rounded-full bg-white/10 text-spotify-subdued shrink-0">
                                <History className="size-5" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-white">
                                {item.track ? item.track.title : item.query}
                              </p>
                              <p className="truncate text-xs text-spotify-subdued">
                                {item.track
                                  ? `${item.track.artists.map((a) => a.name).join(', ')} • "${item.query}"`
                                  : 'Search query'}
                              </p>
                            </div>

                            {item.track && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onPlayTrack(item.track!);
                                }}
                                className="grid size-8 place-items-center rounded-full bg-spotify-green text-black opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                                aria-label={`Play ${item.track.title}`}
                              >
                                <Play className="size-3.5 fill-current ml-0.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSearchHistoryItem(item.query);
                              }}
                              className="grid size-7 place-items-center rounded-full text-spotify-subdued hover:text-white hover:bg-white/10 shrink-0 transition-colors"
                              aria-label={`Remove ${item.query} from search history`}
                            >
                              <X className="size-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* "Browse all" Atmospheric Cards Grid (Mobile & Desktop 1:1 Reference Match) */}
                  <div className="flex flex-col gap-3.5">
                    <h2 className="text-[18px] sm:text-[20px] font-bold tracking-tight text-white">
                      Browse all
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                      {BROWSE_CARDS.map((card) => (
                        <div
                          key={`browse-card-${card.id}`}
                          onClick={() => onSearchQueryChange?.(card.query)}
                          className="group relative h-[86px] sm:h-[104px] rounded-2xl p-3.5 overflow-hidden cursor-pointer select-none hover:scale-[1.02] active:scale-[0.97] transition-transform border border-white/[0.08] shadow-lg"
                          style={{ background: card.gradient }}
                        >
                          <img
                            src={card.image}
                            alt=""
                            loading="lazy"
                            className="absolute inset-0 size-full object-cover opacity-45 mix-blend-luminosity transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            className="absolute inset-0 opacity-75"
                            style={{ background: card.gradient }}
                          />
                          <h3 className="relative z-10 text-[15px] font-bold text-white tracking-tight leading-snug">
                            {card.name}
                          </h3>
                          <div className="absolute bottom-2.5 right-2.5 z-10 grid size-7 place-items-center rounded-full border border-white/45 bg-black/25 backdrop-blur-sm text-white group-hover:bg-white group-hover:text-black transition-colors">
                            <ArrowRight className="size-3.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-16 text-center text-spotify-subdued">
                  <p className="text-lg font-bold text-white">No results found for "{searchQuery}"</p>
                  <p className="text-sm mt-1">
                    Try searching with different keywords or switch provider sources.
                  </p>
                </div>
              )
            ) : (
              /* Spotify Tracklist Table */
              <div className="flex flex-col">
                <div className="grid grid-cols-[16px_1fr_auto] items-center gap-3 sm:gap-4 px-2 sm:px-4 py-2 border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-spotify-subdued">
                  <span className="text-center">#</span>
                  <span>Title</span>
                  <div className="flex justify-end pr-1">
                    <Clock className="size-4" />
                  </div>
                </div>

                <div className="flex flex-col divide-y divide-transparent mt-1">
                  {searchResults.map((track, idx) => {
                    const isCurrent = track.id === currentTrack?.id;
                    return (
                      <div
                        key={track.id}
                        onClick={() => {
                          addSearchHistory(searchQuery || track.title, track);
                          onPlayTrack(track);
                        }}
                        className={`group grid grid-cols-[16px_1fr_auto] items-center gap-3 sm:gap-4 px-2 sm:px-4 py-2.5 rounded-md hover:bg-white/10 cursor-pointer transition-colors ${isCurrent ? 'bg-white/10' : ''
                          }`}
                      >
                        <div className="flex justify-center items-center">
                          {isCurrent && isPlaying ? (
                            <div className="group-hover:hidden">
                              <EqualizerIcon />
                            </div>
                          ) : (
                            <span
                              className={`text-sm font-medium group-hover:hidden ${isCurrent ? 'text-spotify-green font-bold' : 'text-spotify-subdued'
                                }`}
                            >
                              {idx + 1}
                            </span>
                          )}
                          <Play className="size-4 fill-current ml-0.5 text-white hidden group-hover:block" />
                        </div>

                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={track.artworkUrl}
                            alt=""
                            className="size-10 rounded object-cover shrink-0 shadow-xs"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-sm font-semibold ${isCurrent ? 'text-spotify-green' : 'text-white'
                                }`}
                            >
                              {track.title}
                            </p>
                            <p className="truncate text-xs text-spotify-subdued">
                              {track.artists.map((a) => a.name).join(', ')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 sm:gap-3 text-right text-xs text-spotify-subdued tabular-nums shrink-0">
                          <LikeButton track={track} size="sm" className="hidden md:grid" />
                          <span className="w-10 text-right">
                            {Math.floor(track.durationSec / 60)}:
                            {(track.durationSec % 60).toString().padStart(2, '0')}
                          </span>
                          <TrackOptionsMenu track={track} onAddToQueue={onAddToQueue} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        ) : (
          /* VIEW 4: Dynamic Production Home Feed */
          <HomeView
            onPlayTrack={onPlayTrack}
            onPlayPlaylistTrack={onPlayPlaylistTrack}
            currentTrackId={currentTrack?.id}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            onSelectPlaylist={onSelectPlaylist}
          />
        )}
      </div>
    </main>
  );
};
