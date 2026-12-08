import React from 'react';
import { FileText, ArrowLeft, ExternalLink, Scale, AlertTriangle, Mail } from 'lucide-react';

export const TermsOfServiceView: React.FC = () => {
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
            <Scale className="size-3.5" />
            <span>Official Terms of Service</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            Terms of Service
          </h1>
          <p className="text-sm text-spotify-subdued">
            Last Updated: <span className="text-white font-medium">{lastUpdated}</span>
          </p>
        </div>

        {/* 1. Acceptance of Terms */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>1. Acceptance of Terms</span>
          </h2>
          <p>
            By accessing or using <strong>Sparkify Web</strong> (&ldquo;Sparkify&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), located at this web application, you agree to be legally bound by these Terms of Service (&ldquo;Terms&rdquo;) and our{' '}
            <a href="/policy" className="text-spotify-green underline font-semibold">
              Privacy Policy
            </a>
            . If you do not agree to these Terms, you must not access or use the application.
          </p>
        </section>

        {/* 2. YouTube API Services & Third-Party Terms */}
        <section className="space-y-4 rounded-2xl bg-zinc-900/80 p-6 sm:p-8 border border-spotify-green/30 shadow-lg">
          <div className="flex items-center gap-3 text-spotify-green">
            <FileText className="size-6 shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              2. Third-Party Media Providers &amp; YouTube Terms
            </h2>
          </div>

          <div className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
            <p>
              Sparkify Web integrates with and utilizes third-party application programming interfaces, specifically the <strong>YouTube API Services</strong> and the <strong>Spotify Web API</strong>.
            </p>
            <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-2 text-xs sm:text-sm text-zinc-200">
              <p className="font-bold text-white">Notice regarding YouTube API Services:</p>
              <p>
                By using Sparkify Web to browse, import, or stream YouTube playlists or videos, you expressly agree to be bound by the{' '}
                <a
                  href="https://www.youtube.com/t/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-spotify-green font-bold underline inline-flex items-center gap-1"
                >
                  YouTube Terms of Service
                  <ExternalLink className="size-3" />
                </a>{' '}
                and the{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-spotify-green font-bold underline inline-flex items-center gap-1"
                >
                  Google Privacy Policy
                  <ExternalLink className="size-3" />
                </a>.
              </p>
              <p>
                You may revoke Sparkify Web&rsquo;s access to your Google account at any time via the{' '}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-spotify-green underline font-semibold inline-flex items-center gap-1"
                >
                  Google Security Permissions
                  <ExternalLink className="size-3" />
                </a>{' '}
                dashboard.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Description of Service */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            3. Description of Service
          </h2>
          <p>
            Sparkify Web is a client-side media player and discovery interface that allows users to:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-200">
            <li>Search and discover music tracks through public audio and video APIs.</li>
            <li>Connect their personal Spotify and YouTube accounts to organize and stream playlists.</li>
            <li>Import public playlist URLs from Spotify and YouTube.</li>
            <li>Maintain client-side favorites (&ldquo;Liked Songs&rdquo;), custom playlists, and recent playback history.</li>
          </ul>
        </section>

        {/* 4. User Conduct and Permitted Use */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            4. User Conduct &amp; Permitted Use
          </h2>
          <p>You agree to use Sparkify Web only for lawful personal, non-commercial entertainment purposes. You agree not to:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-200">
            <li>Attempt to reverse engineer, disrupt, or tamper with the security or operation of the service.</li>
            <li>Circumvent or attempt to circumvent rate limits or authentication controls of third-party APIs.</li>
            <li>Rip, download, re-sell, or broadcast copyright-protected media content in violation of intellectual property laws or provider terms.</li>
            <li>Use the service for automated scraping or abusive data mining.</li>
          </ul>
        </section>

        {/* 5. Intellectual Property */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            5. Intellectual Property Rights
          </h2>
          <p>
            The interface, logos, code, and design of Sparkify Web are the property of the application creators.
          </p>
          <p>
            All album covers, audio files, video content, artist names, and trademarks displayed within the player are the property of their respective copyright holders and publishers. Sparkify Web does not claim ownership of any third-party media accessed through Spotify, YouTube, or JioSaavn.
          </p>
        </section>

        {/* 6. Disclaimer of Warranties */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed p-6 rounded-2xl bg-zinc-900/50 border border-white/5">
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <AlertTriangle className="size-5 text-amber-400" />
            <span>6. Disclaimer of Warranties &amp; Limitation of Liability</span>
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            SPARKIFY WEB IS PROVIDED ON AN &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.
          </p>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            WE DO NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, TIMELY, SECURE, OR ERROR-FREE, OR THAT ANY DEFECTS WILL BE CORRECTED. IN NO EVENT SHALL SPARKIFY WEB BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING FROM YOUR USE OF THE SERVICE.
          </p>
        </section>

        {/* 7. Changes to Terms */}
        <section className="space-y-3 text-sm sm:text-base text-zinc-300 leading-relaxed">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            7. Changes to Terms
          </h2>
          <p>
            We reserve the right to revise and update these Terms at our sole discretion. Any changes are effective immediately upon posting to this URL. Your continued use of the application following the posting of revised Terms means you accept and agree to the changes.
          </p>
        </section>

        {/* 8. Contact Information */}
        <section className="space-y-3 rounded-2xl bg-zinc-900/50 p-6 border border-white/10 text-sm sm:text-base">
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Mail className="size-5 text-spotify-green" />
            <span>8. Contact Information</span>
          </h2>
          <p className="text-zinc-300 text-sm">
            For any legal or service inquiries, please contact:
          </p>
          <div className="pt-2 text-sm text-zinc-200 space-y-1">
            <p><strong>Application:</strong> Sparkify Web</p>
            <p><strong>Legal &amp; Support Contact:</strong> <a href="mailto:terms@sparkifyweb.app" className="text-spotify-green underline">terms@sparkifyweb.app</a></p>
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

export default TermsOfServiceView;
