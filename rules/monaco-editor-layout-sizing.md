# Monaco Editor Layout and Sizing Rules

Critical rules for preventing Monaco Editor layout issues, infinite loops, and sizing problems.

## Container Layout Pattern
**Why**: Percentage-based flex with Monaco causes sizing issues and infinite layout loops
**How**: Use auto-sizing with defined minimums/maximums, never percentage-based flex

```tsx
// Standard container - auto-size with constraints
<div style={{ 
  flex: '0 0 auto',
  minHeight: '250px',
  maxHeight: '40vh', // Remove in resizable panels
  display: 'flex', 
  flexDirection: 'column',
  overflow: 'hidden'
}}>

// In VerticalResizablePanel - fill allocated space
<div style={{ 
  height: '100%',
  width: '100%',
  display: 'flex', 
  flexDirection: 'column',
  overflow: 'hidden'
}}>
```

## Monaco Editor Configuration
**Why**: Default Monaco settings cause infinite resize loops and scrolling issues
**How**: Use manual layout control and proper scrollbar settings

```tsx
{
  automaticLayout: false, // CRITICAL: Manual layout only
  scrollbar: { horizontal: 'auto', vertical: 'auto' },
  scrollBeyondLastLine: false,
  wordWrap: 'on'
}
```

## Manual Layout Implementation
**Why**: Automatic layout causes infinite loops; manual layout provides reliable control
**How**: Use getBoundingClientRect for accurate dimensions and custom event coordination

```tsx
const layoutEditor = useCallback(() => {
  if (editorRef.current && containerRef.current) {
    const rect = containerRef.current.getBoundingClientRect();
    editorRef.current.layout({
      width: rect.width || 800,
      height: Math.max(rect.height || 200, 100)
    });
  }
}, []);

// Global layout trigger system
const triggerMonacoLayout = () => {
  window.dispatchEvent(new CustomEvent('monaco-force-layout'));
};

useEffect(() => {
  const handleForceLayout = () => setTimeout(layoutEditor, 50);
  window.addEventListener('monaco-force-layout', handleForceLayout);
  return () => window.removeEventListener('monaco-force-layout', handleForceLayout);
}, [layoutEditor]);
```

## Resize Event Handling
**Why**: Monaco Editor needs layout updates for all resize scenarios
**How**: Implement unified event system with appropriate timing delays

```tsx
// Resize event handlers with optimal timing
useEffect(() => {
  const handleWindowResize = () => setTimeout(() => triggerMonacoLayout(), 150);
  const handleFullscreen = () => setTimeout(() => triggerMonacoLayout(), 200);
  
  window.addEventListener('resize', handleWindowResize);
  document.addEventListener('fullscreenchange', handleFullscreen);
  
  return () => {
    window.removeEventListener('resize', handleWindowResize);
    document.removeEventListener('fullscreenchange', handleFullscreen);
  };
}, []);

// Panel resize handlers
const handlePanelResize = useCallback(() => {
  setTimeout(() => triggerMonacoLayout(), 50); // Panel drag
}, []);

const handlePanelToggle = useCallback(() => {
  setTimeout(() => triggerMonacoLayout(), 100); // Panel open/close
}, []);
```

## Common Issues & Solutions
**Why**: Quick reference for frequent Monaco layout problems
**How**: Apply these specific fixes

- **Infinite height growth**: Use `getBoundingClientRect()`, avoid ResizeObserver loops
- **Excessive blank space**: Use `minHeight` instead of fixed height
- **Missing scrollbars**: Set scrollbar to 'auto', not 'visible'
- **Layout not updating**: Trigger `layout()` after container changes

## Layout Debugging
**Why**: Quickly identify layout problems and invisible resizers
**How**: Use color-coded debugging system

```tsx
// Debug colors for layout isolation
style={{ backgroundColor: '#ffcccc' }} // Red: Main containers
style={{ backgroundColor: '#ffffcc' }} // Yellow: Editor wrappers
style={{ backgroundColor: '#ff6b6b' }} // Bright red: Resizers/splitters

// Enhanced resizer visibility
{
  backgroundColor: '#ff6b6b',
  height: '8px', width: '8px',
  cursor: 'row-resize', // or 'col-resize'
  zIndex: 99999
}
```

## Critical Validation Checklist
**Why**: Ensure all resize scenarios work correctly
**How**: Test these core behaviors

- [ ] Panel splitter drag updates Monaco layout (50ms delay)
- [ ] Panel open/close triggers layout update (100ms delay)
- [ ] Window resize/F11/F12 updates layout (150-200ms delay)
- [ ] No infinite layout loops or excessive blank space
- [ ] Scrollbars appear when needed, resizers are visible