/**
 * Simplified Monaco Editor Component
 * Following monaco-editor-rules.md for proper theme and state management
 */

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import * as monaco from 'monaco-editor';

// Global theme flag to prevent flicker (as per monaco-editor-rules.md)
let globalThemeInitialized = false;

export interface SimpleMonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  theme?: 'light' | 'dark';
  readOnly?: boolean;
  height?: string | number;
}

export const SimpleMonacoEditor: React.FC<SimpleMonacoEditorProps> = ({
  value,
  onChange,
  theme = 'light',
  readOnly = false,
  height = 400
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Memoize editor options to prevent unnecessary remounts
  const editorOptions = useMemo(() => ({
    value,
    language: 'sql',
    theme: theme === 'dark' ? 'vs-dark' : 'vs',
    readOnly: false, // Always start editable
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 14,
    lineNumbers: 'on' as const,
    wordWrap: 'on' as const,
    tabSize: 2,
    insertSpaces: true,
    cursorStyle: 'line' as const,
    cursorBlinking: 'blink' as const,
    renderLineHighlight: 'line' as const,
    selectionHighlight: true,
    contextmenu: true,
    selectOnLineNumbers: true
  }), []); // Remove dependencies to prevent recreation

  // Debounced change handler (as per rules)
  const debouncedOnChange = useCallback(
    debounce((newValue: string) => onChange(newValue), 100),
    [onChange]
  );

  useEffect(() => {
    if (!containerRef.current || initialized) return;

    const initEditor = async () => {
      try {
        console.log('Creating Monaco Editor with proper theme management');

        // Initialize global theme once (prevent flicker)
        if (!globalThemeInitialized) {
          monaco.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
          globalThemeInitialized = true;
        }

        // Create editor with simple configuration
        const editor = monaco.editor.create(containerRef.current!, {
          value,
          language: 'sql',
          theme: theme === 'dark' ? 'vs-dark' : 'vs',
          readOnly: false,
          automaticLayout: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          fontSize: 14,
          lineNumbers: 'on',
          wordWrap: 'on'
        });
        editorRef.current = editor;

        // Handle content changes with debouncing
        const disposable = editor.onDidChangeModelContent(() => {
          const newValue = editor.getValue();
          debouncedOnChange(newValue);
        });

        // Apply theme and focus
        setTimeout(() => {
          monaco.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
          editor.focus();
          console.log('Monaco Editor initialized with theme:', theme);
        }, 50);

        setInitialized(true);

        return () => {
          disposable.dispose();
          editor.dispose();
        };
      } catch (error) {
        console.error('Failed to create Monaco Editor:', error);
        setInitialized(false);
      }
    };

    initEditor();
  }, []); // Initialize once only

  // Update readOnly when prop changes
  useEffect(() => {
    if (editorRef.current && initialized) {
      editorRef.current.updateOptions({ readOnly });
      console.log('ReadOnly set to:', readOnly);
    }
  }, [readOnly, initialized]);

  // Update theme when prop changes
  useEffect(() => {
    if (initialized) {
      const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
      monaco.editor.setTheme(monacoTheme);
      console.log('Theme applied:', monacoTheme);
    }
  }, [theme, initialized]);

  // Update value when prop changes
  useEffect(() => {
    if (editorRef.current && initialized) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== value) {
        editorRef.current.setValue(value);
      }
    }
  }, [value, initialized]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: typeof height === 'string' ? height : `${height}px`,
        border: '1px solid #ddd',
        borderRadius: '4px',
        backgroundColor: initialized ? 'transparent' : '#f5f5f5'
      }}
    >
      {!initialized && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: '#666',
          fontSize: '14px'
        }}>
          Loading Monaco Editor...
        </div>
      )}
    </div>
  );
};

// Debounce utility function
function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}