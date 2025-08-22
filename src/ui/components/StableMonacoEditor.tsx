/**
 * Stable Monaco Editor Component
 * Based on legacy implementation for stability
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as monaco from 'monaco-editor';

export interface StableMonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute?: (sql: string) => void;
  theme?: 'light' | 'dark';
  height?: string | number;
}

export const StableMonacoEditor: React.FC<StableMonacoEditorProps> = ({
  value,
  onChange,
  onExecute,
  theme = 'light',
  height = 400
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const valueRef = useRef(value);

  // Manage value synchronization
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // Initialize once only
  useEffect(() => {
    if (!containerRef.current || isInitialized) return;

    const initEditor = () => {
      console.log('Creating stable Monaco Editor');

      // Disable automaticLayout for simple configuration
      const editor = monaco.editor.create(containerRef.current!, {
        value: valueRef.current,
        language: 'sql',
        theme: theme === 'dark' ? 'vs-dark' : 'vs', // Initial theme
        readOnly: false, // Always editable
        automaticLayout: false, // Manual layout management
        fontSize: 14,
        lineNumbers: 'on',
        minimap: { enabled: false },
        scrollBeyondLastLine: false, // Minimal space after last line
        wordWrap: 'on',
        scrollbar: {
          horizontal: 'auto', // Enable horizontal scroll (legacy)
          vertical: 'auto',
          horizontalScrollbarSize: 10,
          verticalScrollbarSize: 10
        },
        tabSize: 2,
        insertSpaces: true,
        cursorStyle: 'line',
        cursorBlinking: 'blink',
        renderLineHighlight: 'line',
        selectionHighlight: true,
        occurrencesHighlight: 'singleFile', // Enable selection highlighting
        contextmenu: true,
        selectOnLineNumbers: true,
        folding: true,
        padding: { top: 0, bottom: 20 }, // Minimal bottom padding (2-3 lines)
        fixedOverflowWidgets: true // Prevent overflow widget issues
      });

      editorRef.current = editor;

      // Content change listener
      const disposable = editor.onDidChangeModelContent(() => {
        const newValue = editor.getValue();
        if (newValue !== valueRef.current) {
          onChange(newValue);
        }
      });

      // Keyboard shortcuts
      if (onExecute) {
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
          const currentValue = editor.getValue();
          onExecute(currentValue.trim());
        });
      }

      // Initial layout with proper timing
      setTimeout(() => {
        layoutEditor();
        
        // Ensure theme is applied after initialization
        const initialTheme = theme === 'dark' ? 'vs-dark' : 'vs';
        monaco.editor.setTheme(initialTheme);
        console.log('Monaco Editor initial theme set to:', initialTheme);
        
        // Force re-render the editor with new theme
        setTimeout(() => {
          editor.updateOptions({ theme: initialTheme });
          console.log('Monaco Editor options updated with theme:', initialTheme);
        }, 50);
        
        editor.focus();
        console.log('Stable Monaco Editor initialized successfully');
      }, 100);

      // Additional layout confirmation after container is fully rendered
      setTimeout(() => {
        layoutEditor();
      }, 300);

      // Final layout check to ensure proper sizing
      setTimeout(() => {
        layoutEditor();
      }, 800);

      setIsInitialized(true);

      // Cleanup
      return () => {
        disposable.dispose();
        editor.dispose();
      };
    };

    return initEditor();
  }, []); // Initialize once with no dependencies

  // Manual layout function based on legacy implementation
  const layoutEditor = useCallback(() => {
    if (editorRef.current && containerRef.current) {
      // Get the editor wrapper element (following legacy pattern)
      const containerRect = containerRef.current.getBoundingClientRect();
      
      // Use legacy approach: width without restriction, height with minimum
      const editorWidth = containerRect.width || 800; // Remove width restriction
      const editorHeight = Math.max(containerRect.height || 200, 100); // Minimum 100px, dynamic height

      console.log('Monaco Editor manual layout (legacy style):', {
        containerWidth: containerRect.width,
        containerHeight: containerRect.height,
        forcedWidth: editorWidth,
        forcedHeight: editorHeight,
        dynamicHeight: true
      });

      // Force layout with specific dimensions (legacy approach)
      editorRef.current.layout({
        width: editorWidth,
        height: editorHeight
      });
    }
  }, []);

  // 値の更新（外部からの変更のみ）
  useEffect(() => {
    if (editorRef.current && isInitialized) {
      const currentValue = editorRef.current.getValue();
      if (currentValue !== value) {
        const position = editorRef.current.getPosition();
        editorRef.current.setValue(value);
        if (position) {
          editorRef.current.setPosition(position);
        }
      }
    }
  }, [value, isInitialized]);

  // テーマ変更 - Force recreation approach
  useEffect(() => {
    if (isInitialized && editorRef.current && containerRef.current) {
      const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
      console.log('Monaco Editor theme change - RECREATING EDITOR:', {
        themeProps: theme,
        monacoTheme,
        isInitialized,
        editorExists: !!editorRef.current
      });
      
      // Get current state
      const currentValue = editorRef.current.getValue();
      const currentPosition = editorRef.current.getPosition();
      
      // Dispose old editor
      editorRef.current.dispose();
      
      // Create new editor with correct theme
      const newEditor = monaco.editor.create(containerRef.current, {
        value: currentValue,
        language: 'sql',
        theme: monacoTheme, // Set theme at creation
        readOnly: false,
        automaticLayout: false,
        fontSize: 14,
        lineNumbers: 'on',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        scrollbar: {
          horizontal: 'auto',
          vertical: 'auto',
          horizontalScrollbarSize: 10,
          verticalScrollbarSize: 10
        },
        tabSize: 2,
        insertSpaces: true,
        cursorStyle: 'line',
        cursorBlinking: 'blink',
        renderLineHighlight: 'line',
        selectionHighlight: true,
        occurrencesHighlight: 'singleFile', // Enable selection highlighting
        contextmenu: true,
        selectOnLineNumbers: true,
        folding: true,
        padding: { top: 0, bottom: 20 },
        fixedOverflowWidgets: true
      });
      
      // Restore state
      if (currentPosition) {
        newEditor.setPosition(currentPosition);
      }
      
      // Set up event listeners
      newEditor.onDidChangeModelContent(() => {
        const newValue = newEditor.getValue();
        if (newValue !== valueRef.current) {
          onChange(newValue);
        }
      });
      
      // Add keyboard shortcuts
      if (onExecute) {
        newEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
          const currentValue = newEditor.getValue();
          onExecute(currentValue.trim());
        });
      }
      
      // Update ref
      editorRef.current = newEditor;
      
      // Layout and focus
      setTimeout(() => {
        layoutEditor();
        
        // Force DOM style application to all Monaco Editor elements
        const editorDom = newEditor.getDomNode();
        if (editorDom) {
          const bgColor = theme === 'dark' ? '#1e1e1e' : '#ffffff';
          const textColor = theme === 'dark' ? '#d4d4d4' : '#000000';
          
          // Apply to main editor container
          editorDom.style.backgroundColor = bgColor;
          editorDom.style.color = textColor;
          
          // Apply to all Monaco Editor internal elements
          const monacoElements = [
            '.monaco-editor',
            '.monaco-editor .view-lines',
            '.monaco-editor .inputarea',
            '.monaco-editor .margin',
            '.monaco-editor .editor-container',
            '.monaco-editor .overflow-guard',
            '.monaco-editor .margin-view-overlays',
            '.monaco-editor .glyph-margin',
            '.monaco-editor .line-numbers',
            '.monaco-editor .margin-view-zones'
          ];
          
          // Selection highlight colors for theme
          const selectionBgColor = theme === 'dark' ? '#264f78' : '#add6ff';
          const inactiveSelectionBgColor = theme === 'dark' ? '#3a3d41' : '#e5e5e5';
          
          monacoElements.forEach(selector => {
            const elements = editorDom.querySelectorAll(selector);
            elements.forEach(el => {
              const element = el as HTMLElement;
              element.style.backgroundColor = bgColor;
              element.style.color = textColor;
            });
          });
          
          // Also apply to direct children
          const directChildren = editorDom.children;
          for (let i = 0; i < directChildren.length; i++) {
            const child = directChildren[i] as HTMLElement;
            child.style.backgroundColor = bgColor;
            child.style.color = textColor;
          }
          
          // Add selection highlight styles via CSS
          const styleId = 'monaco-selection-styles';
          let styleElement = document.getElementById(styleId) as HTMLStyleElement;
          if (!styleElement) {
            styleElement = document.createElement('style');
            styleElement.id = styleId;
            document.head.appendChild(styleElement);
          }
          
          styleElement.textContent = `
            .monaco-editor .selected-text, 
            .monaco-editor .view-line .mtk.selected {
              background-color: ${selectionBgColor} !important;
            }
            .monaco-editor.inactive .selected-text,
            .monaco-editor.inactive .view-line .mtk.selected {
              background-color: ${inactiveSelectionBgColor} !important;
            }
            .monaco-editor .margin {
              border-right: 1px solid ${theme === 'dark' ? '#333' : '#ddd'} !important;
            }
          `;
          
          console.log('Monaco Editor DOM styles applied to all elements:', { 
            backgroundColor: bgColor, 
            color: textColor,
            selectionBgColor,
            inactiveSelectionBgColor,
            elementsFound: monacoElements.length
          });
        }
        
        newEditor.focus();
        console.log('Monaco Editor recreated with theme:', monacoTheme);
      }, 100);
    }
  }, [theme, isInitialized]);

  // readOnly変更
  useEffect(() => {
    if (editorRef.current && isInitialized) {
      editorRef.current.updateOptions({ readOnly: false }); // 常に編集可能
    }
  }, [isInitialized]);

  // Resize handling - only window resize, no ResizeObserver to prevent loops
  useEffect(() => {
    const handleResize = () => layoutEditor();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [layoutEditor]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: typeof height === 'string' ? height : `${height}px`,
        minHeight: '200px',
        maxHeight: typeof height === 'string' ? height : `${height}px`, // Prevent infinite growth
        border: theme === 'dark' ? '1px solid #333' : '1px solid #ddd', // Dark border for dark theme
        borderRadius: '4px',
        overflow: 'hidden', // Monaco handles its own scrolling
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        position: 'relative', // Ensure proper positioning
        backgroundColor: theme === 'dark' ? '#1e1e1e' : '#ffffff', // Force background color based on theme
        color: theme === 'dark' ? '#d4d4d4' : '#000000' // Force text color based on theme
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
    </div>
  );
};