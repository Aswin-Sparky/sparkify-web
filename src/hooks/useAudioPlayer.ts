import { useState, useEffect, useRef, useCallback } from 'react';
import type { Track, PlaybackStatus, RepeatMode } from '../types/music';
import { getFallbackStream, getSimilarTracks, getStreamUrl } from '../services/musicService';
import {
  addRecentTrack,
  getPlaybackSettings,
  savePlaybackSettings,
  PLAYBACK_SETTINGS_UPDATED_EVENT,
  type PlaybackSettings,
} from '../services/storageService';

export const PLAYER_STATE_KEY = 'spotify_clone_player_state';

export interface SavedPlayerState {
  currentTrack: Track | null;
  currentTime: number;
  queue: Track[];
  volume: number;
}

function isValidPlayableTrack(track: Track | null | undefined): track is Track {
  return Boolean(
    track &&
      track.id &&
      track.title &&
      track.title !== 'Unknown Title' &&
      track.title !== 'Unknown Track'
  );
}

export function getSavedPlayerState(): SavedPlayerState | null {
  try {
    const raw = localStorage.getItem(PLAYER_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const validQueue = Array.isArray(parsed.queue)
        ? parsed.queue.filter(isValidPlayableTrack)
        : [];
      const validCurrent = isValidPlayableTrack(parsed.currentTrack)
        ? parsed.currentTrack
        : validQueue[0] ?? null;
      return {
        currentTrack: validCurrent,
        currentTime: validCurrent && typeof parsed.currentTime === 'number' ? parsed.currentTime : 0,
        queue: validQueue,
        volume: typeof parsed.volume === 'number' ? parsed.volume : 1,
      };
    }
  } catch (err) {
    console.warn('Failed to parse saved player state:', err);
  }
  return null;
}

