import React from 'react';
import { Menu, Radio, Sun, Moon } from 'lucide-react';

interface MobileTopBarProps {
  onOpenMenu: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const MobileTopBar: React.FC<MobileTopBarProps> = ({
  onOpenMenu,
  isDark,
  onToggleTheme,
}) => {
  return (
    <header className="hidden max-sm:fixed max-sm:inset-x-0 max-sm:top-0 max-sm:z-30 max-sm:grid max-sm:h-[52px] max-sm:grid-cols-[44px_1fr_44px] max-sm:items-center max-sm:px-3.5 max-sm:glass-material border-b border-black/5 dark:border-white/10">
      <button
        type="button"
        className="grid size-10 place-items-center rounded-full text-primary hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
        aria-label="Open menu"
        onClick={onOpenMenu}
      >
        <Menu className="size-5" />
      </button>

      <div className="inline-flex items-center gap-2 justify-self-center">
        <div className="flex size-6 items-center justify-center rounded-md bg-key text-white">
          <Radio className="size-3.5" />
        </div>
        <span className="type-title-2-emphasized text-primary tracking-tight">
          Sparkify Web
        </span>
      </div>

      <button
        type="button"
        className="grid size-10 place-items-center rounded-full text-secondary hover:text-primary active:scale-95 transition-all"
        aria-label="Toggle theme"
        onClick={onToggleTheme}
      >
        {isDark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
      </button>
    </header>
  );
};

