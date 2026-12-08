import React, { useState } from 'react';
import {
  X,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  DownloadCloud,
} from 'lucide-react';
import { parsePlaylistUrl, fetchPlaylistMetadataAndTracks } from '../../services/musicService';
import { saveImportedPlaylist, type ImportedPlaylist } from '../../services/storageService';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess?: (playlist: ImportedPlaylist) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [url, setUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successPlaylist, setSuccessPlaylist] = useState<ImportedPlaylist | null>(null);

  if (!isOpen) return null;

  // Real-time provider detection for UI indicator
  const parsedPreview = parsePlaylistUrl(url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessPlaylist(null);

    const trimmed = url.trim();
    if (!trimmed) {
      setErrorMessage('Please enter a Spotify or YouTube playlist URL.');
      return;
    }

    const parsed = parsePlaylistUrl(trimmed);
    if (!parsed) {
      setErrorMessage(
        'Invalid playlist URL. Please provide a Spotify link (/playlist/...) or YouTube link (?list=...).'
      );
      return;
    }

    setIsImporting(true);
    try {
      const playlist = await fetchPlaylistMetadataAndTracks(parsed.provider, parsed.id);
      saveImportedPlaylist(playlist);
      setSuccessPlaylist(playlist);
      onImportSuccess?.(playlist);

      // Auto-close after brief success visual
      setTimeout(() => {
        setIsImporting(false);
        setUrl('');
        setSuccessPlaylist(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      console.error('Import failed:', err);
      setErrorMessage(
        err?.message || 'Failed to import playlist. Please check the URL and try again.'
      );
      setIsImporting(false);
    }
  };

  const handleClose = () => {
    if (isImporting) return;
    setUrl('');
    setErrorMessage(null);
    setSuccessPlaylist(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-[#181818]/95 p-6 sm:p-7 text-white shadow-2xl border border-white/10 backdrop-blur-2xl flex flex-col gap-5 overflow-hidden">
        {/* Subtle Ambient Backlight */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 size-48 rounded-full bg-spotify-green/20 blur-3xl"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-spotify-green/15 text-spotify-green border border-spotify-green/20">
              <DownloadCloud className="size-6" />
            </div>
            <div>
              <h2 id="import-modal-title" className="text-xl font-black tracking-tight text-white">
                Import Playlist
              </h2>
              <p className="text-xs text-spotify-subdued mt-0.5">
                Paste any public Spotify or YouTube link to add it to your library
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isImporting}
            className="grid size-8 place-items-center rounded-full text-spotify-subdued hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close import dialog"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Success Alert */}
        {successPlaylist && (
          <div className="flex items-center gap-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3.5 text-xs text-emerald-300 animate-fade-in">
            <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-white truncate">{successPlaylist.title}</p>
              <p className="text-emerald-400/90 text-[11px]">
                Imported {successPlaylist.trackCount} tracks successfully!
              </p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="flex items-center gap-2.5 rounded-xl bg-red-500/15 border border-red-500/30 p-3 text-xs text-red-300">
            <AlertCircle className="size-4.5 text-red-400 shrink-0" />
            <p className="leading-snug">{errorMessage}</p>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="playlist-url-input"
              className="text-xs font-bold text-white tracking-wide uppercase flex items-center justify-between"
            >
              <span>Paste Spotify or YouTube Playlist URL</span>
              {parsedPreview && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    parsedPreview.provider === 'spotify'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  Detected: {parsedPreview.provider === 'spotify' ? 'Spotify' : 'YouTube'}
                </span>
              )}
            </label>

            <div className="relative flex items-center">
              <Link2 className="absolute left-3.5 size-4 text-spotify-subdued pointer-events-none" />
              <input
                id="playlist-url-input"
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="https://open.spotify.com/playlist/... or https://youtube.com/playlist?list=..."
                disabled={isImporting}
                autoFocus
                className="w-full rounded-xl bg-[#242424] py-3 pl-10 pr-4 text-xs sm:text-sm text-white placeholder-spotify-subdued border border-white/10 focus:border-spotify-green focus:outline-none focus:ring-1 focus:ring-spotify-green transition-all"
              />
            </div>
          </div>

          {/* Format hints */}
          <div className="rounded-lg bg-black/30 p-2.5 border border-white/5 flex flex-col gap-1 text-[11px] text-spotify-subdued">
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-spotify-green" />
              <span className="font-semibold text-white/80">Spotify:</span>
              <code className="text-spotify-subdued">open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M</code>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-red-500" />
              <span className="font-semibold text-white/80">YouTube:</span>
              <code className="text-spotify-subdued">youtube.com/playlist?list=PLrEnWoR732-B41NY14QGst84bAmsNnxiC</code>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isImporting}
              className="px-4 py-2 text-xs font-bold text-spotify-subdued hover:text-white transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isImporting || !url.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-spotify-green hover:bg-spotify-green-hover text-black px-6 py-2.5 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-md cursor-pointer"
            >
              {isImporting ? (
                <>
                  <Loader2 className="size-4 animate-spin text-black" />
                  <span>Importing Tracks...</span>
                </>
              ) : (
                <span>Import</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ImportModal;

