/**
 * Sidebar Component
 * VSCode-style accordion sidebar with Server and File sections
 */

import React, { useState, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import { ServersList } from './ServersList';
import { FileList } from './FileList';
import { ConnectionConfig } from '@core/entities/connection';
import { apiCall } from '../utils/api';

export interface SidebarProps {
  readonly onConnect?: (config: ConnectionConfig) => Promise<void>;
  readonly onDisconnect?: () => void;
  readonly currentConnection?: ConnectionConfig | null;
  readonly isConnected?: boolean;
  readonly onFileSelect?: (file: { path: string }) => void;
  readonly onShowAddServerForm?: () => void;
  readonly onEditServer?: (server: ConnectionConfig) => void;
  readonly onServerAdded?: () => void;
}

interface SectionProps {
  readonly title: string;
  readonly iconName: 'database' | 'file' | 'folder';
  readonly isExpanded: boolean;
  readonly onToggle: () => void;
  readonly onAdd?: () => void;
  readonly onRefresh?: () => void;
  readonly children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({
  title,
  iconName,
  isExpanded,
  onToggle,
  onAdd,
  onRefresh,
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
    headerRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '4px'
    },
    addButton: {
      padding: '2px',
      backgroundColor: 'transparent',
      border: 'none',
      cursor: 'pointer',
      color: theme.colors.textSecondary,
      borderRadius: theme.borderRadius.sm,
      transition: 'all 0.2s ease',
      opacity: isExpanded ? 1 : 0.7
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
        
        {(onAdd || onRefresh) && (
          <div style={sectionStyles.headerRight}>
            {onAdd && (
              <button
                style={sectionStyles.addButton}
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd();
                }}
                title={`Add ${title.toLowerCase()}`}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = theme.colors.accent + '20';
                  e.currentTarget.style.color = theme.colors.text;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = theme.colors.textSecondary;
                }}
              >
                <VscIcon name="add" size={12} />
              </button>
            )}
            
            {onRefresh && (
              <button
                style={sectionStyles.addButton}
                onClick={(e) => {
                  e.stopPropagation();
                  onRefresh();
                }}
                title={`Refresh ${title.toLowerCase()}`}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = theme.colors.accent + '20';
                  e.currentTarget.style.color = theme.colors.text;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = theme.colors.textSecondary;
                }}
              >
                <VscIcon name="refresh" size={12} />
              </button>
            )}
          </div>
        )}
      </div>
      
      <div style={sectionStyles.content}>
        {children}
      </div>
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({
  onConnect,
  onDisconnect,
  currentConnection,
  isConnected,
  onFileSelect,
  onShowAddServerForm,
  onEditServer,
  onServerAdded
}) => {
  const { theme } = useTheme();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['servers', 'files']) // Both sections expanded by default
  );
  
  // Remove local AddServerForm state - now handled by parent
  
  // State for FileList refresh trigger
  const [fileListRefreshTrigger, setFileListRefreshTrigger] = useState(0);
  
  // State for ServersList refresh trigger
  const [serverListRefreshTrigger, setServerListRefreshTrigger] = useState(0);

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

  const handleAddServer = useCallback(() => {
    onShowAddServerForm?.();
  }, [onShowAddServerForm]);

  // Handle server added - trigger refresh
  const handleServerAdded = useCallback(() => {
    setServerListRefreshTrigger(prev => prev + 1);
    onServerAdded?.(); // Also call parent callback if provided
  }, [onServerAdded]);

  const handleRefreshFiles = useCallback(() => {
    setFileListRefreshTrigger(prev => prev + 1);
  }, []);

  const handleAddFile = useCallback(async () => {
    try {
      // Get existing files to determine next number
      const listResult = await apiCall<{success: boolean; files?: {name: string}[]; error?: string}>('/api/sql-files');
      
      let nextNumber = 1;
      if (listResult.success && listResult.files) {
        const existingNumbers = listResult.files
          .map((file: { name: string }) => {
            const match = file.name.match(/^(\d+)\.sql$/);
            return match ? parseInt(match[1], 10) : 0;
          })
          .filter((num: number) => num > 0);
        
        if (existingNumbers.length > 0) {
          nextNumber = Math.max(...existingNumbers) + 1;
        }
      }
      
      const fileName = `${nextNumber.toString().padStart(3, '0')}.sql`;
      
      // Create new SQL file with basic content
      const defaultContent = `-- ${fileName}\n-- Created: ${new Date().toLocaleString()}\n\n-- Write your SQL queries here\nSELECT 'Hello, World!' AS message;\n`;
      
      const result = await apiCall<{success: boolean; file?: {name: string}; error?: string}>('/api/sql-files', {
        name: fileName,
        content: defaultContent
      }, {
        method: 'POST'
      });
      
      if (result.success) {
        console.log('File created successfully:', result.file?.name);
        // Trigger FileList refresh
        setFileListRefreshTrigger(prev => prev + 1);
      } else {
        console.error('Failed to create file:', result.error);
      }
    } catch (error) {
      console.error('Error creating file:', error);
    }
  }, []);

  const sidebarStyles = {
    container: {
      height: '100%',
      backgroundColor: theme.colors.surface,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'auto'
    }
  };

  return (
    <div style={sidebarStyles.container}>
      {/* Servers Section */}
      <Section
        title="Servers"
        iconName="database"
        isExpanded={expandedSections.has('servers')}
        onToggle={() => handleSectionToggle('servers')}
        onAdd={handleAddServer}
      >
        <ServersList
          {...(onConnect && { onConnect })}
          {...(onDisconnect && { onDisconnect })}
          {...(currentConnection !== undefined && { currentConnection })}
          {...(isConnected !== undefined && { isConnected })}
          {...(onEditServer && { onEditServer })}
          refreshTrigger={serverListRefreshTrigger}
          onServerDeleted={handleServerAdded} // Reuse the same handler
        />
      </Section>

      {/* Files Section */}
      <Section
        title="Workspace"
        iconName="folder"
        isExpanded={expandedSections.has('files')}
        onToggle={() => handleSectionToggle('files')}
        onAdd={handleAddFile}
        onRefresh={handleRefreshFiles}
      >
        <FileList 
          refreshTrigger={fileListRefreshTrigger} 
          {...(onFileSelect ? { onFileSelect: (file) => onFileSelect({ path: file.path }) } : {})}
        />
      </Section>

      {/* AddServerForm modal now rendered at App level */}
    </div>
  );
};