/**
 * Add Server Form Component
 * Modal form for adding new database server connections
 */

import React, { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon } from './icons/VscIcon';
import './icons/VscIcon.css';
import { ConnectionConfig } from '@core/entities/connection';
import { apiCall } from '../utils/api';

interface ConnectionFormData {
  serverName: string;
  host: string;
  port: string;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}

export interface AddServerFormProps {
  readonly isVisible: boolean;
  readonly onClose: () => void;
  readonly onServerAdded: () => void;
  readonly editingServer?: ConnectionConfig | null; // For edit mode
}

export const AddServerForm: React.FC<AddServerFormProps> = ({
  isVisible,
  onClose,
  onServerAdded,
  editingServer
}) => {
  const { theme } = useTheme();
  
  const [formData, setFormData] = useState<ConnectionFormData>({
    serverName: '',
    host: 'localhost',
    port: '5432',
    database: '',
    user: '',
    password: '',
    ssl: false
  });
  
  const [error, setError] = useState<string | null>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTestPassed, setIsTestPassed] = useState(false);
  const isEditMode = editingServer != null;

  // Initialize form data when editing
  useEffect(() => {
    if (editingServer) {
      setFormData({
        serverName: editingServer.name,
        host: editingServer.host,
        port: editingServer.port.toString(),
        database: editingServer.database,
        user: editingServer.user,
        password: editingServer.password,
        ssl: editingServer.ssl
      });
      setIsTestPassed(true); // Assume existing connection is valid
    } else {
      // Reset to defaults for add mode
      setFormData({
        serverName: '',
        host: 'localhost',
        port: '5432',
        database: '',
        user: '',
        password: '',
        ssl: false
      });
      setIsTestPassed(false);
    }
    setError(null);
  }, [editingServer]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible]);

  const handleInputChange = useCallback((field: keyof ConnectionFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
    setIsTestPassed(false);
  }, []);

  const handleTestConnection = useCallback(async () => {
    const port = parseInt(formData.port, 10);
    if (isNaN(port) || port < 1 || port > 65535) {
      setError('Please enter a valid port number (1-65535)');
      return;
    }

    if (!formData.host || !formData.database || !formData.user || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setIsTestingConnection(true);
      setError(null);

      const requestData = {
        host: formData.host.trim(),
        port,
        database: formData.database.trim(),
        user: formData.user.trim(),
        password: formData.password,
        ssl: formData.ssl
      };
      console.log('🔐 Sending test-connection request:', requestData);

      const result = await apiCall<{success: boolean; error?: string}>('/api/query/test-connection', requestData, {
        method: 'POST'
      });

      if (result.success) {
        setIsTestPassed(true);
      } else {
        throw new Error(result.error || 'Connection test failed');
      }

    } catch (err) {
      setError((err as Error).message);
      setIsTestPassed(false);
    } finally {
      setIsTestingConnection(false);
    }
  }, [formData]);

  const handleSave = useCallback(async () => {
    if (!isTestPassed) {
      setError('Please test the connection first');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const result = await apiCall<{success: boolean; error?: string}>('/api/connections/save', {
        ...(isEditMode ? { id: editingServer.id } : {}),
        name: formData.serverName.trim() || `${formData.user}@${formData.host}`,
        host: formData.host.trim(),
        port: parseInt(formData.port, 10),
        database: formData.database.trim(),
        user: formData.user.trim(),
        password: formData.password,
        ssl: formData.ssl
      }, {
        method: 'POST'
      });

      if (result.success) {
        // Reset form and close
        setFormData({
          serverName: '',
          host: 'localhost',
          port: '5432',
          database: '',
          user: '',
          password: '',
          ssl: false
        });
        setIsTestPassed(false);
        onServerAdded(); // Refresh server list
        onClose();
      } else {
        throw new Error(result.error || 'Failed to save server');
      }

    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  }, [formData, isTestPassed, onServerAdded, onClose, isEditMode, editingServer]);

  const handleCancel = useCallback(() => {
    // Reset form state
    setFormData({
      serverName: '',
      host: 'localhost',
      port: '5432',
      database: '',
      user: '',
      password: '',
      ssl: false
    });
    setError(null);
    setIsTestPassed(false);
    setIsTestingConnection(false);
    setIsSaving(false);
    onClose();
  }, [onClose]);

  if (!isVisible) return null;

  const modalStyles = {
    overlay: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)', // Darker backdrop for better visibility
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10001, // High enough for portal rendering
      backdropFilter: 'blur(2px)', // Stronger blur effect
      WebkitBackdropFilter: 'blur(2px)' // Safari support
    },
    modal: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      padding: '16px', // Smaller padding
      width: '420px', // Slightly smaller width
      maxWidth: '90vw',
      maxHeight: '90vh',
      overflow: 'auto',
      border: `1px solid ${theme.colors.border}`,
      boxShadow: theme.shadows.lg,
      position: 'relative' as const,
      zIndex: 10002 // Above overlay
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '8px', // Much smaller margin
      padding: '0.5rem' // Medium padding as requested
    },
    title: {
      fontSize: '1em', // Responsive to browser font size
      fontWeight: theme.typography.fontWeight.semibold,
      color: theme.colors.text,
      margin: 0
    },
    closeButton: {
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      color: theme.colors.textSecondary,
      fontSize: '1em',
      padding: '4px'
    },
    form: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '12px' // Smaller gap
    },
    fieldGroup: {
      display: 'flex',
      flexDirection: 'column' as const,
      gap: '4px' // Very small gap
    },
    label: {
      fontSize: '0.85em', // Small text, responsive
      fontWeight: theme.typography.fontWeight.medium,
      color: theme.colors.text,
      margin: 0
    },
    input: {
      padding: '6px 8px', // Smaller padding
      borderRadius: theme.borderRadius.md,
      border: `1px solid ${theme.colors.border}`,
      backgroundColor: theme.colors.background,
      color: theme.colors.text,
      fontSize: '0.9em', // Responsive font size
      fontFamily: theme.typography.fontFamily,
      minHeight: '2em' // Responsive height
    },
    checkbox: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px' // Small gap
    },
    errorMessage: {
      padding: '8px',
      backgroundColor: theme.colors.error + '20',
      color: theme.colors.error,
      borderRadius: theme.borderRadius.sm,
      fontSize: '0.8em', // Small text
      border: `1px solid ${theme.colors.error}40`,
      display: 'flex',
      alignItems: 'center',
      gap: '6px'
    },
    successMessage: {
      padding: '8px',
      backgroundColor: theme.colors.success + '20',
      color: theme.colors.success,
      borderRadius: theme.borderRadius.sm,
      fontSize: '0.8em', // Small text
      border: `1px solid ${theme.colors.success}40`,
      display: 'flex',
      alignItems: 'center',
      gap: '6px'
    },
    buttonGroup: {
      display: 'flex',
      gap: '8px', // Smaller gap
      marginTop: '16px' // Smaller margin
    },
    button: {
      flex: 1,
      padding: '8px 12px', // Smaller padding
      borderRadius: theme.borderRadius.md,
      border: 'none',
      cursor: 'pointer',
      fontSize: '0.85em', // Small text, responsive
      fontWeight: theme.typography.fontWeight.medium,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px', // Small gap
      minHeight: '2.2em' // Responsive height
    },
    testButton: {
      backgroundColor: theme.colors.surface,
      color: theme.colors.text,
      border: `1px solid ${theme.colors.border}`
    },
    saveButton: {
      backgroundColor: theme.colors.primary,
      color: '#ffffff',
      opacity: isTestPassed ? 1 : 0.5
    },
    cancelButton: {
      backgroundColor: theme.colors.surface,
      color: theme.colors.text,
      border: `1px solid ${theme.colors.border}`
    }
  };

  const modalContent = (
    <div 
      style={modalStyles.overlay}
      onClick={handleCancel}
    >
      <div 
        style={modalStyles.modal}
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal
      >
        {/* Header */}
        <div style={modalStyles.header}>
          <h2 style={modalStyles.title}>            
            {isEditMode ? "Edit Server" : "Add Server"}
          </h2>
          <button style={modalStyles.closeButton} onClick={handleCancel}>
            <VscIcon name="close" size={16} />
          </button>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div style={modalStyles.errorMessage}>
            <VscIcon name="error" size={16} />
            {error}
          </div>
        )}
        
        {isTestPassed && (
          <div style={modalStyles.successMessage}>
            <VscIcon name="check" size={16} />
            Connection test successful!
          </div>
        )}

        {/* Form */}
        <form style={modalStyles.form} onSubmit={(e) => e.preventDefault()}>
          <div style={modalStyles.fieldGroup}>
            <label style={modalStyles.label}>Server Name (Optional)</label>
            <input
              style={modalStyles.input}
              type="text"
              placeholder="My PostgreSQL Server"
              value={formData.serverName}
              onChange={(e) => handleInputChange('serverName', e.target.value)}
            />
          </div>

          <div style={modalStyles.fieldGroup}>
            <label style={modalStyles.label}>Host *</label>
            <input
              style={modalStyles.input}
              type="text"
              placeholder="localhost or IP address"
              value={formData.host}
              onChange={(e) => handleInputChange('host', e.target.value)}
              required
            />
          </div>

          <div style={modalStyles.fieldGroup}>
            <label style={modalStyles.label}>Port *</label>
            <input
              style={modalStyles.input}
              type="number"
              placeholder="5432"
              value={formData.port}
              onChange={(e) => handleInputChange('port', e.target.value)}
              min="1"
              max="65535"
              required
            />
          </div>

          <div style={modalStyles.fieldGroup}>
            <label style={modalStyles.label}>Database *</label>
            <input
              style={modalStyles.input}
              type="text"
              placeholder="Database name"
              value={formData.database}
              onChange={(e) => handleInputChange('database', e.target.value)}
              required
            />
          </div>

          <div style={modalStyles.fieldGroup}>
            <label style={modalStyles.label}>User *</label>
            <input
              style={modalStyles.input}
              type="text"
              placeholder="Username"
              value={formData.user}
              onChange={(e) => handleInputChange('user', e.target.value)}
              required
            />
          </div>

          <div style={modalStyles.fieldGroup}>
            <label style={modalStyles.label}>Password *</label>
            <input
              style={modalStyles.input}
              type="password"
              placeholder="Password"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              required
            />
          </div>

          <div style={modalStyles.checkbox}>
            <input
              type="checkbox"
              checked={formData.ssl}
              onChange={(e) => handleInputChange('ssl', e.target.checked)}
            />
            <label style={modalStyles.label}>Use SSL</label>
          </div>

          <div style={modalStyles.buttonGroup}>
            <button
              type="button"
              style={{ ...modalStyles.button, ...modalStyles.testButton }}
              onClick={handleTestConnection}
              disabled={isTestingConnection}
            >
              {isTestingConnection ? (
                <>
                  <VscIcon name="loading" size={16} className="vsc-icon--loading" />
                  Testing...
                </>
              ) : (
                <>
                  <VscIcon name="database" size={16} />
                  Test Connection
                </>
              )}
            </button>

            <button
              type="button"
              style={{ ...modalStyles.button, ...modalStyles.saveButton }}
              onClick={handleSave}
              disabled={!isTestPassed || isSaving}
            >
              {isSaving ? (
                <>
                  <VscIcon name="loading" size={16} className="vsc-icon--loading" />
                  Saving...
                </>
              ) : (
                <>
                  <VscIcon name="save" size={16} />
                  Save
                </>
              )}
            </button>

            <button
              type="button"
              style={{ ...modalStyles.button, ...modalStyles.cancelButton }}
              onClick={handleCancel}
            >
              <VscIcon name="close" size={16} />
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Render modal as a portal to avoid z-index stacking context issues
  return createPortal(modalContent, document.body);
};