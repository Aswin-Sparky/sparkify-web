import React, { useState } from 'react';
import { House, Search, Plus, DownloadCloud, Settings, X } from 'lucide-react';
import { Glass } from 'glisse';
import { useTheme } from '../../context/ThemeContext';
import { ImportModal } from '../modals/ImportModal';

export type MobileNavTab = 'home' | 'search' | 'library' | 'settings';

interface MobileNavProps {
  activeTab: MobileNavTab;
  onSelectTab: (tab: MobileNavTab) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const { appearanceMode } = useTheme();
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const tabContent = (
    <>
      {/* 1. Home Tab */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        className={`transition-all active:scale-95 flex flex-col items-center justify-center rounded-full px-5 py-1.5 gap-0.5 ${
          activeTab === 'home'
            ? 'bg-white/[0.12] text-white'
            : 'text-white/70 hover:text-white'
        }`}
        aria-label="Home"
      >
        <House
          className={`size-[21px] ${
            activeTab === 'home'
              ? 'fill-white stroke-white'
              : 'stroke-[1.9] text-white/75'
          }`}
        />
        <span
          className={`text-[10.5px] leading-tight ${
            activeTab === 'home'
              ? 'font-semibold text-white'
              : 'font-medium text-white/75'
          }`}
        >
          Home
        </span>
      </button>

      {/* 2. Search Tab */}
      <button
        type="button"
        onClick={() => onSelectTab('search')}
        className={`transition-all active:scale-95 flex flex-col items-center justify-center rounded-full px-5 py-1.5 gap-0.5 ${
          activeTab === 'search'
            ? 'bg-white/[0.12] text-white'
            : 'text-white/70 hover:text-white'
        }`}
        aria-label="Search"
      >
        <Search
          className={`size-[21px] ${
            activeTab === 'search'
              ? 'stroke-[2.4] text-white'
              : 'stroke-[1.9] text-white/75'
          }`}
        />
        <span
          className={`text-[10.5px] leading-tight ${
            activeTab === 'search'
              ? 'font-semibold text-white'
              : 'font-medium text-white/75'
          }`}
        >
          Search
        </span>
      </button>

      {/* 3. Your Library Tab */}
      <button
        type="button"
        onClick={() => onSelectTab('library')}
        className={`transition-all active:scale-95 flex flex-col items-center justify-center rounded-full px-4 py-1.5 gap-0.5 ${
          activeTab === 'library'
            ? 'bg-white/[0.12] text-white'
            : 'text-white/70 hover:text-white'
        }`}
        aria-label="Your Library"
      >
        <svg
          className={`size-[21px] ${
            activeTab === 'library' ? 'text-white' : 'text-white/75'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={activeTab === 'library' ? '2.4' : '2'}
          strokeLinecap="round"
        >
          <line x1="5" y1="4" x2="5" y2="20" />
          <line x1="11.5" y1="4" x2="11.5" y2="20" />
          <line x1="17.5" y1="5.5" x2="20.5" y2="20" />
        </svg>
        <span
          className={`text-[10.5px] leading-tight whitespace-nowrap ${
            activeTab === 'library'
              ? 'font-semibold text-white'
              : 'font-medium text-white/75'
          }`}
        >
          Your Library
        </span>
      </button>
    </>
  );

  const pillClasses =
    'flex-1 flex h-[62px] items-center justify-around rounded-full px-2 select-none border border-white/[0.14] shadow-[0_10px_34px_rgba(0,0,0,0.65)]';

  return (
    <>
      <div className="fixed bottom-3 inset-x-3 z-50 md:hidden flex items-center gap-2.5 pointer-events-none">
        {appearanceMode === 'glass' ? (
          <Glass
            className={`${pillClasses} pointer-events-auto bg-[#1c1c1e]/80 backdrop-blur-2xl`}
            role="navigation"
            aria-label="Spotify Mobile Navigation"
          >
            {tabContent}
          </Glass>
        ) : appearanceMode === 'tinted' ? (
          <nav
            className={`${pillClasses} pointer-events-auto bg-zinc-900/85 backdrop-blur-xl`}
            role="navigation"
            aria-label="Spotify Mobile Navigation"
          >
            {tabContent}
          </nav>
        ) : (
          <nav
            className={`${pillClasses} pointer-events-auto bg-[#1c1c1e]`}
            role="navigation"
            aria-label="Spotify Mobile Navigation"
          >
            {tabContent}
          </nav>
        )}

        {/* Floating White Circular '+' Button */}
        <button
          type="button"
          onClick={() => setIsCreateMenuOpen(true)}
          className="pointer-events-auto grid size-[58px] shrink-0 place-items-center rounded-full bg-white text-black shadow-[0_10px_30px_rgba(0,0,0,0.55)] active:scale-95 transition-transform"
          aria-label="Create or Import"
        >
          <Plus className="size-7 stroke-[2]" />
        </button>
      </div>

      {/* '+' Action Sheet */}
      {isCreateMenuOpen && (
        <div
          className="fixed inset-0 z-[60] md:hidden flex items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setIsCreateMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#1c1c1e] border-t border-white/10 p-5 pb-8 flex flex-col gap-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-base font-bold text-white">Quick Actions</span>
              <button
                type="button"
                onClick={() => setIsCreateMenuOpen(false)}
                className="grid size-8 place-items-center rounded-full bg-white/10 text-white/80"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsCreateMenuOpen(false);
                setIsImportModalOpen(true);
              }}
              className="flex items-center gap-3.5 w-full rounded-2xl bg-white/[0.06] active:bg-white/[0.12] p-3.5 text-left transition-colors"
            >
              <div className="grid size-10 place-items-center rounded-full bg-[#1ED760]/15 text-[#1ED760]">
                <DownloadCloud className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Import Playlist</p>
                <p className="text-xs text-white/55">Paste a Spotify or YouTube playlist link</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsCreateMenuOpen(false);
                onSelectTab('settings');
              }}
              className="flex items-center gap-3.5 w-full rounded-2xl bg-white/[0.06] active:bg-white/[0.12] p-3.5 text-left transition-colors"
            >
              <div className="grid size-10 place-items-center rounded-full bg-white/10 text-white">
                <Settings className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Settings & Accounts</p>
                <p className="text-xs text-white/55">Manage Spotify, YouTube & appearance</p>
              </div>
            </button>
          </div>
        </div>
      )}

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </>
  );
};

export default MobileNav;
