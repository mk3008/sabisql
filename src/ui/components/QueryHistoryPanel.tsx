/**
 * Right Panel Component
 * Dynamic right panel with query tools and options based on active tab
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import { apiCall } from '../utils/api';

interface ColumnInfo {
  readonly name: string;
  readonly dataType: string;
}

interface QueryResultMetadata {
  readonly columns: readonly ColumnInfo[];
  readonly rowCount: number;
  readonly executionTime: number;
}

interface FilterConfig {
  readonly filter?: string;
  readonly jsonFilter?: Record<string, Record<string, unknown>>;
}

export interface RightPanelProps {
  readonly activeTabFile?: string | null;
  readonly lastQueryResult?: QueryResultMetadata | null;
  readonly onExecuteQuery?: (sql: string) => void;
  readonly isConnected?: boolean;
  readonly currentSql?: string; // Current SQL content from active tab for filter generation
}

interface SectionProps {
  readonly title: string;
  readonly iconName: string;
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({
  title,
  iconName,
  isExpanded,
  onToggle,
  children
}) => {
  const { theme } = useTheme();

  const sectionStyles = {
    container: {
      borderBottom: `1px solid ${theme.colors.border}`
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 12px',
      cursor: 'pointer',
      backgroundColor: theme.colors.surface,
      borderBottom: isExpanded ? `1px solid ${theme.colors.border}` : 'none',
      transition: 'background-color 0.2s ease'
    },
    headerLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px'
    },
    headerTitle: {
      fontSize: '0.8em',
      fontWeight: theme.typography.fontWeight.semibold,
      color: theme.colors.text,
      textTransform: 'uppercase' as const,
      letterSpacing: '0.5px'
    },
    chevron: {
      color: theme.colors.textSecondary,
      transition: 'transform 0.2s ease',
      transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)'
    },
    content: {
      display: isExpanded ? 'block' : 'none',
      backgroundColor: theme.colors.background,
      overflow: 'hidden'
    }
  };

  return (
    <div style={sectionStyles.container}>
      <div 
        style={sectionStyles.header}
        onClick={onToggle}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = theme.colors.accent + '10';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = theme.colors.surface;
        }}
      >
        <div style={sectionStyles.headerLeft}>
          <VscIcon name="chevron-right" size={12} style={sectionStyles.chevron} />
          <VscIcon name={iconName} size={14} />
          <span style={sectionStyles.headerTitle}>{title}</span>
        </div>
      </div>
      
      <div style={sectionStyles.content}>
        {children}
      </div>
    </div>
  );
};

export const RightPanel: React.FC<RightPanelProps> = ({
  activeTabFile,
  lastQueryResult,
  onExecuteQuery,
  isConnected = false,
  currentSql
}) => {
  const { theme } = useTheme();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['query-tools', 'results-info']) // Both sections expanded by default
  );
  
  const [filterConfig, setFilterConfig] = useState<FilterConfig>({});
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(new Set());
  const [jsonFilterMode, setJsonFilterMode] = useState(false);
  const [isGeneratingFilter, setIsGeneratingFilter] = useState(false);

  const handleSectionToggle = useCallback((sectionId: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  }, []);

  // Load filter configuration when active tab changes
  useEffect(() => {
    const loadFilterConfig = async () => {
      if (!activeTabFile) {
        setFilterConfig({});
        return;
      }

      try {
        const fileName = activeTabFile.split('/').pop()?.replace('.sql', '.json') || '';
        const result = await apiCall<{success: boolean; content?: FilterConfig; error?: string}>(`/api/sql-files/${encodeURIComponent(fileName)}`);
        
        if (result.success && result.content) {
          setFilterConfig(result.content);
        } else {
          setFilterConfig({});
        }
      } catch (error) {
        console.warn('Could not load filter config:', error);
        setFilterConfig({});
      }
    };

    loadFilterConfig();
  }, [activeTabFile]);

  // Save filter configuration when it changes
  const saveFilterConfig = useCallback(async (config: FilterConfig) => {
    if (!activeTabFile) return;

    try {
      const fileName = activeTabFile.split('/').pop()?.replace('.sql', '.json') || '';
      await apiCall(`/api/sql-files/${encodeURIComponent(fileName)}`, config, {
        method: 'PUT'
      });
    } catch (error) {
      console.warn('Could not save filter config:', error);
    }
  }, [activeTabFile]);

  const handleFilterChange = useCallback((filter: string) => {
    const newConfig = { ...filterConfig, filter };
    setFilterConfig(newConfig);
    saveFilterConfig(newConfig);
  }, [filterConfig, saveFilterConfig]);

  const handleColumnToggle = useCallback((columnName: string) => {
    setSelectedColumns(prev => {
      const newSet = new Set(prev);
      if (newSet.has(columnName)) {
        newSet.delete(columnName);
      } else {
        newSet.add(columnName);
      }
      return newSet;
    });
  }, []);

  const handleGenerateQuery = useCallback(() => {
    if (!lastQueryResult?.columns.length || selectedColumns.size === 0) return;

    const columnList = Array.from(selectedColumns).join(', ');
    const baseQuery = `SELECT ${columnList} FROM your_table`;
    const finalQuery = filterConfig.filter 
      ? `${baseQuery}\nWHERE ${filterConfig.filter};`
      : `${baseQuery};`;
    
    onExecuteQuery?.(finalQuery);
  }, [lastQueryResult, selectedColumns, filterConfig.filter, onExecuteQuery]);

  const handleGenerateJsonFilter = useCallback(async () => {
    if (!currentSql || !activeTabFile) {
      console.warn('No SQL content or active file for JSON filter generation');
      return;
    }

    setIsGeneratingFilter(true);
    
    try {
      const response = await apiCall<{
        success: boolean;
        filterConditions?: Record<string, Record<string, unknown>>;
        error?: string;
      }>('/api/sql-parser/generate-filter-conditions', {
        sql: currentSql
      }, {
        method: 'POST'
      });

      if (response.success && response.filterConditions) {
        const newConfig = { 
          ...filterConfig, 
          jsonFilter: response.filterConditions 
        };
        setFilterConfig(newConfig);
        await saveFilterConfig(newConfig);
        
        // Switch to JSON filter mode
        setJsonFilterMode(true);
      } else {
        console.error('Failed to generate filter conditions:', response.error);
      }
    } catch (error) {
      console.error('Error generating JSON filter:', error);
    } finally {
      setIsGeneratingFilter(false);
    }
  }, [currentSql, activeTabFile, filterConfig, saveFilterConfig]);

  const handleJsonFilterChange = useCallback((jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);
      const newConfig = { ...filterConfig, jsonFilter: parsed };
      setFilterConfig(newConfig);
      saveFilterConfig(newConfig);
    } catch (error) {
      // Invalid JSON - update the display but don't save
      console.warn('Invalid JSON filter:', error);
    }
  }, [filterConfig, saveFilterConfig]);

  const panelStyles = {
    container: {
      height: '100%',
      backgroundColor: theme.colors.surface,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'auto'
    },
    emptyState: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      color: theme.colors.textSecondary,
      fontSize: '0.8em',
      textAlign: 'center' as const
    },
    sectionContent: {
      padding: '8px 12px'
    },
    input: {
      width: '100%',
      padding: '6px 8px',
      backgroundColor: theme.colors.background,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.borderRadius.sm,
      color: theme.colors.text,
      fontSize: '0.8em',
      fontFamily: 'monospace'
    },
    label: {
      display: 'block',
      marginBottom: '4px',
      fontSize: '0.75em',
      color: theme.colors.textSecondary,
      fontWeight: theme.typography.fontWeight.medium
    },
    columnList: {
      maxHeight: '200px',
      overflow: 'auto'
    },
    columnItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      padding: '4px 0',
      fontSize: '0.75em',
      color: theme.colors.text
    },
    checkbox: {
      width: '12px',
      height: '12px'
    },
    generateButton: {
      width: '100%',
      padding: '8px 12px',
      backgroundColor: theme.colors.primary,
      color: '#ffffff',
      border: 'none',
      borderRadius: theme.borderRadius.sm,
      cursor: 'pointer',
      fontSize: '0.8em',
      fontWeight: theme.typography.fontWeight.medium,
      marginTop: '8px',
      transition: 'background-color 0.2s ease'
    },
    generateButtonDisabled: {
      backgroundColor: theme.colors.textSecondary,
      cursor: 'not-allowed'
    },
    infoRow: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '4px 0',
      fontSize: '0.75em',
      color: theme.colors.text
    },
    infoLabel: {
      color: theme.colors.textSecondary
    }
  };

  if (!activeTabFile) {
    return (
      <div style={panelStyles.container}>
        <div style={panelStyles.emptyState}>
          <VscIcon name="file" size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
          <div>No file selected</div>
          <div style={{ fontSize: '0.7em', marginTop: '4px' }}>
            Open a SQL file to see query tools
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={panelStyles.container}>
      {/* Query Tools Section */}
      <Section
        title="Query Tools"
        iconName="tools"
        isExpanded={expandedSections.has('query-tools')}
        onToggle={() => handleSectionToggle('query-tools')}
      >
        <div style={panelStyles.sectionContent}>
          {/* Filter Mode Toggle */}
          <div style={{ marginBottom: '8px', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              style={{
                padding: '4px 8px',
                backgroundColor: !jsonFilterMode ? theme.colors.primary : theme.colors.surface,
                color: !jsonFilterMode ? '#ffffff' : theme.colors.text,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.borderRadius.sm,
                cursor: 'pointer',
                fontSize: '0.75em'
              }}
              onClick={() => setJsonFilterMode(false)}
              disabled={!isConnected}
            >
              Text Filter
            </button>
            <button
              style={{
                padding: '4px 8px',
                backgroundColor: jsonFilterMode ? theme.colors.primary : theme.colors.surface,
                color: jsonFilterMode ? '#ffffff' : theme.colors.text,
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.borderRadius.sm,
                cursor: 'pointer',
                fontSize: '0.75em'
              }}
              onClick={() => setJsonFilterMode(true)}
              disabled={!isConnected}
            >
              JSON Filter
            </button>
            {jsonFilterMode && (
              <button
                style={{
                  padding: '4px 8px',
                  backgroundColor: isGeneratingFilter ? theme.colors.textSecondary : theme.colors.accent,
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: theme.borderRadius.sm,
                  cursor: isGeneratingFilter ? 'not-allowed' : 'pointer',
                  fontSize: '0.75em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                onClick={handleGenerateJsonFilter}
                disabled={!isConnected || !currentSql || isGeneratingFilter}
                title="Generate JSON filter from current SQL query"
              >
                {isGeneratingFilter ? (
                  <>
                    <VscIcon name="loading" size={10} />
                    Generating...
                  </>
                ) : (
                  <>
                    <VscIcon name="refresh" size={10} />
                    Generate
                  </>
                )}
              </button>
            )}
          </div>

          {/* Filter Input - Text or JSON based on mode */}
          {jsonFilterMode ? (
            <>
              <label style={panelStyles.label}>
                JSON Search Conditions:
              </label>
              <textarea
                style={{
                  ...panelStyles.input,
                  height: '120px',
                  fontFamily: 'monospace',
                  fontSize: '0.75em',
                  resize: 'vertical'
                }}
                value={filterConfig.jsonFilter ? JSON.stringify(filterConfig.jsonFilter, null, 2) : '{}'}
                onChange={(e) => handleJsonFilterChange(e.target.value)}
                placeholder={'{\n  "column_name": {},\n  "another_column": {}\n}'}
                disabled={!isConnected}
              />
            </>
          ) : (
            <>
              <label style={panelStyles.label}>
                WHERE Filter:
              </label>
              <input
                style={panelStyles.input}
                type="text"
                value={filterConfig.filter || ''}
                onChange={(e) => handleFilterChange(e.target.value)}
                placeholder="e.g., column_name > 100"
                disabled={!isConnected}
              />
            </>
          )}

          {/* Column Selection */}
          {lastQueryResult?.columns && (
            <>
              <label style={{ ...panelStyles.label, marginTop: '12px' }}>
                Select Columns:
              </label>
              <div style={panelStyles.columnList}>
                {lastQueryResult.columns.map(column => (
                  <div key={column.name} style={panelStyles.columnItem}>
                    <input
                      type="checkbox"
                      style={panelStyles.checkbox}
                      checked={selectedColumns.has(column.name)}
                      onChange={() => handleColumnToggle(column.name)}
                      disabled={!isConnected}
                    />
                    <span>{column.name}</span>
                    <span style={{ color: theme.colors.textSecondary, fontSize: '0.7em' }}>
                      ({column.dataType})
                    </span>
                  </div>
                ))}
              </div>

              {/* Generate Query Button */}
              <button
                style={{
                  ...panelStyles.generateButton,
                  ...(selectedColumns.size === 0 || !isConnected ? panelStyles.generateButtonDisabled : {})
                }}
                onClick={handleGenerateQuery}
                disabled={selectedColumns.size === 0 || !isConnected}
                onMouseEnter={(e) => {
                  if (selectedColumns.size > 0 && isConnected) {
                    e.currentTarget.style.backgroundColor = theme.colors.primaryDark || theme.colors.primary;
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedColumns.size > 0 && isConnected) {
                    e.currentTarget.style.backgroundColor = theme.colors.primary;
                  }
                }}
              >
                <VscIcon name="play" size={12} style={{ marginRight: '4px' }} />
                Generate Query ({selectedColumns.size} columns)
              </button>
            </>
          )}
        </div>
      </Section>

      {/* Results Info Section */}
      <Section
        title="Results Info"
        iconName="info"
        isExpanded={expandedSections.has('results-info')}
        onToggle={() => handleSectionToggle('results-info')}
      >
        <div style={panelStyles.sectionContent}>
          {lastQueryResult ? (
            <>
              <div style={panelStyles.infoRow}>
                <span style={panelStyles.infoLabel}>Rows:</span>
                <span>{lastQueryResult.rowCount.toLocaleString()}</span>
              </div>
              <div style={panelStyles.infoRow}>
                <span style={panelStyles.infoLabel}>Columns:</span>
                <span>{lastQueryResult.columns.length}</span>
              </div>
              <div style={panelStyles.infoRow}>
                <span style={panelStyles.infoLabel}>Execution Time:</span>
                <span>{lastQueryResult.executionTime}ms</span>
              </div>
            </>
          ) : (
            <div style={{ ...panelStyles.emptyState, height: 'auto', padding: '16px' }}>
              <div style={{ fontSize: '0.75em', color: theme.colors.textSecondary }}>
                Execute a query to see results info
              </div>
            </div>
          )}
        </div>
      </Section>
    </div>
  );
};