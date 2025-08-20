/**
 * Tab Control Panel Component
 * Center panel with tabs for SQL files and split editor/results layout
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import { SqlEditor } from './SqlEditor';
import { QueryResults } from './QueryResults';
// import { ResizablePanel } from './ResizablePanel';

interface TabData {
  readonly id: string;
  readonly fileName: string;
  readonly filePath: string;
  readonly content: string;
  readonly modified: boolean;
}

interface QueryResult {
  readonly rows: readonly Record<string, unknown>[];
  readonly rowCount: number;
  readonly columns: readonly {
    readonly name: string;
    readonly dataType: string;
  }[];
  readonly executionTime: number;
  readonly command?: string;
}

export interface TabControlPanelProps {
  readonly onExecuteQuery?: (sql: string) => Promise<void>;
  readonly onFormatQuery?: (sql: string) => Promise<string>;
  readonly onSaveFile?: (filePath: string, content: string) => Promise<void>;
  readonly queryResults?: QueryResult | null;
  readonly isExecuting?: boolean;
  readonly readOnly?: boolean;
  readonly selectedFile?: string | null;
  readonly onFileContentLoad?: (filePath: string) => Promise<string>;
  readonly isConnected?: boolean;
}

export const TabControlPanel: React.FC<TabControlPanelProps> = ({
  onExecuteQuery,
  onFormatQuery,
  onSaveFile,
  queryResults,
  isExecuting = false,
  readOnly = false,
  selectedFile,
  onFileContentLoad,
  isConnected = false
}) => {
  const { theme } = useTheme();
  const [tabs, setTabs] = useState<TabData[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [editorContent, setEditorContent] = useState('-- Welcome to SabiSQL Editor\n-- Select a file from the sidebar or create a new one\n\nSELECT version();');
  const [panelSizes, setPanelSizes] = useState([30, 70]); // Editor: 30%, Results: 70% - more space for results
  const tabsRef = useRef<TabData[]>([]);

  // Sync tabs with ref
  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  // Load file content when selectedFile changes
  useEffect(() => {
    if (selectedFile && onFileContentLoad) {
      const loadFileContent = async () => {
        try {
          const content = await onFileContentLoad(selectedFile);
          const fileName = selectedFile.split('/').pop() || 'untitled.sql';
          
          // Check if tab already exists using ref
          const existingTab = tabsRef.current.find(tab => tab.filePath === selectedFile);
          if (existingTab) {
            setActiveTabId(existingTab.id);
            // Use existing tab content if modified, otherwise use file content
            setEditorContent(existingTab.modified ? existingTab.content : content);
          } else {
            // Create new tab
            const newTab: TabData = {
              id: `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              fileName,
              filePath: selectedFile,
              content,
              modified: false
            };
            
            setTabs(prev => [...prev, newTab]);
            setActiveTabId(newTab.id);
            setEditorContent(content);
          }
        } catch (error) {
          console.error('Failed to load file content:', error);
        }
      };
      
      loadFileContent();
    }
  }, [selectedFile, onFileContentLoad]); // Remove tabs from dependencies to prevent reload loop

  // Get active tab
  const activeTab = tabs.find(tab => tab.id === activeTabId);

  // Handle tab selection
  const handleTabSelect = useCallback((tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (tab) {
      setActiveTabId(tabId);
      setEditorContent(tab.content);
    }
  }, [tabs]);

  // Handle tab close
  const handleTabClose = useCallback((tabId: string, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }
    
    const tabToClose = tabs.find(tab => tab.id === tabId);
    if (tabToClose?.modified) {
      if (!window.confirm(`${tabToClose.fileName} has unsaved changes. Close anyway?`)) {
        return;
      }
    }

    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);
    
    // Select another tab if the closed tab was active
    if (activeTabId === tabId) {
      const nextTab = newTabs[0];
      if (nextTab) {
        setActiveTabId(nextTab.id);
        setEditorContent(nextTab.content);
      } else {
        setActiveTabId(null);
        setEditorContent('-- No files open\n-- Select a file from the sidebar to begin');
      }
    }
  }, [tabs, activeTabId]);

  // Handle editor content change
  const handleEditorChange = useCallback((content: string) => {
    setEditorContent(content);
    
    // Mark tab as modified if content changed
    if (activeTab && content !== activeTab.content) {
      setTabs(prev => prev.map(tab => 
        tab.id === activeTabId 
          ? { ...tab, modified: true }
          : tab
      ));
    }
  }, [activeTab, activeTabId]);

  // Handle save
  const handleSave = useCallback(async () => {
    if (activeTab && onSaveFile) {
      try {
        await onSaveFile(activeTab.filePath, editorContent);
        
        // Update tab content and mark as saved
        setTabs(prev => prev.map(tab => 
          tab.id === activeTabId 
            ? { ...tab, content: editorContent, modified: false }
            : tab
        ));
      } catch (error) {
        console.error('Failed to save file:', error);
      }
    }
  }, [activeTab, activeTabId, editorContent, onSaveFile]);

  // Handle execute query
  const handleExecuteQuery = useCallback(async () => {
    if (onExecuteQuery) {
      await onExecuteQuery(editorContent);
    }
  }, [onExecuteQuery, editorContent]);



  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      backgroundColor: theme.colors.background
    },
    tabBar: {
      display: 'flex',
      alignItems: 'center',
      borderBottom: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      minHeight: '32px',
      overflow: 'auto'
    },
    tab: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      padding: '6px 12px',
      cursor: 'pointer',
      borderRight: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      color: theme.colors.textSecondary,
      fontSize: '0.8em',
      whiteSpace: 'nowrap' as const,
      minWidth: '100px',
      maxWidth: '200px',
      transition: 'all 0.2s ease'
    },
    tabActive: {
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      borderBottom: `2px solid ${theme.colors.accent}`
    },
    tabIcon: {
      flexShrink: 0,
      color: theme.colors.accent
    },
    tabLabel: {
      flex: 1,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    tabModified: {
      color: theme.colors.warning
    },
    tabClose: {
      padding: '2px',
      backgroundColor: 'transparent',
      border: 'none',
      cursor: 'pointer',
      color: theme.colors.textSecondary,
      borderRadius: theme.borderRadius.sm,
      opacity: 0.7,
      transition: 'all 0.2s ease'
    },
    content: {
      flex: 1,
      overflow: 'hidden'
    },
    emptyState: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: theme.colors.textSecondary,
      fontSize: '0.9em',
      textAlign: 'center' as const,
      padding: '32px'
    }
  };

  return (
    <div style={styles.container}>
      {/* Tab Bar */}
      <div style={styles.tabBar}>
        {tabs.length === 0 ? (
          <div style={{ padding: '6px 12px', color: theme.colors.textSecondary, fontSize: '0.8em' }}>
            No files open
          </div>
        ) : (
          tabs.map(tab => (
            <div
              key={tab.id}
              style={{
                ...styles.tab,
                ...(tab.id === activeTabId ? styles.tabActive : {})
              }}
              onClick={() => handleTabSelect(tab.id)}
              title={tab.filePath}
              onMouseEnter={(e) => {
                if (tab.id !== activeTabId) {
                  e.currentTarget.style.backgroundColor = theme.colors.accent + '10';
                }
              }}
              onMouseLeave={(e) => {
                if (tab.id !== activeTabId) {
                  e.currentTarget.style.backgroundColor = theme.colors.surface;
                }
              }}
            >
              <VscIcon name="file" size={12} style={styles.tabIcon} />
              <span style={styles.tabLabel}>
                {tab.fileName}
                {tab.modified && <span style={styles.tabModified}> •</span>}
              </span>
              <button
                style={styles.tabClose}
                onClick={(e) => handleTabClose(tab.id, e)}
                title="Close tab"
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = theme.colors.error + '20';
                  e.currentTarget.style.color = theme.colors.error;
                  e.currentTarget.style.opacity = '1';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = theme.colors.textSecondary;
                  e.currentTarget.style.opacity = '0.7';
                }}
              >
                <VscIcon name="close" size={10} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Content */}
      <div style={styles.content}>
        {tabs.length === 0 ? (
          <div style={styles.emptyState}>
            <VscIcon name="file" size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
            <div>No files open</div>
            <div style={{ fontSize: '0.8em', marginTop: '8px' }}>
              Select a file from the sidebar to begin editing
            </div>
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            height: '100%' 
          }}>
            {/* SQL Editor Panel - Content-based height */}
            <div style={{ 
              flex: '0 0 auto', // Auto-size based on content
              minHeight: '250px', // Reasonable minimum for editing
              maxHeight: '40vh', // Reasonable maximum height
              // Remove fixed height to allow content-based sizing
              display: 'flex', 
              flexDirection: 'column',
              borderBottom: `1px solid ${theme.colors.border}`,
              overflow: 'hidden',
              // backgroundColor: '#ffcccc' // DEBUG: Red background for SQL Editor Panel - REMOVED
            }}>
              <SqlEditor
                initialValue={editorContent}
                value={editorContent}
                onChange={handleEditorChange}
                onExecuteQuery={isConnected ? handleExecuteQuery : undefined}
                {...(onFormatQuery ? { onFormatQuery } : {})}
                onSaveFile={handleSave}
                isExecuting={isExecuting}
                readOnly={false}
                height="250px" // Fixed smaller height instead of 100%
              />
            </div>

            {/* Query Results Panel */}
            <div style={{ 
              flex: `1 1 ${panelSizes[1]}%`, 
              minHeight: '150px',
              display: 'flex', 
              flexDirection: 'column',
              overflow: 'hidden',
              // backgroundColor: '#ccffcc' // DEBUG: Green background for Query Results Panel - REMOVED
            }}>
              <QueryResults
                results={queryResults ?? null}
                isLoading={isExecuting}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};