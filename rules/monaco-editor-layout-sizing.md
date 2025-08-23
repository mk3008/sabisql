# Monaco Editor Layout and Sizing Rules

Critical rules for preventing Monaco Editor layout issues, infinite loops, and sizing problems.

## Layout Issues Overview (CRITICAL)
**Why**: Monaco Editor layout issues cause infinite loops, unwanted scrollbars, and excessive blank space
**How**: Follow strict patterns for container layout, sizing configuration, and manual layout management

## Container Layout Pattern
**Why**: Percentage-based flex with Monaco causes sizing issues and infinite layout loops
**How**: Use auto-sizing with defined minimums and maximums, never percentage-based flex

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

### Resizable Panel Integration
**Why**: In vertical resizable panels, Monaco Editor needs to fill allocated space without constraints
**How**: Override maxHeight when Monaco is in a resizable panel context

```tsx
// For Monaco within VerticalResizablePanel - allow full height usage
<div style={{ 
  height: '100%', // Take full container height within resizable panel
  width: '100%',
  // Remove maxHeight constraint when in resizable context
  display: 'flex', 
  flexDirection: 'column',
  overflow: 'hidden'
}}>
```

## Monaco Editor Configuration
**Why**: Default Monaco settings can cause infinite resize loops and scrolling issues
**How**: Use manual layout control and specific scrollbar settings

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

## Manual Layout Function
**Why**: Automatic layout can cause infinite loops; manual layout provides reliable sizing control
**How**: Create layout function using getBoundingClientRect for accurate dimensions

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

## Common Layout Issues & Solutions
**Why**: These are the most frequent layout problems that break Monaco Editor functionality
**How**: Apply these specific solutions for each issue type

- **Infinite growing height**: Use `getBoundingClientRect()`, avoid ResizeObserver loops
- **Excessive blank space**: Remove fixed height, use `minHeight` instead
- **Missing scrollbars**: Set scrollbar to 'auto', not 'visible'
- **Layout not updating**: Call `layout()` manually after container changes

## Layout Debugging Method
**Why**: Visual debugging helps identify which container is causing layout problems and invisible resizer issues
**How**: Add temporary background colors to isolate problem areas and enhance resizer visibility

### Debug Color System
```tsx
// Standard debug colors for layout troubleshooting
style={{ backgroundColor: '#ffcccc' }} // Red: Main containers (VerticalResizablePanel)
style={{ backgroundColor: '#ffffcc' }} // Yellow: Editor wrappers/top panels
style={{ backgroundColor: '#ccccff' }} // Blue: Bottom panels/content areas
style={{ backgroundColor: '#ccffcc' }} // Green: Results components
style={{ backgroundColor: '#ff6b6b' }} // Bright red: Resizers/splitters
```

### Resizer Visibility Enhancement
**Why**: Default theme colors make vertical/horizontal splitters nearly invisible
**How**: Apply bright colors and ensure proper z-index for splitter debugging

```tsx
// Enhanced resizer debugging styles
{
  backgroundColor: '#ff6b6b', // Bright red for maximum visibility
  height: '8px', // For horizontal splitters
  width: '8px',  // For vertical splitters
  cursor: 'row-resize', // or 'col-resize'
  zIndex: 99999, // Ensure above other elements
}
```

## Layout Testing Validation
**Why**: Ensure layout behaves correctly across different scenarios
**How**: Verify these layout behaviors work properly
- [ ] No excessive blank space between panels
- [ ] Scrollbars appear when needed
- [ ] No infinite layout loops
- [ ] Editor state preserved across tabs
- [ ] Layout updates correctly on container resize
- [ ] Vertical resizer clearly visible (bright red in debug mode)
- [ ] Monaco Editor fills allocated panel height without constraints
- [ ] Resizing works smoothly between editor and results panels