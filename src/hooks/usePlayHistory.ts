import { useState, useEffect, useRef, useCallback } from 'react';
import type { Track } from '../types/music';

export const PLAY_HISTORY_STORAGE_KEY = 'bitchord_recent_tracks';
export const PLAY_HISTORY_UPDATED_EVENT = 'bitchord_recents_updated';
const MAX_HISTORY_ITEMS = 20;

/**
 * Retrieve recently played tracks from localStorage
 */
export function getRecentlyPlayed(): Track[] {
  try {
    const raw = localStorage.getItem(PLAY_HISTORY_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Push a track to the front of the recently played history (max 20 tracks)
 */
export function addPlayHistory(track: Track): void {
  if (!track || !track.id) return;
  try {
    const history = getRecentlyPlayed();
    // Remove if already exists (to re-insert at index 0)
    const filtered = history.filter((t) => t.id !== track.id);
    const updated = [track, ...filtered].slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(PLAY_HISTORY_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(PLAY_HISTORY_UPDATED_EVENT));
  } catch (err) {
    console.warn('Failed to save play history to localStorage:', err);
  }
}

/**
 * Determine a seed track from recently played tracks or liked tracks for recommendations
 */
export function getTopGenreOrSeed(
  recentlyPlayedTracks?: Track[],
  likedTracks?: Track[]
): Track | null {
  if (recentlyPlayedTracks && recentlyPlayedTracks.length > 0) {
    return recentlyPlayedTracks[0];
  }

  if (likedTracks && likedTracks.length > 0) {
    return likedTracks[0];
  }

  // Fallback: check localStorage directly
  const storedRecents = getRecentlyPlayed();
  if (storedRecents.length > 0) {
    return storedRecents[0];
  }

  try {
    const rawLikes = localStorage.getItem('bitchord_liked_tracks');
    if (rawLikes) {
      const parsedLikes: Track[] = JSON.parse(rawLikes);
      if (parsedLikes.length > 0) {
        return parsedLikes[0];
      }
    }
  } catch {
    // ignore
  }

  return null;
}

/**
 * Custom hook to manage play history.
 * If currentTrack, currentTime, and isPlaying are passed, tracks that play for more
 * than 10 seconds are automatically pushed to the front of recentlyPlayed.
 */
export function usePlayHistory(
  currentTrack?: Track | null,
  currentTime = 0,
  isPlaying = false
) {
  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>(getRecentlyPlayed);
  const recordedTrackIdRef = useRef<string | null>(null);

  // Sync state reactively across components
  useEffect(() => {
    const handleUpdate = () => {
      setRecentlyPlayed(getRecentlyPlayed());
    };

    window.addEventListener(PLAY_HISTORY_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(PLAY_HISTORY_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Reset session record ref when current track changes
  useEffect(() => {
    if (currentTrack?.id !== recordedTrackIdRef.current) {
      recordedTrackIdRef.current = null;
    }
  }, [currentTrack?.id]);

  // Record track into history when played for more than 10 seconds
  useEffect(() => {
    if (!currentTrack || !isPlaying) return;

    if (currentTime >= 10 && recordedTrackIdRef.current !== currentTrack.id) {
      recordedTrackIdRef.current = currentTrack.id;
      addPlayHistory(currentTrack);
    }
  }, [currentTrack, currentTime, isPlaying]);

  const addTrack = useCallback((track: Track) => {
    addPlayHistory(track);
  }, []);

  return {
    recentlyPlayed,
    addTrack,
    getTopGenreOrSeed: useCallback(
      (likes?: Track[]) => getTopGenreOrSeed(recentlyPlayed, likes),
      [recentlyPlayed]
    ),
  };
}

export default usePlayHistory;

