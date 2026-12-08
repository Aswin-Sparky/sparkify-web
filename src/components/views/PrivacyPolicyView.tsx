import React from 'react';
import { Shield, ArrowLeft, ExternalLink, Lock, CheckCircle2, UserCheck, Trash2, Mail } from 'lucide-react';

export const PrivacyPolicyView: React.FC = () => {
  const lastUpdated = 'November 13, 2026';

  return (
    <div className="min-h-screen bg-[#121212] text-white flex flex-col font-sans select-text">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-50 bg-[#181818]/90 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-full bg-spotify-green text-black font-black text-lg">
            S
          </div>
          <div>
            <span className="font-black text-white text-base tracking-tight">Sparkify Web</span>
            <span className="ml-2 text-xs text-spotify-subdued">Legal</span>
          </div>
        </div>

        <a
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all active:scale-95"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to App</span>
        </a>
      </header>

      {/* Main Document Body */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-16 space-y-10">
        {/* Title & Badge */}
        <div className="border-b border-white/10 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-spotify-green/15 text-spotify-green text-xs font-bold border border-spotify-green/30">
            <Shield className="size-3.5" />
            <span>Official Privacy Policy</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Privacy Policy
          </h1>
          <p className="text-sm text-spotify-subdued">
            Last Updated: <span className="text-white font-medium">{lastUpdated}</span>
          </p>
        </div>

        {/* 1. Introduction */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>1. Introduction</span>
          </h2>
          <p>
            Welcome to <strong>Sparkify Web</strong> (&ldquo;Sparkify&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;). Sparkify Web is a modern web-based music discovery and playback application designed to provide users with an integrated listening experience by connecting to approved third-party media providers, including YouTube and Spotify.
          </p>
          <p>
            We take your privacy seriously. This Privacy Policy describes how we collect, use, store, and protect your information when you access or use Sparkify Web.
          </p>
        </section>

        {/* 2. Google & YouTube API Services Compliance */}
        <section className="space-y-4 rounded-2xl bg-zinc-900/80 p-6 sm:p-8 border border-spotify-green/30 shadow-lg">
          <div className="flex items-center gap-3 text-spotify-green">
            <Lock className="size-6 shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              2. Google & YouTube API Services User Data Policy
            </h2>
          </div>

          <div className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
            <p>
              Sparkify Web accesses YouTube data via the official YouTube API Services. By connecting your Google/YouTube account to Sparkify Web, you acknowledge and agree that:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-zinc-200">
              <li>
                You are agreeing to be bound by the{' '}
                <a
                  href="https://www.youtube.com/t/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-spotify-green underline hover:text-spotify-green-hover inline-flex items-center gap-1 font-semibold"
                >
                  YouTube Terms of Service
                  <ExternalLink className="size-3" />
                </a>.
              </li>
              <li>
                You are subject to the{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-spotify-green underline hover:text-spotify-green-hover inline-flex items-center gap-1 font-semibold"
                >
                  Google Privacy Policy
                  <ExternalLink className="size-3" />
                </a>.
              </li>
            </ul>

            {/* Crucial Google Limited Use Disclosure */}
            <div className="mt-4 p-4 rounded-xl bg-black/50 border border-white/10 text-xs sm:text-sm text-zinc-200 leading-relaxed">
              <strong className="text-white block mb-1">Google API Limited Use Disclosure:</strong>
              Sparkify Web&rsquo;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-spotify-green font-bold underline inline-flex items-center gap-1"
              >
                Google API Services User Data Policy
                <ExternalLink className="size-3" />
              </a>
              , including the Limited Use requirements.
            </div>
          </div>
        </section>

        {/* 3. Information We Access and Collect */}
        <section className="space-y-4 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            3. Information We Access and Collect
          </h2>
          <p>
            Sparkify Web is built with a privacy-first, client-side architecture. We access only the minimum necessary data to provide playlist playback:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/5 space-y-2">
              <h3 className="font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="size-4 text-spotify-green" />
                <span>YouTube User Data</span>
              </h3>
              <p className="text-xs text-zinc-400">
                When you sign in with Google, we request read-only access (<code className="text-zinc-300">youtube.readonly</code>) to fetch your public/private playlists, playlist item titles, video thumbnails, and channel names so you can view and play your playlists in the app.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/5 space-y-2">
              <h3 className="font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="size-4 text-spotify-green" />
                <span>Spotify User Data</span>
              </h3>
              <p className="text-xs text-zinc-400">
                When connecting Spotify via official OAuth PKCE, we access your user profile, saved/liked tracks, and user playlists to display and play them in the interface.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/5 space-y-2">
              <h3 className="font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="size-4 text-spotify-green" />
                <span>Local App Preferences</span>
              </h3>
              <p className="text-xs text-zinc-400">
                Liked songs, play history, audio volume preferences, repeat/shuffle status, and active queue positions are saved directly in your browser&rsquo;s local storage.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/5 space-y-2">
              <h3 className="font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="size-4 text-spotify-green" />
                <span>No Sensitive Personal Data</span>
              </h3>
              <p className="text-xs text-zinc-400">
                We do NOT collect, access, or store your passwords, payment details, financial information, biometric data, or government IDs.
              </p>
            </div>
          </div>
        </section>

        {/* 4. How We Use Your Information */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            4. How We Use Your Information
          </h2>
          <p>We use the data accessed from Google and Spotify strictly for the following purposes:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-200">
            <li>Displaying your personal playlists, song metadata, and album artwork within the Sparkify Web interface.</li>
            <li>Enabling audio and video playback within the client media player.</li>
            <li>Enabling custom URL imports of public Spotify and YouTube playlists into your local library.</li>
            <li>Providing personalized track recommendations (&ldquo;Made for You&rdquo;) calculated client-side based on your listening history.</li>
          </ul>
        </section>

        {/* 5. What We NEVER Do With Your Data */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed p-6 rounded-2xl bg-red-950/20 border border-red-500/20">
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <UserCheck className="size-5 text-red-400" />
            <span>5. Prohibition on Sale, Sharing & AI Training</span>
          </h2>
          <p className="text-sm text-zinc-300">
            To be completely transparent about our ethical data standards:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-zinc-200">
            <li>We <strong>NEVER sell or rent</strong> your personal or Google user data to third parties, data brokers, or advertisers.</li>
            <li>We <strong>NEVER use or transfer</strong> Google user data to serve personalized, retargeted, or interest-based advertising.</li>
            <li>We <strong>NEVER use</strong> your Google/YouTube data to train generalized machine learning or artificial intelligence models.</li>
            <li>No human employees or contractors read your personal playlist or account data.</li>
          </ul>
        </section>

        {/* 6. Data Storage, Retention & Deletion */}
        <section className="space-y-4 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Trash2 className="size-5 text-spotify-green" />
            <span>6. Data Storage, Retention & Revocation</span>
          </h2>
          <p>
            Sparkify Web operates primarily as a client-side Single Page Application (SPA).
          </p>
          <ul className="list-disc pl-5 space-y-2 text-zinc-200">
            <li>
              <strong>Client-Side Storage:</strong> OAuth access tokens and cached playlist tracks are saved locally in your device&rsquo;s browser (<code className="text-zinc-300">localStorage</code>). We do not operate centralized backend databases storing your personal playlist lists.
            </li>
            <li>
              <strong>Instant In-App Deletion:</strong> You can purge all stored tokens, liked tracks, and playlist history at any time by navigating to <em>Settings &rarr; Reset Storage</em> or clicking &ldquo;Disconnect&rdquo; next to your connected account.
            </li>
            <li>
              <strong>Revoking Google Access:</strong> You can revoke Sparkify Web&rsquo;s permissions to your Google account at any time through the official{' '}
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-spotify-green underline font-semibold inline-flex items-center gap-1"
              >
                Google Security Permissions Settings
                <ExternalLink className="size-3" />
              </a>.
            </li>
          </ul>
        </section>

        {/* 7. Contact Us */}
        <section className="space-y-3 rounded-2xl bg-zinc-900/50 p-6 border border-white/10 text-sm sm:text-base">
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Mail className="size-5 text-spotify-green" />
            <span>7. Contact Us</span>
          </h2>
          <p className="text-zinc-300 text-sm">
            If you have questions, feedback, or concerns regarding this Privacy Policy or your personal data, please contact the developer team at:
          </p>
          <div className="pt-2 text-sm text-zinc-200 space-y-1">
            <p><strong>Application:</strong> Sparkify Web</p>
            <p><strong>Support &amp; Privacy Contact:</strong> <a href="mailto:privacy@sparkifyweb.app" className="text-spotify-green underline">privacy@sparkifyweb.app</a></p>
            <p><strong>Website:</strong> <a href="/" className="text-spotify-green underline">https://sparkifyweb.app</a></p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4 text-center text-xs text-spotify-subdued space-y-2">
        <p>&copy; {new Date().getFullYear()} Sparkify Web. All rights reserved.</p>
        <div className="flex flex-wrap justify-center gap-4 text-zinc-400">
          <a href="/policy" className="hover:text-white underline">Privacy Policy</a>
          <span>•</span>
          <a href="/serviesies" className="hover:text-white underline">Terms of Service</a>
          <span>•</span>
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className="hover:text-white underline">YouTube Terms</a>
          <span>•</span>
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-white underline">Google Privacy</a>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicyView;

