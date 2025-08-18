/**
 * SQL Editor Component with integrated toolbar and functionality
 * Combines Monaco Editor with SQL-specific features
 */

import React, { useState, useCallback, useRef } from 'react';
import { MonacoEditor, MonacoEditorHandle } from './MonacoEditor';

export interface SqlEditorProps {
  readonly initialValue?: string;
  readonly onExecuteQuery?: (sql: string) => void;
  readonly onFormatQuery?: (sql: string) => Promise<string>;
  readonly onSaveFile?: (content: string) => void;
  readonly isExecuting?: boolean;
  readonly theme?: 'light' | 'dark' | 'high-contrast';
  readonly readOnly?: boolean;
  readonly showToolbar?: boolean;
  readonly showLineNumbers?: boolean;
  readonly fontSize?: number;
  readonly height?: number;
}

interface EditorAction {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly shortcut: string;
  readonly disabled?: boolean;
}

export const SqlEditor: React.FC<SqlEditorProps> = ({
  initialValue = '',
  onExecuteQuery,
  onFormatQuery,
  onSaveFile,
  isExecuting = false,
  theme = 'light',
  readOnly = false,
  showToolbar = true,
  showLineNumbers = true,
  fontSize = 14,
  height = 400
}) => {
  const [sqlContent, setSqlContent] = useState(initialValue);
  const [isFormatting, setIsFormatting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const editorRef = useRef<MonacoEditorHandle>(null);

  const handleContentChange = useCallback((newValue: string) => {
    setSqlContent(newValue);
    setHasUnsavedChanges(newValue !== initialValue);
  }, [initialValue]);

  const handleExecute = useCallback((sql: string) => {
    if (onExecuteQuery && !isExecuting) {
      onExecuteQuery(sql);
    }
  }, [onExecuteQuery, isExecuting]);

  const handleFormat = useCallback(async () => {
    if (!onFormatQuery || isFormatting) return;

    try {
      setIsFormatting(true);
      const selectedText = editorRef.current?.getSelectedText() || '';
      const textToFormat = selectedText || sqlContent;
      
      if (textToFormat.trim()) {
        const formattedSql = await onFormatQuery(textToFormat);
        
        if (selectedText) {
          // Replace selected text
          // TODO: Implement selected text replacement
          console.log('Formatted selected text:', formattedSql);
        } else {
          // Replace entire content
          setSqlContent(formattedSql);
          setHasUnsavedChanges(formattedSql !== initialValue);
        }
      }
    } catch (error) {
      console.error('Failed to format SQL:', error);
    } finally {
      setIsFormatting(false);
    }
  }, [onFormatQuery, sqlContent, initialValue, isFormatting]);

  const handleSave = useCallback(() => {
    if (onSaveFile && hasUnsavedChanges) {
      onSaveFile(sqlContent);
      setHasUnsavedChanges(false);
    }
  }, [onSaveFile, sqlContent, hasUnsavedChanges]);

  const handleFocus = useCallback(() => {
    editorRef.current?.focusEditor();
  }, []);

  const editorActions: EditorAction[] = [
    {
      id: 'execute',
      label: 'Execute',
      icon: '▶',
      shortcut: 'Ctrl+Enter',
      disabled: isExecuting || !onExecuteQuery
    },
    {
      id: 'format',
      label: 'Format',
      icon: '⚡',
      shortcut: 'Ctrl+Shift+F',
      disabled: isFormatting || !onFormatQuery
    },
    {
      id: 'save',
      label: 'Save',
      icon: '💾',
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
    <div className="sql-editor" style={{ display: 'flex', flexDirection: 'column' }}>
      {showToolbar && (
        <div 
          className="sql-editor-toolbar"
          style={{
            display: 'flex',
            gap: '8px',
            padding: '8px',
            backgroundColor: theme === 'dark' ? '#1e1e1e' : '#f8f9fa',
            borderBottom: `1px solid ${theme === 'dark' ? '#333' : '#e1e5e9'}`,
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
                gap: '4px',
                padding: '6px 12px',
                border: 'none',
                borderRadius: '4px',
                backgroundColor: theme === 'dark' ? '#333' : '#fff',
                color: theme === 'dark' ? '#fff' : '#333',
                cursor: action.disabled ? 'not-allowed' : 'pointer',
                opacity: action.disabled ? 0.5 : 1,
                fontSize: '12px',
                fontWeight: 'medium'
              }}
            >
              <span>{action.icon}</span>
              <span>{action.label}</span>
            </button>
          ))}
          
          {hasUnsavedChanges && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                marginLeft: 'auto',
                padding: '6px 8px',
                fontSize: '12px',
                color: theme === 'dark' ? '#ffa500' : '#d97706',
                fontWeight: 'medium'
              }}
            >
              ● Unsaved changes
            </div>
          )}
        </div>
      )}
      
      <div className="sql-editor-content" onClick={handleFocus}>
        <MonacoEditor
          ref={editorRef}
          value={sqlContent}
          onChange={handleContentChange}
          onExecute={handleExecute}
          theme={theme}
          readOnly={readOnly}
          height={height - (showToolbar ? 40 : 0)}
          fontSize={fontSize}
          lineNumbers={showLineNumbers ? 'on' : 'off'}
          minimap={false}
          wordWrap="on"
          autoFormat={true}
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
            color: theme === 'dark' ? '#fff' : '#333'
          }}
        >
          ⏳ Executing query...
        </div>
      )}
    </div>
  );
};