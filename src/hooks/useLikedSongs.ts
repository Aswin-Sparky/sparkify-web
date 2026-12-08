import { useState, useEffect, useCallback } from 'react';
import type { Track } from '../types/music';

export const LIKED_TRACKS_KEY = 'bitchord_liked_tracks';
export const LIKES_UPDATED_EVENT = 'bitchord_likes_updated';

function getStoredLikedTracks(): Track[] {
  try {
    const raw = localStorage.getItem(LIKED_TRACKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Custom hook to manage liked songs in localStorage with reactive cross-component synchronization.
 */
export function useLikedSongs() {
  const [likedTracks, setLikedTracks] = useState<Track[]>(getStoredLikedTracks);

  // Sync state across all components and browser tabs
  useEffect(() => {
    const handleUpdate = () => {
      setLikedTracks(getStoredLikedTracks());
    };

    window.addEventListener(LIKES_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(LIKES_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  /**
   * Toggle liking a track:
   * - If the track exists in the array, remove it.
   * - If it does not exist, append it (prepend to top of liked list).
   * - Immediately update both localStorage and React state.
   * - Dispatch event so all components using the hook re-render synchronously.
   */
  const toggleLike = useCallback((track: Track) => {
    if (!track || !track.id) return;

    const current = getStoredLikedTracks();
    const existsIndex = current.findIndex((t) => t.id === track.id);
    let updated: Track[];

    if (existsIndex >= 0) {
      // If the track exists in the array, remove it
      updated = current.filter((t) => t.id !== track.id);
    } else {
      // If it does not exist, prepend it
      updated = [track, ...current];
    }

    try {
      localStorage.setItem(LIKED_TRACKS_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to save liked tracks to localStorage:', err);
    }

    // Immediately update this hook instance's React state
    setLikedTracks(updated);

    // Broadcast to all other components and hook instances across the window
    window.dispatchEvent(new Event(LIKES_UPDATED_EVENT));
  }, []);

  /**
   * Check if a specific trackId is currently liked.
   */
  const isLiked = useCallback(
    (trackId: string): boolean => {
      if (!trackId) return false;
      return likedTracks.some((t) => t.id === trackId);
    },
    [likedTracks]
  );

  return {
    likedTracks,
    toggleLike,
    isLiked,
  };
}

export default useLikedSongs;
