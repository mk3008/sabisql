/**
 * Loading Spinner Component
 * Provides consistent loading indicators across the application
 */

import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

export interface LoadingSpinnerProps {
  readonly size?: 'sm' | 'md' | 'lg';
  readonly color?: string;
  readonly text?: string;
  readonly inline?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color,
  text,
  inline = false
}) => {
  const { theme } = useTheme();

  const sizeMap = {
    sm: 16,
    md: 24,
    lg: 32
  };

  const spinnerSize = sizeMap[size];
  const spinnerColor = color || theme.colors.primary;

  const spinnerStyles = {
    container: {
      display: inline ? 'inline-flex' : 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column' as const,
      gap: theme.spacing.sm
    },
    spinner: {
      width: spinnerSize,
      height: spinnerSize,
      border: `2px solid ${spinnerColor}20`,
      borderTop: `2px solid ${spinnerColor}`,
      borderRadius: '50%',
      animation: 'spin 1s linear infinite'
    },
    text: {
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.textSecondary,
      fontWeight: theme.typography.fontWeight.medium
    }
  };

  // Add keyframes for spinner animation
  React.useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div style={spinnerStyles.container}>
      <div style={spinnerStyles.spinner} />
      {text && <div style={spinnerStyles.text}>{text}</div>}
    </div>
  );
};