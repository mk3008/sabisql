/**
 * Main Application Component
 * Root component that orchestrates the SQL Editor interface
 */

import React, { useState, useCallback } from 'react';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { SqlEditor } from './SqlEditor';
import { QueryResults } from './QueryResults';
import { ConnectionPanel } from './ConnectionPanel';
import { ThemeToggle } from './ThemeToggle';
import { ErrorBoundary } from './ErrorBoundary';
import { ConnectionConfig } from '@core/entities/connection';

interface AppState {
  readonly connectionConfig: ConnectionConfig | null;
  readonly isConnected: boolean;
  readonly currentSql: string;
  readonly queryResults: any;
  readonly isExecuting: boolean;
  readonly error: string | null;
}

const AppContent: React.FC = () => {
  const { theme } = useTheme();
  
  const [appState, setAppState] = useState<AppState>({
    connectionConfig: null,
    isConnected: false,
    currentSql: '-- Welcome to SabiSQL Editor\n-- Connect to PostgreSQL and start writing queries\n\nSELECT version();',
    queryResults: null,
    isExecuting: false,
    error: null
  });

  // Handle connection configuration
  const handleConnect = useCallback(async (config: ConnectionConfig) => {
    try {
      setAppState(prev => ({ ...prev, error: null }));
      
      // Test connection
      const response = await fetch('/api/query/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connection: config })
      });
      
      const result = await response.json();
      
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

  // Handle query execution
  const handleExecuteQuery = useCallback(async (sql: string) => {
    if (!appState.connectionConfig || !appState.isConnected) {
      setAppState(prev => ({
        ...prev,
        error: 'Please connect to a database first'
      }));
      return;
    }

    try {
      setAppState(prev => ({
        ...prev,
        isExecuting: true,
        error: null
      }));

      const response = await fetch('/api/query/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sql,
          connection: appState.connectionConfig
        })
      });

      const result = await response.json();

      if (result.success) {
        setAppState(prev => ({
          ...prev,
          queryResults: result.result,
          isExecuting: false
        }));
      } else {
        throw new Error(result.error || 'Query execution failed');
      }

    } catch (error) {
      setAppState(prev => ({
        ...prev,
        error: (error as Error).message,
        isExecuting: false
      }));
    }
  }, [appState.connectionConfig, appState.isConnected]);

  // Handle query formatting
  const handleFormatQuery = useCallback(async (sql: string): Promise<string> => {
    try {
      const response = await fetch('/api/sql-parser/format', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      });

      const result = await response.json();
      
      if (result.success && result.result.success) {
        return result.result.formattedSql;
      } else {
        throw new Error(result.result?.errors?.join(', ') || 'Formatting failed');
      }
      
    } catch (error) {
      console.error('SQL formatting failed:', error);
      return sql; // Return original SQL if formatting fails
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
      padding: theme.spacing.md,
      borderBottom: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface
    },
    title: {
      fontSize: theme.typography.fontSize.xl,
      fontWeight: theme.typography.fontWeight.bold,
      margin: 0,
      color: theme.colors.text
    },
    controls: {
      display: 'flex',
      gap: theme.spacing.md,
      alignItems: 'center'
    },
    content: {
      display: 'flex',
      flex: 1,
      overflow: 'hidden'
    },
    sidebar: {
      width: '300px',
      borderRight: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      display: 'flex',
      flexDirection: 'column' as const
    },
    main: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column' as const,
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
      padding: `${theme.spacing.sm} ${theme.spacing.md}`,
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
          {appState.isConnected && (
            <button
              onClick={handleDisconnect}
              style={{
                padding: `${theme.spacing.sm} ${theme.spacing.md}`,
                backgroundColor: theme.colors.error,
                color: '#ffffff',
                border: 'none',
                borderRadius: theme.borderRadius.md,
                cursor: 'pointer',
                fontSize: theme.typography.fontSize.sm
              }}
            >
              Disconnect
            </button>
          )}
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

      <div style={appStyles.content}>
        {/* Sidebar */}
        <aside style={appStyles.sidebar}>
          <ConnectionPanel
            connectionConfig={appState.connectionConfig}
            isConnected={appState.isConnected}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
          />
        </aside>

        {/* Main content */}
        <main style={appStyles.main}>
          <div style={{ flex: '1 1 50%', minHeight: 0 }}>
            <SqlEditor
              initialValue={appState.currentSql}
              onExecuteQuery={handleExecuteQuery}
              onFormatQuery={handleFormatQuery}
              onSaveFile={(content) => console.log('Save file:', content)}
              isExecuting={appState.isExecuting}
              readOnly={!appState.isConnected}
              height={300}
            />
          </div>
          
          <div style={{ flex: '1 1 50%', minHeight: 0, borderTop: `1px solid ${theme.colors.border}` }}>
            <QueryResults
              results={appState.queryResults}
              isLoading={appState.isExecuting}
            />
          </div>
        </main>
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
          {appState.queryResults?.rowCount !== undefined 
            ? `${appState.queryResults.rowCount} rows`
            : ''
          }
        </span>
      </div>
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