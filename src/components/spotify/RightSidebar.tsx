import React, { useEffect, useRef } from 'react';
import {
  X,
  Music2,
  Disc,
  Play,
  Pause,
  Trash2,
  Maximize2,
  MoreHorizontal,
  Shuffle,
  Repeat,
  Repeat1,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';
import type { Track, LyricLine, PlaybackStatus, RepeatMode } from '../../types/music';
import { LikeButton } from '../common/LikeButton';
import { SkipBackIcon, SkipForwardIcon } from '../common/PlayerIcons';

export type RightSidebarTab = 'info' | 'lyrics' | 'queue';

interface RightSidebarProps {
  currentTrack: Track | null;
  lyrics: LyricLine[];
  currentTime: number;
  duration?: number;
  status?: PlaybackStatus;
  shuffle?: boolean;
  repeat?: RepeatMode;
  queue: Track[];
  queueIndex: number;
  onClose: () => void;
  width: number;
  onWidthChange: (w: number) => void;
  tab: RightSidebarTab;
  onTabChange: (t: RightSidebarTab) => void;
  onPlayTrack: (track: Track) => void;
  onRemoveFromQueue?: (idx: number) => void;
  onSeek: (seconds: number) => void;
  onTogglePlay?: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  onToggleShuffle?: () => void;
  onCycleRepeat?: () => void;
  onOpenFullScreen?: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  currentTrack,
  lyrics,
  currentTime,
  duration = 0,
  status = 'idle',
  shuffle = false,
  repeat = 'off',
  queue,
  queueIndex,
  onClose,
  width,
  onWidthChange,
  tab,
  onTabChange,
  onPlayTrack,
  onRemoveFromQueue,
  onSeek,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onOpenFullScreen,
}) => {
  const activeLyricRef = useRef<HTMLParagraphElement | null>(null);

  // Split-pane Drag Resizer Handler on Left Edge
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = width;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = startX - moveEvent.clientX;
      const newWidth = Math.max(260, Math.min(500, startWidth + delta));
      onWidthChange(newWidth);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const nextTrack = queue[queueIndex + 1] || null;

  // Active lyric index calculation
  const activeLyricIdx = lyrics.findIndex((l, i) => {
    const nextLine = lyrics[i + 1];
    const currentMs = currentTime * 1000;
    if (nextLine) {
      return currentMs >= l.timeMs && currentMs < nextLine.timeMs;
    }
    return currentMs >= l.timeMs;
  });

  // Autoscroll active lyric in lyrics tab
  useEffect(() => {
    if (tab === 'lyrics' && activeLyricRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLyricIdx, tab]);

  if (!currentTrack) {
    return (
      <aside
        className="area-right-sidebar relative hidden lg:flex h-full flex-col rounded-panel bg-spotify-panel p-4 text-white overflow-hidden"
        style={{ width: `${width}px` }}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <span className="text-base font-bold">Now Playing</span>
          <button
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-spotify-subdued text-center p-6">
          <Disc className="size-12 mb-3 stroke-[1.5] text-spotify-muted animate-spin" />
          <p className="text-sm font-semibold text-white">No track playing</p>
          <p className="text-xs mt-1">Select a track to inspect details and synced lyrics.</p>
        </div>
      </aside>
    );
  }

  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering' || status === 'loading';
  const effectiveDuration = duration || currentTrack?.durationSec || 0;
  const progressPercent = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <aside
      className="area-right-sidebar relative hidden lg:flex h-full flex-col rounded-2xl bg-[#121212] overflow-hidden text-white select-none border border-white/[0.06]"
      style={{ width: `${width}px` }}
      aria-label="Now Playing Context View"
    >
      {/* Resizer Handle on Left Edge */}
      <div
        onMouseDown={handleMouseDown}
        className="absolute top-0 left-0 bottom-0 w-2 cursor-col-resize hover:bg-white/20 transition-colors z-20 group"
        title="Drag to resize panel"
      >
        <div className="h-full w-[1px] bg-transparent group-hover:bg-white/40" />
      </div>

      {/* Header */}
      <div className="shrink-0 flex h-13 items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          {tab !== 'info' && (
            <button
              type="button"
              onClick={() => onTabChange('info')}
              className="text-xs font-semibold text-white/60 hover:text-white transition-colors"
            >
              ← Back
            </button>
          )}
          <span className="text-[15px] font-bold text-white tracking-tight">
            {tab === 'lyrics' ? 'Lyrics' : tab === 'queue' ? 'Queue' : 'Now Playing'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {onOpenFullScreen && (
            <button
              type="button"
              onClick={onOpenFullScreen}
              className="grid size-8 place-items-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
              title="Expand Now Playing"
            >
              <Maximize2 className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onTabChange(tab === 'queue' ? 'info' : 'queue')}
            className={`grid size-8 place-items-center rounded-full transition-colors ${
              tab === 'queue'
                ? 'bg-white/15 text-[#1ED760]'
                : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
            title="Toggle Queue"
          >
            <MoreHorizontal className="size-4.5" />
          </button>
        </div>
      </div>

      {/* TAB 1: Now Playing Card (Exact Reference Match) */}
      {tab === 'info' && (
        <div className="flex-1 overflow-y-auto flex flex-col gap-4 px-4 pb-4 pt-1">
          {/* Large Square Album Artwork */}
          <div
            onClick={onOpenFullScreen}
            className="relative aspect-square w-full overflow-hidden rounded-xl shadow-2xl bg-zinc-900 cursor-pointer"
          >
            <img
              src={currentTrack.artworkUrl}
              alt={currentTrack.title}
              className="size-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
              }}
            />
          </div>

          {/* Track Title, Artist & Like Button */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="min-w-0 flex-1">
              <h1 className="text-[19px] font-bold tracking-tight text-white truncate leading-tight">
                {currentTrack.title}
              </h1>
              <p className="text-[13.5px] text-white/60 truncate mt-0.5">
                {currentTrack.artists.map((a) => a.name).join(', ')}
              </p>
            </div>

            <LikeButton track={currentTrack} size="md" />
          </div>

          {/* Interactive Scrubber & Timestamps */}
          <div className="flex flex-col gap-1.5">
            <div className="group relative flex h-3 w-full items-center">
              <div className="h-[4px] w-full rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={progressPercent}
                onChange={(e) => {
                  const pct = parseFloat(e.target.value);
                  if (effectiveDuration > 0) {
                    onSeek((pct / 100) * effectiveDuration);
                  }
                }}
                aria-label="Seek track position"
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-white/55 tabular-nums">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(effectiveDuration)}</span>
            </div>
          </div>

          {/* Playback Controls Row */}
          <div className="flex items-center justify-between px-1 py-1">
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`grid size-8 place-items-center rounded-full transition-colors ${
                shuffle ? 'text-[#1ED760]' : 'text-white/60 hover:text-white'
              }`}
              aria-label="Shuffle"
            >
              <Shuffle className="size-4" />
            </button>

            <button
              type="button"
              onClick={onPrevious}
              className="grid size-9 place-items-center text-white/85 hover:text-white active:scale-95 transition-all"
              aria-label="Previous"
            >
              <SkipBackIcon className="size-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              className="grid size-12 place-items-center rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform shadow-lg"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isBuffering ? (
                <Loader2 className="size-5 animate-spin text-black" />
              ) : isPlaying ? (
                <Pause className="size-5 fill-black" />
              ) : (
                <Play className="size-5 fill-black ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              className="grid size-9 place-items-center text-white/85 hover:text-white active:scale-95 transition-all"
              aria-label="Next"
            >
              <SkipForwardIcon className="size-5" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              className={`grid size-8 place-items-center rounded-full transition-colors ${
                repeat !== 'off' ? 'text-[#1ED760]' : 'text-white/60 hover:text-white'
              }`}
              aria-label="Repeat"
            >
              {repeat === 'one' ? (
                <Repeat1 className="size-4" />
              ) : (
                <Repeat className="size-4" />
              )}
            </button>
          </div>

          {/* Lyrics Preview Card */}
          <div
            onClick={() => onTabChange('lyrics')}
            className="rounded-xl bg-white/[0.06] hover:bg-white/[0.09] border border-white/[0.05] p-3.5 flex flex-col gap-2 cursor-pointer transition-colors group"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-white/75">
              <span>Lyrics preview</span>
              <ArrowUpRight className="size-4 text-white/55 group-hover:text-white transition-colors" />
            </div>

            {lyrics.length > 0 ? (
              <div className="flex flex-col gap-1 pt-0.5">
                {lyrics
                  .slice(Math.max(0, activeLyricIdx), Math.max(0, activeLyricIdx) + 3)
                  .map((l, i) => (
                    <p
                      key={`snippet-${i}`}
                      className={`text-[15px] font-bold leading-snug line-clamp-1 ${
                        i === 0 ? 'text-white' : 'text-white/55'
                      }`}
                    >
                      {l.text}
                    </p>
                  ))}
              </div>
            ) : (
              <p className="text-sm font-semibold text-white/50 py-1">
                Synced lyrics will appear here...
              </p>
            )}
          </div>

          {/* Next in Queue subtle link */}
          {nextTrack && (
            <div
              onClick={() => onTabChange('queue')}
              className="rounded-xl bg-white/[0.04] hover:bg-white/[0.08] p-3 flex items-center gap-3 cursor-pointer transition-colors"
            >
              <img
                src={nextTrack.artworkUrl || '/default-cover.png'}
                alt={nextTrack.title}
                className="size-10 rounded-md object-cover shrink-0"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/default-cover.png';
                }}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">
                  Next in Queue
                </p>
                <p className="text-xs font-semibold text-white truncate">
                  {nextTrack.title} • {nextTrack.artists.map((a) => a.name).join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Full Synced Lyrics Mode */}
      {tab === 'lyrics' && (
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 bg-gradient-to-b from-[#2a1b4e] via-spotify-panel to-spotify-panel">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">Synced Lyrics</h3>
              <p className="text-xs text-spotify-subdued">Powered by LRCLIB</p>
            </div>
          </div>

          {lyrics.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-spotify-subdued">
              <Music2 className="size-10 mb-2 stroke-[1.5] text-spotify-muted animate-pulse" />
              <p className="text-sm font-semibold text-white">No synchronized lyrics</p>
              <p className="text-xs mt-1">Instrumental or lyrics unavailable for this track.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5 py-4">
              {lyrics.map((line, idx) => {
                const isCurrent = idx === activeLyricIdx;
                const isPast = idx < activeLyricIdx;
                return (
                  <p
                    key={`lyric-full-${idx}`}
                    ref={isCurrent ? activeLyricRef : null}
                    onClick={() => onSeek(line.timeMs / 1000)}
                    className={`cursor-pointer transition-all duration-300 text-lg font-extrabold leading-snug rounded px-2 py-1 ${
                      isCurrent
                        ? 'text-white scale-[1.03] origin-left bg-white/10'
                        : isPast
                        ? 'text-white/60 hover:text-white/80'
                        : 'text-white/30 hover:text-white/60'
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Up Next Queue Mode */}
      {tab === 'queue' && (
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-bold text-spotify-subdued uppercase tracking-wider mb-2">
              Now Playing
            </h3>
            <div className="flex items-center gap-3 p-2.5 rounded-md bg-white/10">
              <img
                src={currentTrack.artworkUrl}
                alt=""
                className="size-11 rounded object-cover shadow-xs shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-spotify-green truncate">
                  {currentTrack.title}
                </p>
                <p className="text-xs text-spotify-subdued truncate">
                  {currentTrack.artists.map((a) => a.name).join(', ')}
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-spotify-subdued uppercase tracking-wider">
                Next in Queue ({Math.max(0, queue.length - queueIndex - 1)})
              </h3>
            </div>

            {queue.slice(queueIndex + 1).length === 0 ? (
              <p className="text-xs text-spotify-subdued py-6 text-center">
                No upcoming tracks in queue. Add tracks from Search or Library.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-white/5">
                {queue.slice(queueIndex + 1).map((track, i) => {
                  const actualIdx = queueIndex + 1 + i;
                  return (
                    <div
                      key={`queue-${track.id}-${i}`}
                      onClick={() => onPlayTrack(track)}
                      className="group flex items-center justify-between p-2 rounded hover:bg-white/10 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <span className="w-4 text-center text-xs text-spotify-subdued group-hover:hidden">
                          {i + 1}
                        </span>
                        <Play className="size-4 text-white hidden group-hover:block shrink-0 fill-current ml-0.5" />
                        <img
                          src={track.artworkUrl}
                          alt=""
                          className="size-9 rounded object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {track.title}
                          </p>
                          <p className="text-[11px] text-spotify-subdued truncate">
                            {track.artists.map((a) => a.name).join(', ')}
                          </p>
                        </div>
                      </div>

                      {onRemoveFromQueue && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFromQueue(actualIdx);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-spotify-subdued hover:text-white"
                          title="Remove from queue"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
