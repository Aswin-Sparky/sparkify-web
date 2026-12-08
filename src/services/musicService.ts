import type { Track, ProviderSource } from '../types/music';
import {
  searchJioSaavn,
  getTrendingOrTopCharts as getJioSaavnTrending,
  getJioSaavnRecommendations,
} from './jiosaavn';
import { searchYouTube, getYouTubeRecommendations, getYouTubeStreamUrl } from './youtube';
import { sanitizeTrackTitle } from './lyricsService';
import { getSpotifyPlaylistDetails } from './spotifyApi';
import { getYouTubePlaylistDetails } from './youtubeApi';
import type { ImportedPlaylist } from './storageService';



/**
 * Fetch similar tracks for autoplay / radio feature strictly based on the track's ID
 */
export async function getSimilarTracks(track: Track): Promise<Track[]> {
  try {
    const cleanSeedId = (track.sourceId || track.id).replace(/^(jiosaavn|youtube)_/, '').trim();

    // 1. JioSaavn Strategy: Use algorithmic webradio/recommendation station tied strictly to PID
    if (track.provider === 'jiosaavn' && cleanSeedId) {
      const saavnTracks = await getJioSaavnRecommendations(cleanSeedId);
      if (saavnTracks.length > 0) {
        return saavnTracks.filter((t) => t.id !== track.id && !isSameSong(t, track));
      }
    }

    // 2. YouTube Strategy: Query official /youtubei/v1/next Up Next endpoint or related videos
    if (track.provider === 'youtube' && cleanSeedId) {
      const ytTracks = await getYouTubeRecommendations(cleanSeedId);
      if (ytTracks.length > 0) {
        return ytTracks.filter((t) => t.id !== track.id && !isSameSong(t, track));
      }
    }

    // 3. Fallback for Spotify or unknown provider: Resolve canonical track and query its algorithmic station
    const cleanTitle = sanitizeTrackTitle(track.title);
    const primaryArtist = track.artists[0]?.name || '';
    const lookupQuery = `${cleanTitle} ${primaryArtist}`.trim();

    // Try finding the canonical JioSaavn track ID first for high-fidelity 320kbps radio
    const saavnMatches = await searchJioSaavn(lookupQuery, 1, 3);
    if (saavnMatches.length > 0 && saavnMatches[0].sourceId) {
      const canonicalPid = saavnMatches[0].sourceId;
      const saavnTracks = await getJioSaavnRecommendations(canonicalPid);
      if (saavnTracks.length > 0) {
        return saavnTracks.filter((t) => t.id !== track.id && !isSameSong(t, track));
      }
    }

    // If JioSaavn yielded no station, resolve on YouTube and query its Up Next list
    const ytMatches = await searchYouTube(lookupQuery, 3);
    if (ytMatches.length > 0 && ytMatches[0].sourceId) {
      const canonicalYtId = ytMatches[0].sourceId;
      const ytTracks = await getYouTubeRecommendations(canonicalYtId);
      if (ytTracks.length > 0) {
        return ytTracks.filter((t) => t.id !== track.id && !isSameSong(t, track));
      }
    }
  } catch (err) {
    console.error('Failed to fetch similar tracks:', err);
  }
  return [];
}

function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if two tracks refer to the same song
 */
function isSameSong(trackA: Track, trackB: Track): boolean {
  const titleA = normalizeString(sanitizeTrackTitle(trackA.title));
  const titleB = normalizeString(sanitizeTrackTitle(trackB.title));

  if (!titleA || !titleB) return false;
  if (titleA === titleB) return true;
  if (titleA.includes(titleB) || titleB.includes(titleA)) {
    const artistA = normalizeString(trackA.artists[0]?.name || '');
    const artistB = normalizeString(trackB.artists[0]?.name || '');
    if (artistA && artistB && (artistA.includes(artistB) || artistB.includes(artistA))) {
      return true;
    }
  }
  return false;
}

/**
 * Unified search querying JioSaavn and YouTube
 */
