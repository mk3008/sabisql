# Monaco Editor Theme Management Rules

Critical rules for handling Monaco Editor theme switching and preventing visual conflicts.

## Theme Switching Solution (CRITICAL)
**Why**: MonacoEditor's built-in theme switching fails due to CSS conflicts and incomplete DOM propagation
**How**: Use multi-layer approach with editor recreation and forced DOM styling

```tsx
// 1. Recreate editor instance on theme change
useEffect(() => {
  if (isInitialized && editorRef.current && containerRef.current) {
    const monacoTheme = theme === 'dark' ? 'vs-dark' : 'vs';
    
    // Get current state
    const currentValue = editorRef.current.getValue();
    const currentPosition = editorRef.current.getPosition();
    
    // Dispose and recreate with correct theme
    editorRef.current.dispose();
    const newEditor = monaco.editor.create(containerRef.current, {
      value: currentValue,
      language: 'sql',
      theme: monacoTheme, // Set theme at creation
      // ... other options
    });
    
    // Restore state and setup listeners
    if (currentPosition) newEditor.setPosition(currentPosition);
    // ... event listeners
    
    editorRef.current = newEditor;
  }
}, [theme, isInitialized]);
```

### Force DOM Style Application
**Why**: Some Monaco internal elements resist theme changes and need direct style manipulation
**How**: Apply theme colors directly to all Monaco DOM elements using setTimeout to ensure DOM is ready

```tsx
// 2. Force DOM styles on all Monaco elements
setTimeout(() => {
  const editorDom = newEditor.getDomNode();
  if (editorDom) {
    const bgColor = theme === 'dark' ? '#1e1e1e' : '#ffffff';
    const textColor = theme === 'dark' ? '#d4d4d4' : '#000000';
    
    // Apply to all Monaco internal elements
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
    
    monacoElements.forEach(selector => {
      const elements = editorDom.querySelectorAll(selector);
      elements.forEach(el => {
        (el as HTMLElement).style.backgroundColor = bgColor;
        (el as HTMLElement).style.color = textColor;
      });
    });
  }
}, 100);
```

### Container Style Backup
**Why**: Container theme colors provide fallback when Monaco theme application is delayed or incomplete
**How**: Apply theme colors to the container element

```tsx
<div style={{
  backgroundColor: theme === 'dark' ? '#1e1e1e' : '#ffffff',
  color: theme === 'dark' ? '#d4d4d4' : '#000000'
}}>
```

## Critical Monaco Theme Elements
Target these selectors for manual theme application:
- `.monaco-editor`: Main editor container
- `.view-lines`: Code content area  
- `.margin`: Line number and gutter area
- `.line-numbers`: Actual line numbers
- `.glyph-margin`: Icon margin area

## Theme Testing Validation
**Why**: Theme switching must work completely without visual artifacts or partial theming
**How**: Verify these specific theme behaviors
- [ ] **Theme switching works completely**:
  - [ ] Background color changes (main editor area)
  - [ ] Line numbers area background changes
  - [ ] Text color changes and remains readable
  - [ ] No partially themed elements remain
  - [ ] Content and cursor position preserved during theme switch
- [ ] No theme flicker on mount/tab switch