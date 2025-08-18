import React, { useEffect } from 'react';
import { useAppContext } from '../hooks/useAppContext';

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '' }) => {
  const { state, dispatch } = useAppContext();
  const { theme } = state.ui;

  useEffect(() => {
    // Load saved theme on mount
    const savedTheme = localStorage.getItem('zosql-theme') as 'light' | 'dark';
    if (savedTheme && savedTheme !== theme) {
      dispatch({ type: 'UI_SET_THEME', payload: savedTheme });
    }

    // Apply theme class to document
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }, [theme, dispatch]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    dispatch({ type: 'UI_SET_THEME', payload: newTheme });
    
    // Persist theme preference
    localStorage.setItem('zosql-theme', newTheme);
    
    // Apply theme class to document
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(newTheme);
  };

  return (
    <button
      onClick={toggleTheme}
      className={`
        flex items-center justify-center
        w-10 h-10 rounded-lg
        transition-all duration-200
        hover:bg-dark-hover
        focus:outline-none focus:ring-2 focus:ring-primary-600
        ${className}
      `}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
    >
      {theme === 'light' ? (
        // Dark mode icon (when in light mode, show moon)
        <svg
          className="w-5 h-5 text-dark-text-primary"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12.1 22c5.5 0 10-4.5 10-10 0-1.9-.5-3.7-1.4-5.2-.9-1.5-2.1-2.7-3.6-3.6-1.5-.9-3.3-1.4-5.2-1.4-5.5 0-10 4.5-10 10s4.5 10 10 10c.3 0 .6 0 .9-.1.3-.1.6-.1.9-.2.3-.1.6-.2.9-.3.3-.1.6-.3.9-.4.3-.2.6-.3.8-.5.3-.2.5-.4.8-.6.2-.2.5-.4.7-.7.2-.2.4-.5.6-.8.2-.3.3-.5.5-.8.1-.3.3-.6.4-.9.1-.3.2-.6.3-.9.1-.3.1-.6.2-.9.1-.3.1-.6.1-.9z"/>
        </svg>
      ) : (
        // Light mode icon (when in dark mode, show sun)
        <svg
          className="w-5 h-5 text-dark-text-primary"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12 4.5c.3 0 .6-.1.8-.3.2-.2.3-.5.3-.8v-2c0-.3-.1-.6-.3-.8-.2-.2-.5-.3-.8-.3s-.6.1-.8.3c-.2.2-.3.5-.3.8v2c0 .3.1.6.3.8.2.2.5.3.8.3zm7.5 7.5c0-.3-.1-.6-.3-.8-.2-.2-.5-.3-.8-.3h-2c-.3 0-.6.1-.8.3-.2.2-.3.5-.3.8s.1.6.3.8c.2.2.5.3.8.3h2c.3 0 .6-.1.8-.3.2-.2.3-.5.3-.8zm-15 0c0-.3-.1-.6-.3-.8-.2-.2-.5-.3-.8-.3h-2c-.3 0-.6.1-.8.3-.2.2-.3.5-.3.8s.1.6.3.8c.2.2.5.3.8.3h2c.3 0 .6-.1.8-.3.2-.2.3-.5.3-.8zm11.5 6.5c.2 0 .4-.1.6-.2l1.4-1.4c.2-.2.3-.4.3-.6s-.1-.4-.3-.6c-.2-.2-.4-.3-.6-.3s-.4.1-.6.3l-1.4 1.4c-.2.2-.3.4-.3.6s.1.4.3.6c.1.1.3.2.6.2zm-10 0c.2 0 .4-.1.6-.2.2-.2.3-.4.3-.6s-.1-.4-.3-.6l-1.4-1.4c-.2-.2-.4-.3-.6-.3s-.4.1-.6.3c-.2.2-.3.4-.3.6s.1.4.3.6l1.4 1.4c.2.1.4.2.6.2zm5-2c1.7 0 3.1-.6 4.2-1.8s1.8-2.5 1.8-4.2-.6-3.1-1.8-4.2-2.5-1.8-4.2-1.8-3.1.6-4.2 1.8-1.8 2.5-1.8 4.2.6 3.1 1.8 4.2 2.5 1.8 4.2 1.8z"/>
        </svg>
      )}
    </button>
  );
};