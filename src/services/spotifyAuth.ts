import type { SpotifyTokenResponse } from '../types/spotify';

// Storage Keys
export const SPOTIFY_CLIENT_ID_KEY = 'spotify_client_id';
export const SPOTIFY_VERIFIER_KEY = 'spotify_code_verifier';
export const SPOTIFY_STATE_KEY = 'spotify_auth_state';
export const SPOTIFY_ACCESS_TOKEN_KEY = 'spotify_access_token';
export const SPOTIFY_REFRESH_TOKEN_KEY = 'spotify_refresh_token';
export const SPOTIFY_EXPIRES_AT_KEY = 'spotify_token_expires_at';
export const SPOTIFY_USER_PROFILE_KEY = 'spotify_user_profile';

export const SPOTIFY_AUTH_UPDATED_EVENT = 'spotify_auth_updated';

// Required Spotify Scopes
export const SPOTIFY_SCOPES = [
  'user-library-read',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-read-private',
].join(' ');

/**
 * Get Spotify Client ID from Vite environment or user-configured localStorage
 */
export function getSpotifyClientId(): string {
  const envId = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
  if (typeof envId === 'string' && envId.trim()) {
    return envId.trim();
  }
  return localStorage.getItem(SPOTIFY_CLIENT_ID_KEY)?.trim() || '';
}

/**
 * Allow user to persist client ID directly from UI if not set in .env
 */
export function setSpotifyClientId(clientId: string): void {
  const trimmed = clientId.trim();
  if (trimmed) {
    localStorage.setItem(SPOTIFY_CLIENT_ID_KEY, trimmed);
  } else {
    localStorage.removeItem(SPOTIFY_CLIENT_ID_KEY);
  }
  window.dispatchEvent(new Event(SPOTIFY_AUTH_UPDATED_EVENT));
}

/**
 * Get the exact OAuth redirect URI
 */
export function getRedirectUri(): string {
  return `${window.location.origin}/callback`;
}

/**
 * Generate a cryptographically random string for PKCE code verifier
 */
export function generateRandomString(length = 64): string {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values).reduce((acc, x) => acc + possible[x % possible.length], '');
}

/**
 * SHA-256 hash using Web Crypto API
 */
async function sha256(plain: string): Promise<ArrayBuffer> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return window.crypto.subtle.digest('SHA-256', data);
}

/**
 * Base64-URL encode an ArrayBuffer
 */
function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

/**
 * Generate PKCE code challenge from code verifier
 */
export async function generateCodeChallenge(codeVerifier: string): Promise<string> {
  const hashed = await sha256(codeVerifier);
  return base64UrlEncode(hashed);
}

/**
 * Initiate Spotify OAuth 2.0 Authorization Code Flow with PKCE
 */
export async function loginWithSpotify(overrideClientId?: string): Promise<void> {
  const clientId = overrideClientId?.trim() || getSpotifyClientId();

  if (!clientId) {
    throw new Error(
      'Spotify Client ID is required. Please set VITE_SPOTIFY_CLIENT_ID in .env or configure it in Settings.'
    );
  }

  // 1. Generate code verifier and code challenge
  const codeVerifier = generateRandomString(64);
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  const state = generateRandomString(16);

  // 2. Persist code verifier and state in localStorage
  localStorage.setItem(SPOTIFY_VERIFIER_KEY, codeVerifier);
  localStorage.setItem(SPOTIFY_STATE_KEY, state);

  // 3. Construct Spotify Authorization URL
  const redirectUri = getRedirectUri();
  const authUrl = new URL('https://accounts.spotify.com/authorize');

  const params: Record<string, string> = {
    response_type: 'code',
    client_id: clientId,
    scope: SPOTIFY_SCOPES,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    redirect_uri: redirectUri,
    state: state,
  };

  authUrl.search = new URLSearchParams(params).toString();

  // 4. Redirect browser to Spotify with full-page redirect
  window.location.assign(authUrl.toString());
}

/**
 * Handle OAuth callback: Exchange authorization code + code verifier for tokens
 */
