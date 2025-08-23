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
}

export const ResizablePanel: React.FC<ResizablePanelProps> = ({
  children,
  defaultWidth = 280,
  minWidth = 200,
  maxWidth = 600,
  isCollapsed = false,
  onWidthChange,
  position,
  className = ''
}) => {
  const { theme } = useTheme();
  const [width, setWidth] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    console.log('ResizablePanel: handleMouseDown - drag started', {
      clientX: e.clientX,
      width: width,
      position: position
    });
    e.preventDefault();
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
  }, [width, position]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return;

    const deltaX = position === 'left' 
      ? e.clientX - startXRef.current
      : startXRef.current - e.clientX;
    
    const newWidth = Math.min(
      Math.max(startWidthRef.current + deltaX, minWidth),
      maxWidth
    );

    console.log('ResizablePanel: handleMouseMove - dragging', {
      deltaX: deltaX,
      position: position,
      newWidth: newWidth
    });

    setWidth(newWidth);
    onWidthChange?.(newWidth);
  }, [isResizing, position, minWidth, maxWidth, onWidthChange]);

  const handleMouseUp = useCallback(() => {
    console.log('ResizablePanel: handleMouseUp - resize ended');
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
      backgroundColor: theme.colors.border, // Normal border color
      cursor: 'col-resize',
      position: 'relative' as const,
      zIndex: 1000, // 高いz-indexで確実に上に表示
      transition: 'background-color 0.2s ease',
      pointerEvents: 'all' as const, // Ensure events are captured
      userSelect: 'none' as const, // Prevent text selection during drag
      flexShrink: 0 // Prevent resizer from shrinking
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
          ...(isResizing ? panelStyles.resizerActive : {})
        }}
        onMouseDown={handleMouseDown}
        onMouseEnter={(e) => {
          console.log('ResizablePanel: resizer mouse enter');
          if (!isResizing) {
            Object.assign(e.currentTarget.style, panelStyles.resizerHover);
          }
        }}
        onMouseLeave={(e) => {
          console.log('ResizablePanel: resizer mouse leave');
          if (!isResizing) {
            e.currentTarget.style.backgroundColor = 'transparent';
          }
        }}
      />
    </div>
  );
};