export function savePlayerState(state: SavedPlayerState): void {
  if (!state.currentTrack) return;
  try {
    localStorage.setItem(PLAYER_STATE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to save player state to localStorage:', err);
  }
}

export interface AudioPlayerState {
  currentTrack: Track | null;
  status: PlaybackStatus;
  currentTime: number;
  duration: number;
  buffered: number;
  queue: Track[];
  queueIndex: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  autoplay: boolean;
  isFetchingRecommendations: boolean;
}

export interface AudioPlayerActions {
  play: (track?: Track) => Promise<void>;
  playList: (tracks: Track[], startIndex?: number) => void;
  pause: () => void;
  togglePlay: () => Promise<void>;
  seek: (seconds: number) => void;
  next: () => void;
  previous: () => void;
  playNext: () => void;
  playPrevious: () => void;
  setQueue: (tracks: Track[], startIndex?: number) => void;
  addToQueue: (track: Track | Track[]) => void;
  removeFromQueue: (index: number) => void;
  playQueueIndex: (index: number) => void;
  clearUpcomingQueue: () => void;
  toggleShuffle: () => void;
  toggleAutoplay: () => void;
  cycleRepeat: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
}

export function useAudioPlayer(initialQueue: Track[] = []): AudioPlayerState & AudioPlayerActions {
  // Restore persisted state from localStorage if available
  const savedStateRef = useRef<SavedPlayerState | null>(getSavedPlayerState());
  const initialSaved = savedStateRef.current;

  const [queue, setQueueState] = useState<Track[]>(() => {
    if (initialSaved?.queue && initialSaved.queue.length > 0) {
      return initialSaved.queue;
    }
    if (initialSaved?.currentTrack) {
      return [initialSaved.currentTrack];
    }
    return initialQueue;
  });

  const [queueIndex, setQueueIndex] = useState<number>(() => {
    if (initialSaved?.currentTrack && initialSaved.queue && initialSaved.queue.length > 0) {
      const idx = initialSaved.queue.findIndex((t) => t.id === initialSaved.currentTrack?.id);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });

  const [status, setStatus] = useState<PlaybackStatus>('idle');

  const [currentTime, setCurrentTime] = useState<number>(() => {
    return initialSaved?.currentTime ?? 0;
  });

  const [duration, setDuration] = useState<number>(() => {
    return initialSaved?.currentTrack?.durationSec ?? 0;
  });

  const [buffered, setBuffered] = useState<number>(0);

  const [volume, setVolumeState] = useState<number>(() => {
    return initialSaved?.volume ?? 1;
  });

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [autoplay, setAutoplay] = useState<boolean>(true);
  const [isFetchingRecommendations, setIsFetchingRecommendations] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackAttemptedRef = useRef<Record<string, boolean>>({});
  const isRestoredStartupRef = useRef<boolean>(!!initialSaved?.currentTrack);
  const lastSavedTimeRef = useRef<number>(initialSaved?.currentTime ?? 0);
  const [playbackSettings, setPlaybackSettings] = useState<PlaybackSettings>(() =>
    getPlaybackSettings()
  );
  const playbackSettingsRef = useRef<PlaybackSettings>(playbackSettings);
  playbackSettingsRef.current = playbackSettings;
  const volumeRef = useRef<number>(volume);
  volumeRef.current = volume;

  const outgoingAudioRef = useRef<HTMLAudioElement | null>(null);
  const crossfadeTimerRef = useRef<number | null>(null);
  const crossfadeTriggeredKeyRef = useRef<string | null>(null);
  const isFadingInRef = useRef<boolean>(false);
  const [deckVersion, setDeckVersion] = useState<number>(0);

  useEffect(() => {
    const syncSettings = () => setPlaybackSettings(getPlaybackSettings());
    window.addEventListener(PLAYBACK_SETTINGS_UPDATED_EVENT, syncSettings);
    return () => window.removeEventListener(PLAYBACK_SETTINGS_UPDATED_EVENT, syncSettings);
  }, []);

  const currentTrack = queue[queueIndex] ?? null;
  const currentTrackIdRef = useRef<string | null>(currentTrack?.id ?? null);
  currentTrackIdRef.current = currentTrack?.id ?? null;
  const queueIndexRef = useRef<number>(queueIndex);
  queueIndexRef.current = queueIndex;
  const triggerCrossfadeRef = useRef<(cfSec: number) => void>(() => {});

  triggerCrossfadeRef.current = (cfSec: number) => {
    if (playbackSettingsRef.current.sleepTimerMode === 'end_of_track') return;
    if (repeat === 'one') return;

    const hasNext = queueIndex + 1 < queue.length || (repeat === 'all' && queue.length > 0);
    if (!hasNext) return;

    const nextIdx = queueIndex + 1 < queue.length ? queueIndex + 1 : 0;
    const outgoing = audioRef.current;

    if (crossfadeTimerRef.current) {
      window.clearInterval(crossfadeTimerRef.current);
      crossfadeTimerRef.current = null;
    }
    if (outgoingAudioRef.current && outgoingAudioRef.current !== outgoing) {
      outgoingAudioRef.current.pause();
      outgoingAudioRef.current.src = '';
    }

    outgoingAudioRef.current = outgoing;

    if (outgoing) {
      const startVol = outgoing.volume;
      const startTime = Date.now();
      const durationMs = Math.max(500, cfSec * 1000);
      crossfadeTimerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        try {
          outgoing.volume = Math.max(0, startVol * (1 - progress));
        } catch {}
        if (progress >= 1) {
          if (crossfadeTimerRef.current) {
            window.clearInterval(crossfadeTimerRef.current);
            crossfadeTimerRef.current = null;
          }
          outgoing.pause();
          outgoing.src = '';
          if (outgoingAudioRef.current === outgoing) {
            outgoingAudioRef.current = null;
          }
        }
      }, 50);
    }

    isFadingInRef.current = true;
    setDeckVersion((v) => v + 1);
    setQueueIndex(nextIdx);
  };

  // Persist player state helper
  const persist = useCallback(
    (customTime?: number) => {
      if (!currentTrack) return;
      const timeToSave =
        typeof customTime === 'number'
          ? customTime
          : audioRef.current
          ? audioRef.current.currentTime
          : currentTime;

      savePlayerState({
        currentTrack,
        currentTime: timeToSave,
        queue,
        volume,
      });
      lastSavedTimeRef.current = timeToSave;
    },
    [currentTrack, currentTime, queue, volume]
  );

  // Initialize HTML5 Audio deck (re-initializes cleanly on crossfade handoff)
  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    const settings = playbackSettingsRef.current;
    const baseVol = settings.normalizeLoudness
      ? Math.min(1, volumeRef.current * 0.88)
      : volumeRef.current;
    audio.volume = isFadingInRef.current ? 0.05 * baseVol : baseVol;
    audioRef.current = audio;

    const onPlay = () => {
      if (audioRef.current !== audio) return;
      setStatus('playing');
    };
    const onPause = () => {
      if (audioRef.current !== audio) return;
      setStatus('paused');
      persist(audio.currentTime);
    };
    const onWaiting = () => {
      if (audioRef.current !== audio) return;
      setStatus('buffering');
    };
    const onPlaying = () => {
      if (audioRef.current !== audio) return;
      setStatus('playing');
    };

    const onTimeUpdate = () => {
      if (audioRef.current !== audio) return;
      const cur = audio.currentTime;
      setCurrentTime(cur);
      if (audio.buffered.length > 0) {
        const bufferedEnd = audio.buffered.end(audio.buffered.length - 1);
        setBuffered(bufferedEnd);
      }

      // Sync OS media session position state
      if (
        'mediaSession' in navigator &&
        navigator.mediaSession.setPositionState &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: Math.max(0, audio.duration),
            playbackRate: audio.playbackRate || 1,
            position: Math.max(0, Math.min(cur, audio.duration)),
          });
        } catch {}
      }

      // True overlapping Crossfade & Level Loudness volume curve
      const curSettings = playbackSettingsRef.current;
      const curBaseVol = curSettings.normalizeLoudness
        ? Math.min(1, volumeRef.current * 0.88)
        : volumeRef.current;
      const cf = curSettings.crossfadeSec;
      if (cf > 0 && Number.isFinite(audio.duration) && audio.duration > cf + 2) {
        const remaining = audio.duration - cur;
        const trackKey = `${currentTrackIdRef.current}_${queueIndexRef.current}`;

        if (
          remaining <= cf &&
          remaining > 0.35 &&
          crossfadeTriggeredKeyRef.current !== trackKey
        ) {
          crossfadeTriggeredKeyRef.current = trackKey;
          triggerCrossfadeRef.current(cf);
          return;
        }

        const fadeInSec = Math.min(cf, 3);
        if (isFadingInRef.current && cur < fadeInSec) {
          const ratio = Math.max(0.05, Math.min(1, cur / fadeInSec));
          audio.volume = Math.max(0, Math.min(1, curBaseVol * ratio));
        } else {
          if (cur >= fadeInSec) isFadingInRef.current = false;
          audio.volume = curBaseVol;
        }
      } else {
        isFadingInRef.current = false;
        audio.volume = curBaseVol;
      }

      // Throttled persistence: save every 1.5 seconds during playback
      if (Math.abs(cur - lastSavedTimeRef.current) >= 1.5) {
        persist(cur);
      }
    };

    const onLoadedMetadata = () => {
      if (audioRef.current !== audio) return;
      const audioDuration = audio.duration || currentTrack?.durationSec || 0;
      setDuration(audioDuration);

      // Sync OS media session position state
      if (
        'mediaSession' in navigator &&
        navigator.mediaSession.setPositionState &&
        Number.isFinite(audioDuration) &&
        audioDuration > 0
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: Math.max(0, audioDuration),
            playbackRate: audio.playbackRate || 1,
            position: Math.max(0, Math.min(audio.currentTime, audioDuration)),
          });
        } catch {}
      }

      // If initial restore, seek to the saved timestamp
      if (isRestoredStartupRef.current && initialSaved?.currentTime) {
        audio.currentTime = initialSaved.currentTime;
        setCurrentTime(initialSaved.currentTime);
        setStatus('paused');
      }
    };

    const onError = async () => {
      if (audioRef.current !== audio) return;
      if (currentTrack && !fallbackAttemptedRef.current[currentTrack.id]) {
        fallbackAttemptedRef.current[currentTrack.id] = true;
        setStatus('buffering');
        const fallbackUrl = await getFallbackStream(currentTrack);
        if (fallbackUrl && audioRef.current === audio) {
          audio.src = fallbackUrl;
          audio.load();
          audio.play().catch(() => setStatus('error'));
          return;
        }
      }
      setStatus('error');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('error', onError);
      // Only stop & clear if this deck was NOT handed off as outgoing crossfade deck
      if (outgoingAudioRef.current !== audio) {
        audio.pause();
        audio.src = '';
      }
    };
  }, [deckVersion]);

  // Update track source and immediately sync OS MediaSession metadata when currentTrack changes
  useEffect(() => {
    // Immediately synchronize OS-level Media Session metadata with React currentTrack state
    if ('mediaSession' in navigator) {
      if (currentTrack) {
        const artistName =
          typeof (currentTrack as any).artist === 'string' && (currentTrack as any).artist
            ? (currentTrack as any).artist
            : Array.isArray(currentTrack.artists) && currentTrack.artists.length > 0
            ? currentTrack.artists.map((a) => a?.name || '').filter(Boolean).join(', ')
            : 'Unknown Artist';

        const albumName =
          typeof (currentTrack as any).album === 'string'
            ? (currentTrack as any).album
            : currentTrack.album?.name || '';

        const artworkSrc =
          currentTrack.imageUrl || currentTrack.artworkUrl || '/default-cover.png';

        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: currentTrack.title || 'Unknown Track',
            artist: artistName,
            album: albumName,
            artwork: [
              { src: artworkSrc, sizes: '512x512', type: 'image/png' },
              { src: artworkSrc, sizes: '256x256', type: 'image/png' },
              { src: artworkSrc, sizes: '128x128', type: 'image/png' },
              { src: artworkSrc, sizes: '96x96', type: 'image/png' },
            ],
          });
        } catch (err) {
          console.warn('Failed to update MediaSession metadata:', err);
        }
      } else {
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      }
    }

    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack) {
      audio.src = '';
      setStatus('idle');
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    let isCancelled = false;
    setStatus('buffering');

    // Smart dual-source audio stream resolver (JioSaavn primary, YouTube fallback)
    getStreamUrl(currentTrack)
      .then((resolvedStream) => {
        if (isCancelled || !audioRef.current) return;

        if (resolvedStream) {
          currentTrack.streamUrl = resolvedStream;
          audio.src = resolvedStream;
          audio.load();

          // On startup with restored track, prepare without auto-playing unprovoked
          if (isRestoredStartupRef.current) {
            isRestoredStartupRef.current = false;
            const targetTime = initialSaved?.currentTime ?? 0;
            if (targetTime > 0) {
              try {
                audio.currentTime = targetTime;
              } catch {
                // will seek on loadedmetadata
              }
              setCurrentTime(targetTime);
            }
            setDuration(currentTrack.durationSec || 0);
            setStatus('paused');
            return;
          }

          // User-initiated playback
          setStatus('loading');
          audio
            .play()
            .then(() => {
              setStatus('playing');
            })
            .catch(() => {
              setStatus('paused');
            });

          addRecentTrack(currentTrack);
          persist(0);
        } else {
          // Attempt fallback stream if primary resolver yielded no URL
          getFallbackStream(currentTrack).then((fallbackUrl) => {
            if (isCancelled || !audioRef.current) return;
            if (fallbackUrl) {
              currentTrack.streamUrl = fallbackUrl;
              audio.src = fallbackUrl;
              audio.load();
              if (isRestoredStartupRef.current) {
                isRestoredStartupRef.current = false;
                setStatus('paused');
              } else {
                setStatus('loading');
                audio.play().catch(() => setStatus('paused'));
                addRecentTrack(currentTrack);
                persist(0);
              }
            } else {
              console.warn('[AudioPlayer] Both primary and fallback streams unavailable for:', currentTrack.title);
              setStatus('error');
            }
          });
        }
      })
      .catch((err) => {
        console.error('[AudioPlayer] Error resolving audio stream:', err);
        if (!isCancelled) {
          setStatus('error');
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [currentTrack]);

  // Handle track ended
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = async () => {
      // Sleep Timer: stop at end of current song
      if (playbackSettingsRef.current.sleepTimerMode === 'end_of_track') {
        savePlaybackSettings({ sleepTimerMode: 'off', sleepTimerEndsAt: null });
        setStatus('paused');
        setCurrentTime(0);
        persist(0);
        return;
      }

      if (repeat === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }

      if (queueIndex + 1 < queue.length) {
        setQueueIndex((prev) => prev + 1);
      } else if (repeat === 'all' && queue.length > 0) {
        setQueueIndex(0);
      } else if (autoplay && currentTrack && !isFetchingRecommendations) {
        setIsFetchingRecommendations(true);
        try {
          const similar = await getSimilarTracks(currentTrack);
          if (similar && similar.length > 0) {
            // Filter out tracks already in queue
            const newTracks = similar.filter(
              (t) => !queue.some((q) => q.id === t.id)
            );
            if (newTracks.length > 0) {
              setQueueState((prev) => [...prev, ...newTracks]);
              setQueueIndex((prev) => prev + 1);
              setIsFetchingRecommendations(false);
              return;
            }
          }
        } catch (err) {
          console.error('Failed to autoplay similar tracks:', err);
        }
        setIsFetchingRecommendations(false);
        setStatus('idle');
        setCurrentTime(0);
        persist(0);
      } else {
        setStatus('idle');
        setCurrentTime(0);
        persist(0);
      }
    };

    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [repeat, queueIndex, queue, autoplay, currentTrack, isFetchingRecommendations, persist, deckVersion]);

  // Proactive Autoplay Prefetch: Prefetch similar tracks whenever upcoming queue is low
  const prefetchedSeedIdRef = useRef<string | null>(null);
  const isFetchingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!autoplay || !currentTrack) return;

    const targetTrackId = currentTrack.id;
    const upcomingCount = queue.length - 1 - queueIndex;
    if (upcomingCount >= 3) return;

    // Avoid duplicate fetching for the same track
    if (prefetchedSeedIdRef.current === targetTrackId || isFetchingRef.current) return;

    isFetchingRef.current = true;
    setIsFetchingRecommendations(true);

    getSimilarTracks(currentTrack)
      .then((similar) => {
        if (similar && similar.length > 0) {
          prefetchedSeedIdRef.current = targetTrackId;
          setQueueState((prev) => {
            const existingIds = new Set(prev.map((t) => t.id));
            const newTracks = similar.filter((t) => !existingIds.has(t.id));
            if (newTracks.length > 0) {
              const updated = [...prev, ...newTracks];
              try {
                savePlayerState({
                  currentTrack,
                  currentTime: audioRef.current ? audioRef.current.currentTime : 0,
                  queue: updated,
                  volume,
                });
              } catch {}
              return updated;
            }
            return prev;
          });
        }
      })
      .catch((err) => {
        console.warn('Autoplay prefetch error:', err);
      })
      .finally(() => {
        isFetchingRef.current = false;
        setIsFetchingRecommendations(false);
      });
  }, [autoplay, currentTrack?.id, queue.length, queueIndex, volume]);

  // Save exact timestamp on page refresh / tab close
  useEffect(() => {
    const onBeforeUnload = () => {
      if (!currentTrack) return;
      const audio = audioRef.current;
      const finalTime = audio ? audio.currentTime : currentTime;
      savePlayerState({
        currentTrack,
        currentTime: finalTime,
        queue,
        volume,
      });
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onBeforeUnload);
    };
  }, [currentTrack, currentTime, queue, volume]);

  const play = useCallback(
    async (track?: Track) => {
      const audio = audioRef.current;
      isRestoredStartupRef.current = false;

      if (track) {
        if (currentTrack && track.id === currentTrack.id && audio && audio.src && audio.paused) {
          try {
            await audio.play();
            setStatus('playing');
            return;
          } catch {
            // fall through to normal queue update
          }
        }
        // Replace old queue so autoplay immediately fetches recommendations matching this track
        prefetchedSeedIdRef.current = null;
        setQueueState([track]);
        setQueueIndex(0);
        return;
      }

      if (audio && audio.src) {
        try {
          await audio.play();
          setStatus('playing');
        } catch {
          setStatus('paused');
        }
      } else if (currentTrack) {
        setStatus('buffering');
        const stream = await getStreamUrl(currentTrack);
        if (stream && audioRef.current) {
          audioRef.current.src = stream;
          audioRef.current.load();
          audioRef.current
            .play()
            .then(() => setStatus('playing'))
            .catch(() => setStatus('paused'));
        }
      } else {
        setStatus('playing');
      }
    },
    [queue, currentTrack]
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    if (outgoingAudioRef.current) {
      outgoingAudioRef.current.pause();
    }
    setStatus('paused');
    persist();
  }, [persist]);

  const togglePlay = useCallback(async () => {
    if (status === 'playing') {
      pause();
    } else {
      await play();
    }
  }, [status, play, pause]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (audio && Number.isFinite(seconds)) {
        try {
          audio.currentTime = seconds;
          if (
            Number.isFinite(audio.duration) &&
            audio.duration - seconds > playbackSettingsRef.current.crossfadeSec + 1
          ) {
            crossfadeTriggeredKeyRef.current = null;
          }
        } catch {}
      }
      setCurrentTime(seconds);
      persist(seconds);
    },
    [persist]
  );

  const next = useCallback(() => {
    if (queue.length === 0) return;
    isRestoredStartupRef.current = false;

    if (shuffle) {
      const nextIdx = Math.floor(Math.random() * queue.length);
      setQueueIndex(nextIdx);
      return;
    }

    if (queueIndex + 1 < queue.length) {
      setQueueIndex((prev) => prev + 1);
    } else if (repeat === 'all') {
      setQueueIndex(0);
    }
  }, [queue.length, queueIndex, shuffle, repeat]);

  const previous = useCallback(() => {
    const audio = audioRef.current;
    isRestoredStartupRef.current = false;

    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      persist(0);
      return;
    }

    if (queueIndex > 0) {
      setQueueIndex((prev) => prev - 1);
    } else if (repeat === 'all') {
      setQueueIndex(queue.length - 1);
    } else if (audio) {
      audio.currentTime = 0;
      setCurrentTime(0);
      persist(0);
    }
  }, [queueIndex, repeat, queue.length, persist]);

  const setQueue = useCallback((tracks: Track[], startIndex = 0) => {
    if (!tracks || tracks.length === 0) return;
    isRestoredStartupRef.current = false;
    prefetchedSeedIdRef.current = null;
    const targetIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
    const targetTrack = tracks[targetIndex];

    setQueueState(tracks);
    setQueueIndex(targetIndex);

    // Save immediate player state
    savePlayerState({
      currentTrack: targetTrack,
      currentTime: 0,
      queue: tracks,
      volume,
    });

    // If targetTrack is identical to previous currentTrack, trigger immediate playback
    if (audioRef.current && currentTrack?.id === targetTrack.id) {
      if (audioRef.current.src) {
        audioRef.current.currentTime = 0;
        audioRef.current
          .play()
          .then(() => setStatus('playing'))
          .catch(() => setStatus('paused'));
      } else {
        setStatus('buffering');
        getStreamUrl(targetTrack).then((url) => {
          if (url && audioRef.current) {
            audioRef.current.src = url;
            audioRef.current.load();
            audioRef.current
              .play()
              .then(() => setStatus('playing'))
              .catch(() => setStatus('paused'));
          }
        });
      }
    }
  }, [currentTrack, volume]);

  const addToQueue = useCallback((tracks: Track | Track[]) => {
    const newItems = Array.isArray(tracks) ? tracks : [tracks];
    setQueueState((prev) => [...prev, ...newItems]);
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueueState((prev) => prev.filter((_, i) => i !== index));
    setQueueIndex((prev) => (prev > index ? prev - 1 : prev));
  }, []);

  const playQueueIndex = useCallback((index: number) => {
    if (index >= 0 && index < queue.length) {
      isRestoredStartupRef.current = false;
      setQueueIndex(index);
    }
  }, [queue.length]);

  const clearUpcomingQueue = useCallback(() => {
    setQueueState((prev) => prev.slice(0, queueIndex + 1));
  }, [queueIndex]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const toggleAutoplay = useCallback(() => {
    setAutoplay((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      setVolumeState(clamped);
      if (audioRef.current) {
        audioRef.current.volume = clamped;
      }
      if (clamped > 0) setIsMuted(false);
      persist();
    },
    [persist]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (audioRef.current) {
        audioRef.current.muted = nextMuted;
      }
      return nextMuted;
    });
  }, []);

  // Refs for MediaSession handlers to prevent stale closures
  const playRef = useRef(play);
  const pauseRef = useRef(pause);
  const nextRef = useRef(next);
  const previousRef = useRef(previous);
  const seekRef = useRef(seek);

  playRef.current = play;
  pauseRef.current = pause;
  nextRef.current = next;
  previousRef.current = previous;
  seekRef.current = seek;

  // OS Notification & Lock Screen Media Controls (Media Session API)
  // For mobile devices (iOS / Android), omitting 'seekbackward' and 'seekforward' ensures
  // the OS lock screen displays Previous Track and Next Track navigation instead of 10s skip buttons.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    // Explicitly unregister seek backward/forward to ensure mobile OS notification drawer shows Next/Previous track navigation
    try {
      navigator.mediaSession.setActionHandler('seekbackward', null);
    } catch {}
    try {
      navigator.mediaSession.setActionHandler('seekforward', null);
    } catch {}

    const actionHandlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => { playRef.current(); }],
      ['pause', () => { pauseRef.current(); }],
      ['previoustrack', () => { previousRef.current(); }],
      ['nexttrack', () => { nextRef.current(); }],
      ['seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          seekRef.current(details.seekTime);
        }
      }],
      ['stop', () => {
        pauseRef.current();
        if (audioRef.current) audioRef.current.currentTime = 0;
      }],
    ];

    actionHandlers.forEach(([action, handler]) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (err) {
        console.warn(`MediaSession action "${action}" not supported:`, err);
      }
    });

    return () => {
      actionHandlers.forEach(([action]) => {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {}
      });
      try {
        navigator.mediaSession.setActionHandler('seekbackward', null);
      } catch {}
      try {
        navigator.mediaSession.setActionHandler('seekforward', null);
      } catch {}
    };
  }, []);

  // Sync MediaSession playbackState with player status ('playing' vs 'paused')
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      if (status === 'playing') {
        navigator.mediaSession.playbackState = 'playing';
      } else if (status === 'paused' || status === 'buffering' || status === 'loading') {
        navigator.mediaSession.playbackState = 'paused';
      } else {
        navigator.mediaSession.playbackState = 'none';
      }
    } catch (err) {
      console.warn('Failed to update MediaSession playbackState:', err);
    }
  }, [status]);

  // Sleep Timer minute countdown
  useEffect(() => {
    const endsAt = playbackSettings.sleepTimerEndsAt;
    if (!endsAt) return;

    const timer = setInterval(() => {
      if (Date.now() >= endsAt) {
        pauseRef.current();
        savePlaybackSettings({ sleepTimerMode: 'off', sleepTimerEndsAt: null });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [playbackSettings.sleepTimerEndsAt]);

  // Background-friendly audio keep-alive & visibility sync
  useEffect(() => {
    const onVisibilityChange = () => {
      if (!playbackSettingsRef.current.backgroundAudio) return;
      if (document.hidden && status === 'playing' && audioRef.current?.paused) {
        audioRef.current.play().catch(() => {});
      }
      if ('mediaSession' in navigator && status === 'playing') {
        try {
          navigator.mediaSession.playbackState = 'playing';
        } catch {}
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [status]);

  // Optional background Now Playing browser notification on track change
  useEffect(() => {
    if (
      !playbackSettings.osNotifications ||
      !currentTrack ||
      !document.hidden ||
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      return;
    }
    try {
      const artistName = currentTrack.artists.map((a) => a.name).join(', ');
      new Notification(currentTrack.title, {
        body: artistName || 'Now Playing on Sparkify',
        icon: currentTrack.artworkUrl || '/default-cover.png',
        tag: 'sparkify-now-playing',
        silent: true,
      });
    } catch {}
  }, [currentTrack?.id, playbackSettings.osNotifications]);

  return {
    currentTrack,
    status,
    currentTime,
    duration,
    buffered,
    queue,
    queueIndex,
    volume,
    isMuted,
    shuffle,
    repeat,
    autoplay,
    isFetchingRecommendations,
    play,
    playList: setQueue,
    pause,
    togglePlay,
    seek,
    next,
    previous,
    playNext: next,
    playPrevious: previous,
    setQueue,
    addToQueue,
    removeFromQueue,
    playQueueIndex,
    clearUpcomingQueue,
    toggleShuffle,
    toggleAutoplay,
    cycleRepeat,
    setVolume,
    toggleMute,
  };
}
