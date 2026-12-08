import React, { useRef, useState, useEffect } from 'react';
import { ChevronDown, X, GripVertical, Loader2, Music, Radio } from 'lucide-react';
import { Glass } from 'glisse';
import type { Track } from '../../types/music';
import { LikeButton } from '../common/LikeButton';

interface QueueViewProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  onPlayIndex: (index: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onClearQueue?: () => void;
  isFetchingRecommendations?: boolean;
}

const EqualizerIcon: React.FC = () => (
  <div className="flex items-end justify-center gap-[2.5px] h-3.5 w-4 shrink-0">
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-1" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-2" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-3" />
    <span className="w-[3px] bg-spotify-green rounded-full animate-eq-4" />
  </div>
);

export const QueueView: React.FC<QueueViewProps> = ({
  isOpen,
  onClose,
  currentTrack,
  queue,
  queueIndex,
  isPlaying,
  onPlayIndex,
  onRemoveFromQueue,
  onClearQueue,
  isFetchingRecommendations = false,
}) => {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartYRef = useRef(0);

  const upcomingTracks = queue.slice(queueIndex + 1);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (deltaY > 0) {
      setDragY(deltaY);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if (dragY > 100) {
      onClose();
    }
    setDragY(0);
  };

  // Keyboard shortcut (Escape to close)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[120] text-white flex flex-col select-none ${
        isOpen
          ? 'opacity-100 pointer-events-auto'
          : 'opacity-0 pointer-events-none'
      }`}
      style={{
        transform: isOpen
          ? dragY > 0
            ? `translateY(${dragY}px)`
            : 'translateY(0%)'
          : 'translateY(100%)',
        transition: isDragging
          ? 'none'
          : 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Queue Modal"
    >
      <Glass className="relative size-full flex flex-col bg-[#121214]/85 backdrop-blur-3xl overflow-hidden border-t border-white/10">
        {/* Header bar (Draggable down to dismiss) */}
        <header
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between px-4 pt-1 border-b border-white/5 bg-gradient-to-b from-black/80 to-transparent cursor-grab active:cursor-grabbing"
        >
          {/* Pull indicator */}
          <div className="absolute top-2 inset-x-0 mx-auto w-10 h-1 rounded-full bg-white/20 md:hidden" />

          {/* Left: Close button */}
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-full text-white/80 hover:text-white active:scale-90 transition-transform"
            aria-label="Close Queue"
          >
            <ChevronDown className="size-6 stroke-[2.2]" />
          </button>

          {/* Center: Title */}
          <div className="flex items-center gap-1.5">
            <Radio className="size-4 text-spotify-green" />
            <h2 className="text-base font-bold text-white tracking-wide">Queue</h2>
          </div>

          {/* Right: Clear Queue action or spacer */}
          <div className="w-10 flex justify-end">
            {upcomingTracks.length > 0 && onClearQueue && (
              <button
                type="button"
                onClick={onClearQueue}
                className="text-xs font-bold text-white/50 hover:text-white active:scale-95 transition-all py-1 px-1.5"
                title="Clear upcoming queue"
              >
                Clear
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Queue Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 no-scrollbar">
          {/* 1. NOW PLAYING SECTION */}
          {currentTrack && (
            <section aria-labelledby="now-playing-heading">
              <h3
                id="now-playing-heading"
                className="text-xs font-bold uppercase tracking-wider text-[#b3b3b3] mb-2 px-1"
              >
                Now Playing
              </h3>

              <div className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white/5 border border-white/5 shadow-md">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={currentTrack.artworkUrl || '/default-cover.png'}
                    alt={currentTrack.title}
                    className="size-12 rounded-lg object-cover shadow-md shrink-0 border border-white/10"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/default-cover.png';
                    }}
                  />
                  <div className="min-w-0 flex flex-col justify-center">
                    <p className="text-sm font-bold text-spotify-green truncate leading-tight">
                      {currentTrack.title}
                    </p>
                    <p className="text-xs font-medium text-[#b3b3b3] truncate mt-0.5">
                      {currentTrack.artists.map((a) => a.name).join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pr-2">
                  <LikeButton track={currentTrack} size="sm" />
                  {isPlaying ? (
                    <EqualizerIcon />
                  ) : (
                    <span className="size-2 rounded-full bg-spotify-green block" />
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 2. UP NEXT SECTION */}
          <section aria-labelledby="up-next-heading">
            <div className="flex items-center justify-between px-1 mb-2">
              <h3
                id="up-next-heading"
                className="text-xs font-bold uppercase tracking-wider text-[#b3b3b3] truncate max-w-[85%]"
              >
                Next From: {currentTrack?.title || 'Current Track'} Radio
              </h3>
              {isFetchingRecommendations && (
                <div className="flex items-center gap-1 text-[11px] font-semibold text-spotify-green">
                  <Loader2 className="size-3 animate-spin" />
                  <span>Autoplay</span>
                </div>
              )}
            </div>

            {upcomingTracks.length > 0 ? (
              <div className="flex flex-col gap-1">
                {upcomingTracks.map((track, relativeIdx) => {
                  const actualIdx = queueIndex + 1 + relativeIdx;
                  return (
                    <div
                      key={`${track.id}-${actualIdx}`}
                      onClick={() => onPlayIndex(actualIdx)}
                      className="group flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-white/10 active:bg-white/15 cursor-pointer transition-colors"
                      role="button"
                      tabIndex={0}
                      aria-label={`Play ${track.title}`}
                    >
                      {/* Left: Album Artwork + Title & Artist */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <img
                          src={track.artworkUrl || '/default-cover.png'}
                          alt={track.title}
                          className="size-11 rounded-lg object-cover shadow-sm shrink-0 border border-white/5"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              '/default-cover.png';
                          }}
                        />
                        <div className="min-w-0 flex flex-col justify-center">
                          <p className="text-sm font-semibold text-white truncate group-hover:text-spotify-green transition-colors leading-tight">
                            {track.title}
                          </p>
                          <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
                            {track.artists.map((a) => a.name).join(', ')}
                          </p>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <LikeButton track={track} size="sm" showOnHoverOnly />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFromQueue(actualIdx);
                          }}
                          className="grid size-8 place-items-center text-white/40 hover:text-white active:scale-90 transition-all rounded-full hover:bg-white/10"
                          title="Remove from queue"
                          aria-label={`Remove ${track.title} from queue`}
                        >
                          <X className="size-4" />
                        </button>
                        <div className="text-white/30 px-1">
                          <GripVertical className="size-4" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : isFetchingRecommendations ? (
              <div className="flex flex-col items-center justify-center py-12 text-white/50 gap-2">
                <Loader2 className="size-6 animate-spin text-spotify-green" />
                <p className="text-xs font-medium">Fetching similar songs for autoplay...</p>
              </div>
            ) : (
              <div className="py-12 text-center text-white/40 text-xs flex flex-col items-center">
                <Music className="size-8 mb-2 opacity-30" />
                <p className="font-semibold text-white/60">No upcoming tracks in queue</p>
                <p className="text-[11px] text-white/30 mt-1 max-w-xs">
                  Autoplay will dynamically add similar tracks based on this song's radio.
                </p>
              </div>
            )}
          </section>
        </div>
      </Glass>
    </div>
  );
};

export default QueueView;

