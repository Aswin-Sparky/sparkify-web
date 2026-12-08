import React, { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Bell,
  Users,
  PanelRight,
  User,
} from 'lucide-react';

export interface TopBarProps {
  query: string;
  onQueryChange: (q: string) => void;
  activeTab: 'home' | 'search' | 'settings';
  onSelectTab: (tab: 'home' | 'search' | 'settings') => void;
  isRightSidebarOpen?: boolean;
  onToggleRightSidebar?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  query,
  onQueryChange,
  activeTab,
  onSelectTab,
  isRightSidebarOpen,
  onToggleRightSidebar,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        onSelectTab('search');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSelectTab]);

  return (
    <header className="area-top-bar col-span-full relative z-20 hidden md:flex h-14 w-full items-center justify-between px-3 bg-transparent text-white select-none">
      {/* Left: Sparkify Logo + Wordmark & Navigation Chevrons */}
      <div className="flex items-center gap-4 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectTab('home');
            onQueryChange('');
          }}
          className="flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition-opacity"
          title="Sparkify"
          aria-label="Sparkify Home"
        >
          <img
            src="/logo.png"
            alt="Sparkify"
            className="size-7 rounded-full object-cover shadow-sm"
          />
          <span className="text-[17px] font-bold tracking-tight text-white">Sparkify</span>
        </button>

        {/* History Chevrons */}
        <div className="flex items-center gap-1 ml-2">
          <button
            type="button"
            onClick={() => {
              onSelectTab('home');
              onQueryChange('');
            }}
            className="grid size-8 place-items-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            title="Go back"
            aria-label="Go back"
          >
            <ChevronLeft className="size-4.5" />
          </button>
          <button
            type="button"
            className="grid size-8 place-items-center rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            title="Go forward"
            aria-label="Go forward"
          >
            <ChevronRight className="size-4.5" />
          </button>
        </div>
      </div>

      {/* Center: Pill-Shaped Search Input Bar with ⌘ K */}
      <div className="flex flex-1 items-center justify-center px-4 max-w-xl min-w-0">
        <div
          className={`flex h-10 flex-1 items-center gap-2.5 rounded-full px-3.5 transition-all min-w-0 max-w-[440px] border ${
            activeTab === 'search' || query
              ? 'bg-[#242426] border-white/30 shadow-lg'
              : 'bg-[#1c1c1e] hover:bg-[#242426] border-white/[0.08]'
          }`}
        >
          <Search className="size-4 text-white/60 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              onQueryChange(e.target.value);
              onSelectTab('search');
            }}
            placeholder="What do you want to play?"
            className="w-full bg-transparent text-[13.5px] font-normal text-white placeholder:text-white/55 focus:outline-none truncate"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="grid size-6 place-items-center rounded-full text-white/60 hover:text-white shrink-0 transition-colors"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <span className="shrink-0 rounded-md bg-white/[0.08] border border-white/10 px-1.5 py-0.5 text-[11px] font-medium text-white/55">
              ⌘ K
            </span>
          )}
        </div>
      </div>

      {/* Right: Bell, Friends, Now Playing Toggle, Divider & User Avatar */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          className="relative grid size-9 place-items-center rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-all"
          title="What's New"
          aria-label="Notifications"
        >
          <Bell className="size-4.5" />
          <span className="absolute top-2 right-2 size-1.5 rounded-full bg-[#1ED760]" />
        </button>

        <button
          type="button"
          className="grid size-9 place-items-center rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-all"
          title="Friend Activity"
          aria-label="Friend Activity"
        >
          <Users className="size-4.5" />
        </button>

        {onToggleRightSidebar && (
          <button
            type="button"
            onClick={onToggleRightSidebar}
            className={`grid size-9 place-items-center rounded-full transition-all hidden lg:grid ${
              isRightSidebarOpen
                ? 'text-[#1ED760] hover:bg-white/10'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
            title="Now playing view"
            aria-label="Toggle now playing panel"
            aria-pressed={isRightSidebarOpen}
          >
            <PanelRight className="size-4.5" />
          </button>
        )}

        <div className="h-5 w-px bg-white/15 mx-1" />

        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          className="grid size-8 place-items-center rounded-full bg-[#1f1f1f] border border-white/15 hover:border-white/40 hover:scale-105 transition-all overflow-hidden shrink-0 shadow-sm"
          title="Account Settings"
          aria-label="Account Settings"
        >
          <img
            src="/user.png"
            alt="Profile"
            className="size-full object-cover"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <User className="size-4 text-white/60 hidden only:block" />
        </button>
      </div>
    </header>
  );
};

export default TopBar;

