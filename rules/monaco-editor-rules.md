# Monaco Editor Integration Rules

**Overview**: Monaco Editor integration rules organized by specialized concern areas for reliable SQL editing functionality.

## Specialized Rule Files

### Theme Management Issues
**File**: `rules/monaco-editor-theme-management.md`  
**Purpose**: Theme switching problems and multi-layer solutions  
**Critical for**: Dark/light mode functionality, preventing visual artifacts

### Layout and Sizing Management  
**File**: `rules/monaco-editor-layout-sizing.md`  
**Purpose**: Container layout patterns, preventing infinite loops, sizing issues  
**Critical for**: Proper editor rendering, avoiding layout conflicts

### Scroll Range Accessibility
**File**: `rules/monaco-editor-scroll-range.md`  
**Purpose**: Solved scroll range problems in constrained containers  
**Critical for**: Ensuring all content remains accessible when editor is resized small

### Debug Logging Issues
**File**: `rules/monaco-editor-debug-logging.md`  
**Purpose**: Solved console.log visibility problems during development  
**Critical for**: Effective debugging during Monaco Editor integration work

### Performance and Configuration
**File**: `rules/monaco-editor-performance-config.md`  
**Purpose**: Performance optimization, state management, IntelliSense setup  
**Critical for**: Responsive editing experience, memory leak prevention

### Testing and Validation
**File**: `rules/monaco-editor-testing-checklist.md`  
**Purpose**: Comprehensive testing checklist for Monaco Editor integration  
**Critical for**: Quality assurance, regression prevention

### Keyboard Commands Management
**Integrated into**: `rules/monaco-editor-performance-config.md` (Dynamic Keyboard Command Registration section)  
**Purpose**: Dynamic keyboard command registration patterns for React props integration  
**Critical for**: Commands working after app state changes, preventing stale closure bugs

## Common Quick Reference

### Most Frequent Issues
1. **Theme switching failure** → See `monaco-editor-theme-management.md`
2. **Layout infinite loops** → See `monaco-editor-layout-sizing.md`  
3. **Last lines inaccessible** → See `monaco-editor-scroll-range.md`
4. **Keyboard commands stop working after state changes** → See `monaco-editor-performance-config.md` (Dynamic Keyboard Command Registration)
5. **Undo history lost after programmatic edits** → See `monaco-editor-performance-config.md`
6. **Debug logs not showing** → See `monaco-editor-debug-logging.md`

### Integration Essentials
- **State preservation**: Hide/show with CSS, never unmount
- **Manual layout**: Set `automaticLayout: false`, use manual layout functions
- **Theme application**: Recreate editor instance + force DOM styles
- **Memory management**: Always dispose editor instances on cleanup
- **Dynamic keyboard commands**: Update commands when props change, not just on initialization

## Why Subdivision Approach
**Reason**: Monaco Editor is error-prone and requires focused, easily-accessible solutions for specific problem domains. Each specialized file contains complete actionable information for its domain, making it easier to find and apply the right solution quickly during development.