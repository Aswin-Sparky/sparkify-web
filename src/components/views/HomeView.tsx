import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Play,
  Pause,
  Plus,
  Heart,
  DownloadCloud,
  MoreHorizontal,
  Check,
  ChevronRight,
} from 'lucide-react';
import type { Track } from '../../types/music';
import { useLikedSongs } from '../../hooks/useLikedSongs';
import { usePlayHistory } from '../../hooks/usePlayHistory';
import { getSimilarTracks } from '../../services/musicService';
import {
  searchJioSaavn,
  getTrendingOrTopCharts as getJioSaavnTrending,
} from '../../services/jiosaavn';
import {
  isSpotifyAuthenticated,
  SPOTIFY_AUTH_UPDATED_EVENT,
} from '../../services/spotifyAuth';
import {
  getUserPlaylists as getSpotifyPlaylists,
} from '../../services/spotifyApi';
import {
  isYouTubeAuthenticated,
  getUserYouTubePlaylists,
  getYouTubeRecommendations as getYouTubeUserRecommendations,
  YOUTUBE_AUTH_UPDATED_EVENT,
} from '../../services/youtubeApi';
import {
  getUserPlaylists as getLocalPlaylists,
  getImportedPlaylists,
  getSearchHistory,
  SEARCH_HISTORY_UPDATED_EVENT,
  createPlaylist,
  addTrackToPlaylist,
  deleteUserPlaylist,
  type UserPlaylist,
  type ImportedPlaylist,
  type SearchHistoryItem,
} from '../../services/storageService';
import type { SpotifyPlaylist } from '../../types/spotify';
import type { YouTubePlaylist } from '../../types/youtube';
import { ImportModal } from '../modals/ImportModal';

export interface HomeViewProps {
  onPlayTrack: (track: Track, allTracks?: Track[], index?: number) => void;
  onPlayPlaylistTrack?: (track: Track, allTracks: Track[], index: number) => void;
  currentTrackId?: string;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onSelectPlaylist?: (playlist: {
    id?: string;
    title: string;
    coverUrl?: string;
    tracks: Track[];
    subtitle?: string;
    owner?: string;
  }) => void;
}

