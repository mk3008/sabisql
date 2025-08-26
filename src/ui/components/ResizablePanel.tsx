/**
 * Resizable Panel Component
 * VSCode-like resizable panels with draggable borders
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';

export interface ResizablePanelProps {
  readonly children: React.ReactNode;
  readonly defaultWidth?: number;
  readonly minWidth?: number;
  readonly maxWidth?: number;
  readonly isCollapsed?: boolean;
  readonly onWidthChange?: (width: number) => void;
  readonly position: 'left' | 'right';
  readonly className?: string;
  readonly disabled?: boolean; // Add disabled prop for modal scenarios
}

export const ResizablePanel: React.FC<ResizablePanelProps> = ({
  children,
  defaultWidth = 280,
  minWidth = 200,
  maxWidth = 600,
  isCollapsed = false,
  onWidthChange,
  position,
  className = '',
  disabled = false
}) => {
  const { theme } = useTheme();
  const [width, setWidth] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled) return; // Don't start resizing when disabled
    e.preventDefault();
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
  }, [width, position, disabled]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return;

    const deltaX = position === 'left' 
      ? e.clientX - startXRef.current
      : startXRef.current - e.clientX;
    
    const newWidth = Math.min(
      Math.max(startWidthRef.current + deltaX, minWidth),
      maxWidth
    );

    setWidth(newWidth);
    onWidthChange?.(newWidth);
  }, [isResizing, position, minWidth, maxWidth, onWidthChange]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  const panelStyles = {
    container: {
      display: 'flex',
      flexDirection: position === 'left' ? 'row' as const : 'row-reverse' as const,
      height: '100%',
      width: isCollapsed ? 0 : width,
      minWidth: isCollapsed ? 0 : minWidth,
      maxWidth: isCollapsed ? 0 : maxWidth,
      transition: isCollapsed ? 'width 0.2s ease' : 'none',
      overflow: 'hidden',
      position: 'relative' as const // Ensure proper positioning context
    },
    panel: {
      flex: 1,
      height: '100%',
      backgroundColor: theme.colors.surface,
      borderRight: position === 'left' ? `1px solid ${theme.colors.border}` : 'none',
      borderLeft: position === 'right' ? `1px solid ${theme.colors.border}` : 'none',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column' as const,
      position: 'relative' as const, // Ensure proper stacking context
      zIndex: 1 // Below resizer
    },
    resizer: {
      width: '8px', // 大きくして確実にクリックできるように
      height: '100%',
      backgroundColor: disabled ? 'transparent' : theme.colors.border, // Transparent when disabled
      cursor: disabled ? 'default' : 'col-resize',
      position: 'relative' as const,
      zIndex: disabled ? 1 : 10, // Lower z-index when disabled to go behind modals
      transition: 'background-color 0.2s ease',
      pointerEvents: (disabled ? 'none' : 'all') as 'none' | 'all', // Disable events when disabled
      userSelect: 'none' as const, // Prevent text selection during drag
      flexShrink: 0, // Prevent resizer from shrinking
      opacity: disabled ? 0.3 : 1 // Visual feedback when disabled
    },
    resizerHover: {
      backgroundColor: theme.colors.primary + '40'
    },
    resizerActive: {
      backgroundColor: theme.colors.primary
    }
  };


  if (isCollapsed) {
    return null;
  }

  return (
    <div 
      ref={panelRef}
      style={panelStyles.container}
      className={className}
    >
      <div style={panelStyles.panel}>
        {children}
      </div>
      
      <div
        style={{
          ...panelStyles.resizer,
          ...(isResizing && !disabled ? panelStyles.resizerActive : {})
        }}
        onMouseDown={disabled ? undefined : handleMouseDown}
        onMouseEnter={disabled ? undefined : (e) => {
          if (!isResizing) {
            Object.assign(e.currentTarget.style, panelStyles.resizerHover);
          }
        }}
        onMouseLeave={disabled ? undefined : (e) => {
          if (!isResizing) {
            e.currentTarget.style.backgroundColor = theme.colors.border;
          }
        }}
      />
    </div>
  );
};