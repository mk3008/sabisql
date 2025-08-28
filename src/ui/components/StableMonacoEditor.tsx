/**
 * Stable Monaco Editor Component
 * Based on legacy implementation for stability
 */

import { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import * as monaco from 'monaco-editor';

// Configure Monaco Editor environment to suppress web worker warnings
if (typeof window !== 'undefined' && !window.MonacoEnvironment) {
  window.MonacoEnvironment = {
    getWorkerUrl: function (_moduleId: string, _label: string) {
      // Return empty worker URL to disable workers entirely
      void _moduleId;
      void _label;
      return 'data:text/javascript,';
    },
    getWorker: function (_moduleId: string, _label: string) {
      void _moduleId;
      void _label;
      // Return minimal no-op worker
      return new Worker('data:text/javascript,self.postMessage({});');
    }
  };
}

export interface StableMonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute?: (sql: string) => void;
  onSave?: () => void;
  onFormat?: (sql: string) => Promise<string>;
  theme?: 'light' | 'dark';
  height?: string | number;
}

export interface StableMonacoEditorRef {
  layout: () => void;
  triggerFormat: () => Promise<void>;
  getValue: () => string;
}

export const StableMonacoEditor = forwardRef<StableMonacoEditorRef, StableMonacoEditorProps>(({
  value,
  onChange,
  onExecute,
  onSave,
  onFormat,
  theme = 'light'
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const valueRef = useRef(value);

  // Manage value synchronization
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // Manual layout function following rules/monaco-editor-layout-sizing.md
  const layoutEditor = useCallback(() => {
    if (editorRef.current && containerRef.current) {
      // Use getBoundingClientRect for accurate dimensions (per rules)
      const containerRect = containerRef.current.getBoundingClientRect();
      const editorWidth = containerRect.width || 800;
      const editorHeight = Math.max(containerRect.height || 200, 100);
      
      // Manual layout call (per rules)
      editorRef.current.layout({
        width: editorWidth,
        height: editorHeight
      });
    }
  }, []);

  // Initialize once only
  useEffect(() => {
    if (!containerRef.current || isInitialized) return;

    // Add global error handler for Monaco Editor
    const originalConsoleError = console.error;
    const handleMonacoError = (...args: unknown[]) => {
      const message = args[0]?.toString() || '';
      if (message.includes('Canceled') || 
          message.includes('monaco-editor') ||
          message.includes('worker') ||
          message.includes('borderBottom') ||
          message.includes('borderRight') ||
          message.includes('style property during rerender')) {
        // Suppress Monaco Editor and React DOM styling warnings
        return;
      }
      originalConsoleError.apply(console, args);
    };
    console.error = handleMonacoError;

    // Handle unhandled promise rejections for Monaco Editor
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason?.toString() || '';
      if (reason.includes('Canceled') || reason.includes('monaco') || reason.includes('worker')) {
        event.preventDefault();
        return;
      }
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    const initEditor = () => {
      console.log('🔄 Monaco: Initializing editor, onExecute available:', !!onExecute);
      
      // Monaco configuration following rules/monaco-editor-layout-sizing.md
      const editor = monaco.editor.create(containerRef.current!, {
        value: valueRef.current,
        language: 'sql',
        theme: theme === 'dark' ? 'vs-dark' : 'vs',
        readOnly: false,
        automaticLayout: false, // CRITICAL: Manual layout only (per rules)
        fontSize: 14,
        lineNumbers: 'on',
        minimap: { enabled: false },
        scrollBeyondLastLine: true, // Allow scrolling 3 lines beyond last line for comfortable editing
        wordWrap: 'on',
        scrollbar: {
          horizontal: 'auto', // Enable when needed (per rules)
          vertical: 'auto',   // Enable when needed (per rules)
          horizontalScrollbarSize: 10,
          verticalScrollbarSize: 10
        },
        tabSize: 2,
        insertSpaces: true,
        cursorStyle: 'line',
        cursorBlinking: 'blink',
        renderLineHighlight: 'line',
        selectionHighlight: true,
        occurrencesHighlight: 'singleFile',
        contextmenu: true,
        selectOnLineNumbers: true,
        folding: true,
        padding: { top: 0, bottom: 0 },
        fixedOverflowWidgets: true
      });

      editorRef.current = editor;

      // Content change listener
      const disposable = editor.onDidChangeModelContent(() => {
        const newValue = editor.getValue();
        if (newValue !== valueRef.current) {
          onChange(newValue);
        }
      });

      // Note: Keyboard shortcuts are now managed dynamically in a separate useEffect

      // Initial layout
      layoutEditor();
      editor.focus();
      setIsInitialized(true);

      // Cleanup
      return () => {
        try {
          disposable.dispose();
          editor.dispose();
          // Restore original console.error
          console.error = originalConsoleError;
          // Remove unhandledrejection handler
          window.removeEventListener('unhandledrejection', handleUnhandledRejection);
        } catch (error) {
          // Suppress "Canceled" errors during React Strict Mode double execution
          if (error instanceof Error && !error.message.includes('Canceled')) {
            console.warn('Editor disposal warning:', error);
          }
        }
      };
    };

    return initEditor();
  }, []); // Initialize once with no dependencies

  // Manage keyboard commands dynamically when props change
  useEffect(() => {
    if (!editorRef.current || !isInitialized) return;

    const editor = editorRef.current;
    const commandDisposables: monaco.IDisposable[] = [];

    // Register Ctrl+Enter command
    if (onExecute) {
      console.log('🔄 Monaco: Re-registering Ctrl+Enter command, onExecute available:', !!onExecute);
      const commandId = editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        console.log('⚡ Ctrl+Enter detected in Monaco Editor (dynamic)');
        console.log('⚡ onExecute still available:', !!onExecute);
        const currentValue = editor.getValue();
        console.log('⚡ Executing query:', JSON.stringify(currentValue.trim()));
        onExecute(currentValue.trim());
      });
      console.log('🔄 Monaco: Dynamic command registered with ID:', commandId);
      
      if (commandId) {
        // Store disposable to clean up later
        const disposable = {
          dispose: () => {
            try {
              // Monaco Editor doesn't provide a direct way to remove commands
              // but we can overwrite with a no-op command
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {});
            } catch (error) {
              console.warn('Failed to dispose command:', error);
            }
          }
        };
        commandDisposables.push(disposable);
      }
    } else {
      console.log('🔄 Monaco: onExecute not available, removing Ctrl+Enter command');
    }

    // Register Ctrl+S command
    if (onSave) {
      const commandId = editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
        onSave();
      });
      
      if (commandId) {
        const disposable = {
          dispose: () => {
            try {
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {});
            } catch (error) {
              console.warn('Failed to dispose save command:', error);
            }
          }
        };
        commandDisposables.push(disposable);
      }
    }

    // Register Ctrl+Shift+F command
    if (onFormat) {
      const commandId = editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, async () => {
        try {
          const currentValue = editor.getValue();
          const formattedSql = await onFormat(currentValue);
          
          const position = editor.getPosition();
          const model = editor.getModel();
          if (model && formattedSql !== currentValue) {
            const range = model.getFullModelRange();
            editor.pushUndoStop();
            
            const editOperation = {
              range: range,
              text: formattedSql,
              forceMoveMarkers: true
            };
            
            editor.executeEdits('sql-format', [editOperation]);
            editor.pushUndoStop();
            
            if (position) {
              try {
                editor.setPosition(position);
              } catch {
                const lineCount = model.getLineCount();
                const lastLineLength = model.getLineLength(lineCount);
                editor.setPosition({ lineNumber: lineCount, column: lastLineLength + 1 });
              }
            }
          }
        } catch (error) {
          console.error('Format shortcut error:', error);
        }
      });
      
      if (commandId) {
        const disposable = {
          dispose: () => {
            try {
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, () => {});
            } catch (error) {
              console.warn('Failed to dispose format command:', error);
            }
          }
        };
        commandDisposables.push(disposable);
      }
    }

    // Cleanup function
    return () => {
      commandDisposables.forEach(disposable => {
        try {
          disposable.dispose();
        } catch (error) {
          console.warn('Failed to dispose command:', error);
        }
      });
    };
  }, [onExecute, onSave, onFormat, isInitialized]);

  // Format function that can be called externally
  const triggerFormat = useCallback(async (): Promise<void> => {
    if (!editorRef.current || !onFormat) {
      return;
    }

    try {
      const currentValue = editorRef.current.getValue();
      const formattedSql = await onFormat(currentValue);
      
      // Store cursor position
      const position = editorRef.current.getPosition();
      
      // Update editor content using proper method that maintains undo history
      const model = editorRef.current.getModel();
      if (model && formattedSql !== currentValue) {
        const range = model.getFullModelRange();
        
        // Create a proper undo stop before formatting
        editorRef.current.pushUndoStop();
        
        // Apply the formatting edit
        const editOperation = {
          range: range,
          text: formattedSql,
          forceMoveMarkers: true
        };
        
        editorRef.current.executeEdits('sql-format', [editOperation]);
        
        // Create another undo stop after formatting to group the operation
        editorRef.current.pushUndoStop();
        
        // Restore cursor position if possible
        if (position) {
          try {
            editorRef.current.setPosition(position);
          } catch {
            // If position is invalid, place cursor at end
            const lineCount = model.getLineCount();
            const lastLineLength = model.getLineLength(lineCount);
            editorRef.current.setPosition({ lineNumber: lineCount, column: lastLineLength + 1 });
          }
        }
      }
    } catch (error) {
      console.error('Trigger format error:', error);
    }
  }, [onFormat]);

  // Expose layout and format functions to parent components
  useImperativeHandle(ref, () => ({
    layout: layoutEditor,
    triggerFormat,
    getValue: () => editorRef.current?.getValue() || ''
  }), [layoutEditor, triggerFormat]);

  // Value update (external changes only)
  useEffect(() => {
    if (editorRef.current && isInitialized) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== value) {
        const position = editorRef.current.getPosition();
        const model = editorRef.current.getModel();
        
        if (model) {
          // Use executeEdits to maintain undo history for external value changes
          const range = model.getFullModelRange();
          
          // Only create undo stop for significant external changes
          // Skip for formatting-related changes (they handle their own undo stops)
          const isFormattingChange = value.trim() !== '' && currentValue.trim() !== '' && 
                                   value.replace(/\s+/g, ' ') === currentValue.replace(/\s+/g, ' ');
          
          if (!isFormattingChange) {
            editorRef.current.pushUndoStop();
          }
          
          const editOperation = {
            range: range,
            text: value,
            forceMoveMarkers: true
          };
          
          editorRef.current.executeEdits('external-value-update', [editOperation]);
          
          if (!isFormattingChange) {
            editorRef.current.pushUndoStop();
          }
          
          if (position) {
            try {
              editorRef.current.setPosition(position);
            } catch {
              // Position might be invalid after content change
            }
          }
        }
      }
    }
  }, [value, isInitialized]);

  // Theme change - Simple theme update without recreation
  useEffect(() => {
    if (isInitialized && editorRef.current) {
      const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
      
      try {
        monaco.editor.setTheme(monacoTheme);
        editorRef.current.updateOptions({ theme: monacoTheme });
      } catch (error) {
        console.warn('Theme update error (non-critical):', error);
      }
    }
  }, [theme, isInitialized]);

  // Listen for panel resize events (global custom event)
  useEffect(() => {
    if (!isInitialized) return;

    const handleForceLayout = () => {
      // Small delay to ensure DOM layout is stable
      setTimeout(layoutEditor, 50);
    };

    window.addEventListener('monaco-force-layout', handleForceLayout);
    
    return () => {
      window.removeEventListener('monaco-force-layout', handleForceLayout);
    };
  }, [isInitialized, layoutEditor]);

  // Container layout following rules/monaco-editor-layout-sizing.md
  return (
    <div
      ref={containerRef}
      style={{
        // Inside VerticalResizablePanel - take full container height
        height: '100%', // Full height within the resizable panel
        width: '100%',
        // Remove flex sizing that was limiting height
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden', // Monaco handles its own scrolling
        border: theme === 'dark' ? '1px solid #333' : '1px solid #ddd',
        borderRadius: '4px',
        backgroundColor: theme === 'dark' ? '#1e1e1e' : '#ffffff',
        color: theme === 'dark' ? '#d4d4d4' : '#000000'
      }}
    >
      {!isInitialized && (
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
      {/* RED DEBUG WINDOW COMPLETELY REMOVED */}
    </div>
  );
});

export default StableMonacoEditor;