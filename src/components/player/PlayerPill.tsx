import React from 'react';
import {
  Play,
  Pause,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Mic2,
  Loader2,
} from 'lucide-react';
import type { Track, PlaybackStatus, RepeatMode } from '../../types/music';
import { SkipBackIcon, SkipForwardIcon } from '../common/PlayerIcons';

interface PlayerPillProps {
  currentTrack: Track | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  isMuted: boolean;
  isLyricsOpen: boolean;
  onOpenFullScreen?: () => void;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleLyrics: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlayerPill: React.FC<PlayerPillProps> = ({
  currentTrack,
  status,
  currentTime,
  duration,
  shuffle,
  repeat,
  volume,
  isMuted,
  isLyricsOpen,
  onOpenFullScreen,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleLyrics,
}) => {
  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering' || status === 'loading';
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    onSeek((val / 100) * duration);
  };

  return (
    <div
      className={`pointer-events-none fixed bottom-5 left-0 right-0 sm:left-[260px] z-40 flex justify-center px-4 max-sm:bottom-3 max-sm:px-2.5 transition-all duration-300 ${
        isLyricsOpen ? 'sm:pr-[320px]' : ''
      }`}
      role="region"
      aria-label="Audio Player"
    >
      <div className="glass-pill group/pill pointer-events-auto relative grid h-[64px] w-full max-w-[760px] grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-4 rounded-pill px-3.5 sm:px-4 shadow-2xl">
        {/* Left Section: Controls */}
        <div className="flex items-center gap-1">
          {/* Shuffle */}
          <button
            onClick={onToggleShuffle}
            className={`grid size-8 place-items-center rounded-full transition-colors ${
              shuffle ? 'text-key' : 'text-secondary hover:text-primary'
            }`}
            title="Shuffle"
            aria-label="Shuffle"
            aria-pressed={shuffle}
          >
            <Shuffle className="size-4" />
          </button>

          {/* Previous */}
          <button
            onClick={onPrevious}
            disabled={!currentTrack}
            className="grid size-8 place-items-center rounded-full text-secondary hover:text-primary active:scale-95 transition-all disabled:opacity-40"
            title="Previous track"
            aria-label="Previous"
          >
            <SkipBackIcon className="size-4.5 fill-current" />
          </button>

          {/* Play/Pause */}
          <button
            onClick={onTogglePlay}
            disabled={!currentTrack}
            className="grid size-9 place-items-center rounded-full bg-primary text-page hover:scale-105 active:scale-95 transition-all disabled:opacity-40 shadow-sm"
            title={isPlaying ? 'Pause' : 'Play'}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isBuffering ? (
              <Loader2 className="size-4.5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="size-4.5 fill-current" />
            ) : (
              <Play className="size-4.5 fill-current ml-0.5" />
            )}
          </button>

          {/* Next */}
          <button
            onClick={onNext}
            disabled={!currentTrack}
            className="grid size-8 place-items-center rounded-full text-secondary hover:text-primary active:scale-95 transition-all disabled:opacity-40"
            title="Next track"
            aria-label="Next"
          >
            <SkipForwardIcon className="size-4.5 fill-current" />
          </button>

          {/* Repeat */}
          <button
            onClick={onCycleRepeat}
            className={`grid size-8 place-items-center rounded-full transition-colors ${
              repeat !== 'off' ? 'text-key' : 'text-secondary hover:text-primary'
            }`}
            title={`Repeat mode: ${repeat}`}
            aria-label="Repeat"
          >
            {repeat === 'one' ? (
              <Repeat1 className="size-4" />
            ) : (
              <Repeat className="size-4" />
            )}
          </button>
        </div>

        {/* Center Section: Track Info & Scrub Bar */}
        <div className="flex min-w-0 flex-col justify-center px-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div
              onClick={onOpenFullScreen}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group/title"
              title="Open full screen player"
            >
              {currentTrack?.artworkUrl && (
                <img
                  src={currentTrack.artworkUrl}
                  alt={currentTrack.title}
                  className="size-7 rounded-[4px] object-cover shadow-xs shrink-0 group-hover/title:scale-105 transition-transform"
                />
              )}
              <div className="min-w-0 truncate">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="type-callout-emphasized text-primary truncate block group-hover/title:text-key transition-colors">
                    {currentTrack ? currentTrack.title : 'No track playing'}
                  </span>
                  {currentTrack?.audioQuality && (
                    <span className="rounded-full bg-emerald-500/15 dark:bg-emerald-400/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      {currentTrack.provider === 'youtube'
                        ? 'YouTube HQ'
                        : currentTrack.audioQuality.includes('320')
                        ? '320 kbps'
                        : '160 kbps'}
                    </span>
                  )}
                </div>
                <span className="type-caption-2 text-secondary truncate block -mt-0.5">
                  {currentTrack
                    ? currentTrack.artists.map((a) => a.name).join(', ')
                    : 'Select a track from the catalog'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {currentTrack?.audioQuality && (
                <span className="rounded bg-black/5 dark:bg-white/10 px-1.5 py-0.5 text-[9px] font-medium text-secondary max-sm:hidden">
                  {currentTrack.audioQuality}
                </span>
              )}
              <div className="type-caption-2 text-tertiary tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>
            </div>
          </div>

          {/* Scrubber Slider */}
          <div className="relative flex items-center group/scrub">
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={progressPercent || 0}
              onChange={handleSeekChange}
              disabled={!currentTrack}
              aria-label="Seek timeline"
              className="w-full h-1 bg-black/10 dark:bg-white/15 rounded-full appearance-none cursor-pointer accent-key focus:outline-none transition-all group-hover/scrub:h-1.5"
            />
          </div>
        </div>

        {/* Right Section: Volume & Lyrics Toggle */}
        <div className="flex items-center gap-1.5 pl-1">
          {/* Mute / Volume */}
          <div className="flex items-center gap-1 max-sm:hidden">
            <button
              onClick={onToggleMute}
              className="grid size-8 place-items-center rounded-full text-secondary hover:text-primary transition-colors"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="w-16 h-1 bg-black/10 dark:bg-white/15 rounded-full appearance-none cursor-pointer accent-key focus:outline-none"
              aria-label="Volume"
            />
          </div>

          {/* Synced Lyrics Toggle */}
          <button
            onClick={onToggleLyrics}
            className={`grid size-8 place-items-center rounded-full transition-all active:scale-95 ${
              isLyricsOpen
                ? 'bg-key text-white shadow-sm'
                : 'text-secondary hover:text-primary hover:bg-black/5 dark:hover:bg-white/5'
            }`}
            title="Toggle Synced Lyrics"
            aria-label="Synced Lyrics"
            aria-pressed={isLyricsOpen}
          >
            <Mic2 className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
