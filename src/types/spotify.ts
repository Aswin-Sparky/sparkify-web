export interface SpotifyUser {
  id: string;
  displayName: string;
  email?: string;
  avatarUrl?: string;
  product?: string;
  country?: string;
  followers?: number;
  uri?: string;
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  description?: string;
  coverUrl?: string;
  owner?: string;
  ownerName: string;
  tracksTotal: number;
  uri: string;
}

export type Playlist = SpotifyPlaylist;

export interface SpotifyTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  expires_in: number;
  refresh_token?: string;
}

export interface SpotifyApiImage {
  url: string;
  height?: number | null;
  width?: number | null;
}

export interface SpotifyApiArtist {
  id: string;
  name: string;
  uri: string;
}

export interface SpotifyApiAlbum {
  id: string;
  name: string;
  images: SpotifyApiImage[];
  uri: string;
}

export interface SpotifyApiTrack {
  id: string;
  name: string;
  artists: SpotifyApiArtist[];
  album: SpotifyApiAlbum;
  duration_ms: number;
  explicit: boolean;
  preview_url: string | null;
  uri: string;
}

export interface SpotifySavedTrackItem {
  added_at: string;
  track: SpotifyApiTrack;
}

export interface SpotifyPlaylistItem {
  added_at: string;
  track: SpotifyApiTrack | null;
}

export interface SpotifyPaginatedResponse<T> {
  href: string;
  items: T[];
  limit: number;
  next: string | null;
  offset: number;
  previous: string | null;
  total: number;
}

