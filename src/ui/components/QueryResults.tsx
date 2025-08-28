/**
 * Query Results Component
 * Displays SQL query results in tabular format with export functionality
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';

// CSS for spinner animation
if (typeof document !== 'undefined' && !document.getElementById('spinner-styles')) {
  const style = document.createElement('style');
  style.id = 'spinner-styles';
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}

export interface QueryResultsProps {
  readonly results: {
    readonly rows: readonly Record<string, unknown>[];
    readonly rowCount: number;
    readonly columns: readonly {
      readonly name: string;
      readonly dataType: string;
    }[];
    readonly executionTime: number;
    readonly command?: string;
    readonly success?: boolean;
    readonly error?: string;
  } | null;
  readonly isLoading?: boolean;
  readonly maxRowsDisplay?: number;
}

export const QueryResults: React.FC<QueryResultsProps> = ({
  results,
  isLoading = false,
  maxRowsDisplay = 1000
}) => {
  const { theme } = useTheme();
  const [currentPage, setCurrentPage] = useState(0);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [selectedRowIndex, setSelectedRowIndex] = useState<number | null>(null);
  const [selectedCellPosition, setSelectedCellPosition] = useState<{ row: number; column: string } | null>(null);
  const [hoveredRowIndex, setHoveredRowIndex] = useState<number | null>(null);
  
  const pageSize = 50;

  // Reset selection when results change (optimize to prevent unnecessary resets)
  const prevResultsRef = React.useRef(results);
  useEffect(() => {
    // Only reset if results actually changed structurally, not just reference
    if (results !== prevResultsRef.current && results !== null) {
      const prevRows = prevResultsRef.current?.rows;
      const currentRows = results?.rows;
      
      // Reset only if row count changed or first load
      if (!prevRows || prevRows.length !== currentRows?.length) {
        setSelectedRowIndex(null);
        setSelectedCellPosition(null);
        setHoveredRowIndex(null);
        setCurrentPage(0);
      }
      
      prevResultsRef.current = results;
    }
  }, [results]);

  // Sort and paginate data
  const processedData = useMemo(() => {
    if (!results?.rows) return { data: [], totalPages: 0 };

    const data = [...results.rows];

    // Apply sorting
    if (sortColumn) {
      data.sort((a, b) => {
        const aVal = a[sortColumn];
        const bVal = b[sortColumn];
        
        if (aVal === null && bVal === null) return 0;
        if (aVal === null) return sortDirection === 'asc' ? -1 : 1;
        if (bVal === null) return sortDirection === 'asc' ? 1 : -1;
        
        const comparison = (aVal ?? '') < (bVal ?? '') ? -1 : (aVal ?? '') > (bVal ?? '') ? 1 : 0;
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }

    // Apply pagination
    const totalPages = Math.ceil(Math.min(data.length, maxRowsDisplay) / pageSize);
    const startIndex = currentPage * pageSize;
    const endIndex = Math.min(startIndex + pageSize, maxRowsDisplay);
    const pageData = data.slice(startIndex, endIndex);

    return { data: pageData, totalPages, totalRows: data.length };
  }, [results?.rows, sortColumn, sortDirection, currentPage, maxRowsDisplay]);

  const handleSort = (columnName: string) => {
    if (sortColumn === columnName) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnName);
      setSortDirection('asc');
    }
    setCurrentPage(0);
    setSelectedRowIndex(null); // ソート時に選択をクリア
    setSelectedCellPosition(null); // ソート時にセル選択もクリア
  };

  const handleRowSelect = (globalRowIndex: number) => {
    setSelectedRowIndex(prevSelected => 
      prevSelected === globalRowIndex ? null : globalRowIndex
    );
    setSelectedCellPosition(null); // 行選択時にセル選択をクリア
  };

  const handleCellSelect = (globalRowIndex: number, columnName: string) => {
    console.log('Cell selected:', globalRowIndex, columnName);
    setSelectedCellPosition(prevSelected => 
      prevSelected?.row === globalRowIndex && prevSelected?.column === columnName 
        ? null 
        : { row: globalRowIndex, column: columnName }
    );
    setSelectedRowIndex(null); // セル選択時に行選択をクリア
  };

  // 選択されたセルが最初の列（データ列の最初）かどうかを判定
  const isFirstColumn = () => {
    if (!selectedCellPosition || !results?.rows?.length) return false;
    const firstColumnName = results.columns?.length 
      ? (typeof results.columns[0] === 'string' ? results.columns[0] : results.columns[0].name)
      : Object.keys(results.rows[0])[0];
    return selectedCellPosition.column === firstColumnName;
  };

  const handleExportCSV = () => {
    if (!results?.rows || results.rows.length === 0 || isLoading) return;

    const columns = results.columns?.length ? results.columns.map(col => col.name) : Object.keys(results.rows[0]);
    const csvContent = [
      columns.join(','),
      ...results.rows.map(row =>
        columns.map(col => {
          const value = row[col];
          if (value === null) return '';
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return String(value);
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query_results_${new Date().toISOString().slice(0, 19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    if (!results?.rows || results.rows.length === 0 || isLoading) return;

    const jsonContent = JSON.stringify(results.rows, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query_results_${new Date().toISOString().slice(0, 19)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const resultsStyles = useMemo(() => ({
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      backgroundColor: theme.colors.background,
      transition: 'opacity 0.2s ease-in-out'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0.5rem', // Smaller padding
      borderBottom: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface
    },
    title: {
      fontSize: '0.85em', // Same size as Servers title
      fontWeight: theme.typography.fontWeight.semibold,
      color: theme.colors.text,
      margin: 0
    },
    actions: {
      display: 'flex',
      gap: theme.spacing.sm
    },
    button: {
      display: 'flex',
      alignItems: 'center',
      gap: '4px', // Same as SqlEditor buttons
      padding: '4px 6px', // Same as SqlEditor buttons  
      margin: 0,
      borderRadius: '3px', // Same as SqlEditor buttons
      backgroundColor: theme.colors.background, // Same as SqlEditor buttons
      color: theme.colors.text,
      border: `1px solid ${theme.colors.border}`,
      cursor: 'pointer',
      fontSize: '12px', // Same as SqlEditor buttons
      fontWeight: 'medium', // Same as SqlEditor buttons
      transition: 'all 0.2s ease'
    },
    content: {
      flex: 1,
      overflow: 'hidden',
      position: 'relative' as const
    },
    tableContainer: {
      height: '100%',
      overflow: 'auto',
      border: `1px solid ${theme.colors.border}`
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse' as const,
      fontSize: theme.typography.fontSize.sm,
      fontFamily: theme.typography.fontFamily,
      tableLayout: 'auto' as const
    },
    headerCell: {
      padding: `${theme.spacing.xs} ${theme.spacing.md}`,
      backgroundColor: theme.colors.surface,
      color: theme.colors.text,
      fontWeight: theme.typography.fontWeight.semibold,
      borderTop: `1px solid ${theme.colors.border}`,
      borderRight: `1px solid ${theme.colors.border}`,
      borderBottom: `1px solid ${theme.colors.border}`,
      borderLeft: `1px solid ${theme.colors.border}`,
      position: 'sticky' as const,
      top: 0,
      cursor: 'pointer',
      userSelect: 'none' as const,
      whiteSpace: 'nowrap' as const,
      width: 'auto'
    },
    cell: {
      padding: `${theme.spacing.xs} ${theme.spacing.md}`,
      border: `1px solid ${theme.colors.border}`,
      color: theme.colors.text,
      maxWidth: '300px',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap' as const,
      width: 'auto'
    },
    rowNumberHeaderCell: {
      padding: `${theme.spacing.xs} ${theme.spacing.md}`,
      backgroundColor: theme.colors.surface,
      color: theme.colors.text,
      fontWeight: theme.typography.fontWeight.semibold,
      borderTop: `1px solid ${theme.colors.border}`,
      borderRight: `1px solid ${theme.colors.border}`,
      borderBottom: `1px solid ${theme.colors.border}`,
      borderLeft: `1px solid ${theme.colors.border}`,
      position: 'sticky' as const,
      top: 0,
      width: '60px',
      minWidth: '60px',
      textAlign: 'center' as const,
      userSelect: 'none' as const
    },
    rowNumberCell: {
      padding: `${theme.spacing.xs} ${theme.spacing.md}`,
      border: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface,
      color: theme.colors.textSecondary,
      width: '60px',
      minWidth: '60px',
      textAlign: 'center' as const,
      cursor: 'pointer',
      userSelect: 'none' as const,
      fontFamily: 'monospace',
      fontSize: theme.typography.fontSize.sm
    },
    rowNumberCellSelected: {
      backgroundColor: theme.colors.accent,
      color: '#ffffff',
      fontWeight: theme.typography.fontWeight.semibold
    },
    selectedRow: {
      backgroundColor: theme.colors.accentBackground,
      borderBottom: `1px solid ${theme.colors.accent}`
    },
    dummyHeaderCell: {
      padding: 0,
      backgroundColor: theme.colors.surface,
      border: `1px solid ${theme.colors.border}`,
      position: 'sticky' as const,
      top: 0,
      width: '100%',
      minWidth: '50px'
    },
    dummyCell: {
      padding: 0,
      border: `1px solid ${theme.colors.border}`,
      width: '100%',
      minWidth: '50px'
    },
    hoveredRow: {
      backgroundColor: theme.colors.accentBackground
    },
    selectedCell: {
      backgroundColor: theme.colors.accentBackground,
      boxShadow: `inset 0 0 0 1px ${theme.colors.accent}`,
      outline: 'none',
      position: 'relative' as const
    },
    highlightedRowHeader: {
      boxShadow: `inset 0 -1px 0 ${theme.colors.accent}`,
      fontWeight: theme.typography.fontWeight.semibold
    },
    highlightedColumnHeader: {
      boxShadow: `inset 0 -1px 0 ${theme.colors.accent}`,
      fontWeight: theme.typography.fontWeight.semibold
    },
    pagination: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: theme.spacing.md,
      borderTop: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface
    },
    loadingOverlay: {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.colors.background + 'CC', // より透明に
      backdropFilter: 'blur(2px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: theme.typography.fontSize.lg,
      fontWeight: theme.typography.fontWeight.medium,
      color: theme.colors.text,
      transition: 'opacity 0.3s ease-in-out',
      zIndex: 10
    },
    emptyState: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      color: theme.colors.textSecondary,
      fontSize: theme.typography.fontSize.lg
    }
  }), [theme]);

  const formatCellValue = (value: unknown): string => {
    if (value === null) return '(null)';
    if (value === undefined) return '(undefined)';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const getSortIcon = (columnName: string): string => {
    if (sortColumn !== columnName) return '⇅';
    return sortDirection === 'asc' ? '↑' : '↓';
  };

  return (
    <div style={resultsStyles.container}>
      <div style={resultsStyles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.sm }}>
          <h2 style={resultsStyles.title}>Query Results</h2>
          {isLoading && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              color: theme.colors.accent,
              fontSize: theme.typography.fontSize.sm 
            }}>
              <div style={{
                width: '12px',
                height: '12px',
                border: `2px solid ${theme.colors.accent}`,
                borderTop: '2px solid transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              Executing...
            </div>
          )}
        </div>
        <div style={resultsStyles.actions}>
          <button 
            onClick={handleExportCSV} 
            disabled={!results || results.rows.length === 0 || isLoading}
            style={{
              ...resultsStyles.button,
              opacity: (!results || results.rows.length === 0 || isLoading) ? 0.5 : 1,
              cursor: (!results || results.rows.length === 0 || isLoading) ? 'not-allowed' : 'pointer'
            }}
          >
            Export CSV
          </button>
          <button 
            onClick={handleExportJSON} 
            disabled={!results || results.rows.length === 0 || isLoading}
            style={{
              ...resultsStyles.button,
              opacity: (!results || results.rows.length === 0 || isLoading) ? 0.5 : 1,
              cursor: (!results || results.rows.length === 0 || isLoading) ? 'not-allowed' : 'pointer'
            }}
          >
            Export JSON
          </button>
        </div>
      </div>

      <div style={resultsStyles.content}>
        {/* メインコンテンツエリア */}
        <div style={{ 
          height: '100%'
        }}>
          {!results && (
            <div style={resultsStyles.emptyState}>
              <div style={{ fontSize: '3rem', marginBottom: theme.spacing.md }}>📊</div>
              <div>Execute a query to see results</div>
            </div>
          )}

          {results && results.success === false && results.error && (
            <div style={resultsStyles.emptyState}>
              <pre style={{ 
                margin: 0,
                padding: theme.spacing.sm,
                backgroundColor: 'transparent',
                border: `1px solid ${theme.colors.border}`,
                borderRadius: theme.borderRadius.sm,
                color: theme.colors.error,
                whiteSpace: 'pre-wrap',
                userSelect: 'text',
                fontSize: theme.typography.fontSize.sm
              }}>
{results.error}
              </pre>
            </div>
          )}

          {results && results.success !== false && results.rows.length === 0 && (
            <div style={resultsStyles.emptyState}>
              <div style={{ fontSize: '3rem', marginBottom: theme.spacing.md }}>📋</div>
              <div>No results found</div>
              <div style={{ fontSize: theme.typography.fontSize.sm, marginTop: theme.spacing.sm }}>
                Query executed in {results.executionTime}ms
              </div>
            </div>
          )}

          {results && results.rows.length > 0 && (
          <>
            <div style={resultsStyles.tableContainer}>
              <table style={resultsStyles.table}>
                <thead>
                  <tr>
                    {/* 行番号列ヘッダー */}
                    <th style={resultsStyles.rowNumberHeaderCell}>
                      #
                    </th>
                    {/* データ列ヘッダー */}
                    {(results.columns?.length ? results.columns : Object.keys(results.rows[0])).map((column) => {
                      const columnName = typeof column === 'string' ? column : column.name;
                      const isHighlighted = selectedCellPosition?.column === columnName;
                      const isFirstRow = selectedCellPosition?.row === 0;
                      return (
                        <th
                          key={columnName}
                          style={{
                            ...resultsStyles.headerCell,
                            ...(isHighlighted && !isFirstRow && resultsStyles.highlightedColumnHeader)
                          }}
                          onClick={() => handleSort(columnName)}
                          title={`Click to sort by ${columnName}`}
                        >
                          {columnName} {getSortIcon(columnName)}
                        </th>
                      );
                    })}
                    {/* ダミー列ヘッダー */}
                    <th style={resultsStyles.dummyHeaderCell}></th>
                  </tr>
                </thead>
                <tbody>
                  {processedData.data.map((row, index) => {
                    const globalRowIndex = currentPage * pageSize + index;
                    const isRowSelected = selectedRowIndex === globalRowIndex;
                    const isHovered = hoveredRowIndex === globalRowIndex;
                    
                    return (
                      <tr 
                        key={index}
                        style={{
                          ...(isRowSelected ? resultsStyles.selectedRow : {}),
                          ...(isHovered && !isRowSelected ? resultsStyles.hoveredRow : {})
                        }}
                        onMouseEnter={() => setHoveredRowIndex(globalRowIndex)}
                        onMouseLeave={() => setHoveredRowIndex(null)}
                      >
                        {/* 行番号列 */}
                        <td
                          style={{
                            ...resultsStyles.rowNumberCell,
                            ...(isRowSelected ? resultsStyles.rowNumberCellSelected : {}),
                            ...(selectedCellPosition?.row === globalRowIndex && !isFirstColumn() && resultsStyles.highlightedRowHeader)
                          }}
                          onClick={() => handleRowSelect(globalRowIndex)}
                          title={`Select row ${globalRowIndex + 1}`}
                        >
                          {globalRowIndex + 1}
                        </td>
                        {/* データ列 */}
                        {(results.columns?.length ? results.columns : Object.keys(results.rows[0])).map((column) => {
                          const columnName = typeof column === 'string' ? column : column.name;
                          const value = row[columnName];
                          const isCellSelected = selectedCellPosition?.row === globalRowIndex && selectedCellPosition?.column === columnName;
                          
                          return (
                            <td
                              key={columnName}
                              style={{
                                ...resultsStyles.cell,
                                ...(isRowSelected ? resultsStyles.selectedRow : {}),
                                ...(isCellSelected ? resultsStyles.selectedCell : {}),
                                cursor: 'pointer',
                                userSelect: 'none' as const
                              }}
                              title={formatCellValue(value)}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleCellSelect(globalRowIndex, columnName);
                              }}
                            >
                              {formatCellValue(value)}
                            </td>
                          );
                        })}
                        {/* ダミー列 */}
                        <td 
                          style={{
                            ...resultsStyles.dummyCell,
                            ...(isRowSelected ? resultsStyles.selectedRow : {})
                          }}
                        ></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {processedData.totalPages > 1 && (
              <div style={resultsStyles.pagination}>
                <div style={{ fontSize: theme.typography.fontSize.sm, color: theme.colors.textSecondary }}>
                  Showing {currentPage * pageSize + 1} to {Math.min((currentPage + 1) * pageSize, processedData.totalRows || 0)} of {processedData.totalRows || 0} rows
                  {(processedData.totalRows || 0) > maxRowsDisplay && ` (limited to ${maxRowsDisplay})`}
                </div>
                <div style={{ display: 'flex', gap: theme.spacing.sm }}>
                  <button
                    onClick={() => {
                      setCurrentPage(prev => Math.max(0, prev - 1));
                      setSelectedRowIndex(null); // ページ変更時に選択をクリア
                      setSelectedCellPosition(null); // ページ変更時にセル選択もクリア
                      setHoveredRowIndex(null); // ホバー状態もクリア
                    }}
                    disabled={currentPage === 0}
                    style={{
                      ...resultsStyles.button,
                      opacity: currentPage === 0 ? 0.5 : 1,
                      cursor: currentPage === 0 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    Previous
                  </button>
                  <span style={{ display: 'flex', alignItems: 'center', fontSize: theme.typography.fontSize.sm }}>
                    Page {currentPage + 1} of {processedData.totalPages}
                  </span>
                  <button
                    onClick={() => {
                      setCurrentPage(prev => Math.min(processedData.totalPages - 1, prev + 1));
                      setSelectedRowIndex(null); // ページ変更時に選択をクリア
                      setSelectedCellPosition(null); // ページ変更時にセル選択もクリア
                      setHoveredRowIndex(null); // ホバー状態もクリア
                    }}
                    disabled={currentPage >= processedData.totalPages - 1}
                    style={{
                      ...resultsStyles.button,
                      opacity: currentPage >= processedData.totalPages - 1 ? 0.5 : 1,
                      cursor: currentPage >= processedData.totalPages - 1 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
          )}

          {results && (
            <div style={{
              padding: theme.spacing.sm,
              backgroundColor: theme.colors.surface,
              fontSize: theme.typography.fontSize.sm,
              color: theme.colors.textSecondary,
              borderTop: `1px solid ${theme.colors.border}`
            }}>
              {results.command && `${results.command} - `}
              {results.rowCount} rows in {results.executionTime}ms
            </div>
          )}
        </div>
      </div>
    </div>
  );
};