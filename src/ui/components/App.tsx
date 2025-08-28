/**
 * Main Application Component
 * Root component that orchestrates the SQL Editor interface
 */

import React, { useState, useCallback, useEffect } from 'react';
import { VscIcon } from './icons/VscIcon';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { TabControlPanel } from './TabControlPanel';
import { Sidebar } from './Sidebar';
import { RightPanel } from './QueryHistoryPanel';
import { PanelManager } from './PanelManager';
import { ThemeToggle } from './ThemeToggle';
import { ErrorBoundary } from './ErrorBoundary';
import { AddServerForm } from './AddServerForm';
import { ConnectionConfig } from '@core/entities/connection';
import { apiCall } from '../utils/api';

// Define QueryResult type to match TabControlPanel's interface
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

interface AppState {
  readonly connectionConfig: ConnectionConfig | null;
  readonly isConnected: boolean;
  readonly currentSql: string;
  readonly queryResults: unknown;
  readonly isExecuting: boolean;
  readonly error: string | null;
}

const AppContent: React.FC = () => {
  const { theme } = useTheme();
  const [leftPanelVisible, setLeftPanelVisible] = useState(true);
  const [rightPanelVisible, setRightPanelVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  
  // Modal state for AddServerForm
  const [showAddServerForm, setShowAddServerForm] = useState(false);
  const [editingServer, setEditingServer] = useState<ConnectionConfig | null>(null);
  
  
  const [appState, setAppState] = useState<AppState>({
    connectionConfig: null,
    isConnected: false,
    currentSql: '-- Welcome to SabiSQL Editor\n-- Connect to PostgreSQL and start writing queries\n\nSELECT version();',
    queryResults: null, // Keep for compatibility but no longer used
    isExecuting: false,
    error: null
  });

  // New state for right panel integration
  const [lastQueryResult, setLastQueryResult] = useState<QueryResult | null>(null);
  const [injectedSql, setInjectedSql] = useState<string | null>(null);
  const [currentSql, setCurrentSql] = useState<string>('');

  // Handle connection configuration
  const handleConnect = useCallback(async (config: ConnectionConfig) => {
    try {
      setAppState(prev => ({ ...prev, error: null }));
      
      // Test connection
      const result = await apiCall<{success: boolean; error?: string}>('/api/query/test-connection', config, {
        method: 'POST'
      });
      
      if (result.success) {
        setAppState(prev => ({
          ...prev,
          connectionConfig: config,
          isConnected: true
        }));
      } else {
        throw new Error(result.error || 'Connection test failed');
      }
      
    } catch (error) {
      setAppState(prev => ({
        ...prev,
        error: (error as Error).message,
        isConnected: false
      }));
    }
  }, []);

  // Handle disconnection
  const handleDisconnect = useCallback(() => {
    setAppState(prev => ({
      ...prev,
      connectionConfig: null,
      isConnected: false,
      queryResults: null,
      error: null
    }));
  }, []);

  // Handle AddServerForm modal
  const handleShowAddServerForm = useCallback(() => {
    setEditingServer(null);
    setShowAddServerForm(true);
  }, []);

  const handleEditServer = useCallback((server: ConnectionConfig) => {
    setEditingServer(server);
    setShowAddServerForm(true);
  }, []);

  const handleCloseAddServerForm = useCallback(() => {
    setShowAddServerForm(false);
    setEditingServer(null);
  }, []);

  const handleServerAdded = useCallback(() => {
    // Server list will refresh automatically via ServersList component
  }, []);

  // Handle query execution
  const handleExecuteQuery = useCallback(async (sql: string): Promise<QueryResult | null> => {
    console.log('Execute query called:', { sql, isConnected: appState.isConnected, connectionConfig: appState.connectionConfig });
    
    if (!appState.connectionConfig || !appState.isConnected) {
      console.log('No connection - setting error state');
      setAppState(prev => ({
        ...prev,
        error: 'Please connect to a database first'
      }));
      return null;
    }

    const startTime = Date.now();

    try {
      setAppState(prev => ({
        ...prev,
        isExecuting: true,
        error: null
      }));

      const result = await apiCall<QueryResult & {success: boolean; error?: string}>('/api/query/execute', {
        sql,
        connection: appState.connectionConfig
      }, {
        method: 'POST'
      });
      console.log('Raw response from server:', result);
      const duration = Date.now() - startTime;

      if (result.success) {
        console.log('Query executed successfully:', result);
        
        const queryResult = {
          rows: result.rows,
          rowCount: result.rowCount,
          columns: result.columns,
          executionTime: duration,
          ...(result.command && { command: result.command })
        };

        // Store result for right panel
        setLastQueryResult(queryResult);

        setAppState(prev => ({
          ...prev,
          isExecuting: false
        }));

        // Return the result for tab-specific storage
        return queryResult;
      } else {
        setAppState(prev => ({
          ...prev,
          isExecuting: false
        }));

        throw new Error(result.error || 'Query execution failed');
      }

    } catch (error) {
      console.error('Query execution failed:', error);
      console.error('Error details:', (error as Error).message);
      setAppState(prev => ({
        ...prev,
        error: (error as Error).message,
        isExecuting: false
      }));
      return null;
    }
  }, [appState]);

  // Database-specific SQL formatting using rawsql-ts
  const handleFormatQuery = useCallback(async (sql: string): Promise<string> => {
    try {
      // Use existing sql-formatting-service which implements proper rawsql-ts formatting
      const { createSqlFormattingService } = await import('@core/services/sql-formatting-service');
      
      if (!sql || sql.trim().length === 0) {
        return sql;
      }

      // Get database-specific formatting options
      const preset = appState.connectionConfig?.host?.includes('postgres') || 
                     appState.connectionConfig?.port === 5432 ? 'postgres' :
                     appState.connectionConfig?.port === 3306 ? 'mysql' :
                     appState.connectionConfig?.port === 1433 ? 'sqlserver' : 
                     'postgres'; // Default to postgres

      const formattingService = createSqlFormattingService();
      const result = formattingService.formatSqlForDatabase(sql, preset);

      if (result.success) {
        return result.formattedSql;
      } else {
        console.warn('[SQL_FORMATTING] Formatting failed:', result.error);
        return sql; // Fallback to original SQL
      }
    } catch (error) {
      console.warn('[SQL_FORMATTING] Formatting failed, returning original SQL:', error);
      return sql; // Graceful fallback to original SQL on any error
    }
  }, []);

  // Handle SQL content changes (currently unused but may be needed later)
  // const _handleSqlChange = useCallback((sql: string) => {
  //   setAppState(prev => ({ ...prev, currentSql: sql }));
  // }, []);

  // Clear error
  const handleClearError = useCallback(() => {
    setAppState(prev => ({ ...prev, error: null }));
  }, []);

  // Handle query injection from right panel (Generate button)
  const handleRightPanelExecuteQuery = useCallback((sql: string) => {
    setInjectedSql(sql);
  }, []);

  // Handle injection processed
  const handleInjectSqlProcessed = useCallback(() => {
    setInjectedSql(null);
  }, []);

  // Handle current SQL content change from active tab
  const handleCurrentSqlChange = useCallback((sql: string) => {
    setCurrentSql(sql);
  }, []);

  // Handle file selection from sidebar with smart trigger
  const handleFileSelect = useCallback((file: { path: string }) => {
    console.log('File selection triggered:', file.path, 'Current selectedFile:', selectedFile);
    
    // Always set the selected file - let TabControlPanel handle the logic
    setSelectedFile(file.path);
    
    // For same file selection, add a timestamp to force re-evaluation
    // This is a cleaner approach than clearing and resetting
    if (selectedFile === file.path) {
      console.log('Same file selected, using timestamp trigger');
      // We'll use a different mechanism in TabControlPanel
    }
  }, [selectedFile]);

  // Handle tab-driven file selection changes (when tabs are closed/switched)
  const handleSelectedFileChange = useCallback((filePath: string | null) => {
    console.log('Selected file changed from tab:', filePath);
    setSelectedFile(filePath);
  }, []);

  // Load file content
  const handleFileContentLoad = useCallback(async (filePath: string): Promise<string> => {
    try {
      console.log('📖 LOAD: Starting load for:', filePath);
      
      const fileName = filePath.split('/').pop() || '';
      const result = await apiCall<{success: boolean; content?: string; error?: string}>(`/api/sql-files/${encodeURIComponent(fileName)}`);
      
      console.log('📖 LOAD: API Response:', result);
      
      if (result.success) {
        const content = result.content || '';
        console.log('📖 LOAD: Content loaded:', JSON.stringify(content));
        console.log('📖 LOAD: Content length:', content.length);
        return content;
      } else {
        throw new Error(result.error || 'Failed to load file');
      }
    } catch (error) {
      console.error('❌ LOAD: Error loading file:', error);
      throw error;
    }
  }, []);

  // Handle file save
  const handleFileSave = useCallback(async (filePath: string, content: string) => {
    try {
      console.log('💾 SAVE: Starting save for:', filePath);
      console.log('💾 SAVE: Content being saved:', JSON.stringify(content));
      console.log('💾 SAVE: Content length:', content.length);
      
      const fileName = filePath.split('/').pop() || '';
      const result = await apiCall<{success: boolean; error?: string}>(`/api/sql-files/${encodeURIComponent(fileName)}/content`, {
        content
      }, {
        method: 'PUT'
      });
      
      console.log('📋 SAVE: API Response:', result);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to save file');
      }
      console.log('✅ SAVE: File saved successfully:', fileName);
    } catch (error) {
      console.error('❌ SAVE: Error saving file:', error);
      throw error;
    }
  }, []);

  // Panel toggle handlers
  const handleLeftPanelToggle = useCallback(() => {
    setLeftPanelVisible(prev => !prev);
    // Force Monaco Editor layout update after panel open/close
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('monaco-force-layout'));
    }, 100); // Small delay for DOM layout to complete
  }, []);

  const handleRightPanelToggle = useCallback(() => {
    setRightPanelVisible(prev => !prev);
    // Force Monaco Editor layout update after panel open/close
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('monaco-force-layout'));
    }, 100); // Small delay for DOM layout to complete
  }, []);

  // Window resize handling for Monaco Editor layout updates
  useEffect(() => {
    const handleWindowResize = () => {
      // Debounced layout update for window resize events
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('monaco-force-layout'));
      }, 150); // Slightly longer delay for window resize
    };

    const handleFullscreenChange = () => {
      // Handle F11 fullscreen toggle
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('monaco-force-layout'));
      }, 200); // Longer delay for fullscreen transition
    };

    // Add window resize listener
    window.addEventListener('resize', handleWindowResize);
    
    // Add fullscreen change listener (F11 support)
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange); // Safari
    document.addEventListener('mozfullscreenchange', handleFullscreenChange); // Firefox
    
    return () => {
      window.removeEventListener('resize', handleWindowResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const appStyles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100vh',
      fontFamily: theme.typography.fontFamily,
      backgroundColor: theme.colors.background,
      color: theme.colors.text
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.5rem', // Smaller padding
      borderBottom: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      zIndex: 100
    },
    title: {
      fontSize: theme.typography.fontSize.xl,
      fontWeight: theme.typography.fontWeight.bold,
      margin: 0,
      color: theme.colors.text
    },
    controls: {
      display: 'flex',
      gap: theme.spacing.sm,
      alignItems: 'center'
    },
    panelButton: {
      padding: '4px 6px',
      backgroundColor: 'transparent',
      border: 'none',
      cursor: 'pointer',
      color: theme.colors.textSecondary,
      borderRadius: theme.borderRadius.sm,
      transition: 'all 0.2s ease',
      display: 'flex',
      alignItems: 'center',
      fontSize: '12px'
    },
    panelButtonActive: {
      backgroundColor: theme.colors.accent + '20',
      color: theme.colors.text
    },
    content: {
      flex: 1,
      overflow: 'hidden'
    },
    centerContent: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%'
    },
    editorResultsContainer: {
      display: 'flex',
      flexDirection: 'column' as const,
      flex: 1,
      overflow: 'hidden'
    },
    errorBar: {
      backgroundColor: theme.colors.error,
      color: '#ffffff',
      padding: theme.spacing.sm,
      fontSize: theme.typography.fontSize.sm,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    },
    statusBar: {
      padding: `${theme.spacing.xs} ${theme.spacing.sm}`, // Half the previous padding
      borderTop: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      fontSize: theme.typography.fontSize.sm,
      color: theme.colors.textSecondary,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }
  };

  return (
    <div style={appStyles.container}>
      {/* Header */}
      <header style={appStyles.header}>
        <h1 style={appStyles.title}>SabiSQL Editor</h1>
        <div style={appStyles.controls}>
          <ThemeToggle />
          
          {/* Left Panel Toggle */}
          <button
            style={{
              ...appStyles.panelButton,
              ...(leftPanelVisible ? appStyles.panelButtonActive : {})
            }}
            onClick={handleLeftPanelToggle}
            title={leftPanelVisible ? 'Hide sidebar' : 'Show sidebar'}
            onMouseEnter={(e) => {
              if (!leftPanelVisible) {
                Object.assign(e.currentTarget.style, appStyles.panelButtonActive);
              }
            }}
            onMouseLeave={(e) => {
              if (!leftPanelVisible) {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = theme.colors.textSecondary;
              }
            }}
          >
            <VscIcon name="layout-sidebar-left" size={16} />
          </button>

          {/* Right Panel Toggle */}
          <button
            style={{
              ...appStyles.panelButton,
              ...(rightPanelVisible ? appStyles.panelButtonActive : {})
            }}
            onClick={handleRightPanelToggle}
            title={rightPanelVisible ? 'Hide auxiliary bar' : 'Show auxiliary bar'}
            onMouseEnter={(e) => {
              if (!rightPanelVisible) {
                Object.assign(e.currentTarget.style, appStyles.panelButtonActive);
              }
            }}
            onMouseLeave={(e) => {
              if (!rightPanelVisible) {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = theme.colors.textSecondary;
              }
            }}
          >
            <VscIcon name="layout-sidebar-right" size={16} />
          </button>
        </div>
      </header>

      {/* Error bar */}
      {appState.error && (
        <div style={appStyles.errorBar}>
          <span>Error: {appState.error}</span>
          <button
            onClick={handleClearError}
            style={{
              backgroundColor: 'transparent',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              fontSize: theme.typography.fontSize.lg
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* 3-Panel Layout */}
      <div style={appStyles.content}>
        <PanelManager
          leftPanel={
            <Sidebar
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              currentConnection={appState.connectionConfig}
              isConnected={appState.isConnected}
              onFileSelect={handleFileSelect}
              onShowAddServerForm={handleShowAddServerForm}
              onEditServer={handleEditServer}
              onServerAdded={handleServerAdded}
            />
          }
          centerPanel={
            <div style={appStyles.centerContent}>
              <div style={appStyles.editorResultsContainer}>
                <TabControlPanel
                  onExecuteQuery={handleExecuteQuery}
                  onFormatQuery={handleFormatQuery}
                  onSaveFile={handleFileSave}
                  isExecuting={appState.isExecuting}
                  readOnly={false}
                  selectedFile={selectedFile}
                  onFileContentLoad={handleFileContentLoad}
                  isConnected={appState.isConnected}
                  onSelectedFileChange={handleSelectedFileChange}
                  injectedSql={injectedSql || undefined}
                  onInjectSqlProcessed={handleInjectSqlProcessed}
                  onCurrentSqlChange={handleCurrentSqlChange}
                />
              </div>

              {/* Status bar */}
              <div style={appStyles.statusBar}>
                <span>
                  {appState.isConnected 
                    ? `Connected to ${appState.connectionConfig?.database}@${appState.connectionConfig?.host}`
                    : 'Not connected'
                  }
                </span>
                <span>
                  {/* Row count will be shown per-tab now */}
                </span>
              </div>
            </div>
          }
          rightPanel={
            <RightPanel
              activeTabFile={selectedFile}
              lastQueryResult={lastQueryResult}
              onExecuteQuery={handleRightPanelExecuteQuery}
              isConnected={appState.isConnected}
              currentSql={currentSql}
            />
          }
          leftPanelDefaultWidth={280}
          rightPanelDefaultWidth={300}
          showLeftPanel={leftPanelVisible}
          showRightPanel={rightPanelVisible}
          disablePanels={false} // No longer need to disable panels
          onPanelResize={() => {
            // Force re-layout of all Monaco editors via custom event
            window.dispatchEvent(new CustomEvent('monaco-force-layout'));
          }}
        />
      </div>

      {/* AddServerForm Modal - Rendered as React Portal for z-index safety */}
      <AddServerForm
        isVisible={showAddServerForm}
        onClose={handleCloseAddServerForm}
        onServerAdded={handleServerAdded}
        editingServer={editingServer}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" persistTheme={true}>
        <AppContent />
      </ThemeProvider>
    </ErrorBoundary>
  );
};
