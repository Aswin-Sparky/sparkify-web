import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Shuffle,
  Repeat,
  Repeat1,
  Infinity as InfinityIcon,
  Volume2,
  VolumeX,
  Mic2,
  PanelRight,
  ListMusic,
  Maximize2,
  Loader2,
  Headphones,
} from 'lucide-react';
import { Glass } from 'glisse';
import { useTheme } from '../../context/ThemeContext';
import type { Track, PlaybackStatus, RepeatMode } from '../../types/music';
import { LikeButton } from '../common/LikeButton';
import { SkipBackIcon, SkipForwardIcon } from '../common/PlayerIcons';

interface BottomPlayerProps {
  currentTrack: Track | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  autoplay: boolean;
  volume: number;
  isMuted: boolean;
  isRightSidebarOpen: boolean;
  onTogglePlay: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleAutoplay: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleRightSidebar: () => void;
  onOpenFullScreen?: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getFallbackDeviceName(): string {
  if (typeof navigator === 'undefined') return 'This Device';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android Device';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  return 'This Device';
}

function cleanAudioDeviceLabel(label: string): string {
  return label
    .replace(/^Default\s*-\s*/i, '')
    .replace(/^Communications\s*-\s*/i, '')
    .trim();
}

export const BottomPlayer: React.FC<BottomPlayerProps> = ({
  currentTrack,
  status,
  currentTime,
  duration,
  shuffle,
  repeat,
  autoplay,
  volume,
  isMuted,
  isRightSidebarOpen,
  onTogglePlay,
  onPrevious,
  onNext,
  onToggleShuffle,
  onCycleRepeat,
  onToggleAutoplay,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleRightSidebar,
  onOpenFullScreen,
}) => {
  const { appearanceMode } = useTheme();
  const [audioOutputName, setAudioOutputName] = useState<string>(() => getFallbackDeviceName());

  useEffect(() => {
    let mounted = true;
    const detectOutputDevice = async () => {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) {
          if (mounted) setAudioOutputName(getFallbackDeviceName());
          return;
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        const outputs = devices.filter((d) => d.kind === 'audiooutput');
        const preferred =
          outputs.find((d) => d.deviceId === 'default' && d.label) ||
          outputs.find((d) => Boolean(d.label));

        if (mounted) {
          if (preferred?.label) {
            setAudioOutputName(cleanAudioDeviceLabel(preferred.label) || getFallbackDeviceName());
          } else {
            setAudioOutputName(getFallbackDeviceName());
          }
        }
      } catch {
        if (mounted) setAudioOutputName(getFallbackDeviceName());
      }
    };

    detectOutputDevice();
    navigator.mediaDevices?.addEventListener?.('devicechange', detectOutputDevice);
    return () => {
      mounted = false;
      navigator.mediaDevices?.removeEventListener?.('devicechange', detectOutputDevice);
    };
  }, []);

  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering' || status === 'loading';
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    onSeek((val / 100) * duration);
  };

  const miniPlayerContent = currentTrack ? (
    <>
      {/* Left: Album Artwork */}
      <img
        src={currentTrack.artworkUrl || '/default-cover.png'}
        alt={currentTrack.title}
        className="size-10 rounded-lg object-cover shadow-md shrink-0 ml-0.5 border border-white/10"
        onError={(e) => {
          (e.target as HTMLImageElement).src = '/default-cover.png';
        }}
      />

      {/* Center: Title • Artist on top, Bluetooth & Device on bottom */}
      <div className="min-w-0 flex-1 px-1.5 flex flex-col justify-center overflow-hidden">
        <div className="flex items-center text-[12.5px] font-bold text-white truncate leading-tight">
          <span className="shrink-0">{currentTrack.title}</span>
          <span className="mx-1 text-[#b3b3b3] font-normal shrink-0">•</span>
          <span className="text-xs font-normal text-[#b3b3b3] truncate">
            {currentTrack.artists.map((a) => a.name).join(', ')}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[11px] font-semibold text-spotify-green truncate mt-0.5">
          <svg
            className="size-3 text-spotify-green shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m7 7 10 10-5 5V2l5 5L7 17" />
          </svg>
          <span className="truncate">{audioOutputName}</span>
        </div>
      </div>

      {/* Right Controls: Green Headphones, Green Checkmark & Play/Pause */}
      <div className="flex items-center gap-2.5 shrink-0 pr-1">
        {/* Green Headphones Icon */}
        <button
          type="button"
          className="grid size-7 place-items-center text-spotify-green hover:scale-105 active:scale-95 transition-transform shrink-0"
          title={`Audio Output: ${audioOutputName}`}
          aria-label={`Audio Output: ${audioOutputName}`}
          onClick={(e) => e.stopPropagation()}
        >
          <Headphones className="size-5" />
        </button>

        {/* Saved / Like Button */}
        <LikeButton track={currentTrack} size="sm" />

        {/* White Play / Pause Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePlay();
          }}
          className="grid size-8 place-items-center text-white hover:scale-105 active:scale-95 transition-transform shrink-0"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isBuffering ? (
            <Loader2 className="size-5 animate-spin text-white" />
          ) : isPlaying ? (
            <Pause className="size-5 fill-white text-white" />
          ) : (
            <Play className="size-5 fill-white text-white ml-0.5" />
          )}
        </button>
      </div>

      {/* Micro Scrubber Progress Line at the very bottom */}
      <div className="absolute bottom-0 inset-x-4 h-[2px] bg-white/20 overflow-hidden rounded-full pointer-events-none">
        <div
          className="h-full bg-white transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </>
  ) : null;

  return (
    <>
      {/* MOBILE FLOATING MINI-PLAYER PILL (Matching Spotify Reference) */}
      {currentTrack && (
        appearanceMode === 'glass' ? (
          <Glass
            className="fixed bottom-[84px] inset-x-0 mx-3 z-40 md:hidden select-none w-[calc(100%-24px)] h-14 rounded-full border border-white/20 shadow-2xl cursor-pointer overflow-hidden transition-all active:scale-[0.99] flex items-center justify-between gap-1.5 px-2 bg-[#18181b]/75 backdrop-blur-2xl"
            role="region"
            aria-label="Mobile Mini-Player"
            onClick={onOpenFullScreen}
          >
            {miniPlayerContent}
          </Glass>
        ) : appearanceMode === 'tinted' ? (
          <div
            className="fixed bottom-[84px] inset-x-0 mx-3 z-40 md:hidden select-none w-[calc(100%-24px)] h-14 rounded-full border border-white/10 shadow-xl cursor-pointer overflow-hidden transition-all active:scale-[0.99] flex items-center justify-between gap-1.5 px-2 bg-zinc-900/80 backdrop-blur-md"
            role="region"
            aria-label="Mobile Mini-Player"
            onClick={onOpenFullScreen}
          >
            {miniPlayerContent}
          </div>
        ) : (
          <div
            className="fixed bottom-[84px] inset-x-0 mx-3 z-40 md:hidden select-none w-[calc(100%-24px)] h-14 rounded-full border border-white/10 shadow-lg cursor-pointer overflow-hidden transition-all active:scale-[0.99] flex items-center justify-between gap-1.5 px-2 bg-[#181818]"
            role="region"
            aria-label="Mobile Mini-Player"
            onClick={onOpenFullScreen}
          >
            {miniPlayerContent}
          </div>
        )
      )}

      {/* DESKTOP/TABLET FULL-WIDTH PLAYER (Only shown on md..lg when RightSidebar is hidden) */}
      <footer
        className="area-bottom-player hidden md:grid lg:hidden fixed bottom-0 left-0 right-0 z-50 h-[84px] md:backdrop-blur-xl md:bg-zinc-900/80 bg-black px-4 grid-cols-[30%_40%_30%] items-center select-none border-t border-white/10"
        role="region"
        aria-label="Desktop Spotify Player"
      >
        {/* Left: Track Information */}
        <div className="flex items-center gap-3.5 min-w-0 pr-2">
          {currentTrack ? (
            <>
              <img
                src={currentTrack.artworkUrl}
                alt={currentTrack.title}
                className="size-14 rounded shadow-md object-cover shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                onClick={onOpenFullScreen}
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
                }}
              />
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2 truncate">
                  <span
                    onClick={onOpenFullScreen}
                    className="text-sm font-semibold text-white hover:underline cursor-pointer truncate"
                  >
                    {currentTrack.title}
                  </span>
                  {currentTrack.provider === 'jiosaavn' && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-400 shrink-0">
                      320k
                    </span>
                  )}
                  {currentTrack.provider === 'youtube' && (
                    <span className="rounded bg-red-500/20 px-1.5 py-0.2 text-[9px] font-bold text-red-400 shrink-0">
                      YT
                    </span>
                  )}
                </div>
                <span className="text-xs text-spotify-subdued hover:underline hover:text-white cursor-pointer truncate mt-0.5">
                  {currentTrack.artists.map((a) => a.name).join(', ')}
                </span>
              </div>

              <LikeButton track={currentTrack} size="md" />
            </>
          ) : (
            <div className="text-xs text-spotify-subdued italic">
              Select a song to start listening
            </div>
          )}
        </div>

        {/* Center: Playback Controls & Progress Scrubber */}
        <div className="flex flex-col items-center justify-center max-w-[720px] w-full px-2">
          {/* Buttons Row */}
          <div className="flex items-center gap-4 mb-1.5">
            {/* Shuffle */}
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`grid size-8 place-items-center rounded-full transition-colors ${
                shuffle ? 'text-spotify-green' : 'text-spotify-subdued hover:text-white'
              }`}
              title="Enable shuffle"
            >
              <Shuffle className="size-4" />
            </button>

            {/* Previous */}
            <button
              type="button"
              onClick={onPrevious}
              disabled={!currentTrack}
              className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white disabled:opacity-40 transition-colors"
              title="Previous"
            >
              <SkipBackIcon className="size-5 fill-current" />
            </button>

            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!currentTrack}
              className="grid size-8 place-items-center rounded-full bg-white text-black hover:scale-105 active:scale-95 transition-transform disabled:opacity-40 shadow-sm"
              title={isPlaying ? 'Pause' : 'Play'}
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
              type="button"
              onClick={onNext}
              disabled={!currentTrack}
              className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white disabled:opacity-40 transition-colors"
              title="Next"
            >
              <SkipForwardIcon className="size-5 fill-current" />
            </button>

            {/* Repeat */}
            <button
              type="button"
              onClick={onCycleRepeat}
              className={`grid size-8 place-items-center rounded-full transition-colors ${
                repeat !== 'off' ? 'text-spotify-green' : 'text-spotify-subdued hover:text-white'
              }`}
              title={`Repeat mode: ${repeat}`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="size-4" />
              ) : (
                <Repeat className="size-4" />
              )}
            </button>

            {/* Autoplay (Radio) Infinity Icon */}
            <button
              type="button"
              onClick={onToggleAutoplay}
              className={`grid size-8 place-items-center rounded-full transition-colors ${
                autoplay ? 'text-spotify-green' : 'text-spotify-subdued hover:text-white'
              }`}
              title={autoplay ? 'Autoplay on: Continue playing similar tracks' : 'Autoplay off'}
              aria-label="Autoplay (Radio)"
            >
              <InfinityIcon className="size-4 stroke-[2.2]" />
            </button>
          </div>

          {/* Scrubber Progress Slider Row */}
          <div className="flex w-full items-center gap-2">
            <span className="text-[11px] text-spotify-subdued tabular-nums w-8 text-right">
              {formatTime(currentTime)}
            </span>

            <div className="group relative flex-1 flex items-center h-4">
              <input
                type="range"
                min="0"
                max="100"
                step="0.1"
                value={progressPercent || 0}
                onChange={handleSeekChange}
                disabled={!currentTrack}
                aria-label="Seek track"
                className="w-full h-1 bg-[#4d4d4d] rounded-full appearance-none cursor-pointer group-hover:h-1.5 transition-all"
                style={{
                  background: `linear-gradient(to right, #1ed760 0%, #1ed760 ${progressPercent}%, #4d4d4d ${progressPercent}%, #4d4d4d 100%)`,
                }}
              />
            </div>

            <span className="text-[11px] text-spotify-subdued tabular-nums w-8">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Secondary Controls & Volume Slider */}
        <div className="flex items-center justify-end gap-2.5">
          {/* Now Playing Panel Toggle */}
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className={`grid size-8 place-items-center rounded-full transition-colors ${
              isRightSidebarOpen
                ? 'text-spotify-green'
                : 'text-spotify-subdued hover:text-white'
            }`}
            title="Now playing view"
          >
            <PanelRight className="size-4" />
          </button>

          {/* Synced Lyrics Toggle */}
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white transition-colors"
            title="Lyrics"
          >
            <Mic2 className="size-4" />
          </button>

          {/* Queue Toggle */}
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white transition-colors"
            title="Queue"
          >
            <ListMusic className="size-4" />
          </button>

          {/* Volume Mute & Slider */}
          <div className="flex items-center gap-1.5 group">
            <button
              type="button"
              onClick={onToggleMute}
              className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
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
              className="w-24 h-1 bg-[#4d4d4d] rounded-full appearance-none cursor-pointer group-hover:h-1.5 transition-all"
              style={{
                background: `linear-gradient(to right, #ffffff 0%, #ffffff ${
                  (isMuted ? 0 : volume) * 100
                }%, #4d4d4d ${(isMuted ? 0 : volume) * 100}%, #4d4d4d 100%)`,
              }}
            />
          </div>

          {/* Fullscreen Player Toggle */}
          {onOpenFullScreen && (
            <button
              type="button"
              onClick={onOpenFullScreen}
              className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white transition-colors"
              title="Full screen"
            >
              <Maximize2 className="size-4" />
            </button>
          )}
        </div>
      </footer>
    </>
  );
};
