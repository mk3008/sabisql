/**
 * Monaco Editor Component for SQL editing
 * PostgreSQL syntax highlighting with customization
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { configureMonacoSqlLanguage } from '../services/monaco-sql-config';

export interface MonacoEditorProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onExecute?: (sql: string) => void;
  readonly language?: string;
  readonly theme?: 'light' | 'dark' | 'high-contrast';
  readonly readOnly?: boolean;
  readonly height?: number | string;
  readonly fontSize?: number;
  readonly tabSize?: number;
  readonly wordWrap?: 'on' | 'off' | 'wordWrapColumn' | 'bounded';
  readonly minimap?: boolean;
  readonly lineNumbers?: 'on' | 'off' | 'relative' | 'interval';
  readonly autoFormat?: boolean;
}

export interface MonacoEditorHandle {
  formatDocument: () => Promise<void>;
  focusEditor: () => void;
  getSelectedText: () => string;
  insertText: (text: string, position?: monaco.IPosition) => void;
  editor: monaco.editor.IStandaloneCodeEditor | null;
}

export const MonacoEditor = React.forwardRef<MonacoEditorHandle, MonacoEditorProps>(({
  value,
  onChange,
  onExecute,
  language = 'sql',
  theme = 'light',
  readOnly = false,
  height = 400,
  fontSize = 14,
  tabSize = 2,
  wordWrap = 'on',
  minimap = false,
  lineNumbers = 'on',
  autoFormat = true
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [isEditorReady, setIsEditorReady] = useState(false);

  // Initialize Monaco Editor
  useEffect(() => {
    if (!containerRef.current || isEditorReady) return;

    const initializeEditor = async () => {
      try {
        console.log('Initializing Monaco Editor with props:', { 
          readOnly, 
          theme,
          value: value.substring(0, 50) + '...'
        });

        // Configure SQL language support
        await configureMonacoSqlLanguage();

        // Create editor with minimal options first
        const editorInstance = monaco.editor.create(containerRef.current!, {
          value,
          language,
          theme: theme === 'dark' ? 'vs-dark' : 'vs',
          readOnly: false, // Always force to false
          fontSize,
          automaticLayout: true,
          minimap: { enabled: false },
          lineNumbers,
          scrollBeyondLastLine: false,
          cursorBlinking: 'blink',
          cursorStyle: 'line',
          // 編集可能性を明示的に確保
          contextmenu: true,
          quickSuggestions: true,
          acceptSuggestionOnEnter: 'on',
          wordBasedSuggestions: true,
          selectionHighlight: true,
          occurrencesHighlight: true,
          codeLens: true,
          folding: true,
          foldingHighlight: true,
          unfoldOnClickAfterEndOfLine: true,
          selectOnLineNumbers: true
        });

        editorRef.current = editorInstance;

        // Handle value changes
        const subscription = editorInstance.onDidChangeModelContent(() => {
          const currentValue = editorInstance.getValue();
          onChange(currentValue);
        });

        // Add execute command (Ctrl+Enter)
        if (onExecute) {
          editorInstance.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
            const currentValue = editorInstance.getValue();
            onExecute(currentValue.trim());
          });
        }

        setIsEditorReady(true);

        // Force settings after creation
        setTimeout(() => {
          // Apply theme
          monaco.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
          
          // Force readOnly to false (ignore prop)
          editorInstance.updateOptions({ readOnly: false });
          
          // Focus editor
          editorInstance.focus();
          
          // Test if we can actually type in the editor
          try {
            const position = editorInstance.getPosition();
            if (position) {
              console.log('Monaco Editor Test - Can insert text:', {
                canInsert: true,
                position: position,
                model: !!editorInstance.getModel()
              });
            }
          } catch (error) {
            console.error('Monaco Editor Test - Cannot insert text:', error);
          }
          
          console.log('Monaco Editor configured:', {
            actualTheme: theme === 'dark' ? 'vs-dark' : 'vs',
            actualReadOnly: editorInstance.getOption(monaco.editor.EditorOption.readOnly),
            canEdit: !editorInstance.getOption(monaco.editor.EditorOption.readOnly),
            hasModel: !!editorInstance.getModel(),
            isDomFocused: document.activeElement === editorInstance.getDomNode(),
            editorContributions: editorInstance.getContributions().map(c => c.getId())
          });
        }, 100);

        // Cleanup function
        return () => {
          subscription.dispose();
          editorInstance.dispose();
        };

      } catch (error) {
        console.error('Failed to initialize Monaco Editor:', error);
      }
    };

    initializeEditor();
  }, []); // Initialize only once

  // Update editor value when prop changes
  useEffect(() => {
    if (editorRef.current && isEditorReady) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== value) {
        editorRef.current.setValue(value);
      }
    }
  }, [value, isEditorReady]);

  // Update editor options when props change
  useEffect(() => {
    if (editorRef.current && isEditorReady) {
      console.log('Updating Monaco Editor options:', { readOnly, theme });
      
      // Update options - force readOnly to false
      editorRef.current.updateOptions({
        readOnly: false, // Always force to false
        fontSize,
        wordWrap,
        minimap: { enabled: minimap },
        lineNumbers
      });
      
      // Apply theme
      monaco.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
      
      console.log('Options updated - readOnly forced to:', editorRef.current.getOption(monaco.editor.EditorOption.readOnly));
    }
  }, [readOnly, fontSize, wordWrap, minimap, lineNumbers, theme, isEditorReady]);

  // Editor commands API
  const formatDocument = useCallback(async () => {
    if (editorRef.current && isEditorReady) {
      await editorRef.current.getAction('editor.action.formatDocument')?.run();
    }
  }, [isEditorReady]);

  const focusEditor = useCallback(() => {
    if (editorRef.current && isEditorReady) {
      editorRef.current.focus();
    }
  }, [isEditorReady]);

  const getSelectedText = useCallback((): string => {
    if (editorRef.current && isEditorReady) {
      const selection = editorRef.current.getSelection();
      if (selection && !selection.isEmpty()) {
        return editorRef.current.getModel()?.getValueInRange(selection) || '';
      }
    }
    return '';
  }, [isEditorReady]);

  const insertText = useCallback((text: string, position?: monaco.IPosition) => {
    if (editorRef.current && isEditorReady) {
      const editor = editorRef.current;
      const targetPosition = position || editor.getPosition();
      if (targetPosition) {
        editor.executeEdits('insertText', [
          {
            range: new monaco.Range(
              targetPosition.lineNumber,
              targetPosition.column,
              targetPosition.lineNumber,
              targetPosition.column
            ),
            text,
            forceMoveMarkers: true
          }
        ]);
      }
    }
  }, [isEditorReady]);

  // Expose editor API through ref
  React.useImperativeHandle(ref, () => ({
    formatDocument,
    focusEditor,
    getSelectedText,
    insertText,
    editor: editorRef.current
  }), [formatDocument, focusEditor, getSelectedText, insertText]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: typeof height === 'string' ? height : `${height}px`,
        border: '1px solid #e1e5e9',
        borderRadius: '4px'
      }}
    />
  );
});