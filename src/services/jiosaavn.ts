import CryptoJS from 'crypto-js';
import type { Track, Artist } from '../types/music';

const JIOSAAVN_SECRET_KEY = '38346591';

export function decodeHtmlEntities(str: any): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

/**
 * Decrypts a JioSaavn DES-ECB encrypted media URL and upgrades bitrate to 320kbps.
 */
export function decryptMediaUrl(
  encrypted: string,
  quality: '320' | '160' | '96' = '320'
): string {
  if (!encrypted) return '';
  try {
    const key = CryptoJS.enc.Utf8.parse(JIOSAAVN_SECRET_KEY);
    const cipherParams = CryptoJS.lib.CipherParams.create({
      ciphertext: CryptoJS.enc.Base64.parse(encrypted.trim()),
    });
    const decrypted = CryptoJS.DES.decrypt(cipherParams, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    });
    const url = decrypted.toString(CryptoJS.enc.Utf8);
    if (!url) return '';

    // Suffix replacement for bitrate: _96.mp4 -> _320.mp4 or _160.mp4
    if (quality === '320') {
      return url.replace(/_[0-9]+\.mp4$/, '_320.mp4');
    } else if (quality === '160') {
      return url.replace(/_[0-9]+\.mp4$/, '_160.mp4');
    }
    return url;
  } catch (err) {
    console.error('Failed to decrypt JioSaavn media URL:', err);
    return '';
  }
}

/**
 * Normalize JioSaavn raw item into BitChord Track interface
 */
export function formatJioSaavnSong(rawItem: any): Track {
  const item = (rawItem?.song && typeof rawItem.song === 'object') ? rawItem.song : rawItem;
  const moreInfo = item?.more_info || {};
  const rawId = item?.id || moreInfo?.id || '';
  const rawTitle = typeof item?.title === 'string' ? item.title : typeof item?.song === 'string' ? item.song : 'Unknown Title';
  const title = decodeHtmlEntities(rawTitle) || 'Unknown Title';

  // Extract artists
  const artists: Artist[] = [];
  if (moreInfo.artistMap?.primary_artists?.length > 0) {
    for (const a of moreInfo.artistMap.primary_artists) {
      artists.push({ name: decodeHtmlEntities(a.name), id: a.id });
    }
  } else if (moreInfo.primary_artists) {
    const names = moreInfo.primary_artists.split(',').map((n: string) => n.trim());
    names.forEach((name: string) => artists.push({ name: decodeHtmlEntities(name) }));
  } else if (item.primary_artists) {
    const names = item.primary_artists.split(',').map((n: string) => n.trim());
    names.forEach((name: string) => artists.push({ name: decodeHtmlEntities(name) }));
  } else if (moreInfo.singers) {
    const names = moreInfo.singers.split(',').map((n: string) => n.trim());
    names.forEach((name: string) => artists.push({ name: decodeHtmlEntities(name) }));
  } else if (item.subtitle) {
    const names = item.subtitle.split(',').map((n: string) => n.trim());
    names.forEach((name: string) => artists.push({ name: decodeHtmlEntities(name) }));
  } else if (moreInfo.music) {
    artists.push({ name: decodeHtmlEntities(moreInfo.music) });
  }

  if (artists.length === 0) {
    artists.push({ name: 'Various Artists' });
  }

  // Artwork with high resolution 500x500
  let rawImg = item.image || moreInfo.image || '';
  let artworkUrl = rawImg;
  if (rawImg.includes('150x150')) {
    artworkUrl = rawImg.replace(/150x150/g, '500x500');
  } else if (rawImg.includes('50x50')) {
    artworkUrl = rawImg.replace(/50x50/g, '500x500');
  }

  // Audio URL
  const encMedia = moreInfo.encrypted_media_url || item.encrypted_media_url || '';
  const is320Available =
    moreInfo['320kbps'] === 'true' ||
    item['320kbps'] === 'true' ||
    moreInfo['320kbps'] === true;

  const audioUrl = encMedia
    ? decryptMediaUrl(encMedia, is320Available ? '320' : '160')
    : '';

  const durationSec = parseInt(moreInfo.duration || item.duration || '0', 10);
  const albumName = decodeHtmlEntities(moreInfo.album || item.album || 'Single');

  return {
    id: `jiosaavn_${rawId}`,
    sourceId: rawId,
    title,
    artists,
    album: {
      name: albumName,
      id: moreInfo.album_id || item.album_id || null,
      artworkUrl,
    },
    artworkUrl,
    audioUrl,
    streamUrl: audioUrl,
    durationSec: durationSec > 0 ? durationSec : 200,
    explicit: item.explicit_content === '1' || item.explicit === '1',
    provider: 'jiosaavn',
    audioQuality: is320Available ? 'Lossless / 320 kbps AAC' : 'HQ 160 kbps AAC',
  };
}

