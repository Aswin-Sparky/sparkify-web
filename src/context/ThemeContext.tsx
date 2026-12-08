import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppearanceMode = 'glass' | 'tinted' | 'default';

interface ThemeContextType {
  appearanceMode: AppearanceMode;
  setAppearanceMode: (mode: AppearanceMode) => void;
  getGlassClassName: (baseClasses?: string) => string;
}

const APPEARANCE_STORAGE_KEY = 'spotify_clone_appearance_mode';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appearanceMode, setAppearanceModeState] = useState<AppearanceMode>(() => {
    try {
      const saved = localStorage.getItem(APPEARANCE_STORAGE_KEY);
      if (saved === 'glass' || saved === 'tinted' || saved === 'default') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'glass';
  });

  const setAppearanceMode = (mode: AppearanceMode) => {
    setAppearanceModeState(mode);
    try {
      localStorage.setItem(APPEARANCE_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-appearance', appearanceMode);
  }, [appearanceMode]);

  const getGlassClassName = (baseClasses = ''): string => {
    if (appearanceMode === 'glass') {
      return `lg-glass border border-white/15 shadow-2xl backdrop-blur-xl ${baseClasses}`;
    }
    if (appearanceMode === 'tinted') {
      return `bg-zinc-900/60 backdrop-blur-md border border-white/10 shadow-xl ${baseClasses}`;
    }
    return `bg-zinc-900 border border-white/10 shadow-lg ${baseClasses}`;
  };

  return (
    <ThemeContext.Provider value={{ appearanceMode, setAppearanceMode, getGlassClassName }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

