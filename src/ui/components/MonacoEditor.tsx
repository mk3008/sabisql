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
    if (!containerRef.current) return;

    const initializeEditor = async () => {
      try {
        // Configure SQL language support
        await configureMonacoSqlLanguage();

        // Create editor instance
        const editorInstance = monaco.editor.create(containerRef.current!, {
          value,
          language,
          theme: theme === 'dark' ? 'vs-dark' : theme === 'high-contrast' ? 'hc-black' : 'vs',
          readOnly,
          fontSize,
          tabSize,
          wordWrap,
          minimap: { enabled: minimap },
          lineNumbers,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          renderWhitespace: 'selection',
          folding: true,
          foldingHighlight: true,
          bracketPairColorization: { enabled: true },
          autoIndent: 'full',
          formatOnPaste: autoFormat,
          formatOnType: autoFormat,
          suggest: {
            showKeywords: true,
            showSnippets: true,
            showFunctions: true
          },
          quickSuggestions: {
            other: true,
            comments: false,
            strings: false
          }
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
            const selection = editorInstance.getSelection();
            
            // Execute selected text or entire content
            if (selection && !selection.isEmpty()) {
              const selectedText = editorInstance.getModel()?.getValueInRange(selection) || '';
              if (selectedText.trim()) {
                onExecute(selectedText.trim());
                return;
              }
            }
            
            if (currentValue.trim()) {
              onExecute(currentValue.trim());
            }
          });
        }

        setIsEditorReady(true);

        // Cleanup function
        return () => {
          subscription.dispose();
          editorInstance.dispose();
        };

      } catch (error) {
        console.error('Failed to initialize Monaco Editor:', error);
        return;
      }
    };

    initializeEditor();

    return () => {
      if (editorRef.current) {
        editorRef.current.dispose();
      }
    };
  }, []);

  // Update editor value when prop changes
  useEffect(() => {
    if (editorRef.current && isEditorReady) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== value) {
        editorRef.current.setValue(value);
      }
    }
  }, [value, isEditorReady]);

  // Update editor theme
  useEffect(() => {
    if (editorRef.current && isEditorReady) {
      const monacoTheme = theme === 'dark' ? 'vs-dark' : theme === 'high-contrast' ? 'hc-black' : 'vs';
      monaco.editor.setTheme(monacoTheme);
    }
  }, [theme, isEditorReady]);

  // Update editor options
  useEffect(() => {
    if (editorRef.current && isEditorReady) {
      editorRef.current.updateOptions({
        readOnly,
        fontSize,
        tabSize,
        wordWrap,
        minimap: { enabled: minimap },
        lineNumbers,
        formatOnPaste: autoFormat,
        formatOnType: autoFormat
      });
    }
  }, [readOnly, fontSize, tabSize, wordWrap, minimap, lineNumbers, autoFormat, isEditorReady]);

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