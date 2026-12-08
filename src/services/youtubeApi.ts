import type { Track } from '../types/music';
import type { YouTubeUser, YouTubePlaylist } from '../types/youtube';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
export const YOUTUBE_ACCESS_TOKEN_KEY = 'youtube_access_token';
export const GOOGLE_ACCESS_TOKEN_KEY = 'google_access_token';
export const YOUTUBE_TOKEN_EXPIRES_AT_KEY = 'youtube_token_expires_at';
export const YOUTUBE_USER_PROFILE_KEY = 'youtube_user_profile';
export const YOUTUBE_AUTH_UPDATED_EVENT = 'youtube_auth_updated';

/**
 * Retrieve a valid YouTube/Google access token from localStorage
 */
export function getYouTubeAccessToken(): string | null {
  const token =
    localStorage.getItem(YOUTUBE_ACCESS_TOKEN_KEY) ||
    localStorage.getItem(GOOGLE_ACCESS_TOKEN_KEY);
  const expiresAtRaw = localStorage.getItem(YOUTUBE_TOKEN_EXPIRES_AT_KEY);

  if (!token) return null;

  const expiresAt = expiresAtRaw ? parseInt(expiresAtRaw, 10) : 0;
  if (expiresAt > 0 && Date.now() > expiresAt - 60000) {
    // Token expired or expiring soon
    logoutYouTube();
    return null;
  }

  return token;
}

/**
 * Check if the user is authenticated with YouTube
 */
export function isYouTubeAuthenticated(): boolean {
  return !!getYouTubeAccessToken();
}

/**
 * Persist YouTube tokens and dispatch update event
 */
export function setYouTubeToken(token: string, expiresIn = 3600): void {
  localStorage.setItem(YOUTUBE_ACCESS_TOKEN_KEY, token);
  localStorage.setItem(GOOGLE_ACCESS_TOKEN_KEY, token);
  localStorage.setItem(YOUTUBE_TOKEN_EXPIRES_AT_KEY, (Date.now() + expiresIn * 1000).toString());
  window.dispatchEvent(new Event(YOUTUBE_AUTH_UPDATED_EVENT));
}

/**
 * Clear YouTube tokens and cached profile
 */
export function logoutYouTube(): void {
  localStorage.removeItem(YOUTUBE_ACCESS_TOKEN_KEY);
  localStorage.removeItem(GOOGLE_ACCESS_TOKEN_KEY);
  localStorage.removeItem(YOUTUBE_TOKEN_EXPIRES_AT_KEY);
  localStorage.removeItem(YOUTUBE_USER_PROFILE_KEY);
  window.dispatchEvent(new Event(YOUTUBE_AUTH_UPDATED_EVENT));
}

/**
 * Generic fetch client for YouTube Data API v3
 */
