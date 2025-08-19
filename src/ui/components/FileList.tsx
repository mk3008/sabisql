/**
 * File List Component
 * Shows SQL files in the workspace with create/edit functionality
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import { ContextMenu, ContextMenuItem } from './ContextMenu';

interface SqlFile {
  readonly name: string;
  readonly path: string;
  readonly lastModified: Date;
  readonly size: number;
}

export interface FileListProps {
  readonly onFileSelect?: (file: SqlFile) => void;
  readonly selectedFile?: string | null;
  readonly refreshTrigger?: number; // Used to trigger manual refresh
}

export const FileList: React.FC<FileListProps> = ({
  onFileSelect,
  selectedFile,
  refreshTrigger
}) => {
  const { theme } = useTheme();
  const [files, setFiles] = useState<SqlFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [editingFile, setEditingFile] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  
  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    isVisible: boolean;
    position: { x: number; y: number };
    file: SqlFile | null;
  }>({
    isVisible: false,
    position: { x: 0, y: 0 },
    file: null
  });

  const loadFiles = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/sql-files');
      const result = await response.json();

      if (result.success) {
        // Convert lastModified strings to Date objects
        const files = (result.files || []).map((file: { name: string; path: string; lastModified: string; size: number }) => ({
          ...file,
          lastModified: new Date(file.lastModified)
        }));
        setFiles(files);
      } else {
        throw new Error(result.error || 'Failed to load files');
      }
    } catch (err) {
      setError((err as Error).message);
      setFiles([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // Refresh when refreshTrigger changes
  useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0) {
      loadFiles();
    }
  }, [refreshTrigger, loadFiles]);

  const handleFileClick = useCallback((file: SqlFile) => {
    if (!editingFile) {
      onFileSelect?.(file);
    }
  }, [onFileSelect, editingFile]);

  const handleContextMenu = useCallback((e: React.MouseEvent, file: SqlFile) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      isVisible: true,
      position: { x: e.clientX, y: e.clientY },
      file
    });
  }, []);

  const handleContextMenuClose = useCallback(() => {
    setContextMenu(prev => ({ ...prev, isVisible: false }));
  }, []);

  const handleContextMenuAction = useCallback(async (actionId: string) => {
    if (!contextMenu.file) return;

    const file = contextMenu.file;
    
    switch (actionId) {
      case 'rename':
        setEditingFile(file.name);
        setEditingName(file.name.replace('.sql', ''));
        break;
        
      case 'delete':
        if (window.confirm(`Are you sure you want to delete "${file.name}"?`)) {
          try {
            const response = await fetch(`/api/sql-files/${encodeURIComponent(file.name)}`, {
              method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (result.success) {
              loadFiles(); // Refresh file list
            } else {
              console.error('Failed to delete file:', result.message);
              alert('Failed to delete file: ' + result.message);
            }
          } catch (error) {
            console.error('Error deleting file:', error);
            alert('Error deleting file');
          }
        }
        break;
        
      default:
        console.warn(`Unknown context menu action: ${actionId}`);
    }
  }, [contextMenu.file, loadFiles]);

  const handleRenameSubmit = useCallback(async () => {
    if (!editingFile || !editingName.trim()) {
      setEditingFile(null);
      setEditingName('');
      return;
    }

    try {
      const response = await fetch(`/api/sql-files/${encodeURIComponent(editingFile)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          newName: editingName.trim()
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        loadFiles(); // Refresh file list
      } else {
        console.error('Failed to rename file:', result.message);
        alert('Failed to rename file: ' + result.message);
      }
    } catch (error) {
      console.error('Error renaming file:', error);
      alert('Error renaming file');
    } finally {
      setEditingFile(null);
      setEditingName('');
    }
  }, [editingFile, editingName, loadFiles]);

  const handleRenameCancel = useCallback(() => {
    setEditingFile(null);
    setEditingName('');
  }, []);

  const handleRenameKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleRenameSubmit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleRenameCancel();
    }
  }, [handleRenameSubmit, handleRenameCancel]);

  // Generate context menu items
  const getContextMenuItems = useCallback((): ContextMenuItem[] => {
    return [
      {
        id: 'rename',
        label: 'Rename',
        icon: 'edit' as const
      },
      {
        id: 'delete',
        label: 'Delete',
        icon: 'close' as const
      }
    ];
  }, []);

  // Filter files based on search text
  const filteredFiles = files.filter(file => 
    file.name.toLowerCase().includes(filterText.toLowerCase())
  );

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const fileListStyles = {
    container: {
      height: '100%',
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden'
    },
    filterContainer: {
      padding: '8px 12px',
      borderBottom: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.surface
    },
    filterInput: {
      width: '100%',
      padding: '4px 8px',
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.borderRadius.sm,
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      fontSize: '0.8em',
      outline: 'none',
      transition: 'border-color 0.2s ease'
    },
    fileListContainer: {
      flex: 1,
      overflow: 'auto'
    },
    fileItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 12px',
      cursor: 'pointer',
      borderRadius: theme.borderRadius.sm,
      margin: '2px 4px',
      transition: 'all 0.2s ease'
    },
    fileItemSelected: {
      backgroundColor: theme.colors.accent + '30',
      border: `1px solid ${theme.colors.accent}60`
    },
    fileIcon: {
      flexShrink: 0,
      color: theme.colors.accent
    },
    fileDetails: {
      flex: 1,
      overflow: 'hidden'
    },
    fileName: {
      fontSize: '0.8em',
      color: theme.colors.text,
      fontWeight: theme.typography.fontWeight.medium,
      whiteSpace: 'nowrap' as const,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    renameInput: {
      fontSize: '0.8em',
      color: theme.colors.text,
      fontWeight: theme.typography.fontWeight.medium,
      background: theme.colors.background,
      border: `1px solid ${theme.colors.accent}`,
      borderRadius: theme.borderRadius.sm,
      padding: '2px 4px',
      outline: 'none',
      width: '100%'
    },
    fileMetadata: {
      fontSize: '0.7em',
      color: theme.colors.textSecondary,
      marginTop: '2px'
    },
    emptyState: {
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
      height: '120px',
      color: theme.colors.textSecondary,
      fontSize: '0.8em',
      textAlign: 'center' as const,
      padding: '16px'
    },
    loadingState: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '80px',
      color: theme.colors.textSecondary,
      fontSize: '0.8em'
    },
    errorMessage: {
      padding: '8px 12px',
      margin: '4px',
      backgroundColor: theme.colors.error + '20',
      color: theme.colors.error,
      borderRadius: theme.borderRadius.sm,
      fontSize: '0.75em'
    }
  };

  if (isLoading) {
    return (
      <div style={fileListStyles.loadingState}>
        <VscIcon name="loading" size={16} style={{ marginRight: '8px' }} />
        Loading files...
      </div>
    );
  }

  if (error) {
    return (
      <div style={fileListStyles.container}>
        <div style={fileListStyles.errorMessage}>
          <VscIcon name="error" size={12} style={{ marginRight: '4px' }} />
          {error}
        </div>
      </div>
    );
  }

  return (
    <div style={fileListStyles.container}>
      {/* Filter Input */}
      <div style={fileListStyles.filterContainer}>
        <input
          type="text"
          placeholder="Filter files..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          style={fileListStyles.filterInput}
          onFocus={(e) => {
            e.target.style.borderColor = theme.colors.accent;
          }}
          onBlur={(e) => {
            e.target.style.borderColor = theme.colors.border;
          }}
        />
      </div>

      {/* File List */}
      <div style={fileListStyles.fileListContainer}>
        {filteredFiles.length === 0 ? (
          <div style={fileListStyles.emptyState}>
            <VscIcon name="file" size={32} style={{ marginBottom: '8px', opacity: 0.5 }} />
            <div>{files.length === 0 ? 'No SQL files found' : 'No files match the filter'}</div>
            {files.length === 0 && (
              <div style={{ fontSize: '0.7em', marginTop: '4px' }}>
                Click + to create your first SQL file
              </div>
            )}
          </div>
        ) : (
          filteredFiles.map(file => (
            <div
              key={file.path}
              style={{
                ...fileListStyles.fileItem,
                ...(selectedFile === file.path ? fileListStyles.fileItemSelected : {})
              }}
              onClick={() => handleFileClick(file)}
              onContextMenu={(e) => handleContextMenu(e, file)}
              onMouseEnter={(e) => {
                if (selectedFile !== file.path) {
                  e.currentTarget.style.backgroundColor = theme.colors.accent + '15';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedFile !== file.path) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <div style={fileListStyles.fileIcon}>
                <VscIcon name="file" size={16} />
              </div>
              
              <div style={fileListStyles.fileDetails}>
                {editingFile === file.name ? (
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={handleRenameKeyDown}
                    onBlur={handleRenameSubmit}
                    style={fileListStyles.renameInput}
                    autoFocus
                    onFocus={(e) => e.target.select()}
                  />
                ) : (
                  <>
                    <div style={fileListStyles.fileName} title={file.name}>
                      {file.name}
                    </div>
                    <div style={fileListStyles.fileMetadata}>
                      {formatFileSize(file.size)} • {formatDate(file.lastModified)}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Context Menu */}
      <ContextMenu
        items={getContextMenuItems()}
        position={contextMenu.position}
        isVisible={contextMenu.isVisible}
        onItemClick={handleContextMenuAction}
        onClose={handleContextMenuClose}
      />
    </div>
  );
};