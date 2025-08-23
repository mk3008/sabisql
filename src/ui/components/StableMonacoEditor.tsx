/**
 * Stable Monaco Editor Component
 * Based on legacy implementation for stability
 */

import { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import * as monaco from 'monaco-editor';

export interface StableMonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute?: (sql: string) => void;
  theme?: 'light' | 'dark';
  height?: string | number;
}

export interface StableMonacoEditorRef {
  layout: () => void;
}

export const StableMonacoEditor = forwardRef<StableMonacoEditorRef, StableMonacoEditorProps>(({
  value,
  onChange,
  onExecute,
  theme = 'light',
  height = 400
}, ref) => {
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
        scrollBeyondLastLine: true, // Allow scrolling beyond last line to ensure visibility
        wordWrap: 'on',
        scrollbar: {
          horizontal: 'auto', // Enable horizontal scroll (legacy)
          vertical: 'visible', // Always show vertical scrollbar for consistency
          horizontalScrollbarSize: 10,
          verticalScrollbarSize: 10,
          alwaysConsumeMouseWheel: false, // Allow scrolling parent when at end
          useShadows: false, // Improve scroll performance
          verticalHasArrows: false, // Simplify scrollbar
          horizontalHasArrows: false, // Simplify scrollbar
          handleMouseWheel: true, // Ensure mouse wheel works
          verticalSliderSize: 10, // Consistent scrollbar size
          horizontalSliderSize: 10 // Consistent scrollbar size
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
        padding: { top: 0, bottom: 0 }, // No bottom padding to avoid scroll issues
        fixedOverflowWidgets: true, // Prevent overflow widget issues
        overviewRulerLanes: 0, // Disable overview ruler to avoid scroll calculation issues
        hideCursorInOverviewRuler: true, // Reduce scroll calculation complexity
        overviewRulerBorder: false, // Simplify scroll area
        revealHorizontalRightPadding: 0, // No extra padding affecting scroll
        smoothScrolling: false // Disable smooth scrolling to avoid layout issues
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

      // Initial layout
      layoutEditor();
      
      // Focus editor
      editor.focus();

      setIsInitialized(true);

      // Cleanup
      return () => {
        disposable.dispose();
        editor.dispose();
      };
    };

    return initEditor();
  }, []); // Initialize once with no dependencies

  // Manual layout function - simplified and optimized
  const layoutEditor = useCallback(() => {
    
    if (editorRef.current && containerRef.current) {
      // Get the exact container dimensions
      const rect = containerRef.current.getBoundingClientRect();
      
      const model = editorRef.current.getModel();
      
      const width = Math.max(rect.width || 400, 200);
      const height = Math.max(rect.height || 300, 150);


      // Apply layout immediately
      editorRef.current.layout({ width, height });
      
      // Multiple layout calls to ensure proper sizing
      editorRef.current.layout({ width, height });
      editorRef.current.layout({ width, height }); // Double layout for stubborn cases
      
      // Enhanced scroll range recalculation for small heights
      if (model) {
        const lineCount = model.getLineCount();
        const currentScrollTop = editorRef.current.getScrollTop();
        const currentSelection = editorRef.current.getSelection();
        
        // Apply multiple layout calls to ensure proper calculation
        editorRef.current.layout({ width, height });
        
        // 強制的なスクロール範囲修正 - Monaco Editorのスクロール制限を回避
        if (lineCount > 1) {
          // Method 1: Complete scroll range reset
          editorRef.current.revealLineInCenter(lineCount);
          const maxScrollCalculated = editorRef.current.getScrollHeight() - editorRef.current.getLayoutInfo().height;
          
          // Method 2: Force scroll beyond normal limits
          editorRef.current.setScrollTop(maxScrollCalculated + 50); // Go beyond calculated limit
          editorRef.current.setScrollTop(0); // Reset to top
          
          // Method 3: Force layout recalculation after extreme scroll
          editorRef.current.layout({ width, height });
          
          // Method 4: Verify and force correct scroll range
          const actualMaxScroll = editorRef.current.getScrollHeight() - editorRef.current.getLayoutInfo().height;
          if (actualMaxScroll < maxScrollCalculated) {
            // Monaco is limiting scroll - force content height recalculation
            editorRef.current.updateOptions({ 
              scrollBeyondLastLine: false 
            });
            editorRef.current.layout({ width, height });
            editorRef.current.updateOptions({ 
              scrollBeyondLastLine: true 
            });
            editorRef.current.layout({ width, height });
          }
        }
        
        
        // Restore scroll position carefully
        const maxScrollTop = Math.max(0, editorRef.current.getScrollHeight() - editorRef.current.getLayoutInfo().height);
        const safeScrollTop = Math.min(currentScrollTop, maxScrollTop);
        editorRef.current.setScrollTop(safeScrollTop);
        
        // Restore selection
        if (currentSelection) {
          editorRef.current.setSelection(currentSelection);
        }
      }
    }
  }, []);

  // Expose layout function to parent components
  useImperativeHandle(ref, () => ({
    layout: layoutEditor
  }), [layoutEditor]);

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

  // テーマ変更 - Simple theme update without recreation
  useEffect(() => {
    if (isInitialized && editorRef.current) {
      const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
      
      // Simple theme update without recreation
      try {
        monaco.editor.setTheme(monacoTheme);
        editorRef.current.updateOptions({ theme: monacoTheme });
      } catch (error) {
        console.warn('Theme update error (non-critical):', error);
      }
    }
  }, [theme, isInitialized]);

  // readOnly変更
  useEffect(() => {
    if (editorRef.current && isInitialized) {
      editorRef.current.updateOptions({ readOnly: false }); // 常に編集可能
    }
  }, [isInitialized]);

  // Resize is handled manually via ref.layout() - no automatic resize listeners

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
});