export async function handleAuthCallback(
  code: string,
  state?: string
): Promise<SpotifyTokenResponse> {
  const codeVerifier = localStorage.getItem(SPOTIFY_VERIFIER_KEY);

  if (!codeVerifier) {
    throw new Error(
      'Authentication failed: PKCE code verifier not found in localStorage. Please try logging in again.'
    );
  }

  const savedState = localStorage.getItem(SPOTIFY_STATE_KEY);
  if (savedState && state && savedState !== state) {
    console.warn('Spotify auth state mismatch: possible CSRF attempt or session restart.');
  }

  const clientId = getSpotifyClientId();
  if (!clientId) {
    throw new Error('Spotify Client ID not found. Please configure your Client ID.');
  }

  const redirectUri = getRedirectUri();

  // Exchange code for access_token and refresh_token
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: codeVerifier,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    const errorMsg =
      data.error_description || data.error || 'Failed to exchange authorization code for token';
    throw new Error(`Spotify Auth Error: ${errorMsg}`);
  }

  const tokenData = data as SpotifyTokenResponse;

  // Persist tokens in localStorage
  localStorage.setItem(SPOTIFY_ACCESS_TOKEN_KEY, tokenData.access_token);
  if (tokenData.refresh_token) {
    localStorage.setItem(SPOTIFY_REFRESH_TOKEN_KEY, tokenData.refresh_token);
  }
  const expiresAt = Date.now() + tokenData.expires_in * 1000;
  localStorage.setItem(SPOTIFY_EXPIRES_AT_KEY, expiresAt.toString());

  // Clean up transient verifier & state
  localStorage.removeItem(SPOTIFY_VERIFIER_KEY);
  localStorage.removeItem(SPOTIFY_STATE_KEY);

  // Notify application
  window.dispatchEvent(new Event(SPOTIFY_AUTH_UPDATED_EVENT));

  return tokenData;
}

/**
 * Alias for unified callback handler
 */
export const handleSpotifyCallback = handleAuthCallback;

/**
 * Refresh access token using stored refresh_token
 */
export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(SPOTIFY_REFRESH_TOKEN_KEY);
  const clientId = getSpotifyClientId();

  if (!refreshToken || !clientId) {
    logoutSpotify();
    return null;
  }

  try {
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
      }),
    });

    if (!response.ok) {
      console.warn('Failed to refresh Spotify access token, logging out.');
      logoutSpotify();
      return null;
    }

    const data: SpotifyTokenResponse = await response.json();
    localStorage.setItem(SPOTIFY_ACCESS_TOKEN_KEY, data.access_token);
    if (data.refresh_token) {
      localStorage.setItem(SPOTIFY_REFRESH_TOKEN_KEY, data.refresh_token);
    }
    const expiresAt = Date.now() + data.expires_in * 1000;
    localStorage.setItem(SPOTIFY_EXPIRES_AT_KEY, expiresAt.toString());

    window.dispatchEvent(new Event(SPOTIFY_AUTH_UPDATED_EVENT));
    return data.access_token;
  } catch (err) {
    console.error('Error refreshing Spotify access token:', err);
    return null;
  }
}

/**
 * Retrieve a valid access token, automatically refreshing if expired or expiring soon
 */
export async function getAccessToken(): Promise<string | null> {
  const token = localStorage.getItem(SPOTIFY_ACCESS_TOKEN_KEY);
  const expiresAtRaw = localStorage.getItem(SPOTIFY_EXPIRES_AT_KEY);

  if (!token) return null;

  const expiresAt = expiresAtRaw ? parseInt(expiresAtRaw, 10) : 0;
  // If token expires in less than 60 seconds, refresh it
  if (Date.now() > expiresAt - 60000) {
    return refreshAccessToken();
  }

  return token;
}

/**
 * Check if the user is currently authenticated with Spotify
 */
export function isSpotifyAuthenticated(): boolean {
  return Boolean(
    localStorage.getItem(SPOTIFY_ACCESS_TOKEN_KEY) ||
      localStorage.getItem(SPOTIFY_REFRESH_TOKEN_KEY)
  );
}

/**
 * Log out of Spotify: clear tokens, verifier, and cached user profile
 */
export function logoutSpotify(): void {
  localStorage.removeItem(SPOTIFY_ACCESS_TOKEN_KEY);
  localStorage.removeItem(SPOTIFY_REFRESH_TOKEN_KEY);
  localStorage.removeItem(SPOTIFY_EXPIRES_AT_KEY);
  localStorage.removeItem(SPOTIFY_VERIFIER_KEY);
  localStorage.removeItem(SPOTIFY_STATE_KEY);
  localStorage.removeItem(SPOTIFY_USER_PROFILE_KEY);

  window.dispatchEvent(new Event(SPOTIFY_AUTH_UPDATED_EVENT));
}

