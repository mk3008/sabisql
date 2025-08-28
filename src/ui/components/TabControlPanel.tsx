/**
 * Tab Control Panel Component
 * Center panel with tabs for SQL files and split editor/results layout
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import { SqlEditor, SqlEditorRef } from './SqlEditor';
import { QueryResults } from './QueryResults';
import { VerticalResizablePanel } from './VerticalResizablePanel';
interface TabData {
  readonly id: string;
  readonly fileName: string;
  readonly filePath: string;
  readonly content: string;
  readonly modified: boolean;
  readonly queryResult?: QueryResult | null;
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
  readonly onExecuteQuery?: (sql: string) => Promise<QueryResult | null>;
  readonly onFormatQuery?: (sql: string) => Promise<string>;
  readonly onSaveFile?: (filePath: string, content: string) => Promise<void>;
  readonly isExecuting?: boolean;
  readonly readOnly?: boolean;
  readonly selectedFile?: string | null;
  readonly onFileContentLoad?: (filePath: string) => Promise<string>;
  readonly isConnected?: boolean;
  readonly onSelectedFileChange?: (filePath: string | null) => void; // Called when selection should change
  readonly injectedSql?: string | undefined; // SQL to inject into active tab
  readonly onInjectSqlProcessed?: () => void; // Called after injection is processed
  readonly onCurrentSqlChange?: (sql: string) => void; // Called when active tab content changes
}

export const TabControlPanel: React.FC<TabControlPanelProps> = ({
  onExecuteQuery,
  onFormatQuery,
  onSaveFile,
  isExecuting = false,
  selectedFile,
  onFileContentLoad,
  isConnected = false,
  onSelectedFileChange,
  injectedSql,
  onInjectSqlProcessed,
  onCurrentSqlChange
}) => {
  const { theme } = useTheme();
  const [tabs, setTabs] = useState<TabData[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [editorContent, setEditorContent] = useState('-- Welcome to SabiSQL Editor\n-- Select a file from the sidebar or create a new one\n\nSELECT version();');
  const [editorHeight, setEditorHeight] = useState(40); // Editor: 40% of vertical space
  const tabsRef = useRef<TabData[]>([]);
  const lastFileSelectionRef = useRef<string | null>(null);
  const fileSelectionCountRef = useRef<number>(0);
  const sqlEditorRef = useRef<SqlEditorRef>(null);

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
          
          
          // Check if tab already exists using ref
          const existingTab = tabsRef.current.find(tab => tab.filePath === selectedFile);
          if (existingTab) {
            
            // For same file selection, always activate the tab even if it's already active
            // This handles the case where user clicks the same file to re-focus
            if (isSameFile && activeTabId === existingTab.id) {
              // Force re-activation by briefly clearing then setting
              setActiveTabId(null);
              setTimeout(() => {
                setActiveTabId(existingTab.id);
                setEditorContent(existingTab.modified ? existingTab.content : content);
              }, 10);
              return;
            }
            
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
            
            // Ensure selectedFile is synced with the active tab
            if (onSelectedFileChange && selectedFile !== existingTab.filePath) {
              onSelectedFileChange(existingTab.filePath);
            }
          } else {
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
            
            // Ensure selectedFile is synced with the new tab
            if (onSelectedFileChange && selectedFile !== newTab.filePath) {
              onSelectedFileChange(newTab.filePath);
            }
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
  

  // Handle tab selection
  const handleTabSelect = useCallback((tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (tab) {
      setActiveTabId(tabId);
      setEditorContent(tab.content);
      
      // Notify parent about current SQL content change
      onCurrentSqlChange?.(tab.content);
      
      // Update selectedFile immediately to match the tab
      if (onSelectedFileChange) {
        onSelectedFileChange(tab.filePath);
      }
    } else {
      console.warn('Tab not found:', tabId, 'Available tabs:', tabs.map(t => t.id));
    }
  }, [tabs, activeTabId, selectedFile, onSelectedFileChange, onCurrentSqlChange]);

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

    const closedTabIndex = tabs.findIndex(tab => tab.id === tabId);
    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);
    
    // Select another tab if the closed tab was active
    if (activeTabId === tabId) {
      if (newTabs.length > 0) {
        // Select tab at [current index - 1], but not less than 0
        const nextIndex = Math.max(0, closedTabIndex - 1);
        const nextTab = newTabs[nextIndex] || newTabs[0]; // Fallback to first tab
        
        setActiveTabId(nextTab.id);
        setEditorContent(nextTab.content);
        
        // Notify parent to update selectedFile
        if (onSelectedFileChange) {
          onSelectedFileChange(nextTab.filePath);
        }
      } else {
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
    console.log('✏️ EDITOR CHANGE: New content:', JSON.stringify(content));
    console.log('✏️ EDITOR CHANGE: Content length:', content.length);
    console.log('✏️ EDITOR CHANGE: Previous editorContent:', JSON.stringify(editorContent));
    
    setEditorContent(content);
    
    // Notify parent about current SQL content change
    onCurrentSqlChange?.(content);
    
    // Mark tab as modified if content changed
    if (activeTab && content !== activeTab.content) {
      console.log('✏️ EDITOR CHANGE: Marking tab as modified');
      setTabs(prev => prev.map(tab => 
        tab.id === activeTabId 
          ? { ...tab, content, modified: true }
          : tab
      ));
    } else {
      console.log('✏️ EDITOR CHANGE: Tab not marked as modified', { hasActiveTab: !!activeTab, contentSame: activeTab?.content === content });
    }
  }, [activeTab, activeTabId, onCurrentSqlChange, editorContent]);

  // Handle SQL injection from right panel
  useEffect(() => {
    if (injectedSql && activeTabId) {
      // Add the SQL to the end of current editor content with proper spacing
      const currentContent = editorContent.trim();
      const separator = currentContent ? '\n\n' : '';
      const newContent = `${currentContent}${separator}-- Generated query\n${injectedSql}`;
      
      setEditorContent(newContent);
      
      // Mark tab as modified
      setTabs(prev => prev.map(tab => 
        tab.id === activeTabId 
          ? { ...tab, content: newContent, modified: true }
          : tab
      ));

      // Notify parent that injection was processed
      if (onInjectSqlProcessed) {
        onInjectSqlProcessed();
      }
    }
  }, [injectedSql, activeTabId, editorContent, onInjectSqlProcessed]);

  // Handle editor height changes with debounce to prevent infinite loops
  const handleEditorHeightChange = useCallback((height: number) => {
    setEditorHeight(height);
  }, []);

  // Handle resize end - trigger Monaco layout update only when resize is complete
  const handleResizeEnd = useCallback(() => {
    // Small delay to ensure DOM layout is stable after resize ends
    setTimeout(() => {
      if (sqlEditorRef.current) {
        sqlEditorRef.current.layout();
      }
      // Also trigger the global resize event for comprehensive layout update
      window.dispatchEvent(new CustomEvent('monaco-force-layout'));
    }, 50);
  }, []);

  // Handle save
  const handleSave = useCallback(async () => {
    console.log('🔄 HandleSave called:', { activeTab: activeTab?.filePath, hasOnSaveFile: !!onSaveFile, stateContentLength: editorContent.length });
    
    if (activeTab && onSaveFile) {
      try {
        // Get current content directly from Monaco Editor to avoid state timing issues
        const currentContent = sqlEditorRef.current?.getValue() || editorContent;
        console.log('📝 Current content from editor:', JSON.stringify(currentContent));
        console.log('📝 Content length from editor:', currentContent.length);
        
        await onSaveFile(activeTab.filePath, currentContent);
        
        // Update tab content and mark as saved
        setTabs(prev => prev.map(tab => 
          tab.id === activeTabId 
            ? { ...tab, content: currentContent, modified: false }
            : tab
        ));
        
        // Also update the state to keep it in sync
        setEditorContent(currentContent);
        
        console.log('✅ Tab updated after save');
      } catch (error) {
        console.error('❌ Failed to save file:', error);
      }
    } else {
      console.log('⚠️ Save skipped:', { hasActiveTab: !!activeTab, hasOnSaveFile: !!onSaveFile });
    }
  }, [activeTab, activeTabId, editorContent, onSaveFile]);

  // Add Ctrl+S keyboard shortcut
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle Ctrl+S, let other shortcuts pass through
      if (event.ctrlKey && event.key === 's' && !event.shiftKey && !event.altKey) {
        console.log('⌨️ Ctrl+S detected, calling handleSave');
        event.preventDefault();
        event.stopPropagation();
        handleSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleSave]);

  // Handle execute query - Find the correct tab by content matching
  const handleExecuteQuery = async (sql?: string) => {
    if (!onExecuteQuery) {
      console.log('🚀 EXECUTE: onExecuteQuery not available');
      return;
    }
    
    const sqlToExecute = sql || editorContent;
    const latestTabs = tabsRef.current;
    
    if (!isConnected) {
      console.log('🚀 EXECUTE: Database not connected, showing error message');
      console.log('🚀 EXECUTE: isConnected prop value:', isConnected, typeof isConnected);
      // Show error message to user
      const errorMessage = 'ERROR: No database connection\nSTATE: isConnected=false';
      
      // Create a mock error result to display in the results area
      const errorResult = {
        success: false,
        error: errorMessage,
        rows: [],
        rowCount: 0,
        columns: [],
        executionTime: 0,
        command: sqlToExecute
      };
      
      // Update the target tab with error result if we can find it
      const targetTab = latestTabs.find(tab => tab.id === activeTabId);
      if (targetTab) {
        setTabs(prev => prev.map(tab => 
          tab.id === targetTab.id 
            ? { ...tab, queryResult: errorResult }
            : tab
        ));
      }
      return;
    }
    console.log('🚀 EXECUTE: Starting query execution');
    console.log('🚀 EXECUTE: SQL from parameter:', sql ? JSON.stringify(sql) : 'undefined');
    console.log('🚀 EXECUTE: SQL to execute:', JSON.stringify(sqlToExecute));
    console.log('🚀 EXECUTE: SQL length:', sqlToExecute.length);
    
    // Find the tab that matches the SQL content being executed
    const matchingTab = latestTabs.find(tab => 
      sqlToExecute.includes(tab.fileName) || 
      tab.content.substring(0, 100) === sqlToExecute.substring(0, 100)
    );
    
    // Fallback to activeTabId if content matching fails
    const targetTab = matchingTab || latestTabs.find(tab => tab.id === activeTabId);
    
    console.log('🚀 EXECUTE: Target tab:', targetTab?.fileName || 'none found');
    
    if (!targetTab) {
      console.warn('No target tab found for query execution');
      return;
    }
    
    const result = await onExecuteQuery(sqlToExecute);
    
    // Store result in the target tab
    setTabs(prev => prev.map(tab => 
      tab.id === targetTab.id 
        ? { ...tab, queryResult: result }
        : tab
    ));
  };


  const styles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      backgroundColor: theme.colors.background,
      zIndex: 1 // Explicitly set lower z-index to prevent modal conflicts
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
          // Render SQL file tab
          <VerticalResizablePanel
            defaultTopHeight={editorHeight}
            minTopHeight={20}
            maxTopHeight={80}
            onHeightChange={handleEditorHeightChange}
            onResizeEnd={handleResizeEnd}
            className="debug-vertical-resizable-panel"
            topPanel={
              <SqlEditor
                ref={sqlEditorRef}
                initialValue={editorContent}
                value={editorContent}
                onChange={handleEditorChange}
                onExecuteQuery={(sql: string) => handleExecuteQuery(sql)}
                {...(onFormatQuery ? { onFormatQuery } : {})}
                onSaveFile={handleSave}
                isExecuting={isExecuting}
                readOnly={false}
                height="100%" // Full height within top panel container
              />
            }
            bottomPanel={
              <QueryResults
                results={activeTab?.queryResult ?? null}
                isLoading={isExecuting}
              />
            }
          />
        )}
      </div>
    </div>
  );
};