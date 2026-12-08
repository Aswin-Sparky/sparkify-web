import React, { useState } from 'react';
import { X, Mic2, ListMusic, Trash2 } from 'lucide-react';
import { SyncedLyrics } from '../lyrics/SyncedLyrics';
import type { Track, LyricLine } from '../../types/music';

interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  lyrics: LyricLine[];
  currentTime: number;
  onSeek: (seconds: number) => void;
  queue: Track[];
  queueIndex: number;
  onSelectTrack: (track: Track) => void;
  onRemoveFromQueue: (index: number) => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  isOpen,
  onClose,
  lyrics,
  currentTime,
  onSeek,
  queue,
  queueIndex,
  onSelectTrack,
  onRemoveFromQueue,
}) => {
  const [tab, setTab] = useState<'lyrics' | 'queue'>('lyrics');

  if (!isOpen) return null;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-chrome flex w-[320px] max-sm:w-full flex-col glass-material border-l border-black/5 dark:border-white/10 shadow-2xl animate-slide-in"
      aria-label="Side Panel"
    >
      {/* Drawer Header */}
      <div className="flex h-16 items-center justify-between border-b border-black/5 px-4 dark:border-white/10">
        <div className="flex items-center gap-1 rounded-lg bg-shelf p-1">
          <button
            onClick={() => setTab('lyrics')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 type-caption-2 font-medium transition-all ${
              tab === 'lyrics'
                ? 'bg-page text-primary shadow-xs font-semibold'
                : 'text-secondary hover:text-primary'
            }`}
          >
            <Mic2 className="size-3.5" />
            <span>Lyrics</span>
          </button>
          <button
            onClick={() => setTab('queue')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 type-caption-2 font-medium transition-all ${
              tab === 'queue'
                ? 'bg-page text-primary shadow-xs font-semibold'
                : 'text-secondary hover:text-primary'
            }`}
          >
            <ListMusic className="size-3.5" />
            <span>Up Next</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="grid size-8 place-items-center rounded-full text-secondary hover:bg-black/5 hover:text-primary dark:hover:bg-white/10 transition-colors"
          aria-label="Close side panel"
        >
          <X className="size-4.5" />
        </button>
      </div>

      {/* Drawer Content */}
      <div className="flex-1 overflow-hidden">
        {tab === 'lyrics' ? (
          <SyncedLyrics
            lyrics={lyrics}
            currentTime={currentTime}
            onSeek={onSeek}
          />
        ) : (
          <div className="flex h-full flex-col overflow-y-auto p-4 [scrollbar-width:none]">
            <h3 className="type-subhead-emphasized text-tertiary uppercase tracking-wider mb-3">
              Playback Queue ({queue.length})
            </h3>
            <div className="flex flex-col gap-1.5">
              {queue.map((track, idx) => {
                const isPlaying = idx === queueIndex;
                return (
                  <div
                    key={`${track.id}-${idx}`}
                    className={`group flex items-center justify-between p-2.5 rounded-xl transition-colors cursor-pointer ${
                      isPlaying
                        ? 'bg-key/10 border border-key/20'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <div
                      onClick={() => onSelectTrack(track)}
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      <img
                        src={track.artworkUrl}
                        alt={track.title}
                        className="size-9 rounded-artwork-small object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p
                          className={`type-callout-emphasized truncate ${
                            isPlaying ? 'text-key font-bold' : 'text-primary'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="type-caption-2 text-secondary truncate">
                          {track.artists.map((a) => a.name).join(', ')}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => onRemoveFromQueue(idx)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-tertiary hover:text-key transition-opacity"
                      aria-label="Remove from queue"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
