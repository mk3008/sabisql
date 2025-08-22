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
  readonly onSelectedFileChange?: (filePath: string | null) => void; // Called when selection should change
}

export const TabControlPanel: React.FC<TabControlPanelProps> = ({
  onExecuteQuery,
  onFormatQuery,
  onSaveFile,
  queryResults,
  isExecuting = false,
  selectedFile,
  onFileContentLoad,
  isConnected = false,
  onSelectedFileChange
}) => {
  const { theme } = useTheme();
  const [tabs, setTabs] = useState<TabData[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [editorContent, setEditorContent] = useState('-- Welcome to SabiSQL Editor\n-- Select a file from the sidebar or create a new one\n\nSELECT version();');
  const [panelSizes] = useState([30, 70]); // Editor: 30%, Results: 70% - more space for results
  const tabsRef = useRef<TabData[]>([]);
  const lastFileSelectionRef = useRef<string | null>(null);
  const fileSelectionCountRef = useRef<number>(0);

  // Sync tabs with ref
  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  // Load file content when selectedFile changes
  useEffect(() => {
    if (selectedFile && onFileContentLoad) {
      // Track file selection to handle same file clicks
      const isSameFile = lastFileSelectionRef.current === selectedFile;
      lastFileSelectionRef.current = selectedFile;
      fileSelectionCountRef.current += 1;
      
      const loadFileContent = async () => {
        try {
          const content = await onFileContentLoad(selectedFile);
          const fileName = selectedFile.split('/').pop() || 'untitled.sql';
          
          console.log('Processing file selection:', fileName, 'Count:', fileSelectionCountRef.current, 'Same file:', isSameFile, 'Current active tab:', activeTabId);
          
          // Check if tab already exists using ref
          const existingTab = tabsRef.current.find(tab => tab.filePath === selectedFile);
          if (existingTab) {
            console.log('Tab already exists:', existingTab.id, existingTab.fileName);
            
            // For same file selection, always activate the tab even if it's already active
            // This handles the case where user clicks the same file to re-focus
            if (isSameFile && activeTabId === existingTab.id) {
              console.log('Same file clicked, re-activating tab:', existingTab.id);
              // Force re-activation by briefly clearing then setting
              setActiveTabId(null);
              setTimeout(() => {
                setActiveTabId(existingTab.id);
                setEditorContent(existingTab.modified ? existingTab.content : content);
              }, 10);
              return;
            }
            
            console.log('Activating existing tab:', existingTab.id);
            const contentToUse = existingTab.modified ? existingTab.content : content;
            
            // Update tab content if file was modified on disk and tab wasn't modified
            if (!existingTab.modified && existingTab.content !== content) {
              setTabs(prev => prev.map(tab => 
                tab.id === existingTab.id 
                  ? { ...tab, content }
                  : tab
              ));
            }
            
            setActiveTabId(existingTab.id);
            setEditorContent(contentToUse);
          } else {
            console.log('Creating new tab for:', fileName);
            // Create new tab
            const newTab: TabData = {
              id: `tab_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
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
  }, [selectedFile, onFileContentLoad]); // Remove activeTabId from dependencies to prevent loops

  // Get active tab
  const activeTab = tabs.find(tab => tab.id === activeTabId);

  // Handle tab selection with debugging
  const handleTabSelect = useCallback((tabId: string) => {
    console.log('Tab selection requested:', tabId);
    const tab = tabs.find(t => t.id === tabId);
    if (tab) {
      console.log('Tab found, activating:', tab.fileName);
      setActiveTabId(tabId);
      setEditorContent(tab.content);
    } else {
      console.warn('Tab not found:', tabId, 'Available tabs:', tabs.map(t => t.id));
    }
  }, [tabs]);

  // Handle tab close with debugging
  const handleTabClose = useCallback((tabId: string, event?: React.MouseEvent) => {
    if (event) {
      event.stopPropagation();
    }
    
    const tabToClose = tabs.find(tab => tab.id === tabId);
    console.log('Closing tab:', tabToClose?.fileName, 'ID:', tabId);
    
    if (tabToClose?.modified) {
      if (!window.confirm(`${tabToClose.fileName} has unsaved changes. Close anyway?`)) {
        return;
      }
    }

    const closedTabIndex = tabs.findIndex(tab => tab.id === tabId);
    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);
    
    // Select another tab if the closed tab was active
    if (activeTabId === tabId) {
      if (newTabs.length > 0) {
        // Select tab at [current index - 1], but not less than 0
        const nextIndex = Math.max(0, closedTabIndex - 1);
        const nextTab = newTabs[nextIndex] || newTabs[0]; // Fallback to first tab
        
        console.log('Selecting next tab after close:', nextTab.fileName, 'Index:', nextIndex);
        setActiveTabId(nextTab.id);
        setEditorContent(nextTab.content);
        
        // Notify parent to update selectedFile
        if (onSelectedFileChange) {
          onSelectedFileChange(nextTab.filePath);
        }
      } else {
        console.log('No tabs remaining, clearing selection');
        setActiveTabId(null);
        setEditorContent('-- No files open\n-- Select a file from the sidebar to begin');
        
        // Notify parent to clear selectedFile
        if (onSelectedFileChange) {
          onSelectedFileChange(null);
        }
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
                {...(isConnected && { onExecuteQuery: () => handleExecuteQuery() })}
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