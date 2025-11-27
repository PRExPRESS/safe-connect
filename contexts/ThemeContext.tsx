import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance } from 'react-native';

// Define theme types
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Theme {
  mode: ThemeMode;
  colors: {
    // Brand colors (consistent across themes)
    brand: string;
    safe: string;
    danger: string;
    warning: string;
    
    // Theme-dependent colors
    primary: string;
    secondary: string;
    card: string;
    text: string;
    textMuted: string;
    border: string;
    background: string;
    surface: string;
  };
}

// Define light and dark themes
export const lightTheme: Theme = {
  mode: 'light',
  colors: {
    // Brand colors (same across themes)
    brand: '#38bdf8', // sky-400
    safe: '#10b981',  // emerald-500
    danger: '#f43f5e', // rose-500
    warning: '#f59e0b', // amber-500
    
    // Light theme colors
    primary: '#ffffff',
    secondary: '#f8fafc', // slate-50
    card: '#f1f5f9',     // slate-100
    text: '#0f172a',     // slate-900
    textMuted: '#64748b', // slate-500
    border: '#e2e8f0',   // slate-200
    background: '#ffffff',
    surface: '#f8fafc',
  },
};

export const darkTheme: Theme = {
  mode: 'dark',
  colors: {
    // Brand colors (same across themes)
    brand: '#38bdf8', // sky-400
    safe: '#10b981',  // emerald-500
    danger: '#f43f5e', // rose-500
    warning: '#f59e0b', // amber-500
    
    // Dark theme colors (current app colors)
    primary: '#0f172a',   // slate-900
    secondary: '#1e293b', // slate-800
    card: '#1e293b',      // slate-800
    text: '#ffffff',
    textMuted: '#94a3b8', // slate-400
    border: '#334155',    // slate-700
    background: '#0f172a',
    surface: '#1e293b',
  },
};

interface ThemeContextType {
  theme: Theme;
  themeMode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@SafeConnect:theme_mode';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark'); // Default to dark
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>('dark');

  // Load theme preference from storage
  useEffect(() => {
    const loadThemePreference = async () => {
      try {
        const storedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (storedTheme) {
          setThemeModeState(storedTheme as ThemeMode);
        }
      } catch (error) {
        console.error('Failed to load theme preference:', error);
      }
    };

    loadThemePreference();
  }, []);

  // Listen to system theme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemTheme(colorScheme === 'light' ? 'light' : 'dark');
    });

    // Set initial system theme
    const currentScheme = Appearance.getColorScheme();
    setSystemTheme(currentScheme === 'light' ? 'light' : 'dark');

    return () => subscription?.remove();
  }, []);

  // Determine current theme
  const getCurrentTheme = (): Theme => {
    if (themeMode === 'system') {
      return systemTheme === 'light' ? lightTheme : darkTheme;
    }
    return themeMode === 'light' ? lightTheme : darkTheme;
  };

  const theme = getCurrentTheme();
  const isDark = theme.mode === 'dark';

  const setThemeMode = async (mode: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      setThemeModeState(mode);
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  };

  const toggleTheme = () => {
    const newMode = isDark ? 'light' : 'dark';
    setThemeMode(newMode);
  };

  const value: ThemeContextType = {
    theme,
    themeMode,
    isDark,
    setThemeMode,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Utility function to get theme-aware styles
export const getThemeStyles = (theme: Theme) => ({
  container: {
    backgroundColor: theme.colors.background,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderColor: theme.colors.border,
  },
  text: {
    color: theme.colors.text,
  },
  textMuted: {
    color: theme.colors.textMuted,
  },
  surface: {
    backgroundColor: theme.colors.surface,
  },
});