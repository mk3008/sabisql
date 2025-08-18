/**
 * Theme Toggle Component
 * Provides theme switching interface with icons
 */

import React from 'react';
import { useTheme, ThemeMode } from '../contexts/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, themeMode, setThemeMode } = useTheme();

  const themeOptions: Array<{ mode: ThemeMode; label: string; icon: string }> = [
    { mode: 'light', label: 'Light', icon: '☀️' },
    { mode: 'dark', label: 'Dark', icon: '🌙' },
    { mode: 'high-contrast', label: 'High Contrast', icon: '🔘' }
  ];

  const currentOption = themeOptions.find(option => option.mode === themeMode)!;

  const toggleStyles = {
    container: {
      position: 'relative' as const,
      display: 'inline-block'
    },
    button: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.sm,
      padding: `${theme.spacing.sm} ${theme.spacing.md}`,
      backgroundColor: theme.colors.surface,
      color: theme.colors.text,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.borderRadius.md,
      cursor: 'pointer',
      fontSize: theme.typography.fontSize.sm,
      fontFamily: theme.typography.fontFamily,
      fontWeight: theme.typography.fontWeight.medium,
      transition: 'all 0.2s ease'
    },
    dropdown: {
      position: 'absolute' as const,
      top: '100%',
      right: 0,
      marginTop: theme.spacing.xs,
      backgroundColor: theme.colors.surface,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.borderRadius.md,
      boxShadow: theme.shadows.md,
      zIndex: 1000,
      minWidth: '150px'
    },
    option: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.sm,
      padding: `${theme.spacing.sm} ${theme.spacing.md}`,
      cursor: 'pointer',
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.text,
      backgroundColor: 'transparent',
      border: 'none',
      width: '100%',
      textAlign: 'left' as const,
      transition: 'background-color 0.2s ease'
    },
    optionActive: {
      backgroundColor: theme.colors.primary,
      color: '#ffffff'
    },
    optionHover: {
      backgroundColor: theme.colors.accent + '20'
    }
  };

  const [isOpen, setIsOpen] = React.useState(false);

  const handleToggle = () => {
    setIsOpen(prev => !prev);
  };

  const handleSelectTheme = (mode: ThemeMode) => {
    setThemeMode(mode);
    setIsOpen(false);
  };

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('[data-theme-toggle]')) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
    
    return undefined;
  }, [isOpen]);

  return (
    <div style={toggleStyles.container} data-theme-toggle>
      <button
        onClick={handleToggle}
        style={toggleStyles.button}
        title="Change theme"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span>{currentOption.icon}</span>
        <span>{currentOption.label}</span>
        <span style={{ 
          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
          transition: 'transform 0.2s ease'
        }}>
          ▼
        </span>
      </button>

      {isOpen && (
        <div style={toggleStyles.dropdown}>
          {themeOptions.map(option => (
            <button
              key={option.mode}
              onClick={() => handleSelectTheme(option.mode)}
              style={{
                ...toggleStyles.option,
                ...(option.mode === themeMode ? toggleStyles.optionActive : {})
              }}
              onMouseEnter={(e) => {
                if (option.mode !== themeMode) {
                  (e.target as HTMLElement).style.backgroundColor = toggleStyles.optionHover.backgroundColor;
                }
              }}
              onMouseLeave={(e) => {
                if (option.mode !== themeMode) {
                  (e.target as HTMLElement).style.backgroundColor = 'transparent';
                }
              }}
            >
              <span>{option.icon}</span>
              <span>{option.label}</span>
              {option.mode === themeMode && (
                <span style={{ marginLeft: 'auto' }}>✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};