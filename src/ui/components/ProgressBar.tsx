/**
 * Progress Bar Component
 * Shows progress for long-running operations
 */

import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

export interface ProgressBarProps {
  readonly value: number; // 0-100
  readonly max?: number;
  readonly color?: string;
  readonly backgroundColor?: string;
  readonly height?: number;
  readonly showLabel?: boolean;
  readonly labelPosition?: 'inside' | 'outside' | 'none';
  readonly animated?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  color,
  backgroundColor,
  height = 8,
  showLabel = false,
  labelPosition = 'outside',
  animated = false
}) => {
  const { theme } = useTheme();

  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
  const progressColor = color || theme.colors.primary;
  const bgColor = backgroundColor || theme.colors.surface;

  const progressStyles = {
    container: {
      display: 'flex',
      flexDirection: labelPosition === 'outside' ? ('column' as const) : ('row' as const),
      alignItems: 'center',
      gap: theme.spacing.sm
    },
    track: {
      width: '100%',
      height: `${height}px`,
      backgroundColor: bgColor,
      borderRadius: `${height / 2}px`,
      overflow: 'hidden',
      border: `1px solid ${theme.colors.border}`,
      position: 'relative' as const
    },
    bar: {
      width: `${percentage}%`,
      height: '100%',
      backgroundColor: progressColor,
      borderRadius: `${height / 2}px`,
      transition: animated ? 'width 0.3s ease' : 'none',
      position: 'relative' as const
    },
    label: {
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium,
      color: theme.colors.text,
      minWidth: '40px',
      textAlign: 'center' as const
    },
    insideLabel: {
      position: 'absolute' as const,
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      fontSize: theme.typography.fontSize.xs,
      fontWeight: theme.typography.fontWeight.semibold,
      color: percentage > 50 ? '#ffffff' : theme.colors.text,
      pointerEvents: 'none' as const
    }
  };

  const labelContent = `${Math.round(percentage)}%`;

  return (
    <div style={progressStyles.container}>
      {showLabel && labelPosition === 'outside' && (
        <div style={progressStyles.label}>{labelContent}</div>
      )}
      
      <div style={progressStyles.track}>
        <div style={progressStyles.bar}>
          {showLabel && labelPosition === 'inside' && (
            <div style={progressStyles.insideLabel}>{labelContent}</div>
          )}
        </div>
      </div>
    </div>
  );
};