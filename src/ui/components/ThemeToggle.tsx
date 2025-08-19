/**
 * Theme Toggle Component
 * Provides theme switching interface with icons
 */

import React from 'react';
import { useTheme, ThemeMode } from '../contexts/ThemeContext';
import { VscIcon, IconName } from './icons/VscIcon';
import './icons/VscIcon.css';

// Helper function to get appropriate icon for theme mode
const getThemeIcon = (mode: ThemeMode): IconName => {
  switch (mode) {
    case 'light':
      return 'settings'; // Could also use a sun icon if available
    case 'dark':
      return 'settings'; // Could also use a moon icon if available
    case 'auto':
      return 'sync'; // Indicates automatic detection
    default:
      return 'settings';
  }
};

export const ThemeToggle: React.FC = () => {
  const { theme, themeMode, setThemeMode } = useTheme();

  const themeOptions: Array<{ mode: ThemeMode; label: string; iconName: 'settings' | 'settings' | 'settings' }> = [
    { mode: 'light', label: 'Light', iconName: 'settings' },
    { mode: 'dark', label: 'Dark', iconName: 'settings' },
    { mode: 'auto', label: 'Auto', iconName: 'settings' }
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
        <VscIcon 
          name={getThemeIcon(themeMode)} 
          size={16} 
          className="vsc-icon" 
        />
        <span>{currentOption.label}</span>
        <VscIcon 
          name={isOpen ? 'chevron-up' : 'chevron-down'} 
          size={12} 
          className="vsc-icon" 
        />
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
              <VscIcon 
                name={getThemeIcon(option.mode)} 
                size={16} 
                className="vsc-icon" 
              />
              <span>{option.label}</span>
              {option.mode === themeMode && (
                <VscIcon 
                  name="check" 
                  size={14} 
                  className="vsc-icon--success" 
                  style={{ marginLeft: 'auto' }} 
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};