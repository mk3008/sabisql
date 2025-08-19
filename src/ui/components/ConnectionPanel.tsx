/**
 * Connection Panel Component
 * Handles PostgreSQL connection configuration and management
 */

import React, { useState, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { ConnectionConfig } from '@core/entities/connection';
import { VscIcon } from './icons/VscIcon';
import './icons/VscIcon.css';

export interface ConnectionPanelProps {
  readonly connectionConfig: ConnectionConfig | null;
  readonly isConnected: boolean;
  readonly onConnect: (config: ConnectionConfig) => Promise<void>;
  readonly onDisconnect: () => void;
}

interface ConnectionFormData {
  host: string;
  port: string;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}

export const ConnectionPanel: React.FC<ConnectionPanelProps> = ({
  connectionConfig,
  isConnected,
  onConnect,
  onDisconnect
}) => {
  const { theme } = useTheme();
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSaveOption, setShowSaveOption] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lastTestedConfig, setLastTestedConfig] = useState<ConnectionConfig | null>(null);
  
  const [formData, setFormData] = useState<ConnectionFormData>(() => ({
    host: connectionConfig?.host || 'localhost',
    port: String(connectionConfig?.port || 5432),
    database: connectionConfig?.database || '',
    user: connectionConfig?.user || '',
    password: '',
    ssl: connectionConfig?.ssl || false
  }));

  const handleInputChange = useCallback((field: keyof ConnectionFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  }, []);

  const handleConnect = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.host || !formData.database || !formData.user) {
      setError('Please fill in all required fields');
      return;
    }

    const port = parseInt(formData.port, 10);
    if (isNaN(port) || port < 1 || port > 65535) {
      setError('Please enter a valid port number (1-65535)');
      return;
    }

    try {
      setIsConnecting(true);
      setError(null);

      const config: ConnectionConfig = {
        id: `conn_${Date.now()}`,
        name: `${formData.user}@${formData.host}:${formData.port}/${formData.database}`,
        host: formData.host.trim(),
        port,
        database: formData.database.trim(),
        user: formData.user.trim(),
        password: formData.password,
        ssl: formData.ssl,
        createdAt: new Date(),
        lastUsed: new Date()
      };

      await onConnect(config);
      
      // Show save option after successful connection test
      setLastTestedConfig(config);
      setShowSaveOption(true);
      
      // Clear password after successful connection
      setFormData(prev => ({ ...prev, password: '' }));

    } catch (err) {
      setError((err as Error).message);
      // Don't clear password on error - keep it for retry
    } finally {
      setIsConnecting(false);
    }
  }, [formData, onConnect]);

  const handleDisconnect = useCallback(() => {
    onDisconnect();
    setError(null);
    setShowSaveOption(false);
    setLastTestedConfig(null);
  }, [onDisconnect]);

  const handleSaveConnection = useCallback(async () => {
    if (!lastTestedConfig) return;
    
    try {
      setIsSaving(true);
      setError(null);
      
      const response = await fetch('/api/connections/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lastTestedConfig)
      });
      
      const result = await response.json();
      
      if (result.success) {
        setShowSaveOption(false);
        setLastTestedConfig(null);
        // Could show success message here
      } else {
        throw new Error(result.error || 'Failed to save connection');
      }
      
    } catch (err) {
      setError(`Save failed: ${(err as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  }, [lastTestedConfig]);

  const panelStyles = {
    container: {
      display: 'flex',
      flexDirection: 'column' as const,
      height: '100%',
      backgroundColor: theme.colors.surface
    },
    header: {
      padding: theme.spacing.md,
      borderBottom: `1px solid ${theme.colors.border}`
    },
    title: {
      fontSize: theme.typography.fontSize.lg,
      fontWeight: theme.typography.fontWeight.semibold,
      color: theme.colors.text,
      margin: 0
    },
    content: {
      flex: 1,
      padding: theme.spacing.md,
      overflow: 'auto'
    },
    form: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: theme.spacing.md
    },
    fieldGroup: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: theme.spacing.xs
    },
    label: {
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium,
      color: theme.colors.text
    },
    input: {
      padding: theme.spacing.sm,
      borderRadius: theme.borderRadius.md,
      border: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      fontSize: theme.typography.fontSize.sm,
      fontFamily: theme.typography.fontFamily
    },
    checkbox: {
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing.sm
    },
    button: {
      padding: theme.spacing.md,
      borderRadius: theme.borderRadius.md,
      border: 'none',
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium,
      cursor: 'pointer',
      transition: 'all 0.2s ease'
    },
    connectButton: {
      backgroundColor: theme.colors.primary,
      color: '#ffffff'
    },
    disconnectButton: {
      backgroundColor: theme.colors.error,
      color: '#ffffff'
    },
    disabledButton: {
      backgroundColor: theme.colors.secondary,
      color: theme.colors.textSecondary,
      cursor: 'not-allowed',
      opacity: 0.6
    },
    error: {
      padding: theme.spacing.sm,
      backgroundColor: theme.colors.error + '20',
      color: theme.colors.error,
      borderRadius: theme.borderRadius.md,
      fontSize: theme.typography.fontSize.sm,
      border: `1px solid ${theme.colors.error}40`
    },
    connectionStatus: {
      padding: theme.spacing.sm,
      borderRadius: theme.borderRadius.md,
      fontSize: theme.typography.fontSize.sm,
      fontWeight: theme.typography.fontWeight.medium,
      textAlign: 'center' as const
    },
    connectedStatus: {
      backgroundColor: theme.colors.success + '20',
      color: theme.colors.success,
      border: `1px solid ${theme.colors.success}40`
    },
    disconnectedStatus: {
      backgroundColor: theme.colors.secondary + '20',
      color: theme.colors.textSecondary,
      border: `1px solid ${theme.colors.border}`
    }
  };

  return (
    <div style={panelStyles.container}>
      <div style={panelStyles.header}>
        <h2 style={panelStyles.title}>
          <VscIcon name="database" size={24} className="vsc-icon" style={{ marginRight: '8px' }} />
          PostgreSQL Connection
        </h2>
      </div>

      <div style={panelStyles.content}>
        {/* Connection Status */}
        <div style={{
          ...panelStyles.connectionStatus,
          ...(isConnected ? panelStyles.connectedStatus : panelStyles.disconnectedStatus)
        }}>
          {isConnected ? (
            <>
              <VscIcon name="check" size={16} className="vsc-icon--success" style={{ marginRight: '4px' }} />
              Connected
              {connectionConfig && (
                <div style={{ fontSize: theme.typography.fontSize.xs, marginTop: theme.spacing.xs }}>
                  {connectionConfig.database}@{connectionConfig.host}:{connectionConfig.port}
                </div>
              )}
            </>
          ) : (
            <>
              <VscIcon name="close" size={16} className="vsc-icon" style={{ marginRight: '4px' }} />
              Disconnected
            </>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div style={panelStyles.error}>
            {error}
          </div>
        )}

        {/* Connection Form */}
        {!isConnected && (
          <form onSubmit={handleConnect} style={panelStyles.form}>
            <div style={panelStyles.fieldGroup}>
              <label style={panelStyles.label}>Host *</label>
              <input
                type="text"
                value={formData.host}
                onChange={(e) => handleInputChange('host', e.target.value)}
                style={panelStyles.input}
                placeholder="localhost"
                required
                disabled={isConnecting}
              />
            </div>

            <div style={panelStyles.fieldGroup}>
              <label style={panelStyles.label}>Port *</label>
              <input
                type="number"
                value={formData.port}
                onChange={(e) => handleInputChange('port', e.target.value)}
                style={panelStyles.input}
                placeholder="5432"
                min="1"
                max="65535"
                required
                disabled={isConnecting}
              />
            </div>

            <div style={panelStyles.fieldGroup}>
              <label style={panelStyles.label}>Database *</label>
              <input
                type="text"
                value={formData.database}
                onChange={(e) => handleInputChange('database', e.target.value)}
                style={panelStyles.input}
                placeholder="myapp"
                required
                disabled={isConnecting}
              />
            </div>

            <div style={panelStyles.fieldGroup}>
              <label style={panelStyles.label}>User *</label>
              <input
                type="text"
                value={formData.user}
                onChange={(e) => handleInputChange('user', e.target.value)}
                style={panelStyles.input}
                placeholder="postgres"
                required
                disabled={isConnecting}
              />
            </div>

            <div style={panelStyles.fieldGroup}>
              <label style={panelStyles.label}>Password</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                style={panelStyles.input}
                placeholder="Enter password"
                disabled={isConnecting}
              />
            </div>

            <div style={panelStyles.checkbox}>
              <input
                type="checkbox"
                id="ssl-checkbox"
                checked={formData.ssl}
                onChange={(e) => handleInputChange('ssl', e.target.checked)}
                disabled={isConnecting}
              />
              <label htmlFor="ssl-checkbox" style={panelStyles.label}>
                Enable SSL
              </label>
            </div>

            <button
              type="submit"
              style={{
                ...panelStyles.button,
                ...(isConnecting ? panelStyles.disabledButton : panelStyles.connectButton),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.spacing.sm
              }}
              disabled={isConnecting}
            >
              {isConnecting ? (
                <>
                  <VscIcon name="loading" size={16} className="vsc-icon--loading" />
                  Connecting...
                </>
              ) : (
                <>
                  <VscIcon name="connect" size={16} />
                  Connect
                </>
              )}
            </button>
          </form>
        )}

        {/* Save Connection Button */}
        {showSaveOption && (
          <div style={{ marginTop: theme.spacing.lg }}>
            <button
              onClick={handleSaveConnection}
              disabled={isSaving}
              style={{
                ...panelStyles.button,
                ...panelStyles.connectButton,
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.spacing.sm,
                opacity: isSaving ? 0.7 : 1
              }}
            >
              {isSaving ? (
                <>
                  <VscIcon name="loading" size={16} className="vsc-icon--loading" />
                  Saving...
                </>
              ) : (
                <>
                  <VscIcon name="save" size={16} />
                  Save Connection
                </>
              )}
            </button>
          </div>
        )}

        {/* Disconnect Button */}
        {isConnected && (
          <div style={{ marginTop: theme.spacing.lg }}>
            <button
              onClick={handleDisconnect}
              style={{
                ...panelStyles.button,
                ...panelStyles.disconnectButton,
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.spacing.sm
              }}
            >
              <VscIcon name="disconnect" size={16} />
              Disconnect
            </button>
          </div>
        )}

        {/* Connection Tips */}
        {!isConnected && (
          <div style={{
            marginTop: theme.spacing.lg,
            padding: theme.spacing.md,
            backgroundColor: theme.colors.info + '10',
            borderRadius: theme.borderRadius.md,
            border: `1px solid ${theme.colors.info}40`
          }}>
            <h3 style={{
              fontSize: theme.typography.fontSize.sm,
              fontWeight: theme.typography.fontWeight.semibold,
              color: theme.colors.info,
              margin: `0 0 ${theme.spacing.sm} 0`,
              display: 'flex',
              alignItems: 'center',
              gap: theme.spacing.sm
            }}>
              <VscIcon name="info" size={16} className="vsc-icon--info" />
              Connection Tips
            </h3>
            <ul style={{
              fontSize: theme.typography.fontSize.xs,
              color: theme.colors.textSecondary,
              margin: 0,
              paddingLeft: theme.spacing.md,
              lineHeight: 1.5
            }}>
              <li>Ensure PostgreSQL server is running</li>
              <li>Check firewall settings and network access</li>
              <li>Verify credentials and database name</li>
              <li>Enable SSL for production connections</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};