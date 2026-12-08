import React, { useEffect, useRef, useMemo } from 'react';
import type { LyricLine } from '../../types/music';

interface SyncedLyricsProps {
  lyrics: LyricLine[];
  currentTime: number;
  onSeek: (seconds: number) => void;
}

export const SyncedLyrics: React.FC<SyncedLyricsProps> = ({
  lyrics,
  currentTime,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  const currentTimeMs = currentTime * 1000;

  // Determine currently active lyric line index
  const activeIndex = useMemo(() => {
    if (!lyrics || lyrics.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTimeMs >= lyrics[i].timeMs) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [lyrics, currentTimeMs]);

  // Smooth scroll container to keep active line centered
  useEffect(() => {
    if (activeLineRef.current && containerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeIndex]);

  return (
    <div
      ref={containerRef}
      className="relative flex h-full flex-col overflow-y-auto px-6 py-12 [scrollbar-width:none] select-none"
      aria-label="Synchronized Lyrics"
    >
      {lyrics.length === 0 ? (
        <div className="flex h-full items-center justify-center text-center">
          <p className="type-title-3 text-tertiary">
            No synchronized lyrics available for this track.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 py-20">
          {lyrics.map((line, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;

            return (
              <div
                key={`${line.timeMs}-${idx}`}
                ref={isActive ? activeLineRef : null}
                onClick={() => onSeek(line.timeMs / 1000)}
                className={`group cursor-pointer transition-all duration-300 ease-out origin-left ${
                  isActive
                    ? 'opacity-100 scale-100 blur-none font-bold text-primary dark:text-white'
                    : isPast
                    ? 'opacity-40 scale-[0.98] blur-[0.6px] text-secondary hover:opacity-80 hover:blur-none'
                    : 'opacity-25 scale-[0.98] blur-[0.8px] text-tertiary hover:opacity-75 hover:blur-none'
                }`}
              >
                <p className="type-large-title-emphasized leading-relaxed tracking-tight">
                  {line.text}
                </p>
                {line.translation && (
                  <p className="type-callout text-tertiary mt-1 font-normal opacity-80">
                    {line.translation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
