# Monaco Editor Integration Rules

Rules for Monaco Editor SQL integration, theme management, and remount prevention.

### Theme Management (CRITICAL)
**Why**: MonacoEditor theme switching often fails due to CSS conflicts and internal DOM structure
**How**: Use multi-layered approach with DOM manipulation and editor recreation

#### Theme Switching Problem
MonacoEditor's built-in theme switching (`monaco.editor.setTheme()`) often fails because:
- CSS from other components overrides Monaco's styles
- Internal DOM elements have their own background/color rules
- Theme changes don't propagate to all sub-elements

#### Solution: Force Theme Application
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

#### Container Style Backup
Also apply theme colors to the container:
```tsx
<div style={{
  backgroundColor: theme === 'dark' ? '#1e1e1e' : '#ffffff',
  color: theme === 'dark' ? '#d4d4d4' : '#000000'
}}>
```

#### Critical Monaco Theme Elements
- `.monaco-editor`: Main editor container
- `.view-lines`: Code content area
- `.margin`: Line number and gutter area
- `.line-numbers`: Actual line numbers
- `.glyph-margin`: Icon margin area
- `.margin-view-overlays`: Margin overlays

### Prevent Unnecessary Remounts  
**Why**: Inline objects/functions cause editor to recreate and lose state
**How**: Use `useMemo` for options, `useCallback` for handlers

### Editor Reference Management
**Why**: Proper cleanup prevents memory leaks and recreation issues
**How**: Store editor refs, dispose on unmount, avoid recreation

### Layout and Sizing Management (CRITICAL)
**Why**: Monaco Editor layout issues cause infinite loops, unwanted scrollbars, and excessive blank space
**How**: Follow these strict patterns:

#### Container Layout Pattern
```tsx
// Parent container - NEVER use percentage-based flex with Monaco
<div style={{ 
  flex: '0 0 auto', // Auto-size based on content, not percentage
  minHeight: '250px', // Set reasonable minimum for editing
  maxHeight: '40vh', // Limit maximum to prevent excessive space
  // DO NOT set fixed height unless absolutely necessary
  display: 'flex', 
  flexDirection: 'column',
  overflow: 'hidden'
}}>
```

#### Monaco Editor Configuration
```tsx
// Monaco options - prevent infinite loops
{
  automaticLayout: false, // CRITICAL: Manual layout only
  scrollbar: {
    horizontal: 'auto', // Enable when needed
    vertical: 'auto',   // Enable when needed
    horizontalScrollbarSize: 10,
    verticalScrollbarSize: 10
  },
  scrollBeyondLastLine: false, // Prevent excessive bottom space
  wordWrap: 'on'
}
```

#### Manual Layout Function
```tsx
const layoutEditor = useCallback(() => {
  if (editorRef.current && containerRef.current) {
    const containerRect = containerRef.current.getBoundingClientRect();
    const editorWidth = containerRect.width || 800;
    const editorHeight = Math.max(containerRect.height || 200, 100);
    
    editorRef.current.layout({
      width: editorWidth,
      height: editorHeight
    });
  }
}, [height]);
```

#### Common Layout Issues & Solutions
- **Infinite growing height**: Use `getBoundingClientRect()`, avoid ResizeObserver loops
- **Excessive blank space**: Remove fixed height, use `minHeight` instead
- **Missing scrollbars**: Set scrollbar to 'auto', not 'visible'
- **Layout not updating**: Call `layout()` manually after container changes

### IntelliSense Configuration
**Why**: SQL completions improve developer productivity and reduce errors  
**How**: Register SQL language once, provide completion items with workspace context

### Common Issues & Solutions
- **Dark mode flash**: Define theme globally once, apply on mount
- **State loss on tab switch**: Hide/show with CSS, don't unmount editor
- **Missing IntelliSense**: Set language to 'sql', register completion provider
- **Excessive blank space**: Debug with background colors, fix container heights
- **Layout loops**: Avoid ResizeObserver, use manual layout with proper timing

### Performance Optimization  
**Why**: Debounced updates and virtual scrolling improve responsiveness
**How**: Debounce onChange (300ms), enable virtual scrolling options

### Debugging Layout Issues
**Method**: Add temporary background colors to identify problem areas
```tsx
// Debug colors for layout troubleshooting
style={{ backgroundColor: '#ffcccc' }} // Red for containers
style={{ backgroundColor: '#ffffcc' }} // Yellow for editor wrappers  
style={{ backgroundColor: '#ccccff' }} // Blue for content areas
```

### Testing Checklist
- [ ] No theme flicker on mount/tab switch
- [ ] Editor state preserved across tabs  
- [ ] IntelliSense shows workspace context
- [ ] No memory leaks on unmount
- [ ] Smooth scrolling for large files
- [ ] No excessive blank space between panels
- [ ] Scrollbars appear when needed
- [ ] No infinite layout loops
- [ ] **Theme switching works completely**:
  - [ ] Background color changes (main editor area)
  - [ ] Line numbers area background changes
  - [ ] Text color changes and remains readable
  - [ ] No partially themed elements remain
  - [ ] Content and cursor position preserved during theme switch