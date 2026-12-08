import type { LyricLine } from '../types/music';

/**
 * Remove noise, featured tags, audio/video suffixes from song titles
 * e.g. "Starboy (feat. Daft Punk) [Official Video]" -> "Starboy"
 */
export function sanitizeTrackTitle(title: string): string {
  if (!title) return '';
  return title
    .replace(/\s*(\(|\[)(official\s*(music\s*)?video|video|audio|visualizer|lyric\s*video|remastered|remaster|hd|4k|extended).*?(\)|\])/gi, '')
    .replace(/\s*(\(|\[)(feat\.?|ft\.?)\s+.*?(\)|\])/gi, '')
    .replace(/\s*-\s*(official\s*(music\s*)?video|video|audio|visualizer|remastered|remaster|hd|4k)$/gi, '')
    .replace(/\s*feat\.?\s+.*$/gi, '')
    .replace(/\s*ft\.?\s+.*$/gi, '')
    .trim();
}

/**
 * Parse raw LRC string content into structured LyricLine[]
 */
export function parseLrc(lrcText: string): LyricLine[] {
  if (!lrcText) return [];

  const lines = lrcText.split('\n');
  const result: LyricLine[] = [];
  // Regex to match [mm:ss.xx] or [mm:ss.xxx]
  const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    timeRegex.lastIndex = 0;
    const matches = [...trimmed.matchAll(timeRegex)];
    if (matches.length === 0) continue;

    const text = trimmed.replace(timeRegex, '').trim();

    for (const match of matches) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const msPart = match[3] || '0';
      const ms = msPart.length === 2 ? parseInt(msPart, 10) * 10 : parseInt(msPart, 10);

      const timeMs = mins * 60 * 1000 + secs * 1000 + ms;
      result.push({
        timeMs,
        text,
      });
    }
  }

  // Sort chronologically by timestamp
  return result.sort((a, b) => a.timeMs - b.timeMs);
}

/**
 * Query LRCLIB for synced lyrics with fallback
 */
export async function fetchLyrics(
  title: string,
  artist?: string,
  album?: string,
  durationSec?: number
): Promise<LyricLine[]> {
  const cleanTitle = sanitizeTrackTitle(title);
  const cleanArtist = artist?.replace(/\s*(feat\.?|ft\.?).*$/gi, '').trim() || '';

  // 1. Try exact get endpoint first
  try {
    const params = new URLSearchParams();
    if (cleanTitle) params.append('track_name', cleanTitle);
    if (cleanArtist) params.append('artist_name', cleanArtist);
    if (album) params.append('album_name', album);
    if (durationSec && durationSec > 0) params.append('duration', String(Math.round(durationSec)));

    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      if (data.syncedLyrics) {
        return parseLrc(data.syncedLyrics);
      }
      if (data.plainLyrics) {
        // Fallback unsynced plain lyrics spaced across track duration
        return data.plainLyrics
          .split('\n')
          .filter((l: string) => l.trim().length > 0)
          .map((line: string, i: number, arr: string[]) => ({
            timeMs: durationSec ? Math.round((i / arr.length) * durationSec * 1000) : i * 4000,
            text: line.trim(),
          }));
      }
    }
  } catch {
    // Continue to search fallback
  }

  // 2. Fallback to LRCLIB general search endpoint
  try {
    const query = `${cleanTitle} ${cleanArtist}`.trim();
    const res = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const items = await res.json();
      if (Array.isArray(items) && items.length > 0) {
        const itemWithSynced = items.find((it: any) => Boolean(it.syncedLyrics)) || items[0];
        if (itemWithSynced?.syncedLyrics) {
          return parseLrc(itemWithSynced.syncedLyrics);
        }
        if (itemWithSynced?.plainLyrics) {
          return itemWithSynced.plainLyrics
            .split('\n')
            .filter((l: string) => l.trim().length > 0)
            .map((line: string, i: number, arr: string[]) => ({
              timeMs: durationSec ? Math.round((i / arr.length) * durationSec * 1000) : i * 4000,
              text: line.trim(),
            }));
        }
      }
    }
  } catch (err) {
    console.warn('LRCLIB lyrics lookup failed:', err);
  }

  return [];
}

