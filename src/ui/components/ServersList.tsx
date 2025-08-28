/**
 * Servers List Component
 * Left sidebar for managing database server connections
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import './icons/VscIcon.css';
import { ConnectionConfig, ConnectionSummary } from '@core/entities/connection';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { apiCall } from '../utils/api';

export interface ServersListProps {
  readonly onConnect?: (config: ConnectionConfig) => Promise<void>;
  readonly onDisconnect?: () => void;
  readonly currentConnection?: ConnectionConfig | null;
  readonly isConnected?: boolean;
  readonly onEditServer?: (server: ConnectionConfig) => void;
  readonly onServerDeleted?: () => void; // Callback to refresh server list after deletion
  readonly refreshTrigger?: number; // Trigger for external refresh
}

export const ServersList: React.FC<ServersListProps> = ({
  onConnect,
  onDisconnect,
  currentConnection,
  isConnected,
  onEditServer,
  onServerDeleted,
  refreshTrigger
}) => {
  const { theme } = useTheme();
  const [servers, setServers] = useState<ConnectionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectingServerId, setConnectingServerId] = useState<string | null>(null);
  
  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    isVisible: boolean;
    position: { x: number; y: number };
    server: ConnectionSummary | null;
  }>({
    isVisible: false,
    position: { x: 0, y: 0 },
    server: null
  });

  // Load servers list with robust error handling
  const loadServers = useCallback(async () => {
    try {
      setIsLoading(true);
      interface ApiResponse {
        success: boolean;
        connections?: ConnectionSummary[];
        error?: string;
      }
      const result = await apiCall<ApiResponse>('/api/connections/list', undefined, { retryOptions: { maxRetries: 3 } });
      
      if (result.success) {
        setServers(result.connections || []);
        setError(null); // Clear any previous errors
      } else {
        throw new Error(result.error || 'Failed to load servers');
      }
    } catch (err) {
      console.error('Failed to load servers:', err);
      setError((err as Error).message);
      setServers([]); // Reset servers on error
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServers();
  }, [loadServers]);

  // React to refreshTrigger changes
  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      loadServers();
    }
  }, [refreshTrigger, loadServers]);

  const handleServerDoubleClick = useCallback(async (server: ConnectionSummary) => {
    try {
      setError(null);
      setConnectingServerId(server.id);
      
      // Get connection with credentials
      const result = await apiCall<{success: boolean; connection?: ConnectionConfig; error?: string}>(`/api/connections/${server.id}`);
      
      if (result.success && result.connection) {
        await onConnect?.(result.connection);
      } else {
        throw new Error(result.error || 'Failed to get connection details');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setConnectingServerId(null);
    }
  }, [onConnect]);

  const handleContextMenu = useCallback((e: React.MouseEvent, server: ConnectionSummary) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('Context menu triggered for server:', server.name);
    setContextMenu({
      isVisible: true,
      position: { x: e.clientX, y: e.clientY },
      server
    });
  }, []);

  const handleContextMenuClose = useCallback(() => {
    setContextMenu(prev => ({ ...prev, isVisible: false }));
  }, []);

  const handleContextMenuAction = useCallback(async (actionId: string) => {
    if (!contextMenu.server) return;

    const server = contextMenu.server;
    
    switch (actionId) {
      case 'connect':
        try {
          setError(null);
          const result = await apiCall<{success: boolean; connection?: ConnectionConfig; error?: string}>(`/api/connections/${server.id}`);
          
          if (result.success && result.connection) {
            await onConnect?.(result.connection);
          } else {
            throw new Error(result.error || 'Failed to get connection details');
          }
        } catch (err) {
          setError((err as Error).message);
        }
        break;
        
      case 'disconnect':
        onDisconnect?.();
        break;
        
      case 'edit':
        try {
          setError(null);
          const result = await apiCall<{success: boolean; connection?: ConnectionConfig; error?: string}>(`/api/connections/${server.id}`);
          
          if (result.success && result.connection) {
            onEditServer?.(result.connection);
          } else {
            throw new Error(result.error || 'Failed to get connection details');
          }
        } catch (err) {
          setError((err as Error).message);
        }
        break;
        
      case 'copy':
        try {
          setError(null);
          
          // Get full connection details for copying
          const result = await apiCall<{success: boolean; connection?: ConnectionConfig; error?: string}>(`/api/connections/${server.id}`);
          
          if (result.success && result.connection) {
            const originalConnection = result.connection;
            
            // Generate unique name with suffix
            const generateUniqueName = (baseName: string): string => {
              const existingNames = servers.map(s => s.name);
              
              // Extract base name if it already has a (number) suffix
              const baseMatch = baseName.match(/^(.+?)\s*\((\d+)\)$/);
              const actualBaseName = baseMatch ? baseMatch[1].trim() : baseName;
              
              // Find all existing names with the same base
              const existingNumbers: number[] = [];
              
              // Check if base name without suffix exists
              if (existingNames.includes(actualBaseName)) {
                existingNumbers.push(0); // Reserve 0 for the original name
              }
              
              // Find all existing numbered copies
              existingNames.forEach(name => {
                const match = name.match(new RegExp(`^${actualBaseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\((\\d+)\\)$`));
                if (match) {
                  existingNumbers.push(parseInt(match[1], 10));
                }
              });
              
              // Find the next available number starting from 1
              let counter = 1;
              while (existingNumbers.includes(counter)) {
                counter++;
              }
              
              return `${actualBaseName} (${counter})`;
            };
            
            // Create copy with new ID and unique name
            const copiedConnection: ConnectionConfig = {
              ...originalConnection,
              id: `conn_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
              name: generateUniqueName(originalConnection.name),
              createdAt: new Date(),
              lastUsed: new Date()
            };
            
            // Save the copied connection
            const saveResult = await apiCall<{success: boolean; connectionId?: string; error?: string}>('/api/connections/save', copiedConnection, {
              method: 'POST'
            });
            
            if (saveResult.success) {
              // Refresh the server list to show the new copy
              await loadServers();
            } else {
              throw new Error(saveResult.error || 'Failed to copy server');
            }
          } else {
            throw new Error(result.error || 'Failed to get connection details for copying');
          }
        } catch (err) {
          setError((err as Error).message);
        }
        break;
        
      case 'delete': {
        const confirmDelete = window.confirm(
          `Are you sure you want to delete the server "${server.name}"?\n\nThis action cannot be undone.`
        );
        
        if (confirmDelete) {
          try {
            setError(null);
            
            // If deleting the currently connected server, disconnect first
            if (currentConnection?.id === server.id && isConnected) {
              onDisconnect?.();
            }
            
            const result = await apiCall<{success: boolean; error?: string}>(`/api/connections/${server.id}`, undefined, {
              method: 'DELETE'
            });
            
            if (result.success) {
              // Remove server from local state immediately
              setServers(prev => prev.filter(s => s.id !== server.id));
              
              // Notify parent component to refresh if needed
              onServerDeleted?.();
            } else {
              throw new Error(result.error || 'Failed to delete server');
            }
          } catch (err) {
            setError((err as Error).message);
          }
        }
        break;
      }
        
      default:
        console.warn(`Unknown context menu action: ${actionId}`);
    }
  }, [contextMenu.server, onConnect, onDisconnect, onEditServer, currentConnection, isConnected, onServerDeleted, servers, loadServers]);


  // Generate context menu items based on current state
  const getContextMenuItems = useCallback((): ContextMenuItem[] => {
    if (!contextMenu.server) return [];
    
    const server = contextMenu.server;
    const isCurrentlyConnected = currentConnection?.id === server.id && isConnected;
    
    return [
      {
        id: 'connect',
        label: 'Connect',
        icon: 'connect' as const,
        disabled: !!isCurrentlyConnected
      },
      {
        id: 'disconnect',
        label: 'Disconnect',
        icon: 'disconnect' as const,
        disabled: !isCurrentlyConnected
      },
      {
        id: 'edit',
        label: 'Edit',
        icon: 'edit' as const
      },
      {
        id: 'copy',
        label: 'Copy',
        icon: 'add' as const
      },
      {
        id: 'delete',
        label: 'Delete',
        icon: 'close' as const,
        danger: true
      }
    ];
  }, [contextMenu.server, currentConnection, isConnected]);

  const sidebarStyles = {
    container: {
      height: '100%',
      backgroundColor: theme.colors.surface,
      display: 'flex',
      flexDirection: 'column' as const,
      overflow: 'hidden'
    },
    header: {
      padding: '8px 12px', // Smaller padding, responsive to browser font size
      borderBottom: `1px solid ${theme.colors.border}`,
      display: 'flex',
      alignItems: 'center',
      gap: '6px', // Smaller gap
      minHeight: '2.5em' // Responsive height based on font size
    },
    title: {
      fontSize: '0.85em', // Relative to browser font size
      fontWeight: theme.typography.fontWeight.semibold,
      color: theme.colors.text,
      margin: 0
    },
    serversList: {
      flex: 1,
      overflowY: 'auto' as const,
      padding: '6px' // Smaller padding
    },
    serverItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px', // Smaller gap
      padding: '6px 8px', // Smaller padding
      margin: '2px 0', // Very small margin
      borderRadius: theme.borderRadius.sm,
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      border: `1px solid transparent`,
      userSelect: 'none' as const, // Prevent text selection
      position: 'relative' as const // Ensure proper stacking context
    },
    serverItemHover: {
      backgroundColor: theme.colors.accent + '20',
      border: `1px solid ${theme.colors.accent}40`
    },
    serverItemActive: {
      backgroundColor: theme.colors.primary + '20',
      border: `1px solid ${theme.colors.primary}`
    },
    serverInfo: {
      flex: 1,
      minWidth: 0
    },
    serverName: {
      fontSize: '0.8em', // Small text, responsive to browser font size
      fontWeight: theme.typography.fontWeight.medium,
      color: theme.colors.text,
      margin: 0,
      whiteSpace: 'nowrap' as const,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    serverDetails: {
      fontSize: '0.7em', // Very small text, responsive to browser font size
      color: theme.colors.textSecondary,
      margin: 0,
      whiteSpace: 'nowrap' as const,
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    },
    statusIcon: {
      flexShrink: 0
    },
    addButton: {
      margin: '6px', // Small margin
      padding: '8px 12px', // Smaller padding, responsive to font size
      backgroundColor: theme.colors.background,
      color: theme.colors.textSecondary,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.borderRadius.md,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px', // Small gap
      fontSize: '0.8em', // Small text, responsive to browser font size
      fontWeight: theme.typography.fontWeight.medium,
      transition: 'all 0.2s ease',
      minHeight: '2.2em' // Responsive height
    },
    errorMessage: {
      padding: '6px 8px', // Smaller padding
      margin: '4px', // Very small margin
      backgroundColor: theme.colors.error + '20',
      color: theme.colors.error,
      borderRadius: theme.borderRadius.sm,
      fontSize: '0.7em', // Very small text, responsive to browser font size
      border: `1px solid ${theme.colors.error}40`
    }
  };

  return (
    <div style={sidebarStyles.container}>

      {/* Error Display */}
      {error && (
        <div style={sidebarStyles.errorMessage}>
          <VscIcon name="error" size={12} style={{ marginRight: '4px' }} />
          {error}
        </div>
      )}

      {/* Servers List */}
      <div style={sidebarStyles.serversList}>
        {isLoading ? (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            padding: '12px',
            color: theme.colors.textSecondary,
            fontSize: '0.8em'
          }}>
            <VscIcon name="loading" size={14} className="vsc-icon--loading" style={{ marginRight: '6px' }} />
            Loading servers...
          </div>
        ) : servers.length === 0 ? (
          <div style={{ 
            padding: '12px',
            textAlign: 'center' as const,
            color: theme.colors.textSecondary,
            fontSize: '0.75em'
          }}>
            No servers configured yet.
            <br />
            Click "Add Server" to get started.
          </div>
        ) : (
          servers.map(server => {
            const isActive = currentConnection?.id === server.id && isConnected;
            const isConnecting = connectingServerId === server.id;
            
            return (
              <div
                key={server.id}
                style={{
                  ...sidebarStyles.serverItem,
                  ...(isActive ? sidebarStyles.serverItemActive : {})
                }}
                onDoubleClick={() => handleServerDoubleClick(server)}
                onContextMenu={(e) => handleContextMenu(e, server)}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    Object.assign(e.currentTarget.style, sidebarStyles.serverItemHover);
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    Object.assign(e.currentTarget.style, {
                      backgroundColor: 'transparent',
                      border: '1px solid transparent'
                    });
                  }
                }}
              >
                <div style={sidebarStyles.statusIcon}>
                  {isConnecting ? (
                    <VscIcon 
                      name="loading" 
                      size={16} 
                      className="vsc-icon--loading"
                    />
                  ) : isActive ? (
                    <VscIcon 
                      name="check" 
                      size={16} 
                      className="vsc-icon--success"
                    />
                  ) : (
                    <VscIcon 
                      name="database" 
                      size={16} 
                      className="vsc-icon"
                    />
                  )}
                </div>
                
                <div style={sidebarStyles.serverInfo}>
                  <div style={sidebarStyles.serverName}>
                    {server.name}
                  </div>
                  <div style={sidebarStyles.serverDetails}>
                    {server.user}@{server.host}:{server.port}/{server.database}
                  </div>
                </div>
              </div>
            );
          })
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