export async function searchMusic(
  query: string,
  provider: ProviderSource = 'all'
): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (provider === 'jiosaavn') {
    return searchJioSaavn(trimmed);
  }

  if (provider === 'youtube') {
    return searchYouTube(trimmed);
  }

  // Provider === 'all': Run concurrent queries
  const [saavnRes, ytRes] = await Promise.allSettled([
    searchJioSaavn(trimmed, 1, 15),
    searchYouTube(trimmed, 15),
  ]);

  const saavnTracks = saavnRes.status === 'fulfilled' ? saavnRes.value : [];
  const ytTracks = ytRes.status === 'fulfilled' ? ytRes.value : [];

  // Deduplicate and prioritize JioSaavn for high-bitrate 320kbps streams
  const results: Track[] = [...saavnTracks];

  for (const ytTrack of ytTracks) {
    const duplicate = results.find((existing) => isSameSong(existing, ytTrack));
    if (duplicate) {
      // Store YouTube URL/stream as fallback on the JioSaavn track
      if (!duplicate.fallbackUrl) {
        duplicate.fallbackUrl = ytTrack.audioUrl || ytTrack.fallbackUrl;
      }
    } else {
      // Add non-duplicate YouTube tracks to expand catalog
      results.push(ytTrack);
    }
  }

  return results;
}

/**
 * Smart Dual-Source Audio Stream Resolver:
 * Resolves the optimal direct audio stream URL for any playing track:
 * 1. Primary Source (JioSaavn): Attempt to search for the track on JioSaavn using the track's title and artist.
 *    If found and has valid encrypted/decrypted audioUrl, return the high-quality JioSaavn MP3 URL.
 * 2. Fallback Source (YouTube): If the JioSaavn search fails, returns no results, or errors out, fallback to YouTube.
 *    Search YouTube (or use the track's existing YouTube ID if it came from a YT playlist) and extract the audio stream URL.
 */
export async function getStreamUrl(track: Track): Promise<string | null> {
  if (!track) return null;

  // 1. If already a JioSaavn track with valid decrypted stream, return immediately
  if (track.provider === 'jiosaavn' && (track.audioUrl || track.streamUrl)) {
    const directUrl = track.streamUrl || track.audioUrl;
    if (directUrl && directUrl.startsWith('http')) {
      return directUrl;
    }
  }

  const cleanTitle = sanitizeTrackTitle(track.title);
  const primaryArtist = track.artists[0]?.name || '';
  const searchQuery = `${cleanTitle} ${primaryArtist}`.trim();

  // 1. Primary Source: JioSaavn Search (high-bitrate 320kbps master)
  try {
    const saavnMatches = await searchJioSaavn(searchQuery, 1, 5);
    if (saavnMatches && saavnMatches.length > 0) {
      const match = saavnMatches.find((s) => isSameSong(s, track)) || saavnMatches[0];
      const saavnStream = match.audioUrl || match.streamUrl;
      if (saavnStream && saavnStream.startsWith('http')) {
        track.streamUrl = saavnStream;
        track.audioQuality = match.audioQuality || 'Lossless / 320 kbps AAC';
        return saavnStream;
      }
    }
  } catch (err) {
    console.warn('[SmartPlayback] JioSaavn search failed or errored, falling back to YouTube:', err);
  }

  // 2. Fallback Source: YouTube
  try {
    // If track came from YouTube (or has an existing YouTube video ID)
    const ytId = (track.sourceId || track.id || '').replace(/^youtube_/, '').trim();
    if (track.provider === 'youtube' && ytId && /^[a-zA-Z0-9_-]{10,12}$/.test(ytId)) {
      const ytStream = await getYouTubeStreamUrl(ytId);
      if (ytStream && ytStream.startsWith('http')) {
        track.streamUrl = ytStream;
        track.audioQuality = 'HQ 160 kbps Opus';
        return ytStream;
      }
    }

    // If track already has a valid direct audioUrl
    if (track.audioUrl && track.audioUrl.startsWith('http')) {
      track.streamUrl = track.audioUrl;
      return track.audioUrl;
    }

    // Otherwise search YouTube and extract the stream URL
    const ytMatches = await searchYouTube(searchQuery, 5);
    if (ytMatches && ytMatches.length > 0) {
      const match = ytMatches.find((y) => isSameSong(y, track)) || ytMatches[0];
      const ytStream = match.streamUrl || match.audioUrl;
      if (ytStream && ytStream.startsWith('http')) {
        track.streamUrl = ytStream;
        track.audioQuality = 'HQ 160 kbps Opus';
        return ytStream;
      }
    }
  } catch (err) {
    console.error('[SmartPlayback] YouTube fallback failed:', err);
  }

  // Last-ditch fallback: fallbackUrl if direct stream
  if (track.fallbackUrl && track.fallbackUrl.startsWith('http') && !track.fallbackUrl.includes('youtube.com/watch')) {
    return track.fallbackUrl;
  }

  return null;
}

