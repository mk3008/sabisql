/**
 * SQL Editor Component with integrated toolbar and functionality
 * Combines Monaco Editor with SQL-specific features
 */

import { useState, useCallback, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { StableMonacoEditor, StableMonacoEditorRef } from './StableMonacoEditor';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon, IconName } from './icons/VscIcon';
import './icons/VscIcon.css';

export interface SqlEditorProps {
  readonly initialValue?: string;
  readonly value?: string;
  readonly onChange?: (content: string) => void;
  readonly onExecuteQuery?: (sql: string) => void;
  readonly onFormatQuery?: (sql: string) => Promise<string>;
  readonly onSaveFile?: () => void;
  readonly isExecuting?: boolean;
  readonly theme?: 'light' | 'dark' | 'high-contrast';
  readonly readOnly?: boolean;
  readonly showToolbar?: boolean;
  readonly showLineNumbers?: boolean;
  readonly fontSize?: number;
  readonly height?: number | string;
}

export interface SqlEditorRef {
  layout: () => void;
}

interface EditorAction {
  readonly id: string;
  readonly label: string;
  readonly iconName: IconName;
  readonly shortcut: string;
  readonly disabled?: boolean;
}

export const SqlEditor = forwardRef<SqlEditorRef, SqlEditorProps>(({
  initialValue = '',
  value,
  onChange,
  onExecuteQuery,
  onFormatQuery,
  onSaveFile,
  isExecuting = false,
  // theme will be determined by useTheme hook
  showToolbar = true,
  height = 400
}, ref) => {
  const { theme } = useTheme();
  const [sqlContent, setSqlContent] = useState(value ?? initialValue);
  const [isFormatting, setIsFormatting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const editorRef = useRef<StableMonacoEditorRef>(null);

  // Expose layout function to parent
  useImperativeHandle(ref, () => ({
    layout: () => editorRef.current?.layout()
  }), []);

  // Update content when external value changes
  useEffect(() => {
    if (value !== undefined && value !== sqlContent) {
      setSqlContent(value);
      setHasUnsavedChanges(false);
    }
  }, [value, sqlContent]);

  const handleContentChange = useCallback((newValue: string) => {
    setSqlContent(newValue);
    setHasUnsavedChanges(newValue !== (value ?? initialValue));
    onChange?.(newValue);
  }, [initialValue, value, onChange]);

  const handleExecute = useCallback((sql: string) => {
    if (onExecuteQuery && !isExecuting) {
      onExecuteQuery(sql);
    }
  }, [onExecuteQuery, isExecuting]);

  const handleFormat = useCallback(async () => {
    if (!onFormatQuery || isFormatting) return;

    try {
      setIsFormatting(true);
      const textToFormat = sqlContent;
      
      if (textToFormat.trim()) {
        const formattedSql = await onFormatQuery(textToFormat);
        
        // Replace entire content
        setSqlContent(formattedSql);
        setHasUnsavedChanges(formattedSql !== (value ?? initialValue));
        onChange?.(formattedSql);
      }
    } catch (error) {
      console.error('Failed to format SQL:', error);
    } finally {
      setIsFormatting(false);
    }
  }, [onFormatQuery, sqlContent, initialValue, value, onChange, isFormatting]);

  const handleSave = useCallback(() => {
    if (onSaveFile && hasUnsavedChanges) {
      onSaveFile();
      setHasUnsavedChanges(false);
    }
  }, [onSaveFile, hasUnsavedChanges]);

  const handleFocus = useCallback(() => {
    // フォーカスはStableMonacoEditorが内部で管理
  }, []);

  const editorActions: EditorAction[] = [
    {
      id: 'execute',
      label: 'Execute',
      iconName: 'play',
      shortcut: 'Ctrl+Enter',
      disabled: isExecuting || !onExecuteQuery
    },
    {
      id: 'format',
      label: 'Format',
      iconName: 'code',
      shortcut: 'Ctrl+Shift+F',
      disabled: isFormatting || !onFormatQuery
    },
    {
      id: 'save',
      label: 'Save',
      iconName: 'save',
      shortcut: 'Ctrl+S',
      disabled: !hasUnsavedChanges || !onSaveFile
    }
  ];

  const handleActionClick = useCallback((actionId: string) => {
    switch (actionId) {
      case 'execute':
        handleExecute(sqlContent);
        break;
      case 'format':
        handleFormat();
        break;
      case 'save':
        handleSave();
        break;
      default:
        console.warn(`Unknown action: ${actionId}`);
    }
  }, [sqlContent, handleExecute, handleFormat, handleSave]);

  return (
    <div className="sql-editor" style={{ 
      display: 'flex', 
      flexDirection: 'column',
      height: '100%', // Ensure full height
      overflow: 'hidden', // Prevent scrolling within editor
      position: 'relative' // Establish positioning context
    }}>
      {showToolbar && (
        <div 
          className="sql-editor-toolbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px', // Reasonable gap
            padding: '4px 6px', // Reasonable padding
            margin: 0,
            backgroundColor: theme.colors.surface,
            borderBottom: `1px solid ${theme.colors.border}`,
            borderRadius: '4px 4px 0 0'
          }}
        >
          {editorActions.map(action => (
            <button
              key={action.id}
              onClick={() => handleActionClick(action.id)}
              disabled={action.disabled}
              title={`${action.label} (${action.shortcut})`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px', // Reasonable gap between icon and text
                padding: '4px 6px', // Reasonable padding
                margin: 0,
                borderRadius: '3px',
                backgroundColor: theme.colors.background,
                color: theme.colors.text,
                border: `1px solid ${theme.colors.border}`,
                cursor: action.disabled ? 'not-allowed' : 'pointer',
                opacity: action.disabled ? 0.5 : 1,
                fontSize: '12px', // Readable text size
                fontWeight: 'medium'
              }}
            >
              <VscIcon 
                name={action.iconName} 
                size={14} // Reasonable icon size
                className="vsc-icon"
              />
              <span>{action.label}</span>
            </button>
          ))}
          
          {hasUnsavedChanges && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                marginLeft: 'auto',
                padding: '4px 6px', // Reasonable padding
                fontSize: '11px', // Readable text size
                color: theme.colors.warning,
                fontWeight: 'medium'
              }}
            >
              <VscIcon name="warning" size={12} className="vsc-icon--warning" style={{ marginRight: '2px' }} />
              Unsaved changes
            </div>
          )}
        </div>
      )}
      
      <div className="sql-editor-content" onClick={handleFocus} style={{
        flex: 1, // Take remaining space
        overflow: 'hidden', // Let Monaco handle its own scrolling
        position: 'relative' // Positioning context
      }}>
        <StableMonacoEditor
          ref={editorRef}
          value={sqlContent}
          onChange={handleContentChange}
          onExecute={handleExecute}
          theme={(() => {
            const monacoTheme = theme.mode === 'dark' ? 'dark' : 'light';
            console.log('SqlEditor theme passing:', {
              themeMode: theme.mode,
              monacoTheme
            });
            return monacoTheme;
          })()}
          height={
            typeof height === 'string' 
              ? height 
              : Math.max(300, height - (showToolbar ? 40 : 0))
          }
        />
      </div>
      
      {isExecuting && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            fontWeight: 'medium',
            color: theme.colors.text,
            zIndex: 10, // Above editor content but below modal/resizer
            pointerEvents: 'none' // Allow clicks through when not needed
          }}
        >
          <VscIcon name="loading" size={16} className="vsc-icon--loading" style={{ marginRight: '8px' }} />
          Executing query...
        </div>
      )}
    </div>
  );
});