import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Loader2,
} from 'lucide-react';
import { SyncedLyrics } from '../lyrics/SyncedLyrics';
import type { Track, PlaybackStatus, RepeatMode, LyricLine } from '../../types/music';
import { LikeButton } from '../common/LikeButton';
import { SkipBackIcon, SkipForwardIcon } from '../common/PlayerIcons';

interface FullScreenPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  isMuted: boolean;
  lyrics: LyricLine[];
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const FullScreenPlayer: React.FC<FullScreenPlayerProps> = ({
  isOpen,
  onClose,
  currentTrack,
  status,
  currentTime,
  duration,
  shuffle,
  repeat,
  volume,
  isMuted,
  lyrics,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onSeek,
  onVolumeChange,
  onToggleMute,
}) => {
  const [isNativeFullScreen, setIsNativeFullScreen] = useState(false);
  const [showLyricsTab, setShowLyricsTab] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering' || status === 'loading';
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Keybindings (Esc to close, Space to toggle play)
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        onTogglePlay();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, onTogglePlay]);

  // Ambient Canvas animation effect
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let step = 0;

    const render = () => {
      step += 0.008;
      const w = (canvas.width = canvas.offsetWidth);
      const h = (canvas.height = canvas.offsetHeight);

      const grad = ctx.createRadialGradient(
        w * 0.5 + Math.sin(step) * 100,
        h * 0.4 + Math.cos(step) * 80,
        50,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.8
      );

      grad.addColorStop(0, 'rgba(214, 0, 23, 0.35)'); // Key accent glow
      grad.addColorStop(0.5, 'rgba(40, 20, 60, 0.45)');
      grad.addColorStop(1, 'rgba(10, 10, 15, 0.95)');

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (isPlaying) {
        animId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [isOpen, isPlaying]);

  const toggleNativeFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsNativeFullScreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsNativeFullScreen(false)).catch(() => {});
    }
  };

  if (!isOpen || !currentTrack) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Now Playing"
      className="fixed inset-0 z-modal isolate flex flex-col justify-between overflow-hidden text-white animate-enter select-none bg-black"
    >
      {/* Background Animated Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 size-full opacity-90 blur-2xl transition-opacity duration-1000"
      />

      {/* Dark vignette gradient overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/60" />

      {/* Top Action Bar */}
      <div className="relative z-1 flex items-center justify-between px-6 pt-5 pb-3">
        <button
          onClick={onClose}
          className="grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all shadow-md backdrop-blur-md"
          aria-label="Minimize player"
        >
          <ChevronDown className="size-6" />
        </button>

        <div className="flex items-center gap-1 rounded-full bg-white/10 p-1 backdrop-blur-md border border-white/10">
          <button
            onClick={() => setShowLyricsTab(false)}
            className={`rounded-full px-4 py-1.5 type-callout-emphasized transition-all ${
              !showLyricsTab ? 'bg-white text-black shadow-sm' : 'text-white/70 hover:text-white'
            }`}
          >
            Artwork
          </button>
          <button
            onClick={() => setShowLyricsTab(true)}
            className={`rounded-full px-4 py-1.5 type-callout-emphasized transition-all ${
              showLyricsTab ? 'bg-white text-black shadow-sm' : 'text-white/70 hover:text-white'
            }`}
          >
            Lyrics
          </button>
        </div>

        <button
          onClick={toggleNativeFullScreen}
          className="grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 active:scale-95 transition-all shadow-md backdrop-blur-md"
          aria-label={isNativeFullScreen ? 'Exit full screen' : 'Enter full screen'}
        >
          {isNativeFullScreen ? <Minimize2 className="size-5" /> : <Maximize2 className="size-5" />}
        </button>
      </div>

      {/* Main Body: Artwork & Synced Lyrics */}
      <div className="relative z-1 flex flex-1 items-center justify-center overflow-hidden px-6 py-4 md:px-16">
        <div className="grid size-full max-w-6xl grid-cols-1 items-center gap-8 md:grid-cols-2">
          {/* Left Column: Artwork & Track Metadata */}
          <div className={`flex flex-col items-center justify-center transition-all duration-500 ${
            showLyricsTab ? 'max-md:hidden' : 'flex'
          }`}>
            <div className="relative aspect-square w-[min(70vw,420px)] overflow-hidden rounded-2xl shadow-2xl border border-white/10 group">
              <img
                src={currentTrack.artworkUrl}
                alt={currentTrack.title}
                className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            <div className="mt-8 flex w-[min(70vw,420px)] items-center justify-between">
              <div className="min-w-0 pr-4">
                <div className="flex items-center gap-2.5">
                  <h1 className="type-large-title-emphasized text-white tracking-tight truncate">
                    {currentTrack.title}
                  </h1>
                  {currentTrack.audioQuality && (
                    <span className="rounded-full bg-white/20 backdrop-blur-md px-2.5 py-0.5 text-xs font-semibold text-white shrink-0">
                      {currentTrack.audioQuality}
                    </span>
                  )}
                </div>
                <p className="type-title-2 text-white/70 truncate mt-1">
                  {currentTrack.artists.map((a) => a.name).join(', ')}
                </p>
                {currentTrack.album?.name && (
                  <p className="type-callout text-white/40 truncate mt-0.5">
                    {currentTrack.album.name}
                  </p>
                )}
              </div>

              <LikeButton track={currentTrack} size="lg" />
            </div>
          </div>

          {/* Right Column: Synced Karaoke Lyrics */}
          <div className="flex h-[min(65vh,580px)] flex-col justify-center overflow-hidden">
            <SyncedLyrics
              lyrics={lyrics}
              currentTime={currentTime}
              onSeek={onSeek}
            />
          </div>
        </div>
      </div>

      {/* Bottom Transport Controls */}
      <div className="relative z-1 flex flex-col items-center justify-center px-6 pb-8 pt-4 max-w-2xl mx-auto w-full">
        {/* Scrubber Bar */}
        <div className="w-full flex flex-col gap-1.5 mb-4">
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progressPercent || 0}
            onChange={(e) => onSeek((parseFloat(e.target.value) / 100) * duration)}
            className="w-full h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer accent-white focus:outline-none"
            aria-label="Seek track"
          />
          <div className="flex justify-between type-caption-2 text-white/60 tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Playback Buttons */}
        <div className="flex items-center justify-center gap-6">
          <button
            onClick={onToggleShuffle}
            className={`grid size-10 place-items-center transition-colors ${
              shuffle ? 'text-key' : 'text-white/60 hover:text-white'
            }`}
            aria-label="Shuffle"
          >
            <Shuffle className="size-5" />
          </button>

          <button
            onClick={onPrevious}
            className="grid size-12 place-items-center rounded-full text-white/80 hover:text-white active:scale-90 transition-all"
            aria-label="Previous"
          >
            <SkipBackIcon className="size-6 fill-current" />
          </button>

          <button
            onClick={onTogglePlay}
            className="grid size-16 place-items-center rounded-full bg-white text-black shadow-xl hover:scale-105 active:scale-95 transition-all"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isBuffering ? (
              <Loader2 className="size-7 animate-spin" />
            ) : isPlaying ? (
              <Pause className="size-7 fill-current" />
            ) : (
              <Play className="size-7 fill-current ml-1" />
            )}
          </button>

          <button
            onClick={onNext}
            className="grid size-12 place-items-center rounded-full text-white/80 hover:text-white active:scale-90 transition-all"
            aria-label="Next"
          >
            <SkipForwardIcon className="size-6 fill-current" />
          </button>

          <button
            onClick={onCycleRepeat}
            className={`grid size-10 place-items-center transition-colors ${
              repeat !== 'off' ? 'text-key' : 'text-white/60 hover:text-white'
            }`}
            aria-label="Repeat"
          >
            {repeat === 'one' ? <Repeat1 className="size-5" /> : <Repeat className="size-5" />}
          </button>
        </div>

        {/* Volume Sub-Bar */}
        <div className="mt-4 flex items-center justify-center gap-3 w-64 max-sm:hidden">
          <button
            onClick={onToggleMute}
            className="text-white/60 hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-white/20 rounded-full appearance-none cursor-pointer accent-white focus:outline-none"
            aria-label="Volume"
          />
        </div>
      </div>
    </div>
  );
};
