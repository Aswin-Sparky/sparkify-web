import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  MoreVertical,
  ListPlus,
  ListMusic,
  Plus,
  Check,
  ChevronLeft,
  X,
  Heart,
} from 'lucide-react';
import type { Track } from '../../types/music';
import { useLikedSongs } from '../../hooks/useLikedSongs';
import {
  getUserPlaylists,
  createPlaylist,
  addTrackToPlaylist,
  type UserPlaylist,
} from '../../services/storageService';

interface TrackOptionsMenuProps {
  track: Track;
  onAddToQueue?: (track: Track) => void;
}

export const TrackOptionsMenu: React.FC<TrackOptionsMenuProps> = ({
  track,
  onAddToQueue,
}) => {
  const { isLiked, toggleLike } = useLikedSongs();
  const liked = isLiked(track.id);
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<'actions' | 'playlists'>('actions');
  const [playlists, setPlaylists] = useState<UserPlaylist[]>([]);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    setPlaylists(getUserPlaylists());
    setView('actions');
    setIsCreating(false);
    setNewPlaylistName('');
    setIsOpen(true);
  };

  const handleClose = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsOpen(false);
  };

  const handleToggleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleLike(track);
    setIsOpen(false);
    showToast(liked ? `Removed "${track.title}" from Liked Songs` : `Saved "${track.title}" to Liked Songs`);
  };

  const handleAddToQueue = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToQueue?.(track);
    setIsOpen(false);
    showToast(`Added "${track.title}" to queue`);
  };

  const handleSelectPlaylist = (e: React.MouseEvent, playlist: UserPlaylist) => {
    e.stopPropagation();
    addTrackToPlaylist(playlist.id, track);
    setPlaylists(getUserPlaylists());
    setIsOpen(false);
    showToast(`Added to "${playlist.name}"`);
  };

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    const created = createPlaylist(trimmed);
    addTrackToPlaylist(created.id, track);
    setPlaylists(getUserPlaylists());
    setNewPlaylistName('');
    setIsCreating(false);
    setIsOpen(false);
    showToast(`Added to "${created.name}"`);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
        title="More options"
        aria-label={`More options for ${track.title}`}
      >
        <MoreVertical className="size-4" />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Options for ${track.title}`}
            className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs sm:p-4"
            onClick={handleClose}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#202024] border border-white/10 text-white shadow-2xl overflow-hidden pb-6 sm:pb-3"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag handle on mobile */}
              <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
                <div className="h-1 w-10 rounded-full bg-white/20" />
              </div>

              {/* Track Header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
                {view === 'playlists' && (
                  <button
                    type="button"
                    onClick={() => setView('actions')}
                    className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
                    aria-label="Back"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                )}
                <img
                  src={track.artworkUrl}
                  alt={track.title}
                  className="size-11 rounded-md object-cover shrink-0 bg-zinc-800"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
                  }}
                />
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-bold text-white">
                    {view === 'playlists' ? 'Add to Playlist' : track.title}
                  </p>
                  <p className="truncate text-xs text-spotify-subdued">
                    {view === 'playlists'
                      ? track.title
                      : track.artists.map((a) => a.name).join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close options"
                >
                  <X className="size-4.5" />
                </button>
              </div>

              {view === 'actions' ? (
                <div className="flex flex-col p-2">
                  <button
                    type="button"
                    onClick={handleToggleLike}
                    className="flex items-center gap-3.5 w-full rounded-xl px-3.5 py-3.5 text-left text-sm font-semibold text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`size-5 shrink-0 ${
                        liked ? 'fill-[#1ed760] text-[#1ed760]' : 'text-white/85'
                      }`}
                    />
                    <span>{liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddToQueue}
                    className="flex items-center gap-3.5 w-full rounded-xl px-3.5 py-3.5 text-left text-sm font-semibold text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                  >
                    <ListPlus className="size-5 text-spotify-green shrink-0" />
                    <span>Add to Queue</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPlaylists(getUserPlaylists());
                      setView('playlists');
                    }}
                    className="flex items-center gap-3.5 w-full rounded-xl px-3.5 py-3.5 text-left text-sm font-semibold text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer"
                  >
                    <ListMusic className="size-5 text-white/85 shrink-0" />
                    <span>Add to Playlist</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col p-2 max-h-[55vh] overflow-y-auto">
                  {/* Create new playlist */}
                  {isCreating ? (
                    <form
                      onSubmit={handleCreateAndAdd}
                      className="flex items-center gap-2 p-2 mb-1 rounded-xl bg-white/5 border border-white/10"
                    >
                      <input
                        type="text"
                        value={newPlaylistName}
                        onChange={(e) => setNewPlaylistName(e.target.value)}
                        placeholder="Playlist name..."
                        autoFocus
                        className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-sm text-white placeholder:text-white/45 outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!newPlaylistName.trim()}
                        className="rounded-full bg-spotify-green px-3.5 py-1.5 text-xs font-bold text-black disabled:opacity-40 cursor-pointer"
                      >
                        Create
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsCreating(true)}
                      className="flex items-center gap-3 w-full rounded-xl px-3 py-3 text-left text-sm font-semibold text-spotify-green hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <div className="grid size-9 place-items-center rounded-lg bg-spotify-green/15">
                        <Plus className="size-4.5" />
                      </div>
                      <span>New Playlist</span>
                    </button>
                  )}

                  {playlists.length === 0 ? (
                    <p className="py-6 text-center text-xs text-spotify-subdued">
                      No playlists yet. Create one above to save this song.
                    </p>
                  ) : (
                    playlists.map((pl) => {
                      const alreadyInPlaylist = pl.tracks.some((t) => t.id === track.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={(e) => handleSelectPlaylist(e, pl)}
                          className="flex items-center justify-between gap-3 w-full rounded-xl px-3 py-2.5 text-left hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10 text-white/75">
                              <ListMusic className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-white">
                                {pl.name}
                              </p>
                              <p className="truncate text-xs text-spotify-subdued">
                                {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                              </p>
                            </div>
                          </div>
                          {alreadyInPlaylist && (
                            <Check className="size-4 text-spotify-green shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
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
    </>
  );
};

export default TrackOptionsMenu;
