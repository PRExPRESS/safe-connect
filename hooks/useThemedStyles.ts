import { useTheme } from '@/contexts/ThemeContext';
import { useMemo } from 'react';

/**
 * Custom hook to generate theme-aware Tailwind CSS classes
 * This hook provides a bridge between the theme context and Tailwind CSS
 */
export const useThemedStyles = () => {
  const { theme, isDark } = useTheme();

  return useMemo(() => ({
    // Background styles
    background: isDark ? 'bg-primary' : 'bg-white',
    surface: isDark ? 'bg-card' : 'bg-slate-50',
    card: isDark ? 'bg-card' : 'bg-white',
    
    // Text styles
    text: isDark ? 'text-white' : 'text-slate-900',
    textMuted: isDark ? 'text-muted' : 'text-slate-500',
    textBrand: 'text-brand', // Always the same
    
    // Border styles
    border: isDark ? 'border-slate-700' : 'border-slate-200',
    borderCard: isDark ? 'border-card' : 'border-slate-200',
    
    // Button styles
    buttonPrimary: 'bg-brand',
    buttonSecondary: isDark ? 'bg-card' : 'bg-slate-100',
    buttonText: isDark ? 'text-primary' : 'text-white',
    
    // Status styles (consistent across themes)
    safe: 'bg-safe text-white',
    danger: 'bg-danger text-white',
    warning: 'bg-warning text-white',
    
    // Theme colors for direct use
    colors: theme.colors,
  }), [theme, isDark]);
};

/**
 * Hook for generating dynamic styles based on theme
 */
export const useThemedColors = () => {
  const { theme } = useTheme();
  return theme.colors;
};