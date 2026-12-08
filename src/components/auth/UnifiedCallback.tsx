import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { handleAuthCallback, SPOTIFY_VERIFIER_KEY } from '../../services/spotifyAuth';
import { getCurrentUser } from '../../services/spotifyApi';
import { setYouTubeToken, getCurrentYouTubeUser } from '../../services/youtubeApi';

interface UnifiedCallbackProps {
  onComplete: (targetTab?: 'settings' | 'library' | 'home') => void;
}

type ProviderType = 'spotify' | 'youtube' | 'unknown';

export const UnifiedCallback: React.FC<UnifiedCallbackProps> = ({ onComplete }) => {
  const [provider, setProvider] = useState<ProviderType>('unknown');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    let isMounted = true;

    async function processUnifiedAuth() {
      // 1. Extract params from search query and hash fragments
      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

      // Check for errors in either location
      const error = searchParams.get('error') || hashParams.get('error');
      if (error) {
        if (isMounted) {
          setStatus('error');
          setErrorMessage(
            error === 'access_denied'
              ? 'Access was denied by the user. You can try logging in again anytime from Settings.'
              : `Authentication error: ${error}`
          );
        }
        return;
      }

      // Check for Google / YouTube implicit access_token
      const googleAccessToken =
        hashParams.get('access_token') || searchParams.get('access_token');
      const googleExpiresIn = parseInt(
        hashParams.get('expires_in') || searchParams.get('expires_in') || '3600',
        10
      );

      // Check for Spotify authorization code
      const code = searchParams.get('code') || hashParams.get('code');
      const state = searchParams.get('state') || hashParams.get('state') || undefined;

      // 2. Handle YouTube / Google response
      if (googleAccessToken) {
        if (isMounted) setProvider('youtube');
        try {
          setYouTubeToken(googleAccessToken, googleExpiresIn);

          // Fetch channel profile directly
          try {
            const ytUser = await getCurrentYouTubeUser();
            if (isMounted) {
              setDisplayName(ytUser.displayName);
              setAvatarUrl(ytUser.avatarUrl);
            }
          } catch (profileErr) {
            console.warn('Failed to fetch YouTube profile after token exchange:', profileErr);
          }

          if (isMounted) {
            setStatus('success');
            // Clean up the URL query/hash without full reload
            window.history.replaceState(
              {},
              document.title,
              window.location.pathname.replace(/\/callback\/?$/, '') || '/settings'
            );

            setTimeout(() => {
              if (isMounted) onComplete('settings');
            }, 1200);
          }
          return;
        } catch (err: unknown) {
          if (isMounted) {
            setStatus('error');
            const msg = err instanceof Error ? err.message : 'Failed to complete YouTube authorization';
            setErrorMessage(msg);
          }
          return;
        }
      }

      // 3. Handle Spotify PKCE response
      const hasSpotifyVerifier = Boolean(localStorage.getItem(SPOTIFY_VERIFIER_KEY));
      const isGoogleScope = (searchParams.get('scope') || '').includes('googleapis.com');

      if (code && (hasSpotifyVerifier || !isGoogleScope)) {
        if (isMounted) setProvider('spotify');
        try {
          // Exchange PKCE authorization code for access & refresh tokens
          await handleAuthCallback(code, state);

          // Fetch user profile from /v1/me
          try {
            const user = await getCurrentUser();
            if (isMounted && user.displayName) {
              setDisplayName(user.displayName);
              setAvatarUrl(user.avatarUrl);
            }
          } catch (profileErr) {
            console.warn('Failed to load Spotify profile after token exchange:', profileErr);
          }

          if (isMounted) {
            setStatus('success');
            // Clean up the URL query without reloading
            window.history.replaceState(
              {},
              document.title,
              window.location.pathname.replace(/\/callback\/?$/, '') || '/settings'
            );

            setTimeout(() => {
              if (isMounted) onComplete('settings');
            }, 1200);
          }
          return;
        } catch (err: unknown) {
          if (isMounted) {
            setStatus('error');
            const msg = err instanceof Error ? err.message : 'Failed to complete Spotify authorization';
            setErrorMessage(msg);
          }
          return;
        }
      }

      // 4. Handle Google auth-code flow response
      if (code && isGoogleScope) {
        if (isMounted) setProvider('youtube');
        try {
          // Save Google authorization code / token in localStorage
          localStorage.setItem('google_auth_code', code);
          setYouTubeToken(code, 3600);

          try {
            const ytUser = await getCurrentYouTubeUser();
            if (isMounted) {
              setDisplayName(ytUser.displayName);
              setAvatarUrl(ytUser.avatarUrl);
            }
          } catch {
            if (isMounted) {
              setDisplayName('Connected YouTube Account');
            }
          }

          if (isMounted) {
            setStatus('success');
            window.history.replaceState(
              {},
              document.title,
              window.location.pathname.replace(/\/callback\/?$/, '') || '/settings'
            );

            setTimeout(() => {
              if (isMounted) onComplete('settings');
            }, 1200);
          }
          return;
        } catch (err: unknown) {
          if (isMounted) {
            setStatus('error');
            const msg = err instanceof Error ? err.message : 'Failed to complete YouTube authorization';
            setErrorMessage(msg);
          }
          return;
        }
      }

      // 5. No valid OAuth payload found
      if (isMounted) {
        setStatus('error');
        setErrorMessage('No valid OAuth authorization code or access token found in URL.');
      }
    }

    processUnifiedAuth();

    return () => {
      isMounted = false;
    };
  }, [onComplete]);

  const handleDismiss = () => {
    window.history.replaceState(
      {},
      document.title,
      window.location.pathname.replace(/\/callback\/?$/, '') || '/settings'
    );
    onComplete('settings');
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 text-white p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#181818] border border-white/10 p-8 shadow-2xl flex flex-col items-center text-center">
        {/* Provider Icon / Header */}
        <div className="mb-6 flex items-center justify-center">
          {provider === 'spotify' ? (
            <div className="grid size-16 place-items-center rounded-2xl bg-[#1ed760]/15 text-spotify-green">
              <svg className="size-10" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.627.627 0 0 1-.86.208c-2.355-1.439-5.32-1.764-8.812-.966a.627.627 0 1 1-.28-1.223c3.823-.873 7.098-.506 9.744 1.121.314.192.411.606.208.86zm1.226-2.723a.784.784 0 0 1-1.077.26c-2.695-1.657-6.804-2.137-9.99-1.169a.784.784 0 1 1-.462-1.498c3.636-1.103 8.163-.574 11.27 1.33.364.223.48.7.259 1.077zm.106-2.836C14.693 8.94 8.358 8.73 4.673 9.848a.942.942 0 1 1-.55-1.802c4.225-1.282 11.233-1.037 15.656 1.588a.942.942 0 1 1-.986 1.607z" />
              </svg>
            </div>
          ) : provider === 'youtube' ? (
            <div className="grid size-16 place-items-center rounded-2xl bg-red-500/15 text-red-500">
              <svg className="size-10" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </div>
          ) : (
            <div className="grid size-16 place-items-center rounded-2xl bg-white/10 text-white">
              <Loader2 className="size-8 animate-spin text-white" />
            </div>
          )}
        </div>

        {status === 'loading' && (
          <>
            <h2 className="text-xl font-black text-white">
              {provider === 'spotify'
                ? 'Connecting to Spotify'
                : provider === 'youtube'
                ? 'Connecting to YouTube'
                : 'Processing OAuth Redirect'}
            </h2>
            <p className="text-xs sm:text-sm text-spotify-subdued mt-2 leading-relaxed">
              {provider === 'spotify'
                ? 'Exchanging PKCE authorization tokens and setting up your Liked Songs...'
                : provider === 'youtube'
                ? 'Validating Google credentials and loading channel details...'
                : 'Extracting authentication parameters...'}
            </p>
            <div className="mt-8 flex items-center justify-center">
              <Loader2
                className={`size-8 animate-spin ${
                  provider === 'spotify'
                    ? 'text-spotify-green'
                    : provider === 'youtube'
                    ? 'text-red-500'
                    : 'text-white'
                }`}
              />
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className={`mb-2 ${provider === 'spotify' ? 'text-spotify-green' : 'text-red-500'}`}>
              <CheckCircle2 className="size-12 animate-bounce" />
            </div>
            {avatarUrl && (
              <img
                src={avatarUrl}
                alt={displayName}
                className="size-14 rounded-full object-cover ring-2 ring-white/20 mb-3 shadow-md"
              />
            )}
            <h2 className="text-xl font-black text-white">
              {displayName ? `Welcome, ${displayName}!` : 'Connected Successfully!'}
            </h2>
            <p className="text-xs sm:text-sm text-spotify-subdued mt-2">
              Your {provider === 'spotify' ? 'Spotify' : 'YouTube'} account is connected. Redirecting you to Settings...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mb-2 text-red-500">
              <AlertCircle className="size-12" />
            </div>
            <h2 className="text-xl font-black text-white">Connection Failed</h2>
            <p className="text-xs sm:text-sm text-red-400 mt-2 bg-red-500/10 p-3 rounded-lg border border-red-500/20 text-left break-words w-full">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 text-xs font-bold transition-all active:scale-95"
            >
              <ArrowLeft className="size-4" />
              <span>Return to Settings</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default UnifiedCallback;
