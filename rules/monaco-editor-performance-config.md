# Monaco Editor Performance and Configuration Rules

Essential rules for optimal Monaco Editor performance and configuration best practices.

## State Management and Reference Handling

### Prevent Unnecessary Remounts  
**Why**: Inline objects/functions cause editor to recreate and lose state, destroying user experience
**How**: Use `useMemo` for options, `useCallback` for handlers to prevent recreation

### Editor Reference Management
**Why**: Proper cleanup prevents memory leaks and recreation issues that degrade performance over time
**How**: Store editor refs, dispose on unmount, avoid recreation

## Performance Optimization

### Debounced Updates
**Why**: Excessive onChange events can cause performance degradation and UI lag during typing
**How**: Debounce onChange callbacks with 300ms delay to reduce update frequency

### Virtual Scrolling Configuration
**Why**: Large files can cause scrolling performance issues without proper virtual scrolling
**How**: Enable virtual scrolling options in Monaco configuration

```tsx
// Performance optimization options
{
  automaticLayout: false, // Manual layout for better control
  wordWrap: 'on', // Reduce horizontal scrolling
  scrollBeyondLastLine: true, // Ensure content accessibility
  minimap: {
    enabled: false // Disable minimap for better performance in small editors
  }
}
```

## IntelliSense Configuration

### SQL Language Registration
**Why**: SQL completions improve developer productivity and reduce errors when working with Monaco Editor
**How**: Register SQL language once globally, provide completion items with workspace context

### Completion Provider Setup
**Why**: Proper IntelliSense configuration prevents missing suggestions and improves development experience
**How**: Set language to 'sql', register completion provider with workspace-aware suggestions

## State Preservation Patterns

### Undo/Redo History Preservation
**Why**: Using setValue() destroys undo history which breaks user expectations from text editors. Users expect undo/redo to work across programmatic edits like SQL formatting
**How**: Use executeEdits() with pushUndoStop() to maintain undo history during programmatic edits

```tsx
// ❌ Wrong - destroys undo history
editor.setValue(newValue);

// ✅ Correct - preserves undo history  
editor.pushUndoStop(); // Create undo boundary before operation
editor.executeEdits('format-sql', [{
  range: editor.getModel()!.getFullModelRange(),
  text: formattedValue
}]);
editor.pushUndoStop(); // Create undo boundary after operation
```

### Tab Switching without Unmounting
**Why**: Unmounting Monaco Editor on tab switches destroys valuable user state (cursor position, scroll, undo history)
**How**: Hide/show with CSS display properties, don't unmount editor instances

```tsx
// Proper tab visibility management
<div style={{ display: isActiveTab ? 'block' : 'none' }}>
  <MonacoEditor />
</div>
```

### Memory Leak Prevention
**Why**: Monaco Editor instances hold significant memory; improper disposal causes memory leaks
**How**: Always dispose editor instances in cleanup functions

```tsx
useEffect(() => {
  return () => {
    if (editorRef.current) {
      editorRef.current.dispose();
    }
  };
}, []);
```

## Common Performance Issues & Solutions
**Why**: These are the most frequent performance problems that impact Monaco Editor usability
**How**: Apply these specific solutions for each performance issue

- **Dark mode flash**: Define theme globally once, apply on mount
- **State loss on tab switch**: Hide/show with CSS, don't unmount editor  
- **Missing IntelliSense**: Set language to 'sql', register completion provider
- **Undo history lost**: Use executeEdits() instead of setValue() for programmatic changes
- **Layout loops**: Avoid ResizeObserver, use manual layout with proper timing
- **Memory leaks**: Dispose editor instances on unmount

## Dynamic Keyboard Command Registration

### Problem: Commands Stop Working After State Changes
**Why**: Commands registered with empty dependency arrays retain stale closures when React props change
**How**: Separate editor initialization from command registration to enable prop-dependent command updates

```typescript
const StableMonacoEditor: React.FC<Props> = ({ onExecute, onSave, onFormat }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  // Initialize editor (ONE TIME ONLY)
  useEffect(() => {
    if (containerRef.current && !isInitialized) {
      editorRef.current = monaco.editor.create(containerRef.current, {
        // ... editor options
      });
      setIsInitialized(true);
    }
    return () => {
      if (editorRef.current) {
        editorRef.current.dispose();
      }
    };
  }, []); // Empty dependency - initialization only

  // Register/update commands dynamically (PROPS-DEPENDENT)
  useEffect(() => {
    if (!editorRef.current || !isInitialized) return;

    const editor = editorRef.current;
    
    // Register commands that update with prop changes
    const executeCommand = editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
      () => onExecute?.()
    );
    
    const saveCommand = editor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
      () => onSave?.()
    );

    return () => {
      // Cleanup commands when props change
      executeCommand?.dispose();
      saveCommand?.dispose();
    };
  }, [onExecute, onSave, onFormat, isInitialized]); // Props dependency
};
```

### Parent Component useCallback Requirements
**Why**: Parent components must pass stable function references that update with current state
**How**: Include ALL state dependencies in useCallback dependency arrays
```typescript
// WRONG - stale closure
const handleExecute = useCallback(() => {
  executeQuery(appState.connectionConfig);
}, [appState.connectionConfig]); // Missing appState.isConnected

// CORRECT - fresh closure
const handleExecute = useCallback(() => {
  executeQuery(appState.connectionConfig, appState.isConnected);
}, [appState]); // Include full state or specific dependencies
```

## Performance Testing Validation
**Why**: Ensure Monaco Editor performance remains acceptable across different usage patterns
**How**: Verify these performance behaviors
- [ ] No memory leaks on unmount
- [ ] Smooth scrolling for large files  
- [ ] Editor state preserved across tabs
- [ ] IntelliSense shows workspace context
- [ ] Undo/redo works after programmatic edits (SQL formatting)
- [ ] Keyboard commands work after app state changes (e.g., DB connection established)
- [ ] No performance degradation during extended use