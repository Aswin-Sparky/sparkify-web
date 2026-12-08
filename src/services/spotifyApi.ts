import type { Track } from '../types/music';
import type {
  SpotifyUser,
  SpotifyPlaylist,
  SpotifyApiTrack,
  SpotifySavedTrackItem,
  SpotifyPlaylistItem,
  SpotifyPaginatedResponse,
} from '../types/spotify';
import {
  getAccessToken,
  refreshAccessToken,
  logoutSpotify,
  SPOTIFY_USER_PROFILE_KEY,
} from './spotifyAuth';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

/**
 * Generic fetch client for Spotify Web API with auto Bearer token and 401 refresh
 */
async function spotifyFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  let token = await getAccessToken();

  if (!token) {
    throw new Error('Not authenticated with Spotify. Please log in.');
  }

  const url = endpoint.startsWith('http') ? endpoint : `${SPOTIFY_API_BASE}${endpoint}`;

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);

  let response = await fetch(url, { ...options, headers });

  // Handle 401 Unauthorized by attempting a token refresh once
  if (response.status === 401) {
    console.warn('Spotify 401 Unauthorized, attempting to refresh token...');
    token = await refreshAccessToken();
    if (!token) {
      logoutSpotify();
      throw new Error('Spotify session expired. Please log in again.');
    }
    headers.set('Authorization', `Bearer ${token}`);
    response = await fetch(url, { ...options, headers });
  }

  if (!response.ok) {
    let errorDetail = response.statusText;
    try {
      const errJson = await response.json();
      errorDetail = errJson.error?.message || errJson.error_description || errorDetail;
    } catch {
      // ignore json parse error
    }
    throw new Error(`Spotify API Error (${response.status}): ${errorDetail}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

/**
 * Map raw Spotify API Track to BitChord Track
 */
export function mapSpotifyTrackToTrack(item: SpotifyApiTrack): Track {
  const primaryArt =
    item.album?.images?.[0]?.url ||
    item.album?.images?.[1]?.url ||
    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80';

  return {
    id: `spotify_${item.id}`,
    sourceId: item.id,
    title: item.name || 'Unknown Track',
    artists: Array.isArray(item.artists)
      ? item.artists.map((a) => ({ id: a.id, name: a.name }))
      : [{ name: 'Unknown Artist' }],
    album: item.album
      ? {
          id: item.album.id,
          name: item.album.name,
          artworkUrl: primaryArt,
        }
      : null,
    artworkUrl: primaryArt,
    imageUrl: primaryArt,
    audioUrl: item.preview_url || undefined,
    durationSec: Math.max(1, Math.round((item.duration_ms || 0) / 1000)),
    explicit: Boolean(item.explicit),
    provider: 'spotify',
    audioQuality: 'Spotify 320k Master',
  };
}

/**
 * Retrieve cached user profile from localStorage for instantaneous UI load
 */
export function getCachedCurrentUser(): SpotifyUser | null {
  try {
    const raw = localStorage.getItem(SPOTIFY_USER_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Fetch current user profile (/v1/me) and cache in localStorage
 */
export async function getCurrentUser(): Promise<SpotifyUser> {
  interface RawMeResponse {
    id: string;
    display_name?: string;
    email?: string;
    images?: { url: string; height?: number; width?: number }[];
    product?: string;
    country?: string;
    followers?: { total?: number };
    uri?: string;
  }

  const raw = await spotifyFetch<RawMeResponse>('/me');

  const user: SpotifyUser = {
    id: raw.id,
    displayName: raw.display_name || raw.id,
    email: raw.email,
    avatarUrl: raw.images && raw.images.length > 0 ? raw.images[0].url : undefined,
    product: raw.product,
    country: raw.country,
    followers: raw.followers?.total,
    uri: raw.uri,
  };

  try {
    localStorage.setItem(SPOTIFY_USER_PROFILE_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }

  return user;
}

/**
 * Fetch current user's playlists (GET https://api.spotify.com/v1/me/playlists)
 */
export async function getUserPlaylists(limit = 50): Promise<SpotifyPlaylist[]> {
  const token = localStorage.getItem('spotify_access_token');
  if (!token) {
    return [];
  }

  interface RawPlaylistResponse {
    id: string;
    name: string;
    description?: string;
    images?: { url: string }[];
    tracks?: { total?: number };
    owner?: { display_name?: string; id?: string };
    uri: string;
  }

  const data = await spotifyFetch<SpotifyPaginatedResponse<RawPlaylistResponse>>(
    `/me/playlists?limit=${Math.min(limit, 50)}`
  );

  if (!data || !Array.isArray(data.items)) {
    return [];
  }

  return data.items
    .filter((item) => Boolean(item && item.id))
    .map((item) => {
      const firstImage = item.images && item.images.length > 0 ? item.images[0].url : undefined;
      const ownerName = item.owner?.display_name || item.owner?.id || 'Spotify';
      return {
        id: item.id,
        name: item.name || 'Untitled Playlist',
        description: item.description,
        coverUrl: firstImage,
        owner: ownerName,
        ownerName: ownerName,
        tracksTotal: item.tracks?.total || 0,
        uri: item.uri,
      };
    });
}

/**
 * Fetch user's saved/liked tracks (/v1/me/tracks)
 */
export async function getLikedSongs(limit = 50): Promise<Track[]> {
  const data = await spotifyFetch<SpotifyPaginatedResponse<SpotifySavedTrackItem>>(
    `/me/tracks?limit=${Math.min(limit, 50)}`
  );

  if (!data || !Array.isArray(data.items)) {
    return [];
  }

  return data.items
    .filter((item) => Boolean(item && item.track && item.track.id))
    .map((item) => mapSpotifyTrackToTrack(item.track));
}

/**
 * Fetch tracks for a specific Spotify playlist (/v1/playlists/{playlist_id}/tracks)
 */
export async function getPlaylistTracks(playlistId: string, limit = 50): Promise<Track[]> {
  const data = await spotifyFetch<SpotifyPaginatedResponse<SpotifyPlaylistItem>>(
    `/playlists/${playlistId}/tracks?limit=${Math.min(limit, 50)}`
  );

  if (!data || !Array.isArray(data.items)) {
    return [];
  }

  return data.items
    .filter((item) => Boolean(item && item.track && item.track.id))
    .map((item) => mapSpotifyTrackToTrack(item.track!));
}

/**
 * Fetch full playlist details and tracks (/v1/playlists/{playlist_id})
 */
export async function getSpotifyPlaylistDetails(playlistId: string): Promise<{
  id: string;
  name: string;
  description?: string;
  coverUrl?: string;
  ownerName: string;
  tracksTotal: number;
  tracks: Track[];
} | null> {
  try {
    const data = await spotifyFetch<any>(`/playlists/${playlistId}`);
    if (!data || !data.id) return null;
    const tracks = Array.isArray(data.tracks?.items)
      ? data.tracks.items
          .filter((item: any) => Boolean(item && item.track && item.track.id))
          .map((item: any) => mapSpotifyTrackToTrack(item.track))
      : [];
    return {
      id: data.id,
      name: data.name || 'Spotify Playlist',
      description: data.description,
      coverUrl: data.images?.[0]?.url,
      ownerName: data.owner?.display_name || data.owner?.id || 'Spotify',
      tracksTotal: data.tracks?.total || tracks.length,
      tracks,
    };
  } catch (err) {
    console.warn('Failed to fetch Spotify playlist details via API:', err);
    return null;
  }
}

