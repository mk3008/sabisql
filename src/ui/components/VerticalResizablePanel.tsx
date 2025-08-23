/**
 * Vertical Resizable Panel Component
 * For resizing panels vertically with draggable horizontal divider
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';

export interface VerticalResizablePanelProps {
  readonly topPanel: React.ReactNode;
  readonly bottomPanel: React.ReactNode;
  readonly defaultTopHeight?: number; // percentage (0-100)
  readonly minTopHeight?: number; // percentage
  readonly maxTopHeight?: number; // percentage
  readonly onHeightChange?: (topHeight: number) => void;
  readonly onResizeEnd?: () => void; // Called when resize operation ends
  readonly className?: string;
}

export const VerticalResizablePanel: React.FC<VerticalResizablePanelProps> = ({
  topPanel,
  bottomPanel,
  defaultTopHeight = 40,
  minTopHeight = 20,
  maxTopHeight = 80,
  onHeightChange,
  onResizeEnd,
  className = ''
}) => {
  const { theme } = useTheme();
  const [topHeight, setTopHeight] = useState(defaultTopHeight);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent event bubbling
    setIsResizing(true);
    startYRef.current = e.clientY;
    startHeightRef.current = topHeight;
  }, [topHeight]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || !containerRef.current) return;

    const containerHeight = containerRef.current.offsetHeight;
    const deltaY = e.clientY - startYRef.current;
    const deltaPercent = (deltaY / containerHeight) * 100;
    
    const newTopHeight = Math.min(
      Math.max(startHeightRef.current + deltaPercent, minTopHeight),
      maxTopHeight
    );

    setTopHeight(newTopHeight);
    onHeightChange?.(newTopHeight);
  }, [isResizing, minTopHeight, maxTopHeight, onHeightChange]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
    if (onResizeEnd) {
      onResizeEnd();
    }
  }, [onResizeEnd]);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  const panelStyles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      width: '100%',
      position: 'relative' as const, // Ensure proper positioning context
      backgroundColor: '#ffcccc' // DEBUG: Red for container
    },
    topPanel: {
      height: `${topHeight}%`,
      minHeight: `${minTopHeight}%`,
      maxHeight: `${maxTopHeight}%`,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column' as const,
      position: 'relative' as const, // Ensure proper stacking context
      zIndex: 1, // Below resizer
      backgroundColor: '#ffffcc' // DEBUG: Yellow for top panel
    },
    resizer: {
      height: '8px', // 大きくして確実にクリックできるように
      width: '100%',
      backgroundColor: '#ff6b6b', // DEBUG: Bright red to make resizer visible
      cursor: 'row-resize',
      position: 'relative' as const,
      zIndex: 99999, // 最高レベルのz-indexで確実に上に表示
      transition: 'background-color 0.2s ease',
      borderTop: `1px solid ${theme.colors.border}`,
      borderBottom: `1px solid ${theme.colors.border}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'all' as const, // Ensure events are captured
      userSelect: 'none' as const, // Prevent text selection during drag
      flexShrink: 0 // Prevent resizer from shrinking
    },
    resizerHandle: {
      width: '30px',
      height: '2px',
      backgroundColor: theme.colors.textSecondary,
      borderRadius: '1px',
      opacity: 0.5,
      transition: 'opacity 0.2s ease'
    },
    resizerHover: {
      backgroundColor: theme.colors.primary + '40'
    },
    resizerActive: {
      backgroundColor: theme.colors.primary
    },
    bottomPanel: {
      flex: 1,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column' as const,
      position: 'relative' as const, // Ensure proper stacking context
      zIndex: 1, // Below resizer
      backgroundColor: '#ccccff' // DEBUG: Blue for bottom panel
    }
  };

  

  return (
    <div 
      ref={containerRef}
      style={panelStyles.container}
      className={className}
    >
      {/* Top Panel */}
      <div style={panelStyles.topPanel}>
        {topPanel}
      </div>
      
      
      {/* Resizer with debug overlay */}
      <div
        style={{
          position: 'relative',
          height: '8px',
          width: '100%'
        }}
      >
        {/* Actual resizer */}
        <div
          style={{
            ...panelStyles.resizer,
            ...(isResizing ? panelStyles.resizerActive : {}),
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0
          }}
          onMouseDown={handleMouseDown}
        onMouseEnter={(e) => {
          if (!isResizing) {
            Object.assign(e.currentTarget.style, panelStyles.resizerHover);
            e.currentTarget.querySelector('div')!.style.opacity = '1';
          }
        }}
        onMouseLeave={(e) => {
          if (!isResizing) {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.querySelector('div')!.style.opacity = '0.5';
          }
        }}
      >
        <div style={panelStyles.resizerHandle} />
      </div>
      </div>

      {/* Bottom Panel */}
      <div style={panelStyles.bottomPanel}>
        {bottomPanel}
      </div>
    </div>
  );
};