async function youtubeFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getYouTubeAccessToken();
  if (!token) {
    throw new Error('Not authenticated with YouTube. Please log in.');
  }

  const url = endpoint.startsWith('http') ? endpoint : `${YOUTUBE_API_BASE}${endpoint}`;

  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    throw new Error(`YouTube API Error (${response.status}): ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Retrieve cached YouTube user profile
 */
export function getCachedYouTubeUser(): YouTubeUser | null {
  try {
    const raw = localStorage.getItem(YOUTUBE_USER_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Fetch current YouTube channel profile and cache it
 */
export async function getCurrentYouTubeUser(): Promise<YouTubeUser> {
  try {
    const data: any = await youtubeFetch('/channels?part=snippet&mine=true');
    const channel = data.items?.[0];

    if (channel && channel.snippet) {
      const user: YouTubeUser = {
        id: channel.id,
        displayName: channel.snippet.title || 'YouTube Channel',
        avatarUrl:
          channel.snippet.thumbnails?.high?.url ||
          channel.snippet.thumbnails?.medium?.url ||
          channel.snippet.thumbnails?.default?.url,
      };
      localStorage.setItem(YOUTUBE_USER_PROFILE_KEY, JSON.stringify(user));
      return user;
    }
  } catch (err) {
    console.warn('Failed to fetch YouTube channel snippet:', err);
  }

  // Fallback: Query Google userinfo with the same Bearer token
  const token = getYouTubeAccessToken();
  if (token) {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const info = await res.json();
        const user: YouTubeUser = {
          id: info.sub || 'google_user',
          displayName: info.name || info.email || 'YouTube User',
          avatarUrl: info.picture,
        };
        localStorage.setItem(YOUTUBE_USER_PROFILE_KEY, JSON.stringify(user));
        return user;
      }
    } catch {
      // ignore
    }
  }

  const fallbackUser: YouTubeUser = {
    id: 'youtube_user',
    displayName: 'Connected Google / YouTube Account',
  };
  localStorage.setItem(YOUTUBE_USER_PROFILE_KEY, JSON.stringify(fallbackUser));
  return fallbackUser;
}

/**
 * Map YouTube Video data to BitChord Track format
 */
export function mapYouTubeVideoToTrack(item: any): Track {
  const snippet = item.snippet;
  const videoId =
    item.contentDetails?.videoId ||
    snippet?.resourceId?.videoId ||
    item.id?.videoId ||
    (typeof item.id === 'string' ? item.id : '');

  const artworkUrl =
    snippet?.thumbnails?.high?.url ||
    snippet?.thumbnails?.maxres?.url ||
    snippet?.thumbnails?.medium?.url ||
    snippet?.thumbnails?.default?.url ||
    (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500');

  return {
    id: `youtube_${videoId}`,
    sourceId: videoId,
    title: snippet?.title || 'Unknown YouTube Video',
    artists: [{ name: snippet?.videoOwnerChannelTitle || snippet?.channelTitle || 'YouTube' }],
    artworkUrl: artworkUrl,
    imageUrl: artworkUrl,
    album: {
      name: 'YouTube Music',
      artworkUrl: artworkUrl,
    },
    durationSec: 0, // YouTube Data API v3 doesn't return duration in simple list requests
    provider: 'youtube',
    audioQuality: 'YouTube HQ 160k',
  };
}

/**
 * Fetch current user's YouTube playlists
 */
export async function getUserYouTubePlaylists(): Promise<YouTubePlaylist[]> {
  const data: any = await youtubeFetch('/playlists?part=snippet,contentDetails&mine=true&maxResults=50');

  if (!data || !Array.isArray(data.items)) {
    return [];
  }

  return data.items.map((item: any) => ({
    id: item.id,
    title: item.snippet.title,
    description: item.snippet.description,
    thumbnailUrl: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
    videoCount: item.contentDetails?.itemCount || 0,
    channelTitle: item.snippet.channelTitle,
  }));
}

/**
 * Fetch tracks for a specific YouTube playlist
 */
export async function getYouTubePlaylistTracks(playlistId: string): Promise<Track[]> {
  const data: any = await youtubeFetch(`/playlistItems?part=snippet,contentDetails&playlistId=${playlistId}&maxResults=50`);

  if (!data || !Array.isArray(data.items)) {
    return [];
  }

  return data.items.map((item: any) => mapYouTubeVideoToTrack(item));
}

/**
 * Fetch user's liked videos (special 'LL' playlist)
 */
export async function getYouTubeLikedVideos(): Promise<Track[]> {
  const data: any = await youtubeFetch('/videos?part=snippet,contentDetails&myRating=like&maxResults=50');

  if (!data || !Array.isArray(data.items)) {
    return [];
  }

  return data.items.map((item: any) => mapYouTubeVideoToTrack(item));
}

/**
 * Fetch full YouTube playlist metadata and items
 */
export async function getYouTubePlaylistDetails(playlistId: string): Promise<{
  id: string;
  title: string;
  description?: string;
  thumbnailUrl: string;
  videoCount: number;
  channelTitle: string;
  tracks: Track[];
} | null> {
  try {
    const plData: any = await youtubeFetch(`/playlists?part=snippet,contentDetails&id=${playlistId}`);
    const plItem = plData?.items?.[0];
    const tracks = await getYouTubePlaylistTracks(playlistId);
    if (!plItem && tracks.length === 0) return null;
    return {
      id: playlistId,
      title: plItem?.snippet?.title || 'YouTube Playlist',
      description: plItem?.snippet?.description || '',
      thumbnailUrl:
        plItem?.snippet?.thumbnails?.medium?.url ||
        plItem?.snippet?.thumbnails?.default?.url ||
        tracks[0]?.artworkUrl ||
        '',
      videoCount: plItem?.contentDetails?.itemCount || tracks.length,
      channelTitle: plItem?.snippet?.channelTitle || 'YouTube',
      tracks,
    };
  } catch (err) {
    console.warn('Failed to fetch YouTube playlist details via API:', err);
    return null;
  }
}

/**
 * Fetch personalized YouTube Music recommendations for connected user.
 * Checks for Google/YouTube OAuth token in localStorage.
 * If token exists, fetches personalized feed from YouTube Data API (liked videos, activities, or music charts)
 * and maps results to Track interface.
 */
export async function getYouTubeRecommendations(): Promise<Track[]> {
  const token = getYouTubeAccessToken();
  if (!token) return [];

  // Strategy 1: User's liked videos (highest personalization for YouTube user)
  try {
    const liked = await getYouTubeLikedVideos();
    if (liked && liked.length > 0) {
      return liked.slice(0, 15);
    }
  } catch (err) {
    console.warn('Failed to fetch YouTube liked videos for recommendations:', err);
  }

  // Strategy 2: User personal activities feed
  try {
    const data: any = await youtubeFetch('/activities?part=snippet,contentDetails&mine=true&maxResults=20');
    if (data?.items && Array.isArray(data.items) && data.items.length > 0) {
      const tracks = data.items
        .map((item: any) => mapYouTubeVideoToTrack(item))
        .filter((t: Track) => t.sourceId);
      if (tracks.length > 0) return tracks.slice(0, 15);
    }
  } catch (err) {
    console.warn('Failed to fetch YouTube user activities:', err);
  }

  // Strategy 3: Most Popular Music chart (authenticated)
  try {
    const data: any = await youtubeFetch('/videos?part=snippet,contentDetails&chart=mostPopular&videoCategoryId=10&maxResults=20');
    if (data?.items && Array.isArray(data.items) && data.items.length > 0) {
      const tracks = data.items.map((item: any) => mapYouTubeVideoToTrack(item));
      if (tracks.length > 0) return tracks.slice(0, 15);
    }
  } catch (err) {
    console.warn('Failed to fetch YouTube music chart:', err);
  }

  // Strategy 4: Fallback to music-specific search on YouTube Data API
  try {
    const data: any = await youtubeFetch('/search?part=snippet&type=video&videoCategoryId=10&q=Top+Music+Hits&maxResults=15');
    if (data?.items && Array.isArray(data.items) && data.items.length > 0) {
      const tracks = data.items.map((item: any) => mapYouTubeVideoToTrack(item));
      if (tracks.length > 0) return tracks.slice(0, 15);
    }
  } catch (err) {
    console.warn('Failed to fetch YouTube search fallback:', err);
  }

  return [];
}

