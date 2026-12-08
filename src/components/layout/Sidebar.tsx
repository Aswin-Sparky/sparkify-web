import React from 'react';
import {
  Home,
  Compass,
  Search,
  Music2,
  Heart,
  Disc,
  User,
  Settings,
  Sparkles,
  ExternalLink,
  Sun,
  Moon,
  Radio,
} from 'lucide-react';

export type ActiveTab = 'home' | 'search' | 'library' | 'explore';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  isDark,
  onToggleTheme,
}) => {
  const navItems = [
    { id: 'home' as ActiveTab, label: 'Home', icon: Home },
    { id: 'explore' as ActiveTab, label: 'New Releases', icon: Compass },
    { id: 'search' as ActiveTab, label: 'Search', icon: Search },
  ];

  const libraryItems = [
    { label: 'Playlists', icon: Music2 },
    { label: 'Liked Songs', icon: Heart },
    { label: 'Albums', icon: Disc },
    { label: 'Artists', icon: User },
  ];

  return (
    <>
      <nav
        aria-label="Main"
        data-open={isOpen}
        className={`absolute inset-y-0 left-0 z-chrome flex w-[260px] flex-col glass-material border-r border-black/5 dark:border-white/10 max-sm:w-[min(300px,82vw)] max-sm:-translate-x-full max-sm:shadow-2xl max-sm:transition-transform max-sm:duration-panel max-sm:ease-panel max-sm:data-[open=true]:translate-x-0`}
      >
        {/* Brand Header */}
        <div className="flex h-18 items-center px-6 pt-5 pb-3">
          <button
            onClick={() => {
              onSelectTab('home');
              onClose();
            }}
            className="inline-flex items-center gap-2.5 rounded-nav text-left focus:outline-none"
            aria-label="Sparkify Web, Home"
          >
            <div className="flex size-8 items-center justify-center rounded-lg bg-key text-white shadow-md shadow-key/30">
              <Radio className="size-5" />
            </div>
            <span className="type-title-1-emphasized tracking-tight text-primary">
              Sparkify Web
            </span>
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-4 py-2 [scrollbar-width:none]">
          {/* Main Navigation */}
          <ul className="flex flex-col gap-1">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <li key={id}>
                  <button
                    onClick={() => {
                      onSelectTab(id);
                      onClose();
                    }}
                    className={`group flex w-full items-center gap-3 rounded-nav px-3.5 py-2 text-left transition-colors duration-150 ${
                      active
                        ? 'bg-navSelected text-primary font-semibold'
                        : 'text-secondary hover:bg-black/5 hover:text-primary dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon
                      className={`size-5 transition-transform duration-150 group-hover:scale-105 ${
                        active ? 'text-key' : 'text-secondary'
                      }`}
                    />
                    <span className="type-callout-emphasized">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Library Section */}
          <div className="mt-6 pt-4 border-t border-black/5 dark:border-white/10">
            <h2 className="px-3.5 pb-2 type-subhead-emphasized text-tertiary uppercase tracking-wider">
              Library
            </h2>
            <ul className="flex flex-col gap-1">
              {libraryItems.map(({ label, icon: Icon }) => (
                <li key={label}>
                  <button
                    onClick={() => {
                      onSelectTab('library');
                      onClose();
                    }}
                    className={`flex w-full items-center gap-3 rounded-nav px-3.5 py-2 text-left text-secondary hover:bg-black/5 hover:text-primary dark:hover:bg-white/5 transition-colors duration-150 ${
                      activeTab === 'library' ? 'text-primary' : ''
                    }`}
                  >
                    <Icon className="size-4.5 text-secondary" />
                    <span className="type-callout">{label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-2.5 p-4 border-t border-black/5 dark:border-white/10">
          {/* Extension Status Card */}
          <div className="flex items-center justify-between rounded-nav bg-shelf px-3.5 py-2.5 text-xs text-secondary">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-key" />
              <span className="font-medium">Extension Bridge</span>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Ready
            </span>
          </div>

          {/* App Link & Controls */}
          <div className="flex items-center justify-between px-1 pt-1">
            <button
              onClick={onToggleTheme}
              className="grid size-8 place-items-center rounded-nav text-secondary hover:bg-black/5 hover:text-primary dark:hover:bg-white/5 transition-colors"
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              {isDark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
            </button>

            <a
              href="https://github.com/kushagrasinghx/BitChord"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 type-callout text-secondary hover:text-key transition-colors"
            >
              <span>Android App</span>
              <ExternalLink className="size-3" />
            </a>

            <button
              className="grid size-8 place-items-center rounded-nav text-secondary hover:bg-black/5 hover:text-primary dark:hover:bg-white/5 transition-colors"
              aria-label="Settings"
              title="Settings"
            >
              <Settings className="size-4.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Backdrop Scrim */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[calc(var(--z-web-chrome)-1)] hidden bg-scrim/40 backdrop-blur-sm max-sm:block"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
    </>
  );
};
