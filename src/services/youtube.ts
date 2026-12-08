import type { Track, Artist } from '../types/music';

// Curated reliable Invidious / Piped mirror instances for fallback
const INVIDIOUS_INSTANCES = [
  'https://yt.chocolatemoo53.com',
  'https://invidious.jing.rocks',
  'https://invidious.nerdvpn.de',
];

function parseDurationString(str?: string): number {
  if (!str) return 200;
  const parts = str.split(':').map((p) => parseInt(p, 10));
  if (parts.some(isNaN)) return 200;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] || 200;
}

/**
 * Format an Invidious search result item into a Track
 */
function formatInvidiousItem(item: any, instance: string): Track {
  const videoId = item.videoId || item.id || '';
  const title = item.title || 'Unknown Title';
  const author = item.author || item.uploaderName || 'YouTube Artist';
  const artists: Artist[] = [{ name: author }];

  let artworkUrl = '';
  if (Array.isArray(item.videoThumbnails) && item.videoThumbnails.length > 0) {
    artworkUrl = item.videoThumbnails[item.videoThumbnails.length - 1].url;
  } else {
    artworkUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  }

  const durationSec = item.lengthSeconds
    ? parseInt(String(item.lengthSeconds), 10)
    : 200;

  // Invidious audio proxy stream (itag 140 = M4A 128k, itag 251 = Opus 160k)
  const streamUrl = `${instance}/latest_version?id=${videoId}&itag=140`;

  return {
    id: `youtube_${videoId}`,
    sourceId: videoId,
    title,
    artists,
    album: {
      name: 'YouTube Music',
      id: null,
      artworkUrl,
    },
    artworkUrl,
    imageUrl: artworkUrl,
    audioUrl: streamUrl,
    streamUrl,
    fallbackUrl: `https://www.youtube.com/watch?v=${videoId}`,
    durationSec,
    provider: 'youtube',
    audioQuality: 'HQ 160 kbps Opus',
  };
}

/**
 * Format a raw YouTube Innertube videoRenderer into a Track
 */
function formatInnertubeVideo(v: any): Track {
  const videoId = v.videoId || '';
  const title = v.title?.runs?.[0]?.text || 'Unknown Title';
  const author =
    v.ownerText?.runs?.[0]?.text ||
    v.shortBylineText?.runs?.[0]?.text ||
    'YouTube Artist';
  const artists: Artist[] = [{ name: author }];

  const thumbs = v.thumbnail?.thumbnails || [];
  const artworkUrl =
    thumbs.length > 0
      ? thumbs[thumbs.length - 1].url
      : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  const durationSec = parseDurationString(v.lengthText?.simpleText);
  // Default to primary Invidious audio streaming endpoint
  const streamUrl = `${INVIDIOUS_INSTANCES[0]}/latest_version?id=${videoId}&itag=140`;

  return {
    id: `youtube_${videoId}`,
    sourceId: videoId,
    title,
    artists,
    album: {
      name: 'YouTube Music',
      id: null,
      artworkUrl,
    },
    artworkUrl,
    imageUrl: artworkUrl,
    audioUrl: streamUrl,
    streamUrl,
    fallbackUrl: `https://www.youtube.com/watch?v=${videoId}`,
    durationSec,
    provider: 'youtube',
    audioQuality: 'HQ 160 kbps Opus',
  };
}

/**
 * Query YouTube Innertube search endpoint
 */
async function searchInnertube(query: string): Promise<Track[]> {
  const endpoints = [
    '/api/youtube/search',
    'https://www.youtube.com/youtubei/v1/search',
  ];

  const payload = JSON.stringify({
    context: {
      client: {
        clientName: 'WEB',
        clientVersion: '2.20231201.00.00',
      },
    },
    query: query.trim(),
  });

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: payload,
      });

      if (res.ok) {
        const data = await res.json();
        const sections =
          data.contents?.twoColumnSearchResultsRenderer?.primaryContents
            ?.sectionListRenderer?.contents || [];

        const tracks: Track[] = [];
        for (const s of sections) {
          const contents = s.itemSectionRenderer?.contents || [];
          for (const item of contents) {
            if (item.videoRenderer) {
              tracks.push(formatInnertubeVideo(item.videoRenderer));
            }
          }
        }

        if (tracks.length > 0) {
          return tracks;
        }
      }
    } catch {
      // Continue to next
    }
  }

  return [];
}

/**
 * Query Invidious instance search as fallback
 */
async function searchInvidious(query: string): Promise<Track[]> {
  for (const inst of INVIDIOUS_INSTANCES) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(
        `${inst}/api/v1/search?q=${encodeURIComponent(query)}&type=video`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      if (res.ok) {
        const items = await res.json();
        if (Array.isArray(items) && items.length > 0) {
          return items.map((item) => formatInvidiousItem(item, inst));
        }
      }
    } catch {
      // Instance failed or timed out, try next
    }
  }

  return [];
}

