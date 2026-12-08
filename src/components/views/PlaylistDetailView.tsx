import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  Clock,
  Heart,
  Music,
  Download,
  MoreHorizontal,
  ListPlus,
  Trash2,
  X,
} from 'lucide-react';
import type { Track } from '../../types/music';
import { LikeButton } from '../common/LikeButton';
import {
  deleteImportedPlaylist,
  deleteUserPlaylist,
  getUserPlaylists,
} from '../../services/storageService';

export interface PlaylistDetailData {
  id?: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  owner?: string;
  tracks: Track[];
}

interface PlaylistDetailViewProps {
  playlist: PlaylistDetailData;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, allTracks: Track[], index: number) => void;
  onAddToQueue?: (tracks: Track | Track[]) => void;
  onTogglePlay?: () => void;
  onBack: () => void;
}

const EqualizerIcon: React.FC = () => (
  <div className="flex items-end justify-center gap-[2px] size-4">
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-1" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-2" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-3" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-4" />
  </div>
);

export const PlaylistDetailView: React.FC<PlaylistDetailViewProps> = ({
  playlist,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onAddToQueue,
  onTogglePlay,
  onBack,
}) => {
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isLikedSongs = playlist.id === 'liked-songs' || playlist.title === 'Liked Songs';
  const isPlaylistActive =
    Boolean(currentTrack) &&
    playlist.tracks.some((t) => t.id === currentTrack?.id);

  useEffect(() => {
    if (!isOptionsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOptionsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOptionsOpen]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handlePlayAll = () => {
    if (playlist.tracks.length === 0) return;
    if (isPlaylistActive && onTogglePlay) {
      onTogglePlay();
    } else {
      onPlayTrack(playlist.tracks[0], playlist.tracks, 0);
    }
  };

  const handleAddPlaylistToQueue = () => {
    if (playlist.tracks.length === 0) return;
    onAddToQueue?.(playlist.tracks);
    setIsOptionsOpen(false);
    setToastMessage(
      `Added ${playlist.tracks.length} ${playlist.tracks.length === 1 ? 'song' : 'songs'} to queue`
    );
  };

  const handleRemovePlaylist = () => {
    if (isLikedSongs) return;
    const targetId = playlist.id || '';
    if (targetId) {
      deleteImportedPlaylist(targetId);
      deleteUserPlaylist(targetId);
    } else {
      const matchedLocal = getUserPlaylists().find((p) => p.name === playlist.title);
      if (matchedLocal) {
        deleteUserPlaylist(matchedLocal.id);
      }
    }
    setIsOptionsOpen(false);
    onBack();
  };

  return (
    <div className="flex flex-col gap-6 pt-2 pb-16 text-white select-none">
      {/* 1. Back Navigation Button */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-bold text-spotify-subdued hover:text-white transition-colors w-fit group cursor-pointer"
        aria-label="Back"
      >
        <div className="grid size-7 place-items-center rounded-full bg-black/40 group-hover:bg-white/10 transition-colors">
          <ArrowLeft className="size-4" />
        </div>
        <span>Back</span>
      </button>

      {/* 2. OG Spotify Playlist Header Banner */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 pb-2">
        {playlist.title === 'Liked Songs' ? (
          <div className="grid size-44 sm:size-52 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-700 via-purple-600 to-emerald-400 text-white shadow-2xl">
            <Heart className="size-20 fill-current" />
          </div>
        ) : playlist.coverUrl ? (
          <img
            src={playlist.coverUrl}
            alt={playlist.title}
            className="size-44 sm:size-52 shrink-0 rounded-xl object-cover shadow-2xl"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
            }}
          />
        ) : (
          <div className="grid size-44 sm:size-52 shrink-0 place-items-center rounded-xl bg-zinc-800 text-spotify-subdued shadow-2xl">
            <Music className="size-16" />
          </div>
        )}

        <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-1.5 min-w-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-spotify-subdued">
            Playlist
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white line-clamp-2">
            {playlist.title}
          </h1>
          {playlist.subtitle && (
            <p className="text-xs sm:text-sm text-spotify-subdued mt-1 line-clamp-2">
              {playlist.subtitle}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs font-medium text-spotify-subdued mt-2">
            <span className="font-bold text-white">{playlist.owner || 'Sparkify Web'}</span>
            <span>•</span>
            <span className="text-white/90">{playlist.tracks.length} songs</span>
          </div>
        </div>
      </div>

      {/* 3. Action Bar */}
      <div className="flex items-center gap-4 py-2 border-b border-white/5">
        <button
          type="button"
          onClick={handlePlayAll}
          disabled={playlist.tracks.length === 0}
          className="grid size-14 place-items-center rounded-full bg-spotify-green hover:bg-spotify-green-hover text-black shadow-xl hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 cursor-pointer"
          title={isPlaylistActive && isPlaying ? 'Pause' : 'Play Playlist'}
          aria-label={isPlaylistActive && isPlaying ? 'Pause playlist' : 'Play playlist'}
        >
          {isPlaylistActive && isPlaying ? (
            <Pause className="size-6 fill-current" />
          ) : (
            <Play className="size-6 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          className="grid size-9 place-items-center rounded-full text-spotify-subdued hover:text-white transition-colors"
          title="Download"
        >
          <Download className="size-5" />
        </button>

        <button
          type="button"
          onClick={() => setIsOptionsOpen(true)}
          className="grid size-9 place-items-center rounded-full text-spotify-subdued hover:text-white hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          title="More options"
          aria-label="More playlist options"
        >
          <MoreHorizontal className="size-5" />
        </button>
      </div>

      {/* 4. Track List Table */}
      <div className="flex flex-col">
        {/* Table Column Header */}
        <div className="grid grid-cols-[24px_1fr_auto] md:grid-cols-[24px_4fr_3fr_1fr_92px] items-center gap-3 md:gap-4 px-2 sm:px-4 py-2 border-b border-white/10 text-xs font-semibold uppercase tracking-wider text-spotify-subdued">
          <span className="text-center">#</span>
          <span>Title</span>
          <span className="hidden md:block">Album</span>
          <span className="hidden md:block">Quality</span>
          <div className="flex justify-end pr-1">
            <Clock className="size-4" />
          </div>
        </div>

        {/* Track Rows */}
        <div className="flex flex-col divide-y divide-transparent mt-1">
          {playlist.tracks.length === 0 ? (
            <div className="py-12 text-center text-sm text-spotify-subdued">
              This playlist is currently empty.
            </div>
          ) : (
            playlist.tracks.map((track, idx) => {
              const isCurrent = track.id === currentTrack?.id;
              // Ensure unique original track artwork is used
              const trackArt =
                track.imageUrl ||
                track.artworkUrl ||
                track.album?.artworkUrl ||
                'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
              const safeDuration = Number.isFinite(track.durationSec) && track.durationSec > 0 ? track.durationSec : 0;

              return (
                <div
                  key={`pl-track-${track.id}-${idx}`}
                  onClick={() => onPlayTrack(track, playlist.tracks, idx)}
                  className={`group grid grid-cols-[24px_1fr_auto] md:grid-cols-[24px_4fr_3fr_1fr_92px] items-center gap-3 md:gap-4 px-2 sm:px-4 py-2.5 rounded-md hover:bg-white/10 cursor-pointer transition-colors ${
                    isCurrent ? 'bg-white/10' : ''
                  }`}
                >
                  {/* Col 1: # or Equalizer or Play on hover */}
                  <div className="flex justify-center items-center">
                    {isCurrent && isPlaying ? (
                      <div className="group-hover:hidden">
                        <EqualizerIcon />
                      </div>
                    ) : (
                      <span
                        className={`text-sm font-medium group-hover:hidden ${
                          isCurrent ? 'text-spotify-green font-bold' : 'text-spotify-subdued'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    )}
                    <Play className="size-4 fill-current ml-0.5 text-white hidden group-hover:block" />
                  </div>

                  {/* Col 2: Unique Original Track Artwork & Title */}
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={trackArt}
                      alt={track.title}
                      loading="lazy"
                      className="size-10 rounded object-cover shrink-0 shadow-xs"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                      }}
                    />
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-semibold leading-snug ${
                          isCurrent ? 'text-spotify-green' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="truncate text-xs text-spotify-subdued">
                        {track.artists.map((a) => a.name).join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Col 3: Album */}
                  <span className="hidden md:block truncate text-sm text-spotify-subdued">
                    {track.album?.name || 'Single'}
                  </span>

                  {/* Col 4: Audio Quality Badge */}
                  <div className="hidden md:block">
                    {track.provider === 'jiosaavn' ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        320k
                      </span>
                    ) : track.provider === 'youtube' ? (
                      <span className="inline-flex items-center rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-400">
                        YouTube HQ
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-400">
                        Spotify Master
                      </span>
                    )}
                  </div>

                  {/* Col 5: Like & Duration */}
                  <div className="flex items-center justify-end gap-2.5 text-right text-xs text-spotify-subdued tabular-nums shrink-0">
                    <LikeButton track={track} size="sm" />
                    <span className="w-9 text-right">
                      {Math.floor(safeDuration / 60)}:
                      {(safeDuration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {isOptionsOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Options for ${playlist.title}`}
            className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs sm:p-4"
            onClick={() => setIsOptionsOpen(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#202024] border border-white/10 text-white shadow-2xl overflow-hidden pb-6 sm:pb-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
                <div className="h-1 w-10 rounded-full bg-white/20" />
              </div>

              <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
                {playlist.coverUrl ? (
                  <img
                    src={playlist.coverUrl}
                    alt={playlist.title}
                    className="size-11 rounded-md object-cover shrink-0 bg-zinc-800"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
                    }}
                  />
                ) : (
                  <div className="grid size-11 shrink-0 place-items-center rounded-md bg-zinc-800 text-spotify-subdued">
                    <Music className="size-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-bold text-white">{playlist.title}</p>
                  <p className="truncate text-xs text-spotify-subdued">
                    {playlist.owner || 'Sparkify Web'} • {playlist.tracks.length} songs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOptionsOpen(false)}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close options"
                >
                  <X className="size-4.5" />
                </button>
              </div>

              <div className="flex flex-col p-2">
                <button
                  type="button"
                  onClick={handleAddPlaylistToQueue}
                  disabled={playlist.tracks.length === 0}
                  className="flex items-center gap-3.5 w-full rounded-xl px-3.5 py-3.5 text-left text-sm font-semibold text-white hover:bg-white/10 active:bg-white/15 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <ListPlus className="size-5 text-spotify-green shrink-0" />
                  <span>Add to Queue</span>
                </button>

                {!isLikedSongs && (
                  <button
                    type="button"
                    onClick={handleRemovePlaylist}
                    className="flex items-center gap-3.5 w-full rounded-xl px-3.5 py-3.5 text-left text-sm font-semibold text-red-400 hover:bg-red-500/10 active:bg-red-500/15 transition-colors cursor-pointer"
                  >
                    <Trash2 className="size-5 shrink-0" />
                    <span>Remove from your library</span>
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {toastMessage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-24 md:bottom-24 left-1/2 -translate-x-1/2 z-[120] rounded-full bg-spotify-green px-4 py-2 text-xs font-bold text-black shadow-xl pointer-events-none whitespace-nowrap"
          >
            {toastMessage}
          </div>,
          document.body
        )}
    </div>
  );
};

export default PlaylistDetailView;