/**
 * If a track's audio stream fails or expires during playback,
 * automatically resolve an alternate stream from the other provider.
 */
export async function getFallbackStream(failedTrack: Track): Promise<string | null> {
  const cleanTitle = sanitizeTrackTitle(failedTrack.title);
  const primaryArtist = failedTrack.artists[0]?.name || '';
  const searchQuery = `${cleanTitle} ${primaryArtist}`.trim();

  try {
    if (failedTrack.provider === 'jiosaavn') {
      // Fallback from JioSaavn to YouTube
      if (failedTrack.fallbackUrl && failedTrack.fallbackUrl.startsWith('http') && !failedTrack.fallbackUrl.includes('youtube.com/watch')) {
        return failedTrack.fallbackUrl;
      }
      const cleanYtId = failedTrack.sourceId?.replace(/^youtube_/, '');
      if (cleanYtId && /^[a-zA-Z0-9_-]{10,12}$/.test(cleanYtId)) {
        return await getYouTubeStreamUrl(cleanYtId);
      }
      const ytMatches = await searchYouTube(searchQuery, 3);
      if (ytMatches.length > 0 && (ytMatches[0].streamUrl || ytMatches[0].audioUrl)) {
        return ytMatches[0].streamUrl || ytMatches[0].audioUrl || null;
      }
    } else {
      // Fallback from YouTube to JioSaavn 320kbps
      const saavnMatches = await searchJioSaavn(searchQuery, 1, 3);
      if (saavnMatches.length > 0 && (saavnMatches[0].audioUrl || saavnMatches[0].streamUrl)) {
        return saavnMatches[0].audioUrl || saavnMatches[0].streamUrl || null;
      }
      // If JioSaavn also failed, try alternate YouTube stream
      const cleanYtId = failedTrack.sourceId?.replace(/^youtube_/, '');
      if (cleanYtId && /^[a-zA-Z0-9_-]{10,12}$/.test(cleanYtId)) {
        return await getYouTubeStreamUrl(cleanYtId);
      }
    }
  } catch (err) {
    console.error('Failed to get fallback stream:', err);
  }

  return null;
}

/**
 * Home sections payload
 */
export interface HomeSections {
  featured: Track | null;
  trending: Track[];
  topHits: Track[];
  quickPicks: Track[];
}

/**
 * Fetch home page content
 */
export async function getHomeFeed(): Promise<HomeSections> {
  try {
    const trending = await getJioSaavnTrending();
    if (trending.length > 0) {
      return {
        featured: trending[0] || null,
        trending: trending.slice(0, 8),
        topHits: trending.slice(8, 16),
        quickPicks: trending.slice(0, 12),
      };
    }
  } catch (err) {
    console.warn('Live trending fetch failed, fallback to search:', err);
  }

  // Fallback to top hits search
  try {
    const hits = await searchJioSaavn('Top Hits', 1, 16);
    if (hits.length > 0) {
      return {
        featured: hits[0] || null,
        trending: hits.slice(0, 8),
        topHits: hits.slice(8, 16),
        quickPicks: hits.slice(0, 12),
      };
    }
  } catch {
    // Return empty fallback
  }

  return {
    featured: null,
    trending: [],
    topHits: [],
    quickPicks: [],
  };
}

export interface ParsedPlaylistUrl {
  provider: 'spotify' | 'youtube';
  id: string;
}

/**
 * URL Parsing: Detect Spotify URL (extract ID after /playlist/) or YouTube URL (extract ID after ?list=)
 */