/**
 * Search YouTube / YouTube Music tracks
 */
export async function searchYouTube(
  query: string,
  limit = 20
): Promise<Track[]> {
  if (!query || !query.trim()) return [];

  // Try Innertube first (fastest and most up-to-date)
  const innertubeResults = await searchInnertube(query);
  if (innertubeResults.length > 0) {
    return innertubeResults.slice(0, limit);
  }

  // Fallback to Invidious instances
  const invidiousResults = await searchInvidious(query);
  return invidiousResults.slice(0, limit);
}

/**
 * Get playable audio stream URL for a given YouTube videoId
 */
export async function getYouTubeStreamUrl(videoId: string): Promise<string> {
  const cleanId = videoId.replace(/^youtube_/, '');

  for (const inst of INVIDIOUS_INSTANCES) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(`${inst}/api/v1/videos/${cleanId}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const adaptive = data.adaptiveFormats || [];
        const audioFormat = adaptive.find(
          (f: any) =>
            f.type?.includes('audio') && (f.url || f.container === 'm4a')
        );

        if (audioFormat?.url) {
          return audioFormat.url;
        }
      }
    } catch {
      // Try next instance
    }
  }

  // Default proxy endpoint
  return `${INVIDIOUS_INSTANCES[0]}/latest_version?id=${cleanId}&itag=140`;
}

/**
 * Fetch algorithmic Up Next / related recommendations for a YouTube video ID
 */
export async function getYouTubeRecommendations(videoId: string): Promise<Track[]> {
  const cleanId = videoId.replace(/^youtube_/, '').trim();
  if (!cleanId) return [];

  // Strategy 1: YouTube Innertube official /youtubei/v1/next endpoint
  try {
    const endpoints = [
      '/api/youtube/next',
      'https://www.youtube.com/youtubei/v1/next',
    ];
    const payload = JSON.stringify({
      context: {
        client: {
          clientName: 'WEB',
          clientVersion: '2.20231201.00.00',
        },
      },
      videoId: cleanId,
    });

    for (const ep of endpoints) {
      try {
        const res = await fetch(ep, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: payload,
        });

        if (res.ok) {
          const data = await res.json();
          const results =
            data.contents?.twoColumnWatchNextResults?.secondaryResults?.secondaryResults?.results ||
            [];
          const tracks: Track[] = [];

          for (const item of results) {
            // Modern YouTube: lockupViewModel
            if (item.lockupViewModel) {
              const vm = item.lockupViewModel;
              const recId = vm.contentId;
              if (!recId || recId === cleanId) continue;

              const meta = vm.metadata?.lockupMetadataViewModel;
              const title = meta?.title?.content || 'YouTube Track';
              const byline = meta?.metadata?.contentMetadataViewModel?.metadataRows || [];
              let author = 'YouTube Artist';
              if (byline.length > 0 && byline[0]?.metadataParts?.length > 0) {
                author = byline[0].metadataParts[0]?.text?.content || author;
              }

              const thumbs =
                vm.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel
                  ?.image?.sources || [];
              const artworkUrl =
                thumbs.length > 0
                  ? thumbs[thumbs.length - 1].url
                  : `https://i.ytimg.com/vi/${recId}/hqdefault.jpg`;
              const streamUrl = `${INVIDIOUS_INSTANCES[0]}/latest_version?id=${recId}&itag=140`;

              tracks.push({
                id: `youtube_${recId}`,
                sourceId: recId,
                title,
                artists: [{ name: author }],
                album: {
                  name: 'YouTube Music',
                  id: null,
                  artworkUrl,
                },
                artworkUrl,
                audioUrl: streamUrl,
                streamUrl,
                fallbackUrl: `https://www.youtube.com/watch?v=${recId}`,
                durationSec: 200,
                provider: 'youtube',
                audioQuality: 'HQ 160 kbps Opus',
              });
            } else if (item.compactVideoRenderer) {
              // Legacy YouTube: compactVideoRenderer
              const v = item.compactVideoRenderer;
              if (v.videoId && v.videoId !== cleanId) {
                tracks.push(formatInnertubeVideo(v));
              }
            }
          }

          if (tracks.length > 0) {
            return tracks;
          }
        }
      } catch {
        // Continue to fallback
      }
    }
  } catch (err) {
    console.warn('Innertube next fetch error:', err);
  }

  // Strategy 2: Invidious video recommendedVideos endpoint
  for (const inst of INVIDIOUS_INSTANCES) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(`${inst}/api/v1/videos/${cleanId}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const recs = data.recommendedVideos || [];
        if (Array.isArray(recs) && recs.length > 0) {
          return recs
            .filter((r: any) => (r.videoId || r.id) !== cleanId)
            .map((r: any) => formatInvidiousItem(r, inst));
        }
      }
    } catch {
      // Try next instance
    }
  }

  return [];
}