async function requestJioSaavn(params: Record<string, string>): Promise<any> {
  const queryStr = new URLSearchParams(params).toString();
  const endpoints = [
    `/api/jiosaavn?${queryStr}`,
    `https://www.jiosaavn.com/api.php?${queryStr}`,
  ];

  for (const ep of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(ep, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json, text/plain, */*',
        },
      });
      clearTimeout(timer);
      if (res.ok) {
        const text = await res.text();
        return JSON.parse(text);
      }
    } catch {
      // Continue to next endpoint fallback
    }
  }
  return null;
}

/**
 * Validate that a normalized JioSaavn track is an actual playable song with title and artwork
 */
function isValidJioSaavnTrack(track: Track): boolean {
  return (
    Boolean(track.sourceId) &&
    Boolean(track.title) &&
    track.title !== 'Unknown Title' &&
    Boolean(track.artworkUrl) &&
    Boolean(track.audioUrl)
  );
}

/**
 * Search JioSaavn tracks
 */
export async function searchJioSaavn(
  query: string,
  page = 1,
  limit = 20
): Promise<Track[]> {
  if (!query || !query.trim()) return [];

  const data = await requestJioSaavn({
    __call: 'search.getResults',
    _format: 'json',
    _marker: '0',
    api_version: '4',
    ctx: 'android',
    q: query.trim(),
    n: String(limit),
    p: String(page),
  });

  if (!data || !Array.isArray(data.results)) {
    return [];
  }

  return data.results
    .map((item: any) => formatJioSaavnSong(item))
    .filter(isValidJioSaavnTrack);
}

/**
 * Get individual song details by PID
 */
export async function getSongDetails(id: string): Promise<Track | null> {
  const cleanId = id.replace(/^jiosaavn_/, '');
  const data = await requestJioSaavn({
    __call: 'song.getDetails',
    cc: 'in',
    _marker: '0?_marker=0',
    _format: 'json',
    pids: cleanId,
  });

  if (!data || !data[cleanId]) return null;
  return formatJioSaavnSong(data[cleanId]);
}

/**
 * Fetch algorithmic radio recommendations for a specific JioSaavn song ID
 */
export async function getJioSaavnRecommendations(songId: string): Promise<Track[]> {
  const cleanId = songId.replace(/^jiosaavn_/, '').trim();
  if (!cleanId) return [];

  try {
    // 1. Create a radio station tied specifically to this song PID
    const stationData = await requestJioSaavn({
      __call: 'webradio.createEntityStation',
      entity_id: JSON.stringify([cleanId]),
      entity_type: 'queue',
      ctx: 'android',
      _format: 'json',
      _marker: '0',
      api_version: '4',
    });

    const stationId = stationData?.stationid;
    if (!stationId) {
      return [];
    }

    // 2. Fetch the station songs generated by JioSaavn's recommendation algorithm
    const songsData = await requestJioSaavn({
      __call: 'webradio.getSong',
      stationid: stationId,
      k: '20',
      next: '1',
      ctx: 'android',
      _format: 'json',
      _marker: '0',
      api_version: '4',
    });

    if (!songsData || typeof songsData !== 'object') {
      return [];
    }

    const tracks: Track[] = [];
    for (const key of Object.keys(songsData)) {
      if (key === 'stationid') continue;
      const raw = songsData[key];
      if (!raw || typeof raw !== 'object') continue;
      const item = raw?.song && typeof raw.song === 'object' ? raw.song : raw;
      if (item && typeof item === 'object' && item.id && item.id !== cleanId) {
        const formatted = formatJioSaavnSong(item);
        if (isValidJioSaavnTrack(formatted)) {
          tracks.push(formatted);
        }
      }
    }

    return tracks;
  } catch (err) {
    console.warn('Failed to get JioSaavn recommendations:', err);
    return [];
  }
}

/**
 * Fetch top trending charts/playlists
 */
export async function getTrendingOrTopCharts(): Promise<Track[]> {
  // Dumdaar Hits playlist / Global top weekly
  const data = await requestJioSaavn({
    __call: 'webapi.get',
    token: '8MT-LQlP35c_',
    type: 'playlist',
    p: '1',
    n: '20',
    includeMetaTags: '0',
    ctx: 'web6dot0',
    api_version: '4',
    _format: 'json',
    _marker: '0',
  });

  if (data && Array.isArray(data.list) && data.list.length > 0) {
    return data.list
      .map((item: any) => formatJioSaavnSong(item))
      .filter(isValidJioSaavnTrack);
  }

  // Fallback to top Hindi/English query
  return searchJioSaavn('Top Hits 2024', 1, 20);
}
