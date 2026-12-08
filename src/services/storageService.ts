import type { Track } from '../types/music';

const LIKED_STORAGE_KEY = 'bitchord_liked_tracks';
const RECENT_STORAGE_KEY = 'bitchord_recent_tracks';
const PLAY_COUNTS_STORAGE_KEY = 'bitchord_play_counts';
const PLAYLISTS_STORAGE_KEY = 'bitchord_playlists';
export const IMPORTED_PLAYLISTS_STORAGE_KEY = 'bitchord_imported_playlists';

export const PLAY_COUNTS_UPDATED_EVENT = 'bitchord_play_counts_updated';

export interface PlayCountEntry {
  track: Track;
  count: number;
  lastPlayedAt: number;
}

export interface ImportedPlaylist {
  id: string;
  sourceId: string;
  provider: 'spotify' | 'youtube';
  title: string;
  description?: string;
  coverUrl: string;
  trackCount: number;
  owner: string;
  tracks: Track[];
  createdAt: number;
}

export interface UserPlaylist {
  id: string;
  name: string;
  createdAt: number;
  tracks: Track[];
}

export function getLikedTracks(): Track[] {
  try {
    const raw = localStorage.getItem(LIKED_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function isTrackLiked(trackId: string): boolean {
  const liked = getLikedTracks();
  return liked.some((t) => t.id === trackId);
}

export function toggleLikeTrack(track: Track): boolean {
  try {
    const liked = getLikedTracks();
    const idx = liked.findIndex((t) => t.id === track.id);
    let isNowLiked = false;

    if (idx !== -1) {
      liked.splice(idx, 1);
      isNowLiked = false;
    } else {
      liked.unshift(track);
      isNowLiked = true;
    }

    localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(liked));
    // Dispatch custom event so all views can re-render reactively
    window.dispatchEvent(new Event('bitchord_likes_updated'));
    return isNowLiked;
  } catch {
    return false;
  }
}

function isValidStoredTrack(track: Track | null | undefined): track is Track {
  return Boolean(
    track &&
      track.id &&
      track.title &&
      track.title !== 'Unknown Title' &&
      track.title !== 'Unknown Track' &&
      track.artworkUrl
  );
}

export function getRecentTracks(): Track[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed: Track[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isValidStoredTrack) : [];
  } catch {
    return [];
  }
}

export function getPlayCounts(): PlayCountEntry[] {
  try {
    const raw = localStorage.getItem(PLAY_COUNTS_STORAGE_KEY);
    const parsed: PlayCountEntry[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((entry) => isValidStoredTrack(entry?.track) && typeof entry.count === 'number')
      : [];
  } catch {
    return [];
  }
}

export function incrementPlayCount(track: Track): void {
  if (!isValidStoredTrack(track)) return;
  try {
    const entries = getPlayCounts();
    const existingIdx = entries.findIndex((e) => e.track.id === track.id);
    if (existingIdx >= 0) {
      entries[existingIdx] = {
        track,
        count: entries[existingIdx].count + 1,
        lastPlayedAt: Date.now(),
      };
    } else {
      entries.unshift({
        track,
        count: 1,
        lastPlayedAt: Date.now(),
      });
    }
    const capped = entries
      .sort((a, b) => b.count - a.count || b.lastPlayedAt - a.lastPlayedAt)
      .slice(0, 100);
    localStorage.setItem(PLAY_COUNTS_STORAGE_KEY, JSON.stringify(capped));
    window.dispatchEvent(new Event(PLAY_COUNTS_UPDATED_EVENT));
  } catch {
    // Ignore storage quota
  }
}

export function getRankedPlayHistory(): PlayCountEntry[] {
  const counts = getPlayCounts();
  const seenIds = new Set(counts.map((e) => e.track.id));
  const recents = getRecentTracks();
  const merged = [...counts];

  // Include any legacy recent tracks not yet in play counts as 1 play
  recents.forEach((track, idx) => {
    if (!seenIds.has(track.id)) {
      seenIds.add(track.id);
      merged.push({
        track,
        count: 1,
        lastPlayedAt: Date.now() - idx * 1000,
      });
    }
  });

  return merged.sort((a, b) => b.count - a.count || b.lastPlayedAt - a.lastPlayedAt);
}

export function addRecentTrack(track: Track): void {
  if (!isValidStoredTrack(track)) return;
  try {
    const recents = getRecentTracks().filter((t) => t.id !== track.id);
    recents.unshift(track);
    // Keep top 30
    const trimmed = recents.slice(0, 30);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(trimmed));
    incrementPlayCount(track);
    window.dispatchEvent(new Event('bitchord_recents_updated'));
  } catch {
    // Ignore storage quota
  }
}

export function getUserPlaylists(): UserPlaylist[] {
  try {
    const raw = localStorage.getItem(PLAYLISTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createPlaylist(name: string): UserPlaylist {
  const playlists = getUserPlaylists();
  const newPl: UserPlaylist = {
    id: `pl_${Date.now()}`,
    name: name.trim() || 'New Playlist',
    createdAt: Date.now(),
    tracks: [],
  };
  playlists.unshift(newPl);
  localStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(playlists));
  window.dispatchEvent(new Event('bitchord_playlists_updated'));
  return newPl;
}

export function addTrackToPlaylist(playlistId: string, track: Track): void {
  const playlists = getUserPlaylists();
  const pl = playlists.find((p) => p.id === playlistId);
  if (pl && !pl.tracks.some((t) => t.id === track.id)) {
    pl.tracks.push(track);
    localStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(playlists));
    window.dispatchEvent(new Event('bitchord_playlists_updated'));
  }
}

export function getImportedPlaylists(): ImportedPlaylist[] {
  try {
    const raw = localStorage.getItem(IMPORTED_PLAYLISTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveImportedPlaylist(playlist: ImportedPlaylist): void {
  try {
    const existing = getImportedPlaylists().filter(
      (p) => p.id !== playlist.id && p.sourceId !== playlist.sourceId
    );
    existing.unshift(playlist);
    localStorage.setItem(IMPORTED_PLAYLISTS_STORAGE_KEY, JSON.stringify(existing));

    // Also mirror to legacy cached lists for compatibility with LeftSidebar and external views
    if (playlist.provider === 'spotify') {
      try {
        const rawSp = localStorage.getItem('bitchord_spotify_playlists');
        const spList = rawSp ? JSON.parse(rawSp) : [];
        const filtered = spList.filter((p: any) => p.id !== playlist.sourceId);
        filtered.unshift({
          id: playlist.sourceId,
          name: playlist.title,
          coverUrl: playlist.coverUrl,
          tracksTotal: playlist.trackCount || playlist.tracks.length,
          owner: playlist.owner,
          ownerName: playlist.owner,
        });
        localStorage.setItem('bitchord_spotify_playlists', JSON.stringify(filtered));
      } catch {
        // ignore
      }
    } else if (playlist.provider === 'youtube') {
      try {
        const rawYt = localStorage.getItem('bitchord_youtube_playlists');
        const ytList = rawYt ? JSON.parse(rawYt) : [];
        const filtered = ytList.filter((p: any) => p.id !== playlist.sourceId);
        filtered.unshift({
          id: playlist.sourceId,
          title: playlist.title,
          thumbnailUrl: playlist.coverUrl,
          videoCount: playlist.trackCount || playlist.tracks.length,
          channelTitle: playlist.owner,
        });
        localStorage.setItem('bitchord_youtube_playlists', JSON.stringify(filtered));
      } catch {
        // ignore
      }
    }

    window.dispatchEvent(new Event('bitchord_playlists_updated'));
  } catch (err) {
    console.error('Failed to save imported playlist:', err);
  }
}

export function deleteUserPlaylist(playlistId: string): void {
  try {
    const remaining = getUserPlaylists().filter((p) => p.id !== playlistId);
    localStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(remaining));
    window.dispatchEvent(new Event('bitchord_playlists_updated'));
  } catch {
    // ignore
  }
}

export function deleteImportedPlaylist(playlistId: string): void {
  try {
    const imported = getImportedPlaylists();
    const target = imported.find((p) => p.id === playlistId || p.sourceId === playlistId);
    const sourceId = target?.sourceId || playlistId.replace(/^(spotify_|youtube_)/, '');

    const remaining = imported.filter(
      (p) => p.id !== playlistId && p.sourceId !== playlistId && p.sourceId !== sourceId
    );
    localStorage.setItem(IMPORTED_PLAYLISTS_STORAGE_KEY, JSON.stringify(remaining));

    // Also remove from mirrored Spotify / YouTube cached playlist lists
    try {
      const rawSp = localStorage.getItem('bitchord_spotify_playlists');
      if (rawSp) {
        const spList = JSON.parse(rawSp);
        const filteredSp = spList.filter((p: any) => p.id !== playlistId && p.id !== sourceId);
        localStorage.setItem('bitchord_spotify_playlists', JSON.stringify(filteredSp));
      }
    } catch {
      // ignore
    }

    try {
      const rawYt = localStorage.getItem('bitchord_youtube_playlists');
      if (rawYt) {
        const ytList = JSON.parse(rawYt);
        const filteredYt = ytList.filter((p: any) => p.id !== playlistId && p.id !== sourceId);
        localStorage.setItem('bitchord_youtube_playlists', JSON.stringify(filteredYt));
      }
    } catch {
      // ignore
    }

    window.dispatchEvent(new Event('bitchord_playlists_updated'));
  } catch {
    // ignore
  }
}

const SEARCH_HISTORY_STORAGE_KEY = 'bitchord_search_history';
export const SEARCH_HISTORY_UPDATED_EVENT = 'bitchord_search_history_updated';

export interface SearchHistoryItem {
  query: string;
  timestamp: number;
  track?: Track;
}

export function getSearchHistory(): SearchHistoryItem[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY);
    const parsed: SearchHistoryItem[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => Boolean(item.track)) : [];
  } catch {
    return [];
  }
}

export function addSearchHistory(query: string, track?: Track): void {
  const trimmed = query.trim();
  if (!trimmed || !track) return;
  try {
    const existing = getSearchHistory();
    const filtered = existing.filter((item) => item.track?.id !== track.id);
    filtered.unshift({
      query: trimmed,
      timestamp: Date.now(),
      track,
    });
    const capped = filtered.slice(0, 100);
    localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(capped));
    window.dispatchEvent(new Event(SEARCH_HISTORY_UPDATED_EVENT));
  } catch {
    // Ignore storage quota
  }
}

export function removeSearchHistoryItem(query: string): void {
  try {
    const lower = query.trim().toLowerCase();
    const remaining = getSearchHistory().filter(
      (item) => item.query.toLowerCase() !== lower
    );
    localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(remaining));
    window.dispatchEvent(new Event(SEARCH_HISTORY_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export function clearSearchHistory(): void {
  try {
    localStorage.removeItem(SEARCH_HISTORY_STORAGE_KEY);
    window.dispatchEvent(new Event(SEARCH_HISTORY_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

const PLAYBACK_SETTINGS_KEY = 'sparkify_playback_settings';
export const PLAYBACK_SETTINGS_UPDATED_EVENT = 'sparkify_playback_settings_updated';

export type SleepTimerMode = 'off' | 'end_of_track' | '15' | '30' | '45' | '60';

export interface PlaybackSettings {
  crossfadeSec: number; // 0 to 12 seconds
  backgroundAudio: boolean;
  sleepTimerMode: SleepTimerMode;
  sleepTimerEndsAt: number | null;
  normalizeLoudness: boolean;
  osNotifications: boolean;
}

export const DEFAULT_PLAYBACK_SETTINGS: PlaybackSettings = {
  crossfadeSec: 0,
  backgroundAudio: true,
  sleepTimerMode: 'off',
  sleepTimerEndsAt: null,
  normalizeLoudness: true,
  osNotifications: true,
};

export function getPlaybackSettings(): PlaybackSettings {
  try {
    const raw = localStorage.getItem(PLAYBACK_SETTINGS_KEY);
    if (!raw) return DEFAULT_PLAYBACK_SETTINGS;
    return { ...DEFAULT_PLAYBACK_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PLAYBACK_SETTINGS;
  }
}

export function savePlaybackSettings(partial: Partial<PlaybackSettings>): PlaybackSettings {
  const next = { ...getPlaybackSettings(), ...partial };
  try {
    localStorage.setItem(PLAYBACK_SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(PLAYBACK_SETTINGS_UPDATED_EVENT));
  } catch {
    // ignore
  }
  return next;
}

