/**
 * Panel Manager Component
 * VSCode-like 3-panel layout with collapsible left and right panels
 */

import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { ResizablePanel } from './ResizablePanel';

export interface PanelManagerProps {
  readonly leftPanel?: React.ReactNode;
  readonly centerPanel: React.ReactNode;
  readonly rightPanel?: React.ReactNode;
  readonly leftPanelDefaultWidth?: number;
  readonly rightPanelDefaultWidth?: number;
  readonly showLeftPanel?: boolean;
  readonly showRightPanel?: boolean;
  readonly onPanelResize?: () => void; // NEW: Callback for panel resize events
  readonly disablePanels?: boolean; // NEW: Disable panel resizing when modals are open
}

export const PanelManager: React.FC<PanelManagerProps> = ({
  leftPanel,
  centerPanel,
  rightPanel,
  leftPanelDefaultWidth = 280,
  rightPanelDefaultWidth = 280,
  showLeftPanel = true,
  showRightPanel = false,
  onPanelResize, // NEW: Panel resize callback
  disablePanels = false // NEW: Disable panel resizing
}) => {
  const { theme } = useTheme();
  
  // Use props directly instead of internal state
  const leftPanelVisible = showLeftPanel;
  const rightPanelVisible = showRightPanel;

  const layoutStyles = {
    container: {
      display: 'flex',
      flexDirection: 'row' as const,
      height: '100%',
      width: '100%',
      overflow: 'hidden',
      zIndex: 1 // Explicitly set lower z-index to prevent modal conflicts
    },
    centerPanel: {
      // Following rules: flex: 1 ensures center panel expands to fill space
      flex: 1,
      height: '100%',
      backgroundColor: theme.colors.background,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden',
      minWidth: 0, // CRITICAL: Allows flex item to shrink below content size
      zIndex: 1 // Explicitly set lower z-index to prevent modal conflicts
    }
  };

  return (
    <div style={layoutStyles.container}>
      {/* Left Panel */}
      {leftPanel && (
        <ResizablePanel
          position="left"
          defaultWidth={leftPanelDefaultWidth}
          isCollapsed={!leftPanelVisible}
          minWidth={200}
          maxWidth={600}
          onWidthChange={() => {
            onPanelResize?.();
          }} // Panel resize callback
          disabled={disablePanels} // Pass disabled state
        >
          {leftPanel}
        </ResizablePanel>
      )}

      {/* Center Panel - This should expand when panels resize */}
      <div style={layoutStyles.centerPanel}>
        {centerPanel}
      </div>

      {/* Right Panel */}
      {rightPanel && (
        <ResizablePanel
          position="right"
          defaultWidth={rightPanelDefaultWidth}
          isCollapsed={!rightPanelVisible}
          minWidth={200}
          maxWidth={600}
          onWidthChange={() => {
            onPanelResize?.();
          }} // Panel resize callback
          disabled={disablePanels} // Pass disabled state
        >
          {rightPanel}
        </ResizablePanel>
      )}
    </div>
  );
};