// Keep Recommended Songs constant for the current page session; only refresh on page reload
let cachedSessionRecommendations: Track[] | null = null;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeView: React.FC<HomeViewProps> = ({
  onPlayTrack,
  onPlayPlaylistTrack,
  currentTrackId,
  isPlaying = false,
  onTogglePlay,
  onSelectPlaylist,
}) => {
  const { likedTracks, toggleLike } = useLikedSongs();
  const { recentlyPlayed } = usePlayHistory();
  const [mobileCategory, setMobileCategory] = useState<'all' | 'music' | 'podcasts' | 'audiobooks'>('all');
  const desktopCarouselRef = useRef<HTMLDivElement | null>(null);

  const handleOpenLikedSongs = () => {
    onSelectPlaylist?.({
      id: 'liked-songs',
      title: 'Liked Songs',
      coverUrl: likedTracks[0]?.artworkUrl || '/default-cover.png',
      tracks: likedTracks,
      subtitle: 'Auto-playlist of your saved tracks',
      owner: 'You',
    });
  };

  const handlePlayLikedSongs = () => {
    if (likedTracks.length === 0) {
      handleOpenLikedSongs();
      return;
    }
    handlePlayRowSong(likedTracks[0], likedTracks, 0);
  };

  // Helper to play a row track with the full row queue and clicked track index
  const handlePlayRowSong = (track: Track, rowTracks: Track[], index: number) => {
    if (onPlayPlaylistTrack) {
      onPlayPlaylistTrack(track, rowTracks, index);
    } else {
      onPlayTrack(track, rowTracks, index);
    }
  };

  // Unified Playlists State
  const [, setSpotifyPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [, setYouTubePlaylists] = useState<YouTubePlaylist[]>([]);
  const [localPlaylists, setLocalPlaylists] = useState<UserPlaylist[]>([]);
  const [importedList, setImportedList] = useState<ImportedPlaylist[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() =>
    getSearchHistory()
  );
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Content Rows State
  const [trendingTracks, setTrendingTracks] = useState<Track[]>([]);
  const [isLoadingTrending, setIsLoadingTrending] = useState(true);

  const [newReleases, setNewReleases] = useState<Track[]>([]);
  const [, setIsLoadingNewReleases] = useState(true);

  const [madeForYou, setMadeForYou] = useState<Track[]>(() => cachedSessionRecommendations || []);
  const [isLoadingMadeForYou, setIsLoadingMadeForYou] = useState(() => !cachedSessionRecommendations);
  const [, setSeedTrack] = useState<Track | null>(null);

  // Load stored playlists & sync APIs
  const loadPlaylists = async () => {
    setLocalPlaylists(getLocalPlaylists());
    setImportedList(getImportedPlaylists());

    // Cached Spotify playlists
    try {
      const rawSp = localStorage.getItem('bitchord_spotify_playlists');
      if (rawSp) setSpotifyPlaylists(JSON.parse(rawSp));
    } catch {
      // ignore
    }

    // Cached YouTube playlists
    try {
      const rawYt = localStorage.getItem('bitchord_youtube_playlists');
      if (rawYt) setYouTubePlaylists(JSON.parse(rawYt));
    } catch {
      // ignore
    }

    // Auto-fetch if authenticated and nothing cached
    if (isSpotifyAuthenticated()) {
      getSpotifyPlaylists(20)
        .then((pls) => {
          if (pls.length > 0) {
            setSpotifyPlaylists(pls);
            localStorage.setItem('bitchord_spotify_playlists', JSON.stringify(pls));
          }
        })
        .catch(() => {});
    }

    if (isYouTubeAuthenticated()) {
      getUserYouTubePlaylists()
        .then((pls) => {
          if (pls.length > 0) {
            setYouTubePlaylists(pls);
            localStorage.setItem('bitchord_youtube_playlists', JSON.stringify(pls));
          }
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadPlaylists();

    const onSpotifyAuth = () => loadPlaylists();
    const onYouTubeAuth = () => loadPlaylists();
    const onPlaylistsChange = () => {
      setLocalPlaylists(getLocalPlaylists());
      setImportedList(getImportedPlaylists());
      try {
        const rawSp = localStorage.getItem('bitchord_spotify_playlists');
        if (rawSp) setSpotifyPlaylists(JSON.parse(rawSp));
        const rawYt = localStorage.getItem('bitchord_youtube_playlists');
        if (rawYt) setYouTubePlaylists(JSON.parse(rawYt));
      } catch {
        // ignore
      }
    };

    const onSearchHistoryChange = () => setSearchHistory(getSearchHistory());

    window.addEventListener(SPOTIFY_AUTH_UPDATED_EVENT, onSpotifyAuth);
    window.addEventListener(YOUTUBE_AUTH_UPDATED_EVENT, onYouTubeAuth);
    window.addEventListener('bitchord_playlists_updated', onPlaylistsChange);
    window.addEventListener(SEARCH_HISTORY_UPDATED_EVENT, onSearchHistoryChange);

    return () => {
      window.removeEventListener(SPOTIFY_AUTH_UPDATED_EVENT, onSpotifyAuth);
      window.removeEventListener(YOUTUBE_AUTH_UPDATED_EVENT, onYouTubeAuth);
      window.removeEventListener('bitchord_playlists_updated', onPlaylistsChange);
      window.removeEventListener(SEARCH_HISTORY_UPDATED_EVENT, onSearchHistoryChange);
    };
  }, []);

  // Row 2: Fetch Trending Now on mount
  useEffect(() => {
    let active = true;
    setIsLoadingTrending(true);
    getJioSaavnTrending()
      .then((tracks) => {
        if (!active) return;
        if (tracks.length > 0) {
          setTrendingTracks(tracks);
        } else {
          return searchJioSaavn('Top Hits 2024', 1, 15).then((fallback) => {
            if (active) setTrendingTracks(fallback);
          });
        }
      })
      .catch(() => {
        if (active) {
          searchJioSaavn('Top Hits', 1, 15).then((fallback) => {
            if (active) setTrendingTracks(fallback);
          });
        }
      })
      .finally(() => {
        if (active) setIsLoadingTrending(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Row 3: Fetch New Releases on mount
  useEffect(() => {
    let active = true;
    setIsLoadingNewReleases(true);
    searchJioSaavn('Latest 2024 Hits', 1, 15)
      .then((tracks) => {
        if (!active) return;
        if (tracks.length > 0) {
          setNewReleases(tracks);
        } else {
          return searchJioSaavn('New Releases', 1, 15).then((fallback) => {
            if (active) setNewReleases(fallback);
          });
        }
      })
      .catch(() => {
        if (active) {
          searchJioSaavn('Popular Songs', 1, 15).then((fallback) => {
            if (active) setNewReleases(fallback);
          });
        }
      })
      .finally(() => {
        if (active) setIsLoadingNewReleases(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Row 4: Made for You (Computed once per page load from listening history, search history & liked songs)
  const recommendationsFetchedRef = useRef(Boolean(cachedSessionRecommendations));

  const searchHistoryTracks = useMemo(
    () => searchHistory.map((item) => item.track).filter((t): t is Track => Boolean(t?.id)),
    [searchHistory]
  );

  const searchHistoryQueries = useMemo(() => {
    const seen = new Set<string>();
    const queries: string[] = [];
    for (const item of searchHistory) {
      const q = item.query.trim();
      const norm = q.toLowerCase();
      if (q.length >= 2 && !seen.has(norm)) {
        seen.add(norm);
        queries.push(q);
      }
      if (queries.length >= 2) break;
    }
    return queries;
  }, [searchHistory]);

  const recommendationSeeds = useMemo(() => {
    const combined = [...recentlyPlayed, ...searchHistoryTracks, ...likedTracks];
    const seeds: Track[] = [];
    const seenIds = new Set<string>();
    const seenArtists = new Set<string>();

    // First pass: pick up to 3 tracks from distinct primary artists for diverse recommendations
    for (const track of combined) {
      if (!track?.id || seenIds.has(track.id)) continue;
      const artistKey = (track.artists[0]?.name || '').trim().toLowerCase();
      if (artistKey && seenArtists.has(artistKey)) continue;
      seenIds.add(track.id);
      if (artistKey) seenArtists.add(artistKey);
      seeds.push(track);
      if (seeds.length >= 3) break;
    }

    // Second pass: if fewer than 3 seeds, fill from remaining recent/searched/liked tracks
    if (seeds.length < 3) {
      for (const track of combined) {
        if (!track?.id || seenIds.has(track.id)) continue;
        seenIds.add(track.id);
        seeds.push(track);
        if (seeds.length >= 3) break;
      }
    }

    return seeds;
  }, [recentlyPlayed, searchHistoryTracks, likedTracks]);

  useEffect(() => {
    if (cachedSessionRecommendations && cachedSessionRecommendations.length > 0) {
      setMadeForYou(cachedSessionRecommendations);
      setIsLoadingMadeForYou(false);
      return;
    }
    if (recommendationsFetchedRef.current) return;
    recommendationsFetchedRef.current = true;

    let active = true;
    setIsLoadingMadeForYou(true);

    const loadRecommendations = async () => {
      // 1. Prioritize user's actual listening behavior, search history & liked songs
      if (recommendationSeeds.length > 0 || searchHistoryQueries.length > 0) {
        if (active && recommendationSeeds[0]) setSeedTrack(recommendationSeeds[0]);
        try {
          const [seedResults, queryResults] = await Promise.all([
            Promise.allSettled(recommendationSeeds.map((seed) => getSimilarTracks(seed))),
            Promise.allSettled(searchHistoryQueries.map((q) => searchJioSaavn(q, 1, 8))),
          ]);

          const seedLists = seedResults
            .filter((r): r is PromiseFulfilledResult<Track[]> => r.status === 'fulfilled')
            .map((r) => r.value || [])
            .filter((arr) => arr.length > 0);

          const queryLists = queryResults
            .filter((r): r is PromiseFulfilledResult<Track[]> => r.status === 'fulfilled')
            .map((r) => r.value || [])
            .filter((arr) => arr.length > 0);

          const lists = [...seedLists, ...queryLists];

          if (lists.length > 0) {
            // Interleave results across seeds & search queries, deduplicate, and cap per-artist repetition
            const seedIds = new Set(recommendationSeeds.map((s) => s.id));
            const seenIds = new Set<string>();
            const seenTitles = new Set<string>();
            const artistCounts = new Map<string, number>();
            const blended: Track[] = [];
            const maxLen = Math.max(...lists.map((l) => l.length));

            for (let i = 0; i < maxLen && blended.length < 25; i++) {
              for (const list of lists) {
                const candidate = list[i];
                if (!candidate || !candidate.id || seedIds.has(candidate.id)) continue;
                if (seenIds.has(candidate.id)) continue;

                const normTitle = `${candidate.title.toLowerCase().trim()}::${(candidate.artists[0]?.name || '').toLowerCase().trim()}`;
                if (seenTitles.has(normTitle)) continue;

                const artistKey = (candidate.artists[0]?.name || 'unknown').toLowerCase().trim();
                const currentArtistCount = artistCounts.get(artistKey) || 0;
                if (currentArtistCount >= 3) continue;

                seenIds.add(candidate.id);
                seenTitles.add(normTitle);
                artistCounts.set(artistKey, currentArtistCount + 1);
                blended.push(candidate);

                if (blended.length >= 25) break;
              }
            }

            if (active && blended.length > 0) {
              cachedSessionRecommendations = blended;
              setMadeForYou(blended);
              setIsLoadingMadeForYou(false);
              return;
            }
          }
        } catch (err) {
          console.warn('Personalized seed recommendations failed:', err);
        }
      }

      // 2. Cold-start fallback: YouTube recommendations if authenticated
      if (isYouTubeAuthenticated()) {
        try {
          const ytRecs = await getYouTubeUserRecommendations();
          if (active && ytRecs && ytRecs.length > 0) {
            cachedSessionRecommendations = ytRecs;
            setMadeForYou(ytRecs);
            setIsLoadingMadeForYou(false);
            return;
          }
        } catch (err) {
          console.warn('YouTube recommendations fetch failed, falling back:', err);
        }
      }

      // 3. Final fallback: Global Top 50 from JioSaavn
      try {
        const fallback = await searchJioSaavn('Global Top 50', 1, 15);
        if (active && fallback && fallback.length > 0) {
          cachedSessionRecommendations = fallback;
          setMadeForYou(fallback);
        }
      } catch (err) {
        console.warn('Global Top 50 fallback error:', err);
      } finally {
        if (active) {
          setIsLoadingMadeForYou(false);
        }
      }
    };

    loadRecommendations();

    return () => {
      active = false;
    };
  }, []);

  // Mobile-specific derived lists
  const isValidHomeTrack = (t: Track | null | undefined): t is Track =>
    Boolean(
      t &&
        t.id &&
        t.title &&
        t.title !== 'Unknown Title' &&
        t.title !== 'Unknown Track' &&
        t.artworkUrl
    );

  const mobilePickUpTracks = useMemo(() => {
    const combined = [...recentlyPlayed, ...madeForYou, ...trendingTracks];
    const seen = new Set<string>();
    const unique: Track[] = [];
    for (const t of combined) {
      if (!isValidHomeTrack(t)) continue;
      if (!seen.has(t.id)) {
        seen.add(t.id);
        unique.push(t);
      }
      if (unique.length >= 10) break;
    }
    return unique;
  }, [recentlyPlayed, madeForYou, trendingTracks]);

  const mobileFeaturedTrack = useMemo(() => {
    const candidates =
      mobileCategory === 'podcasts'
        ? [newReleases[0], trendingTracks[0], madeForYou[0]]
        : mobileCategory === 'audiobooks'
        ? [newReleases[1], madeForYou[1], trendingTracks[1]]
        : [newReleases[0], madeForYou[3], trendingTracks[0]];
    return candidates.find(isValidHomeTrack) || null;
  }, [mobileCategory, newReleases, madeForYou, trendingTracks]);

  const recommendedPlaylistTracks = useMemo(() => {
    if (isLoadingMadeForYou && madeForYou.length === 0) {
      return [];
    }
    const pool = madeForYou.length >= 8 ? madeForYou : [...madeForYou, ...trendingTracks];
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const t of pool) {
      if (!isValidHomeTrack(t)) continue;
      if (!seen.has(t.id)) {
        seen.add(t.id);
        list.push(t);
      }
      if (list.length >= 20) break;
    }
    return list;
  }, [isLoadingMadeForYou, madeForYou, trendingTracks]);

  const savedRecommendedPlaylist = useMemo(
    () => localPlaylists.find((p) => p.name === 'Recommended Songs for You'),
    [localPlaylists]
  );
  const isRecommendedSaved = Boolean(savedRecommendedPlaylist);

  const isRecommendedPlaying =
    Boolean(currentTrackId) &&
    isPlaying &&
    recommendedPlaylistTracks.some((t) => t.id === currentTrackId);

  const recommendedSubtitle = useMemo(() => {
    const artists = Array.from(
      new Set(
        recommendedPlaylistTracks
          .map((t) => t.artists[0]?.name)
          .filter((name): name is string => Boolean(name))
      )
    ).slice(0, 3);
    return artists.length > 0
      ? artists.join(', ')
      : 'Based on your listening behavior';
  }, [recommendedPlaylistTracks]);

  const handleOpenImportedPlaylist = (pl: ImportedPlaylist) => {
    if (!onSelectPlaylist) return;
    onSelectPlaylist({
      id: pl.id,
      title: pl.title,
      subtitle: pl.description,
      coverUrl: pl.coverUrl,
      owner: pl.owner || (pl.provider === 'youtube' ? 'YouTube' : 'Spotify'),
      tracks: pl.tracks,
    });
  };

  const handleOpenRecommendedPlaylist = () => {
    if (recommendedPlaylistTracks.length === 0) return;
    onSelectPlaylist?.({
      id: savedRecommendedPlaylist?.id || 'recommended-for-you',
      title: 'Recommended Songs for You',
      subtitle: 'Created automatically from your listening behavior',
      coverUrl: recommendedPlaylistTracks[0]?.artworkUrl,
      owner: 'Made for you',
      tracks: recommendedPlaylistTracks,
    });
  };

  const handlePlayRecommendedPlaylist = () => {
    if (recommendedPlaylistTracks.length === 0) return;
    const isActive = recommendedPlaylistTracks.some((t) => t.id === currentTrackId);
    if (isActive && onTogglePlay) {
      onTogglePlay();
    } else {
      handlePlayRowSong(recommendedPlaylistTracks[0], recommendedPlaylistTracks, 0);
    }
  };

  const handleToggleSaveRecommended = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (savedRecommendedPlaylist) {
      deleteUserPlaylist(savedRecommendedPlaylist.id);
    } else if (recommendedPlaylistTracks.length > 0) {
      const created = createPlaylist('Recommended Songs for You');
      for (const t of recommendedPlaylistTracks) {
        addTrackToPlaylist(created.id, t);
      }
    }
  };

  const mobileStartListeningTracks = useMemo(() => {
    const pool =
      mobileCategory === 'music'
        ? [...trendingTracks, ...newReleases]
        : [...trendingTracks.slice(1), ...madeForYou];
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const t of pool) {
      if (!isValidHomeTrack(t)) continue;
      if (t.id === mobileFeaturedTrack?.id) continue;
      if (!seen.has(t.id)) {
        seen.add(t.id);
        list.push(t);
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [mobileCategory, trendingTracks, newReleases, madeForYou, mobileFeaturedTrack]);

  return (
    <>
      {/* ==================== MOBILE HOME UI (1:1 Reference Match) ==================== */}
      <div className="flex flex-col gap-6 pb-8 text-white select-none md:hidden">
        {/* 1. Top Sparkify Web Brand + Filter Pills Below */}
        <div className="flex flex-col gap-3.5 pt-1">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('navigate_tab', { detail: 'settings' }))
              }
              className="flex items-center gap-2.5 active:scale-95 transition-transform"
              aria-label="Sparkify Web Settings"
            >
              <img
                src="/logo.png"
                alt="Sparkify Web"
                className="size-8 rounded-full object-cover shadow-md border border-white/10 shrink-0"
              />
              <span className="text-[18px] font-bold tracking-tight text-white">
                Sparkify Web
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'music', label: 'Music' },
                { id: 'podcasts', label: 'Podcasts' },
                { id: 'audiobooks', label: 'Audiobooks' },
              ] as const
            ).map((pill) => {
              const isActive = mobileCategory === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setMobileCategory(pill.id)}
                  className={`px-4 py-1.5 rounded-full text-[13px] shrink-0 transition-all active:scale-95 ${
                    isActive
                      ? 'bg-white text-black font-semibold shadow-sm'
                      : 'bg-white/[0.13] text-white font-medium backdrop-blur-md hover:bg-white/[0.18]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Greeting + "Pick up where you left off" + Horizontal Square Cards */}
        <section className="flex flex-col">
          <h1 className="text-[25px] leading-[1.18] font-normal tracking-[-0.02em] text-white">
            {getGreeting()}
          </h1>
          <p className="text-[22px] leading-[1.22] font-normal tracking-[-0.015em] text-white/50 mt-0.5">
            Pick up where you left off
          </p>

          <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 mt-4 snap-x snap-mandatory">
            {/* 1st Box: Liked Songs */}
            <div
              onClick={handleOpenLikedSongs}
              className="w-[136px] shrink-0 snap-start flex flex-col cursor-pointer active:scale-[0.98] transition-transform"
            >
              <div className="relative size-[136px] rounded-[10px] overflow-hidden bg-gradient-to-br from-[#450af5] to-[#8e8ee5] shadow-md grid place-items-center">
                {likedTracks.length > 0 && likedTracks[0].artworkUrl && (
                  <img
                    src={likedTracks[0].artworkUrl}
                    alt="Liked Songs"
                    className="absolute inset-0 size-full object-cover opacity-35 mix-blend-overlay"
                  />
                )}
                <Heart className="relative z-10 size-12 fill-white text-white drop-shadow-md" />

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayLikedSongs();
                  }}
                  className="absolute bottom-2 right-2 z-10 grid size-9 place-items-center rounded-full bg-black/65 backdrop-blur-md text-white border border-white/10 shadow-lg"
                  aria-label="Play Liked Songs"
                >
                  <Play className="size-4 fill-white ml-0.5" />
                </button>
              </div>

              <div className="mt-2 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
                    Liked Songs
                  </p>
                </div>
                <p className="truncate text-[12.5px] text-white/55 leading-tight mt-0.5">
                  {likedTracks.length} {likedTracks.length === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </div>

            {/* Imported Playlists (right after Liked Songs) */}
            {importedList.map((pl) => {
              const isPlaylistPlaying =
                Boolean(currentTrackId) &&
                isPlaying &&
                pl.tracks.some((t) => t.id === currentTrackId);

              return (
                <div
                  key={`mob-imported-${pl.id}`}
                  onClick={() => handleOpenImportedPlaylist(pl)}
                  className="w-[136px] shrink-0 snap-start flex flex-col cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <div className="relative size-[136px] rounded-[10px] overflow-hidden bg-zinc-900 shadow-md">
                    <img
                      src={pl.coverUrl}
                      alt={pl.title}
                      loading="lazy"
                      className="size-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                      }}
                    />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (pl.tracks.length === 0) return;
                        if (pl.tracks.some((t) => t.id === currentTrackId) && onTogglePlay) {
                          onTogglePlay();
                        } else {
                          handlePlayRowSong(pl.tracks[0], pl.tracks, 0);
                        }
                      }}
                      className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-full bg-black/65 backdrop-blur-md text-white border border-white/10 shadow-lg"
                      aria-label={isPlaylistPlaying ? `Pause ${pl.title}` : `Play ${pl.title}`}
                    >
                      {isPlaylistPlaying ? (
                        <Pause className="size-4 fill-white" />
                      ) : (
                        <Play className="size-4 fill-white ml-0.5" />
                      )}
                    </button>
                  </div>

                  <div className="mt-2 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
                        {pl.title}
                      </p>
                    </div>
                    <p className="truncate text-[12.5px] text-white/55 leading-tight mt-0.5">
                      {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Continue History & Pick up */}
            {isLoadingMadeForYou && isLoadingTrending && mobilePickUpTracks.length === 0 ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={`mob-skel-${i}`} className="w-[136px] shrink-0 flex flex-col gap-2 animate-pulse">
                  <div className="size-[136px] rounded-[10px] bg-white/10" />
                  <div className="h-3.5 w-3/4 rounded bg-white/10" />
                  <div className="h-3 w-1/2 rounded bg-white/5" />
                </div>
              ))
            ) : (
              mobilePickUpTracks.map((track, idx) => {
                const isCurrent = track.id === currentTrackId;
                const isTrackPlaying = isCurrent && isPlaying;
                const showPlayOverlay = isTrackPlaying;

                return (
                  <div
                    key={`mob-pickup-${track.id}`}
                    onClick={() => {
                      if (isCurrent && onTogglePlay) {
                        onTogglePlay();
                      } else {
                        handlePlayRowSong(track, mobilePickUpTracks, idx);
                      }
                    }}
                    className="w-[136px] shrink-0 snap-start flex flex-col cursor-pointer active:scale-[0.98] transition-transform"
                  >
                    <div className="relative size-[136px] rounded-[10px] overflow-hidden bg-zinc-900 shadow-md">
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
                        loading="lazy"
                        className="size-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                        }}
                      />

                      {showPlayOverlay && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCurrent && onTogglePlay) {
                              onTogglePlay();
                            } else {
                              handlePlayRowSong(track, mobilePickUpTracks, idx);
                            }
                          }}
                          className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-full bg-black/65 backdrop-blur-md text-white border border-white/10 shadow-lg"
                          aria-label={isTrackPlaying ? 'Pause' : 'Play'}
                        >
                          {isTrackPlaying ? (
                            <Pause className="size-4 fill-white" />
                          ) : (
                            <Play className="size-4 fill-white ml-0.5" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="mt-2 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <p
                          className={`truncate text-[13.5px] font-semibold leading-tight ${
                            isCurrent ? 'text-[#1ED760]' : 'text-white'
                          }`}
                        >
                          {track.title}
                        </p>
                        {(isCurrent || idx === 1) && (
                          <span className="size-2 rounded-full bg-[#1ED760] shrink-0" />
                        )}
                      </div>
                      <p className="truncate text-[12.5px] text-white/55 leading-tight mt-0.5">
                        {idx === 0
                          ? 'Made for you'
                          : track.artists.map((a) => a.name).join(', ')}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 3. Featured Card: "Recommended Songs for You" */}
        {isLoadingMadeForYou && recommendedPlaylistTracks.length === 0 ? (
          <section className="flex flex-col">
            <h2 className="text-[18px] font-bold text-white tracking-tight mb-3">
              Recommended Songs for You
            </h2>
            <div className="rounded-2xl bg-[#1a1a1c]/90 border border-white/[0.06] p-3.5 flex gap-3.5 items-stretch shadow-lg animate-pulse">
              <div className="size-[114px] rounded-xl bg-white/10 shrink-0" />
              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div className="space-y-2">
                  <div className="h-3 w-28 rounded bg-white/10" />
                  <div className="h-4 w-44 rounded bg-white/15" />
                  <div className="h-3 w-36 rounded bg-white/10" />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <div className="size-9 rounded-full bg-white/10" />
                    <div className="size-9 rounded-full bg-white/10" />
                  </div>
                  <div className="h-9 w-20 rounded-full bg-white/15" />
                </div>
              </div>
            </div>
          </section>
        ) : recommendedPlaylistTracks.length > 0 && (
          <section className="flex flex-col">
            <h2 className="text-[18px] font-bold text-white tracking-tight mb-3">
              Recommended Songs for You
            </h2>

            <div
              onClick={handleOpenRecommendedPlaylist}
              className="rounded-2xl bg-[#1a1a1c]/90 border border-white/[0.06] p-3.5 flex gap-3.5 items-stretch cursor-pointer active:bg-[#222225] transition-colors shadow-lg"
            >
              <img
                src={recommendedPlaylistTracks[0].artworkUrl}
                alt="Recommended Songs for You"
                className="size-[114px] rounded-xl object-cover shrink-0 bg-zinc-800 shadow-md"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                }}
              />

              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div className="min-w-0">
                  <p className="text-[11.5px] text-white/55 font-normal leading-none">
                    Made for you • {recommendedPlaylistTracks.length} songs
                  </p>
                  <h3 className="text-[16px] font-bold text-white truncate mt-1 leading-tight">
                    Recommended Songs for You
                  </h3>
                  <p className="text-[13px] text-white/55 truncate mt-0.5 leading-snug">
                    {recommendedSubtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSaveRecommended}
                      className={`grid size-9 place-items-center rounded-full transition-colors ${
                        isRecommendedSaved
                          ? 'bg-[#1ED760]/20 text-[#1ED760]'
                          : 'bg-white/[0.1] text-white hover:bg-white/[0.16]'
                      }`}
                      aria-label={
                        isRecommendedSaved
                          ? 'Saved to Playlists'
                          : 'Add Recommended Songs for You to Playlists'
                      }
                      title={
                        isRecommendedSaved
                          ? 'Saved to Playlists'
                          : 'Add to Playlists'
                      }
                    >
                      {isRecommendedSaved ? (
                        <Check className="size-4 stroke-[2.5]" />
                      ) : (
                        <Plus className="size-4.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenRecommendedPlaylist();
                      }}
                      className="grid size-9 place-items-center rounded-full bg-white/[0.1] text-white hover:bg-white/[0.16] transition-colors"
                      aria-label="Open playlist"
                    >
                      <MoreHorizontal className="size-4.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayRecommendedPlaylist();
                    }}
                    className="h-9 px-4 rounded-full bg-[#1ED760] hover:bg-[#3be477] text-black font-bold text-[13.5px] flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                  >
                    {isRecommendedPlaying ? (
                      <>
                        <Pause className="size-4 fill-black" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="size-4 fill-black" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. "Jump into a session based on your tastes" / "Start listening" */}
        <section className="flex flex-col">
          <p className="text-[12px] text-white/55 font-normal leading-tight">
            Jump into a session based on your tastes
          </p>
          <h2 className="text-[20px] font-bold text-white tracking-tight mt-0.5">
            Start listening
          </h2>

          <div className="mt-3 rounded-2xl bg-[#18181a]/90 border border-white/[0.06] p-2 flex flex-col gap-0.5">
            {isLoadingTrending && mobileStartListeningTracks.length === 0 ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={`mob-list-skel-${i}`} className="flex items-center gap-3 p-2 animate-pulse">
                  <div className="size-12 rounded-lg bg-white/10 shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="h-3.5 w-2/3 rounded bg-white/10" />
                    <div className="h-3 w-1/3 rounded bg-white/5" />
                  </div>
                </div>
              ))
            ) : (
              mobileStartListeningTracks.map((track, idx) => {
                const isCurrent = track.id === currentTrackId;
                return (
                  <div
                    key={`mob-listen-${track.id}`}
                    onClick={() => {
                      if (isCurrent && onTogglePlay) {
                        onTogglePlay();
                      } else {
                        handlePlayRowSong(track, mobileStartListeningTracks, idx);
                      }
                    }}
                    className="flex items-center gap-3 p-2 rounded-xl active:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      loading="lazy"
                      className="size-12 rounded-lg object-cover shrink-0 bg-zinc-800"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                      }}
                    />

                    <div className="flex-1 min-w-0">
                      <p
                        className={`truncate text-[15px] font-semibold leading-tight ${
                          isCurrent ? 'text-[#1ED760]' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="truncate text-[13px] text-white/55 mt-0.5 leading-tight">
                        {track.artists.map((a) => a.name).join(', ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(track);
                      }}
                      className="p-2 text-white/55 hover:text-white shrink-0"
                      aria-label="More options"
                    >
                      <MoreHorizontal className="size-5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* ==================== DESKTOP HOME UI (1:1 Reference Match) ==================== */}
      <div className="hidden md:flex flex-col gap-7 pb-10 text-white select-none">
        {/* 1. Top Filter Pills */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'music', label: 'Music' },
                { id: 'podcasts', label: 'Podcasts' },
                { id: 'audiobooks', label: 'Audiobooks' },
              ] as const
            ).map((pill) => {
              const isActive = mobileCategory === pill.id;
              return (
                <button
                  key={`desk-${pill.id}`}
                  type="button"
                  onClick={() => setMobileCategory(pill.id)}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-all active:scale-95 ${
                    isActive
                      ? 'bg-white text-black font-semibold shadow-sm'
                      : 'bg-white/[0.12] text-white font-medium hover:bg-white/[0.18]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-white/90 px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer border border-white/[0.06]"
            title="Import playlist via Spotify or YouTube URL"
          >
            <DownloadCloud className="size-3.5 text-[#1ED760]" />
            <span>Import Playlist</span>
          </button>
        </div>

        {/* 2. Greeting + "Pick up where you left off" + Horizontal Square Cards Carousel */}
        <section className="relative flex flex-col">
          <h1 className="text-[34px] leading-[1.12] font-bold tracking-[-0.025em] text-white">
            {getGreeting()},
          </h1>
          <p className="text-[24px] leading-[1.25] font-normal tracking-[-0.015em] text-white/50 mt-0.5">
            Pick up where you left off
          </p>

          <div className="relative mt-5">
            <div
              ref={desktopCarouselRef}
              className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x"
            >
              {/* 1st Box: Liked Songs */}
              <div
                onClick={handleOpenLikedSongs}
                className="group w-[156px] xl:w-[168px] shrink-0 snap-start flex flex-col cursor-pointer"
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-gradient-to-br from-[#450af5] to-[#8e8ee5] shadow-lg grid place-items-center">
                  {likedTracks.length > 0 && likedTracks[0].artworkUrl && (
                    <img
                      src={likedTracks[0].artworkUrl}
                      alt="Liked Songs"
                      className="absolute inset-0 size-full object-cover opacity-35 mix-blend-overlay transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <Heart className="relative z-10 size-14 fill-white text-white drop-shadow-md" />

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayLikedSongs();
                    }}
                    className="absolute bottom-2.5 right-2.5 z-10 grid size-10 place-items-center rounded-full bg-black/70 backdrop-blur-md text-white border border-white/10 shadow-xl transition-all hover:scale-105"
                    aria-label="Play Liked Songs"
                  >
                    <Play className="size-4 fill-white ml-0.5" />
                  </button>
                </div>

                <div className="mt-2.5 min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="truncate text-[14px] font-semibold leading-tight text-white">
                      Liked Songs
                    </p>
                  </div>
                  <p className="truncate text-[12.5px] text-white/55 leading-tight mt-0.5">
                    {likedTracks.length} {likedTracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              </div>

              {/* Imported Playlists (right after Liked Songs) */}
              {importedList.map((pl) => {
                const isPlaylistPlaying =
                  Boolean(currentTrackId) &&
                  isPlaying &&
                  pl.tracks.some((t) => t.id === currentTrackId);

                return (
                  <div
                    key={`desk-imported-${pl.id}`}
                    onClick={() => handleOpenImportedPlaylist(pl)}
                    className="group w-[156px] xl:w-[168px] shrink-0 snap-start flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-zinc-900 shadow-lg">
                      <img
                        src={pl.coverUrl}
                        alt={pl.title}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                        }}
                      />

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (pl.tracks.length === 0) return;
                          if (pl.tracks.some((t) => t.id === currentTrackId) && onTogglePlay) {
                            onTogglePlay();
                          } else {
                            handlePlayRowSong(pl.tracks[0], pl.tracks, 0);
                          }
                        }}
                        className={`absolute bottom-2.5 right-2.5 grid size-10 place-items-center rounded-full bg-black/70 backdrop-blur-md text-white border border-white/10 shadow-xl transition-all hover:scale-105 ${
                          isPlaylistPlaying
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                        aria-label={isPlaylistPlaying ? `Pause ${pl.title}` : `Play ${pl.title}`}
                      >
                        {isPlaylistPlaying ? (
                          <Pause className="size-4 fill-white" />
                        ) : (
                          <Play className="size-4 fill-white ml-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="mt-2.5 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <p className="truncate text-[14px] font-semibold leading-tight text-white">
                          {pl.title}
                        </p>
                      </div>
                      <p className="truncate text-[12.5px] text-white/55 leading-tight mt-0.5">
                        {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* Continue History & Pick up */}
              {isLoadingMadeForYou && isLoadingTrending && mobilePickUpTracks.length === 0 ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={`desk-skel-${i}`} className="w-[160px] shrink-0 flex flex-col gap-2.5 animate-pulse">
                    <div className="size-[160px] rounded-xl bg-white/10" />
                    <div className="h-3.5 w-3/4 rounded bg-white/10" />
                    <div className="h-3 w-1/2 rounded bg-white/5" />
                  </div>
                ))
              ) : (
                mobilePickUpTracks.map((track, idx) => {
                  const isCurrent = track.id === currentTrackId;
                  const isTrackPlaying = isCurrent && isPlaying;
                  const showPlayOverlay = isTrackPlaying;

                  return (
                    <div
                      key={`desk-pickup-${track.id}`}
                      onClick={() => {
                        if (isCurrent && onTogglePlay) {
                          onTogglePlay();
                        } else {
                          handlePlayRowSong(track, mobilePickUpTracks, idx);
                        }
                      }}
                      className="group w-[156px] xl:w-[168px] shrink-0 snap-start flex flex-col cursor-pointer"
                    >
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-zinc-900 shadow-lg">
                        <img
                          src={track.artworkUrl}
                          alt={track.title}
                          loading="lazy"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                          }}
                        />

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCurrent && onTogglePlay) {
                              onTogglePlay();
                            } else {
                              handlePlayRowSong(track, mobilePickUpTracks, idx);
                            }
                          }}
                          className={`absolute bottom-2.5 right-2.5 grid size-10 place-items-center rounded-full bg-black/70 backdrop-blur-md text-white border border-white/10 shadow-xl transition-all hover:scale-105 ${
                            showPlayOverlay
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100'
                          }`}
                          aria-label={isTrackPlaying ? 'Pause' : 'Play'}
                        >
                          {isTrackPlaying ? (
                            <Pause className="size-4 fill-white" />
                          ) : (
                            <Play className="size-4 fill-white ml-0.5" />
                          )}
                        </button>
                      </div>

                      <div className="mt-2.5 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <p
                            className={`truncate text-[14px] font-semibold leading-tight ${
                              isCurrent ? 'text-[#1ED760]' : 'text-white'
                            }`}
                          >
                            {track.title}
                          </p>
                          {(isCurrent || idx === 1 || idx === 3) && (
                            <span className="size-2 rounded-full bg-[#1ED760] shrink-0" />
                          )}
                        </div>
                        <p className="truncate text-[12.5px] text-white/55 leading-tight mt-0.5">
                          {idx === 0
                            ? 'Made for you'
                            : track.artists.map((a) => a.name).join(', ')}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Scroll Chevron Button */}
            <button
              type="button"
              onClick={() => {
                desktopCarouselRef.current?.scrollBy({ left: 360, behavior: 'smooth' });
              }}
              className="absolute right-2 top-[64px] z-10 grid size-9 place-items-center rounded-full bg-black/75 hover:bg-black text-white border border-white/15 shadow-xl backdrop-blur-md transition-transform hover:scale-105"
              aria-label="Scroll right"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </section>

        {/* 3. Featured Card: "Recommended Songs for You" */}
        {isLoadingMadeForYou && recommendedPlaylistTracks.length === 0 ? (
          <section className="flex flex-col">
            <h2 className="text-[18px] font-bold text-white tracking-tight mb-3">
              Recommended Songs for You
            </h2>
            <div className="rounded-2xl bg-[#1a1a1c]/90 border border-white/[0.06] p-3.5 flex gap-3.5 items-stretch shadow-lg animate-pulse">
              <div className="size-[114px] rounded-xl bg-white/10 shrink-0" />
              <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div className="space-y-2">
                  <div className="h-3 w-28 rounded bg-white/10" />
                  <div className="h-4 w-44 rounded bg-white/15" />
                  <div className="h-3 w-36 rounded bg-white/10" />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <div className="size-9 rounded-full bg-white/10" />
                    <div className="size-9 rounded-full bg-white/10" />
                  </div>
                  <div className="h-9 w-20 rounded-full bg-white/15" />
                </div>
              </div>
            </div>
          </section>
        ) : recommendedPlaylistTracks.length > 0 && (
          <section className="flex flex-col">
            <h2 className="text-[20px] font-bold text-white tracking-tight mb-3">
              Recommended Songs for You
            </h2>

            <div
              onClick={handleOpenRecommendedPlaylist}
              className="rounded-2xl bg-[#1a1a1c]/90 hover:bg-[#222225] border border-white/[0.06] p-4 flex gap-4 items-center cursor-pointer transition-colors shadow-lg"
            >
              <img
                src={recommendedPlaylistTracks[0].artworkUrl}
                alt="Recommended Songs for You"
                className="size-[116px] rounded-xl object-cover shrink-0 bg-zinc-800 shadow-md"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                }}
              />

              <div className="flex-1 min-w-0 flex flex-col justify-between h-[110px] py-0.5">
                <div className="min-w-0">
                  <p className="text-[12px] text-white/55 font-normal leading-none">
                    Made for you • {recommendedPlaylistTracks.length} songs
                  </p>
                  <h3 className="text-[18px] font-bold text-white truncate mt-1 leading-tight">
                    Recommended Songs for You
                  </h3>
                  <p className="text-[13.5px] text-white/55 truncate mt-0.5 leading-snug">
                    {recommendedSubtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleSaveRecommended}
                      className={`grid size-9 place-items-center rounded-full transition-colors ${
                        isRecommendedSaved
                          ? 'bg-[#1ED760]/20 text-[#1ED760]'
                          : 'bg-white/[0.1] text-white hover:bg-white/[0.18]'
                      }`}
                      aria-label={
                        isRecommendedSaved
                          ? 'Saved to Playlists'
                          : 'Add Recommended Songs for You to Playlists'
                      }
                      title={
                        isRecommendedSaved
                          ? 'Saved to Playlists'
                          : 'Add to Playlists'
                      }
                    >
                      {isRecommendedSaved ? (
                        <Check className="size-4 stroke-[2.5]" />
                      ) : (
                        <Plus className="size-4.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenRecommendedPlaylist();
                      }}
                      className="grid size-9 place-items-center rounded-full bg-white/[0.1] text-white hover:bg-white/[0.18] transition-colors"
                      aria-label="Open playlist"
                    >
                      <MoreHorizontal className="size-4.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePlayRecommendedPlaylist();
                    }}
                    className="h-9 px-5 rounded-full bg-[#1ED760] hover:bg-[#3be477] text-black font-bold text-[13.5px] flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                  >
                    {isRecommendedPlaying ? (
                      <>
                        <Pause className="size-4 fill-black" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="size-4 fill-black" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 4. "Jump into a session based on your tastes" / "Start listening" (2-column cards) */}
        <section className="flex flex-col">
          <p className="text-[12.5px] text-white/55 font-normal leading-tight">
            Jump into a session based on your tastes
          </p>
          <h2 className="text-[22px] font-bold text-white tracking-tight mt-0.5">
            Start listening
          </h2>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {isLoadingTrending && mobileStartListeningTracks.length === 0 ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={`desk-list-skel-${i}`}
                  className="flex items-center gap-3 rounded-2xl bg-[#18181a]/90 border border-white/[0.06] p-3 animate-pulse"
                >
                  <div className="size-12 rounded-lg bg-white/10 shrink-0" />
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="h-3.5 w-2/3 rounded bg-white/10" />
                    <div className="h-3 w-1/3 rounded bg-white/5" />
                  </div>
                </div>
              ))
            ) : (
              mobileStartListeningTracks.map((track, idx) => {
                const isCurrent = track.id === currentTrackId;
                return (
                  <div
                    key={`desk-listen-${track.id}`}
                    onClick={() => {
                      if (isCurrent && onTogglePlay) {
                        onTogglePlay();
                      } else {
                        handlePlayRowSong(track, mobileStartListeningTracks, idx);
                      }
                    }}
                    className="group flex items-center gap-3 rounded-2xl bg-[#18181a]/90 hover:bg-[#222225] border border-white/[0.06] p-3 transition-colors cursor-pointer"
                  >
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      loading="lazy"
                      className="size-12 rounded-lg object-cover shrink-0 bg-zinc-800 shadow-sm"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                      }}
                    />

                    <div className="flex-1 min-w-0">
                      <p
                        className={`truncate text-[15px] font-semibold leading-tight ${
                          isCurrent ? 'text-[#1ED760]' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="truncate text-[13px] text-white/55 mt-0.5 leading-tight">
                        {track.artists.map((a) => a.name).join(', ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLike(track);
                      }}
                      className="p-2 text-white/55 hover:text-white shrink-0"
                      aria-label="More options"
                    >
                      <MoreHorizontal className="size-5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* URL-Based Playlist Import Modal */}
        <ImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onImportSuccess={() => loadPlaylists()}
        />
      </div>
    </>
  );
};

export default HomeView;
