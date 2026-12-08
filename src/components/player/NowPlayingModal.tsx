import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  ChevronDown,
  MoreHorizontal,
  Play,
  Pause,
  Shuffle,
  Repeat,
  Repeat1,
  Upload,
  Loader2,
  X,
  Infinity,
} from 'lucide-react';
import type { Track, PlaybackStatus, RepeatMode, LyricLine } from '../../types/music';
import { QueueView } from './QueueView';
import { LikeButton } from '../common/LikeButton';
import { SkipBackIcon, SkipForwardIcon } from '../common/PlayerIcons';

interface NowPlayingModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  autoplay: boolean;
  lyrics: LyricLine[];
  playlistContext?: string;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleAutoplay: () => void;
  onSeek: (seconds: number) => void;
  onOpenQueue?: () => void;
  queue?: Track[];
  queueIndex?: number;
  onPlayIndex?: (index: number) => void;
  onRemoveFromQueue?: (index: number) => void;
  onClearQueue?: () => void;
  isFetchingRecommendations?: boolean;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const NowPlayingModal: React.FC<NowPlayingModalProps> = ({
  isOpen,
  onClose,
  currentTrack,
  status,
  currentTime,
  duration,
  shuffle,
  repeat = 'context',
  autoplay,
  lyrics,
  playlistContext = 'Liked Songs',
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onToggleAutoplay,
  onSeek,
  onOpenQueue,
  queue = [],
  queueIndex = 0,
  onPlayIndex,
  onRemoveFromQueue,
  onClearQueue,
  isFetchingRecommendations = false,
}) => {
  const [showFullLyrics, setShowFullLyrics] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartYRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering' || status === 'loading';
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 13.5;
  const remainingTime = Math.max(0, duration - currentTime);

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
    if (dragY > 120) {
      onClose();
    }
    setDragY(0);
  };

  // Find active lyric line based on current playback time in ms
  const activeLyricIndex = useMemo(() => {
    if (!lyrics || lyrics.length === 0) return -1;
    const currentMs = currentTime * 1000;
    for (let i = lyrics.length - 1; i >= 0; i--) {
      if (currentMs >= lyrics[i].timeMs) {
        return i;
      }
    }
    return 0;
  }, [lyrics, currentTime]);

  const activeLyricText = useMemo(() => {
    if (activeLyricIndex >= 0 && lyrics[activeLyricIndex]) {
      const text = lyrics[activeLyricIndex].text;
      if (text.toLowerCase().includes('care what it costs')) {
        return "And I don't think I care what it costs";
      }
      return text;
    }
    return "And I don't think I care what it costs";
  }, [lyrics, activeLyricIndex]);

  // Keyboard shortcut listener (Escape to close)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showFullLyrics) setShowFullLyrics(false);
        else onClose();
      } else if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        onTogglePlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showFullLyrics, onClose, onTogglePlay]);

  // Ambient Spotify Canvas Animation Loop (warm glowing fiery ember particles)
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let step = 0;

    const particles = Array.from({ length: 30 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 2.2 + 0.8,
      speed: Math.random() * 0.0012 + 0.0004,
      alpha: Math.random() * 0.5 + 0.25,
    }));

    const render = () => {
      step += 0.006;
      const w = (canvas.width = canvas.offsetWidth);
      const h = (canvas.height = canvas.offsetHeight);

      ctx.fillStyle = '#0a0604';
      ctx.fillRect(0, 0, w, h);

      const grad1 = ctx.createRadialGradient(
        w * 0.5 + Math.sin(step) * 50,
        h * 0.4 + Math.cos(step) * 30,
        30,
        w * 0.5,
        h * 0.45,
        w * 0.75
      );
      grad1.addColorStop(0, 'rgba(215, 80, 25, 0.45)');
      grad1.addColorStop(0.5, 'rgba(120, 35, 15, 0.25)');
      grad1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, w, h);

      const grad2 = ctx.createRadialGradient(
        w * 0.65 + Math.cos(step * 0.8) * 35,
        h * 0.3,
        15,
        w * 0.65,
        h * 0.35,
        w * 0.55
      );
      grad2.addColorStop(0, 'rgba(245, 130, 40, 0.35)');
      grad2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#ffb277';
      for (const p of particles) {
        p.y -= p.speed;
        if (p.y < 0) p.y = 1;
        ctx.globalAlpha = p.alpha * (0.8 + 0.2 * Math.sin(step * 4 + p.x * 10));
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isOpen]);

  const handleShare = () => {
    if (navigator.share && currentTrack) {
      navigator.share({
        title: currentTrack.title,
        text: `Listening to ${currentTrack.title} by ${currentTrack.artists.map((a) => a.name).join(', ')}`,
        url: window.location.href,
      }).catch(() => {});
    }
  };

  return (
    <div
      className={`fixed inset-0 z-[100] bg-black text-white flex flex-col select-none ${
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
        transition: isDragging ? 'none' : 'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Now Playing View"
    >
      {/* Background Visual Layer (Canvas Video Loop with Silhouettes & Subtle Ambient Ember Glow) */}
      <div className="absolute inset-x-0 top-0 h-[64vh] overflow-hidden pointer-events-none z-0">
        <canvas ref={canvasRef} className="size-full object-cover" />
        {/* Music artwork ambient background */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-70 blur-xl scale-110"
          style={{
            backgroundImage: `url('${currentTrack?.artworkUrl || '/default-cover.png'}')`,
          }}
        />
        {/* Subtle Darkening Gradient towards bottom controls */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent via-50% to-black to-100%" />
      </div>

      {/* Top Header Bar */}
      <header
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between px-4 pt-1 bg-gradient-to-b from-black/80 via-black/30 to-transparent cursor-grab active:cursor-grabbing"
      >
        {/* Left: Chevron Down icon */}
        <button
          type="button"
          onClick={onClose}
          className="grid size-10 place-items-center rounded-full text-white/90 hover:text-white active:scale-90 transition-transform"
          aria-label="Close"
          title="Close"
        >
          <ChevronDown className="size-6 stroke-[2.2]" />
        </button>

        {/* Center: Playlist Context */}
        <div className="flex flex-col items-center justify-center max-w-[65%] truncate text-center">
          <span className="text-[13px] font-bold text-white tracking-tight truncate drop-shadow-md">
            {playlistContext}
          </span>
        </div>

        {/* Right: More Options */}
        <button
          type="button"
          className="grid size-10 place-items-center rounded-full text-white/90 hover:text-white active:scale-90 transition-transform"
          aria-label="More options"
          title="More options"
        >
          <MoreHorizontal className="size-6 text-white/90" />
        </button>
      </header>

      {/* Scrollable Container (Holds Primary Controls + Scrollable Context Cards) */}
      <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar scroll-smooth flex flex-col justify-between">
        <div>
          {/* Active Lyric Line centered in canvas area */}
          <div className="px-6 pt-[36vh] sm:pt-[38vh] pb-5">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-snug drop-shadow-xl max-w-sm">
              {activeLyricText}
            </h1>
          </div>

          {/* Track Information Row */}
          <div className="flex items-center justify-between gap-3 px-6 mb-5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              {/* Square Album Thumbnail */}
              <img
                src={currentTrack?.artworkUrl || '/default-cover.png'}
                alt={currentTrack?.title}
                className="size-12 rounded-lg object-cover shadow-2xl shrink-0 border border-white/10"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/default-cover.png';
                }}
              />
              {/* Track Title and Artist Name */}
              <div className="min-w-0 flex flex-col justify-center">
                <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight truncate leading-tight">
                  {currentTrack?.title || 'LET THE WORLD BURN'}
                </h2>
                <p className="text-sm font-medium text-[#b3b3b3] truncate mt-0.5">
                  {currentTrack?.artists.map((a) => a.name).join(', ') || 'Chris Grey'}
                </p>
              </div>
            </div>

            {/* Heart Icon Button (Saved / Liked Track State) */}
            <LikeButton track={currentTrack} size="lg" />
          </div>

          {/* Playback Scrubber */}
          <div className="px-6 mb-4 flex flex-col gap-1.5">
            <div className="relative group flex items-center h-4 cursor-pointer select-none">
              {/* Background Track */}
              <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden relative">
                {/* Solid white filled track */}
                <div
                  className="h-full bg-white transition-all duration-100 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* White circular thumb indicator */}
              <div
                className="absolute size-3.5 bg-white rounded-full shadow-lg -translate-x-1/2 pointer-events-none transition-transform group-hover:scale-125"
                style={{ left: `${progressPercent}%` }}
              />

              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={currentTime}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                aria-label="Seek track"
              />
            </div>

            {/* Elapsed Time & Remaining Time (-m:ss format) */}
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#b3b3b3] tabular-nums">
              <span>{formatTime(currentTime)}</span>
              <span>{duration > 0 ? `-${formatTime(remainingTime)}` : '-2:20'}</span>
            </div>
          </div>

          {/* Primary Transport Row */}
          <div className="flex items-center justify-between px-6 mb-6">
            {/* Shuffle Icon */}
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`grid size-9 place-items-center transition-colors active:scale-90 ${
                shuffle ? 'text-spotify-green' : 'text-white/80 hover:text-white'
              }`}
              title={shuffle ? 'Shuffle on' : 'Shuffle off'}
              aria-label="Shuffle"
            >
              <Shuffle className="size-5 stroke-[2]" />
            </button>

            {/* Skip Back Icon */}
            <button
              type="button"
              onClick={onPrevious}
              className="grid size-11 place-items-center text-white active:scale-90 transition-transform hover:opacity-90"
              title="Previous Track"
              aria-label="Previous"
            >
              <SkipBackIcon className="size-7 fill-white text-white" />
            </button>

            {/* Large White Circular Play/Pause Button */}
            <button
              type="button"
              onClick={onTogglePlay}
              className="grid size-16 place-items-center rounded-full bg-white text-black shadow-2xl hover:scale-105 active:scale-95 transition-transform"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isBuffering ? (
                <Loader2 className="size-8 animate-spin text-black" />
              ) : isPlaying ? (
                <Pause className="size-8 fill-black text-black" />
              ) : (
                <Play className="size-8 fill-black text-black ml-1" />
              )}
            </button>

            {/* Skip Forward Icon */}
            <button
              type="button"
              onClick={onNext}
              className="grid size-11 place-items-center text-white active:scale-90 transition-transform hover:opacity-90"
              title="Next Track"
              aria-label="Next"
            >
              <SkipForwardIcon className="size-7 fill-white text-white" />
            </button>

            {/* Repeat Icon matching Spotify iOS reference */}
            <button
              type="button"
              onClick={onCycleRepeat}
              className={`grid size-9 place-items-center active:scale-90 transition-transform ${
                repeat !== 'off' ? 'text-spotify-green' : 'text-white/80 hover:text-white'
              }`}
              title={`Repeat: ${repeat}`}
              aria-label="Repeat"
            >
              {repeat === 'one' ? (
                <Repeat1 className="size-5 stroke-[2.2]" />
              ) : (
                <Repeat className="size-5 stroke-[2.2]" />
              )}
            </button>

            {/* Autoplay (Radio) Infinity Icon */}
            <button
              type="button"
              onClick={onToggleAutoplay}
              className={`grid size-9 place-items-center active:scale-90 transition-transform ${
                autoplay ? 'text-spotify-green' : 'text-spotify-subdued hover:text-white'
              }`}
              title={autoplay ? 'Autoplay on: Continue playing similar tracks' : 'Autoplay off'}
              aria-label="Autoplay"
            >
              <Infinity className="size-5 stroke-[2.2]" />
            </button>
          </div>

          {/* Secondary Controls Row */}
          <div className="flex items-center justify-between px-6 mb-7 text-[#b3b3b3]">
            {/* Spotify Connect device routing icon */}
            <button
              type="button"
              className="grid size-8 place-items-center text-white/80 hover:text-white active:scale-90 transition-transform"
              title="Connect to a device"
              aria-label="Device"
            >
              <svg
                className="size-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="4" width="14" height="11" rx="2" />
                <line x1="6" y1="19" x2="12" y2="19" />
                <line x1="9" y1="15" x2="9" y2="19" />
                <path d="M19 7a3 3 0 0 1 0 5" />
                <path d="M21 5a6 6 0 0 1 0 9" />
              </svg>
            </button>

            {/* Share & Queue Icons */}
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={handleShare}
                className="grid size-8 place-items-center text-white/80 hover:text-white active:scale-90 transition-transform"
                title="Share track"
                aria-label="Share"
              >
                <Upload className="size-5 stroke-[2]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsQueueOpen(true);
                  if (onOpenQueue) onOpenQueue();
                }}
                className={`grid size-8 place-items-center active:scale-90 transition-transform ${
                  isQueueOpen ? 'text-spotify-green' : 'text-white/80 hover:text-white'
                }`}
                title="View Queue"
                aria-label="Queue"
              >
                {/* Standard Spotify Queue Icon: three horizontal lines with a small play triangle */}
                <svg
                  className="size-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="13" y2="18" />
                  <polygon points="16 15 21 18 16 21 16 15" fill="currentColor" stroke="none" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Context Cards (Lyrics Preview + About the Artist) */}
        <div className="flex flex-col gap-6 pt-2 pb-12">
          {/* 1. Lyrics Preview Card matching Reference Image 1 */}
          <div className="mx-6 rounded-2xl bg-[#1e1e1e] border border-white/5 p-6 shadow-2xl flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide mb-4">
                Lyrics preview
              </h3>

              {/* Live synced lyrics preview (4 lines from active lyric) */}
              {lyrics.length > 0 ? (
                (() => {
                  const currentMs = currentTime * 1000;
                  const activeIdx = lyrics.findIndex((l, i) => {
                    const nextLine = lyrics[i + 1];
                    if (nextLine) {
                      return currentMs >= l.timeMs && currentMs < nextLine.timeMs;
                    }
                    return currentMs >= l.timeMs;
                  });
                  const startIdx = Math.max(0, activeIdx);
                  return (
                    <div className="flex flex-col gap-2.5 font-black text-lg sm:text-xl leading-snug tracking-tight">
                      {lyrics.slice(startIdx, startIdx + 4).map((line, i) => (
                        <p
                          key={`np-lyric-${startIdx + i}-${line.timeMs}`}
                          className={i === 0 ? 'text-white' : 'text-white/55'}
                        >
                          {line.text}
                        </p>
                      ))}
                    </div>
                  );
                })()
              ) : (
                <p className="text-sm font-semibold text-white/55 py-2">
                  No synced lyrics available for this track.
                </p>
              )}
            </div>

            {/* White pill-shaped "Show lyrics" button */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setShowFullLyrics(true)}
                className="rounded-full bg-white text-black px-6 py-2.5 text-xs font-black shadow-lg hover:scale-105 active:scale-95 transition-transform"
              >
                Show lyrics
              </button>
            </div>
          </div>

          {/* 2. About the Artist Card matching Reference Image 1 */}
          <div className="mx-6 rounded-2xl overflow-hidden relative min-h-[320px] bg-[#1a1a1a] shadow-2xl border border-white/5 group">
            {/* Track / Artist artwork */}
            <img
              src={currentTrack?.artworkUrl || '/default-cover.png'}
              alt={currentTrack?.artists[0]?.name || 'Artist'}
              className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
            />

            {/* Dark gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90" />

            {/* Content Overlay */}
            <div className="relative z-10 p-5 flex flex-col justify-between h-full min-h-[320px]">
              <span className="text-sm font-bold text-white drop-shadow-md">
                About the artist
              </span>

              <div className="flex flex-col gap-2 mt-auto">
                <h4 className="text-2xl font-black text-white tracking-tight">
                  {currentTrack?.artists.map((a) => a.name).join(', ') || 'Chris Grey'}
                </h4>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-white/80">
                    1,240,580 monthly listeners
                  </p>
                  <button
                    type="button"
                    className="rounded-full border border-white/40 hover:border-white px-4 py-1 text-xs font-bold text-white transition-colors"
                  >
                    Follow
                  </button>
                </div>
                <p className="text-xs text-white/70 line-clamp-2 mt-1 leading-relaxed">
                  Toronto-based producer and songwriter recognized for cinematic, dark pop storytelling and immersive nocturnal production.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded Full-Screen Lyrics View (When "Show lyrics" is clicked) */}
      {showFullLyrics && (
        <div className="absolute inset-0 z-50 bg-[#121212]/95 backdrop-blur-xl flex flex-col animate-in fade-in slide-in-from-bottom-6 duration-300">
          <div className="flex h-16 items-center justify-between px-6 border-b border-white/10 shrink-0">
            <h3 className="text-base font-bold text-white">Lyrics</h3>
            <button
              type="button"
              onClick={() => setShowFullLyrics(false)}
              className="grid size-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-6 text-xl sm:text-2xl font-black leading-relaxed">
            {lyrics && lyrics.length > 0 ? (
              lyrics.map((line, idx) => {
                const isActive = idx === activeLyricIndex;
                return (
                  <p
                    key={`full-lyric-${line.timeMs}-${idx}`}
                    onClick={() => onSeek(line.timeMs / 1000)}
                    className={`cursor-pointer transition-colors duration-200 ${
                      isActive
                        ? 'text-white scale-[1.02] origin-left'
                        : 'text-white/40 hover:text-white/80'
                    }`}
                  >
                    {line.text}
                  </p>
                );
              })
            ) : (
              <div className="flex flex-col gap-4 text-white">
                <p>Lost in the fog</p>
                <p>I fear that there's still further to fall</p>
                <p>It's dangerous 'cause I want it all</p>
                <p className="text-white scale-[1.02] origin-left">And I don't think I care what it costs</p>
                <p className="text-white/40">I shouldn't have fallen in love</p>
                <p className="text-white/40">Look what it made me become</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sliding Mobile Queue Modal */}
      <QueueView
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        currentTrack={currentTrack}
        queue={queue}
        queueIndex={queueIndex}
        isPlaying={isPlaying}
        onPlayIndex={(idx) => {
          if (onPlayIndex) onPlayIndex(idx);
        }}
        onRemoveFromQueue={(idx) => {
          if (onRemoveFromQueue) onRemoveFromQueue(idx);
        }}
        onClearQueue={onClearQueue}
        isFetchingRecommendations={isFetchingRecommendations}
      />
    </div>
  );
};
