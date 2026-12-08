import React, { useState, useEffect, useMemo } from 'react';
import { Search, X, Play, Music, Loader2, Radio } from 'lucide-react';
import type { Track, ProviderSource } from '../../types/music';
import { searchMusic } from '../../services/musicService';

interface SearchViewProps {
  tracks: Track[];
  onPlayTrack: (track: Track) => void;
  currentTrackId?: string;
}

export const SearchView: React.FC<SearchViewProps> = ({
  tracks: initialTracks,
  onPlayTrack,
  currentTrackId,
}) => {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState<ProviderSource>('all');
  const [category, setCategory] = useState<'all' | 'songs' | 'artists'>('all');
  const [liveResults, setLiveResults] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Debounced live search
  useEffect(() => {
    if (!query.trim()) {
      setLiveResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const handler = setTimeout(async () => {
      try {
        const results = await searchMusic(query, source);
        setLiveResults(results);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 350);

    return () => clearTimeout(handler);
  }, [query, source]);

  const activeTracks = query.trim() ? liveResults : initialTracks;

  const filteredTracks = useMemo(() => {
    if (!query.trim()) return activeTracks;
    if (category === 'all') return activeTracks;

    const lower = query.toLowerCase();
    return activeTracks.filter((t) => {
      const matchTitle = t.title.toLowerCase().includes(lower);
      const matchArtist = t.artists.some((a) => a.name.toLowerCase().includes(lower));
      if (category === 'songs') return matchTitle;
      if (category === 'artists') return matchArtist;
      return true;
    });
  }, [activeTracks, query, category]);

  const getSourceBadge = (track: Track) => {
    if (track.provider === 'jiosaavn') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          JioSaavn 320k
        </span>
      );
    }
    if (track.provider === 'youtube') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400 border border-red-500/20">
          <span className="size-1.5 rounded-full bg-red-500" />
          YouTube HQ
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-black/5 dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium text-secondary">
        Library
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Search Input Box */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-tertiary">
          {isLoading ? (
            <Loader2 className="size-5 animate-spin text-key" />
          ) : (
            <Search className="size-5" />
          )}
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dual-catalog (JioSaavn 320kbps + YouTube)..."
          className="w-full rounded-2xl bg-shelf py-4 pl-12 pr-12 type-title-2 text-primary placeholder:text-tertiary border border-black/5 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-key/40 transition-all shadow-xs"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('');
              setLiveResults([]);
            }}
            className="absolute inset-y-0 right-4 flex items-center text-tertiary hover:text-primary"
            aria-label="Clear search"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      {/* Source Provider Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Source selector */}
        <div className="flex items-center gap-1.5 rounded-xl bg-shelf/80 p-1 border border-black/5 dark:border-white/5">
          <span className="px-2.5 type-caption-2 font-semibold text-tertiary flex items-center gap-1">
            <Radio className="size-3.5 text-key" /> Source:
          </span>
          {(
            [
              { id: 'all', label: 'All Sources' },
              { id: 'jiosaavn', label: 'JioSaavn (320kbps)' },
              { id: 'youtube', label: 'YouTube' },
            ] as const
          ).map((src) => (
            <button
              key={src.id}
              onClick={() => setSource(src.id)}
              className={`rounded-lg px-3 py-1.5 type-caption-1 font-medium transition-all ${
                source === src.id
                  ? 'bg-primary text-page shadow-xs font-semibold'
                  : 'text-secondary hover:text-primary hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {src.label}
            </button>
          ))}
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5">
          {(['all', 'songs', 'artists'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 type-callout capitalize transition-all ${
                category === cat
                  ? 'bg-key text-white font-semibold shadow-xs'
                  : 'bg-shelf text-secondary hover:text-primary hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="type-title-2-emphasized text-primary">
            {query ? `Results for "${query}"` : 'Popular Catalog Tracks'}
          </h2>
          {query && !isLoading && (
            <span className="type-caption-1 text-tertiary">
              {filteredTracks.length} tracks found
            </span>
          )}
        </div>

        {isLoading && filteredTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-14 text-center text-tertiary rounded-2xl bg-shelf">
            <Loader2 className="size-8 animate-spin text-key mb-3" />
            <p className="type-callout text-secondary">
              Searching JioSaavn (320 kbps) and YouTube catalogs...
            </p>
          </div>
        ) : filteredTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center text-tertiary rounded-2xl bg-shelf">
            <Music className="size-12 mb-3 stroke-[1.5]" />
            <p className="type-title-3 font-medium">No results found</p>
            <p className="type-callout text-tertiary mt-1">
              Check your spelling or switch source filters to search YouTube or JioSaavn directly.
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-black/5 dark:divide-white/5 rounded-2xl bg-shelf overflow-hidden border border-black/5 dark:border-white/5 shadow-xs">
            {filteredTracks.map((track) => {
              const isCurrent = track.id === currentTrackId;
              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track)}
                  className={`flex items-center justify-between p-3.5 sm:p-4 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors ${
                    isCurrent ? 'bg-black/5 dark:bg-white/5' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 pr-2">
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      className="size-12 rounded-artwork-small object-cover shrink-0 shadow-xs"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 truncate">
                        <p
                          className={`type-title-3-emphasized truncate ${
                            isCurrent ? 'text-key font-bold' : 'text-primary'
                          }`}
                        >
                          {track.title}
                        </p>
                        {track.explicit && (
                          <span className="rounded bg-black/10 dark:bg-white/20 px-1 py-0.2 text-[9px] font-bold text-secondary shrink-0">
                            E
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="type-callout text-secondary truncate">
                          {track.artists.map((a) => a.name).join(', ')} •{' '}
                          {track.album?.name || 'Single'}
                        </p>
                        <div className="shrink-0">{getSourceBadge(track)}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="type-callout text-tertiary tabular-nums max-sm:hidden">
                      {Math.floor(track.durationSec / 60)}:
                      {(track.durationSec % 60).toString().padStart(2, '0')}
                    </span>
                    <button
                      className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary hover:bg-key hover:text-white transition-all active:scale-95 shadow-xs"
                      aria-label="Play track"
                    >
                      <Play className="size-4 fill-current ml-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
