/**
 * Query History Panel Component
 * Right panel showing query execution history and favorites
 */

import React, { useState, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';

interface QueryHistoryItem {
  readonly id: string;
  readonly sql: string;
  readonly executedAt: Date;
  readonly duration: number;
  readonly rowCount?: number;
  readonly success: boolean;
  readonly error?: string;
}

export interface QueryHistoryPanelProps {
  readonly history?: readonly QueryHistoryItem[];
  readonly onQuerySelect?: (sql: string) => void;
  readonly onClearHistory?: () => void;
}

export const QueryHistoryPanel: React.FC<QueryHistoryPanelProps> = ({
  history = [],
  onQuerySelect,
  onClearHistory
}) => {
  const { theme } = useTheme();
  const [selectedTab, setSelectedTab] = useState<'history' | 'favorites'>('history');

  const handleQueryClick = useCallback((sql: string) => {
    onQuerySelect?.(sql);
  }, [onQuerySelect]);

  const formatDuration = (ms: number): string => {
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`;
  };

  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString();
  };

  const truncateSql = (sql: string, maxLength: number = 60): string => {
    return sql.length > maxLength ? sql.substring(0, maxLength) + '...' : sql;
  };

  const panelStyles = {
    container: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column' as const,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden'
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 12px',
      borderBottom: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface
    },
    title: {
      fontSize: '0.85em',
      fontWeight: theme.typography.fontWeight.semibold,
      color: theme.colors.text,
      margin: 0
    },
    tabs: {
      display: 'flex',
      borderBottom: `1px solid ${theme.colors.border}`
    },
    tab: {
      flex: 1,
      padding: '6px 12px',
      backgroundColor: 'transparent',
      border: 'none',
      cursor: 'pointer',
      fontSize: '0.8em',
      color: theme.colors.textSecondary,
      transition: 'all 0.2s ease'
    },
    activeTab: {
      color: theme.colors.text,
      borderBottom: `2px solid ${theme.colors.primary}`
    },
    content: {
      flex: 1,
      overflow: 'auto',
      padding: '4px'
    },
    historyItem: {
      padding: '6px 8px',
      margin: '2px 0',
      borderRadius: theme.borderRadius.sm,
      cursor: 'pointer',
      border: `1px solid transparent`,
      transition: 'all 0.2s ease'
    },
    historyItemHover: {
      backgroundColor: theme.colors.accent + '20',
      border: `1px solid ${theme.colors.accent}40`
    },
    sqlText: {
      fontSize: '0.75em',
      fontFamily: 'monospace',
      color: theme.colors.text,
      margin: '0 0 4px 0',
      whiteSpace: 'nowrap' as const,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    metadata: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: '0.7em',
      color: theme.colors.textSecondary
    },
    statusIcon: {
      flexShrink: 0
    },
    clearButton: {
      padding: '4px',
      backgroundColor: 'transparent',
      border: 'none',
      cursor: 'pointer',
      color: theme.colors.textSecondary,
      borderRadius: theme.borderRadius.sm
    },
    emptyState: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      height: '200px',
      color: theme.colors.textSecondary,
      fontSize: '0.8em',
      textAlign: 'center' as const
    }
  };

  return (
    <div style={panelStyles.container}>
      {/* Header */}
      <div style={panelStyles.header}>
        <h3 style={panelStyles.title}>
          <VscIcon name="database" size={16} style={{ marginRight: '6px' }} />
          Query History
        </h3>
        {history.length > 0 && (
          <button
            style={panelStyles.clearButton}
            onClick={onClearHistory}
            title="Clear history"
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = theme.colors.accent + '20';
              e.currentTarget.style.color = theme.colors.text;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = theme.colors.textSecondary;
            }}
          >
            <VscIcon name="close" size={12} />
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={panelStyles.tabs}>
        <button
          style={{
            ...panelStyles.tab,
            ...(selectedTab === 'history' ? panelStyles.activeTab : {})
          }}
          onClick={() => setSelectedTab('history')}
        >
          History
        </button>
        <button
          style={{
            ...panelStyles.tab,
            ...(selectedTab === 'favorites' ? panelStyles.activeTab : {})
          }}
          onClick={() => setSelectedTab('favorites')}
        >
          Favorites
        </button>
      </div>

      {/* Content */}
      <div style={panelStyles.content}>
        {selectedTab === 'history' && (
          <>
            {history.length === 0 ? (
              <div style={panelStyles.emptyState}>
                <VscIcon name="database" size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
                <div>No query history yet</div>
                <div style={{ fontSize: '0.7em', marginTop: '4px' }}>
                  Execute queries to see them here
                </div>
              </div>
            ) : (
              history.map(item => (
                <div
                  key={item.id}
                  style={panelStyles.historyItem}
                  onClick={() => handleQueryClick(item.sql)}
                  onMouseEnter={(e) => {
                    Object.assign(e.currentTarget.style, panelStyles.historyItemHover);
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.border = '1px solid transparent';
                  }}
                >
                  <div style={panelStyles.sqlText}>
                    {truncateSql(item.sql.replace(/\s+/g, ' ').trim())}
                  </div>
                  <div style={panelStyles.metadata}>
                    <div style={panelStyles.statusIcon}>
                      <VscIcon 
                        name={item.success ? "check" : "error"} 
                        size={12} 
                        className={item.success ? "vsc-icon--success" : "vsc-icon--error"}
                      />
                    </div>
                    <span>{formatTime(item.executedAt)}</span>
                    <span>{formatDuration(item.duration)}</span>
                    {item.success && item.rowCount !== undefined && (
                      <span>{item.rowCount} rows</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {selectedTab === 'favorites' && (
          <div style={panelStyles.emptyState}>
            <VscIcon name="star" size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
            <div>No favorite queries yet</div>
            <div style={{ fontSize: '0.7em', marginTop: '4px' }}>
              Star queries to save them here
            </div>
          </div>
        )}
      </div>
    </div>
  );
};