export function parsePlaylistUrl(input: string): ParsedPlaylistUrl | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. Spotify playlist: https://open.spotify.com/playlist/{id} or spotify:playlist:{id}
  const spotifyMatch = trimmed.match(/(?:open\.spotify\.com\/playlist\/|spotify:playlist:)([a-zA-Z0-9]+)/i);
  if (spotifyMatch && spotifyMatch[1]) {
    return { provider: 'spotify', id: spotifyMatch[1] };
  }

  // 2. YouTube playlist: https://www.youtube.com/playlist?list={id} or &list={id}
  const ytMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/i);
  if (ytMatch && ytMatch[1]) {
    return { provider: 'youtube', id: ytMatch[1] };
  }

  // 3. Raw IDs fallback
  if (trimmed.startsWith('PL') || trimmed.startsWith('RD') || trimmed.startsWith('UU') || trimmed.startsWith('FL') || trimmed.startsWith('OLAK5uy_')) {
    return { provider: 'youtube', id: trimmed };
  }
  if (/^[a-zA-Z0-9]{22}$/.test(trimmed)) {
    return { provider: 'spotify', id: trimmed };
  }

  return null;
}

/**
 * Fetch playlist metadata and tracks from Spotify or YouTube
 */
export async function fetchPlaylistMetadataAndTracks(
  provider: 'spotify' | 'youtube',
  playlistId: string
): Promise<ImportedPlaylist> {
  const cleanId = playlistId.trim();

  if (provider === 'spotify') {
    // Strategy A: Official Spotify Web API if authenticated
    try {
      const apiResult = await getSpotifyPlaylistDetails(cleanId);
      if (apiResult && apiResult.tracks.length > 0) {
        return {
          id: `spotify_${cleanId}`,
          sourceId: cleanId,
          provider: 'spotify',
          title: apiResult.name,
          description: apiResult.description,
          coverUrl: apiResult.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500',
          trackCount: apiResult.tracksTotal || apiResult.tracks.length,
          owner: apiResult.ownerName,
          tracks: apiResult.tracks,
          createdAt: Date.now(),
        };
      }
    } catch {
      // Continue to next strategy
    }

    // Strategy B: Spotify Embed scrape (__NEXT_DATA__)
    try {
      const embedEndpoints = [
        `/api/spotify-embed/playlist/${cleanId}`,
        `https://open.spotify.com/embed/playlist/${cleanId}`,
      ];

      for (const ep of embedEndpoints) {
        try {
          const res = await fetch(ep);
          if (res.ok) {
            const html = await res.text();
            const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/);
            if (match && match[1]) {
              const parsed = JSON.parse(match[1]);
              const entity = parsed?.props?.pageProps?.state?.data?.entity;
              if (entity) {
                const title = entity.title || entity.name || 'Spotify Playlist';
                const owner = entity.subtitle || 'Spotify';
                const coverUrl =
                  entity.coverArt?.sources?.[0]?.url ||
                  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                const trackList: any[] = entity.trackList || [];

                const rawTracks: Track[] = trackList.map((t: any, idx: number) => {
                  const trackId = t.uri ? t.uri.replace('spotify:track:', '') : `sp_${idx}`;
                  const trackTitle = t.title || 'Untitled Track';
                  const artistName = t.subtitle || 'Unknown Artist';
                  const durationSec = t.duration ? Math.round(t.duration / 1000) : 210;

                  return {
                    id: `spotify_${trackId}`,
                    sourceId: trackId,
                    title: trackTitle,
                    artists: [{ name: artistName }],
                    album: {
                      name: title,
                      artworkUrl: undefined,
                    },
                    artworkUrl: undefined,
                    imageUrl: undefined,
                    durationSec: durationSec > 0 ? durationSec : 200,
                    provider: 'spotify',
                    audioQuality: 'Lossless / 320 kbps AAC',
                    explicit: t.isExplicit || false,
                  };
                });

                // Resolve each track's own original album artwork
                const tracksWithArtwork: Track[] = await Promise.all(
                  rawTracks.map(async (t) => {
                    try {
                      const query = `${t.title} ${t.artists[0]?.name || ''}`.trim();
                      const matches = await searchJioSaavn(query, 1, 1);
                      if (matches.length > 0 && (matches[0].imageUrl || matches[0].artworkUrl)) {
                        const art = matches[0].imageUrl || matches[0].artworkUrl || '';
                        return {
                          ...t,
                          artworkUrl: art,
                          imageUrl: art,
                          album: {
                            ...t.album,
                            name: matches[0].album?.name || t.album?.name || t.title,
                            artworkUrl: art,
                          },
                        };
                      }
                    } catch {
                      // fallback
                    }
                    const fallbackArt = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';
                    return {
                      ...t,
                      artworkUrl: fallbackArt,
                      imageUrl: fallbackArt,
                      album: {
                        ...t.album,
                        name: t.album?.name || t.title,
                        artworkUrl: fallbackArt,
                      },
                    };
                  })
                );

                return {
                  id: `spotify_${cleanId}`,
                  sourceId: cleanId,
                  provider: 'spotify',
                  title,
                  description: entity.subtitle,
                  coverUrl,
                  trackCount: tracksWithArtwork.length,
                  owner,
                  tracks: tracksWithArtwork,
                  createdAt: Date.now(),
                };
              }
            }
          }
        } catch {
          // Continue
        }
      }
    } catch {
      // Continue to Strategy C
    }

    // Strategy C: Spotify oEmbed fallback
    try {
      const oembedRes = await fetch(
        `https://open.spotify.com/oembed?url=https://open.spotify.com/playlist/${cleanId}`
      );
      if (oembedRes.ok) {
        const oembedData = await oembedRes.json();
        const title = oembedData.title || 'Spotify Playlist';
        const coverUrl = oembedData.thumbnail_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500';

        // Query matching tracks from catalog for immediate playback
        const searchTracks = (await searchJioSaavn(title, 1, 15)).map((t) => ({
          ...t,
          imageUrl: t.imageUrl || t.artworkUrl,
        }));

        return {
          id: `spotify_${cleanId}`,
          sourceId: cleanId,
          provider: 'spotify',
          title,
          coverUrl,
          trackCount: searchTracks.length > 0 ? searchTracks.length : 15,
          owner: 'Spotify',
          tracks: searchTracks,
          createdAt: Date.now(),
        };
      }
    } catch {
      // Fallback below
    }

    // Final fallback
    const fallbackTracks = (await searchJioSaavn('Top Hits', 1, 15)).map((t) => ({
      ...t,
      imageUrl: t.imageUrl || t.artworkUrl,
    }));
    return {
      id: `spotify_${cleanId}`,
      sourceId: cleanId,
      provider: 'spotify',
      title: 'Imported Spotify Playlist',
      coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500',
      trackCount: fallbackTracks.length,
      owner: 'Spotify',
      tracks: fallbackTracks,
      createdAt: Date.now(),
    };
  }

  // Provider: YouTube
  try {
    const apiResult = await getYouTubePlaylistDetails(cleanId);
    if (apiResult && apiResult.tracks.length > 0) {
      return {
        id: `youtube_${cleanId}`,
        sourceId: cleanId,
        provider: 'youtube',
        title: apiResult.title,
        description: apiResult.description,
        coverUrl: apiResult.thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500',
        trackCount: apiResult.videoCount || apiResult.tracks.length,
        owner: apiResult.channelTitle,
        tracks: apiResult.tracks,
        createdAt: Date.now(),
      };
    }
  } catch {
    // Continue
  }

  // YouTube fallback: Query videos matching the playlist ID or title
  try {
    const ytTracks = await searchYouTube(cleanId, 20);
    if (ytTracks.length > 0) {
      return {
        id: `youtube_${cleanId}`,
        sourceId: cleanId,
        provider: 'youtube',
        title: `YouTube Playlist (${cleanId.slice(0, 8)}...)`,
        coverUrl: ytTracks[0]?.artworkUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500',
        trackCount: ytTracks.length,
        owner: 'YouTube',
        tracks: ytTracks,
        createdAt: Date.now(),
      };
    }
  } catch {
    // Continue
  }

  const fallbackTracks = (await searchJioSaavn('Popular Music', 1, 15)).map((t) => ({
    ...t,
    imageUrl: t.imageUrl || t.artworkUrl,
  }));
  return {
    id: `youtube_${cleanId}`,
    sourceId: cleanId,
    provider: 'youtube',
    title: 'Imported YouTube Playlist',
    coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500',
    trackCount: fallbackTracks.length,
    owner: 'YouTube',
    tracks: fallbackTracks,
    createdAt: Date.now(),
  };
}
