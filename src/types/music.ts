export interface Artist {
  name: string;
  id?: string | null;
}

export interface Album {
  name: string;
  id?: string | null;
  artworkUrl?: string;
}

export type MusicProvider = 'jiosaavn' | 'youtube' | 'spotify' | 'local';
export type ProviderSource = 'all' | 'jiosaavn' | 'youtube';

export interface Track {
  id: string;
  title: string;
  artists: Artist[];
  album?: Album | null;
  artworkUrl?: string;
  imageUrl?: string;
  audioUrl?: string;
  streamUrl?: string;
  fallbackUrl?: string;
  durationSec: number;
  explicit?: boolean;
  provider?: MusicProvider;
  audioQuality?: string;
  sourceId?: string;
}

export type PlaybackStatus = 'idle' | 'loading' | 'buffering' | 'playing' | 'paused' | 'error';
export type RepeatMode = 'off' | 'all' | 'one';

export interface LyricLine {
  timeMs: number;
  text: string;
  words?: { text: string; startMs: number; endMs: number }[];
  translation?: string;
}


