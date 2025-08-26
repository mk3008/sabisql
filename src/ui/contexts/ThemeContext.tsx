/**
 * Theme Context for SabiSQL Editor
 * Provides theme management and consistent styling across components
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface ThemeColors {
  readonly primary: string;
  readonly secondary: string;
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly textSecondary: string;
  readonly border: string;
  readonly accent: string;
  readonly accentBackground: string;
  readonly error: string;
  readonly warning: string;
  readonly success: string;
  readonly info: string;
}

export interface Theme {
  readonly mode: ThemeMode;
  readonly colors: ThemeColors;
  readonly spacing: {
    readonly xs: string;
    readonly sm: string;
    readonly md: string;
    readonly lg: string;
    readonly xl: string;
  };
  readonly typography: {
    readonly fontFamily: string;
    readonly fontSize: {
      readonly xs: string;
      readonly sm: string;
      readonly md: string;
      readonly lg: string;
      readonly xl: string;
    };
    readonly fontWeight: {
      readonly normal: number;
      readonly medium: number;
      readonly semibold: number;
      readonly bold: number;
    };
  };
  readonly borderRadius: {
    readonly sm: string;
    readonly md: string;
    readonly lg: string;
  };
  readonly shadows: {
    readonly sm: string;
    readonly md: string;
    readonly lg: string;
  };
}

// Light theme configuration
const lightTheme: Theme = {
  mode: 'light',
  colors: {
    primary: '#2563eb',
    secondary: '#64748b',
    background: '#ffffff',
    surface: '#f8fafc',
    text: '#1e293b',
    textSecondary: '#64748b',
    border: '#e2e8f0',
    accent: '#3b82f6',
    accentBackground: 'rgba(59, 130, 246, 0.1)',
    error: '#dc2626',
    warning: '#d97706',
    success: '#16a34a',
    info: '#0ea5e9'
  },
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem'
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      md: '1rem',
      lg: '1.125rem',
      xl: '1.25rem'
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700
    }
  },
  borderRadius: {
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem'
  },
  shadows: {
    sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
    md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'
  }
};

// Dark theme configuration (VSCode-inspired)
const darkTheme: Theme = {
  ...lightTheme,
  mode: 'dark',
  colors: {
    primary: '#0078d4',
    secondary: '#cccccc',
    background: '#1f1f1f',
    surface: '#181818',
    text: '#cccccc',
    textSecondary: '#9d9d9d',
    border: '#2b2b2b',
    accent: '#4daafc',
    accentBackground: 'rgba(77, 170, 252, 0.15)',
    error: '#f85149',
    warning: '#d7ba7d',
    success: '#2ea043',
    info: '#0078d4'
  }
};


const themes: Record<ThemeMode, Theme> = {
  light: lightTheme,
  dark: darkTheme,
  auto: lightTheme // auto will be resolved to light/dark based on system preference
};

export interface ThemeContextValue {
  readonly theme: Theme;
  readonly themeMode: ThemeMode;
  readonly setThemeMode: (mode: ThemeMode) => void;
  readonly toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export interface ThemeProviderProps {
  readonly children: ReactNode;
  readonly defaultTheme?: ThemeMode;
  readonly persistTheme?: boolean;
}

const THEME_STORAGE_KEY = 'sabisql-theme-mode';

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  defaultTheme = 'light',
  persistTheme = true
}) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    if (persistTheme && typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      if (stored && (stored === 'light' || stored === 'dark' || stored === 'auto')) {
        return stored as ThemeMode;
      }
    }
    return defaultTheme;
  });

  // Resolve actual theme based on system preference for 'auto' mode
  const resolvedThemeMode = React.useMemo(() => {
    if (themeMode === 'auto') {
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      return 'light';
    }
    return themeMode;
  }, [themeMode]);

  const theme = themes[resolvedThemeMode];

  const setThemeMode = React.useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    
    if (persistTheme && typeof localStorage !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    }
  }, [persistTheme]);

  const toggleTheme = React.useCallback(() => {
    const modes: ThemeMode[] = ['light', 'dark', 'auto'];
    const currentIndex = modes.indexOf(themeMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    setThemeMode(modes[nextIndex]);
  }, [themeMode, setThemeMode]);

  // Apply theme to document root
  useEffect(() => {
    const root = document.documentElement;
    
    // Set CSS custom properties
    root.style.setProperty('--color-primary', theme.colors.primary);
    root.style.setProperty('--color-secondary', theme.colors.secondary);
    root.style.setProperty('--color-background', theme.colors.background);
    root.style.setProperty('--color-surface', theme.colors.surface);
    root.style.setProperty('--color-text', theme.colors.text);
    root.style.setProperty('--color-text-secondary', theme.colors.textSecondary);
    root.style.setProperty('--color-border', theme.colors.border);
    root.style.setProperty('--color-accent', theme.colors.accent);
    root.style.setProperty('--color-error', theme.colors.error);
    root.style.setProperty('--color-warning', theme.colors.warning);
    root.style.setProperty('--color-success', theme.colors.success);
    root.style.setProperty('--color-info', theme.colors.info);
    
    // Set data attribute for CSS targeting (use resolved theme for actual styling)
    root.setAttribute('data-theme', resolvedThemeMode);
    
    return () => {
      // Cleanup is not necessary for CSS custom properties
    };
  }, [theme, themeMode]);

  const contextValue: ThemeContextValue = {
    theme,
    themeMode,
    setThemeMode,
    toggleTheme
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Utility hook for getting theme-aware styles
export const useThemeStyles = () => {
  const { theme } = useTheme();
  
  return {
    // Common style generators
    button: (variant: 'primary' | 'secondary' | 'outline' = 'primary') => ({
      padding: `${theme.spacing.sm} ${theme.spacing.md}`,
      borderRadius: theme.borderRadius.md,
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium,
      fontFamily: theme.typography.fontFamily,
      border: 'none',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      ...(variant === 'primary' ? {
        backgroundColor: theme.colors.primary,
        color: '#ffffff'
      } : variant === 'secondary' ? {
        backgroundColor: theme.colors.surface,
        color: theme.colors.text
      } : {
        backgroundColor: 'transparent',
        color: theme.colors.primary,
        border: `1px solid ${theme.colors.border}`
      })
    }),
    
    input: {
      padding: theme.spacing.sm,
      borderRadius: theme.borderRadius.md,
      border: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      fontSize: theme.typography.fontSize.sm,
      fontFamily: theme.typography.fontFamily
    },
    
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      border: `1px solid ${theme.colors.border}`,
      boxShadow: theme.shadows.sm
    },
    
    panel: {
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      fontFamily: theme.typography.fontFamily
    }
  };
};