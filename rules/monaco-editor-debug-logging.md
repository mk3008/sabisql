# Monaco Editor Debug Logging Rules

Critical rules for solving console.log visibility issues during Monaco Editor development.

## Console.log Debug Issues (SOLVED)

### Problem: Console Logs Not Appearing
**Why**: console.log statements from React components don't appear in browser console, making Monaco Editor debugging impossible
**How**: Multiple configuration issues can prevent console output, requiring systematic resolution

### Root Causes
1. **Vite Configuration**: `drop_console: true` removes all console statements during build
2. **Production Build Usage**: Server uses production-built files, not development mode
3. **Server Logger Middleware**: Can interfere with client-side logging

## Primary Solution: Vite Configuration Fix

### Identify the Problem
**Why**: Terser configuration commonly removes console.log for production optimization
**How**: Check vite.config.ts for console removal settings

```typescript
// vite.config.ts - THIS REMOVES ALL CONSOLE.LOG
terserOptions: {
  compress: {
    drop_console: true, // ← CULPRIT: Removes all console statements
    drop_debugger: true,
  },
}
```

### Apply the Fix
**Why**: Keep console.log available for debugging while maintaining other optimizations
**How**: Set drop_console to false in vite configuration

```typescript
// vite.config.ts - Fixed configuration
terserOptions: {
  compress: {
    drop_console: false, // Keep console.log for debugging
    drop_debugger: true,
  },
}
```

## Additional Configuration Considerations

### Server Logger Configuration
**Why**: Server-side logging middleware can interfere with client-side console output
**How**: Make logger conditional for development environments

```typescript
// src/server/index.ts - Conditional logger for development
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
if (!isDevelopment) {
  app.use('*', logger()); 
}
```

## Alternative Debug Methods
When console.log fails, use DOM manipulation and storage-based debugging:

```tsx
// Visual debug elements
const debugDiv = document.createElement('div');
debugDiv.style.cssText = 'position:fixed;top:10px;right:10px;background:red;color:white;padding:10px;z-index:9999;';
debugDiv.innerHTML = `Debug Info: ${value}`;
document.body.appendChild(debugDiv);

// localStorage debugging
localStorage.setItem('debugLog', JSON.stringify({ timestamp: new Date().toISOString(), data: debugData }));
```

## Testing Console Debug Setup
**Why**: Verify console.log works before starting Monaco Editor debugging sessions
**How**: Use this test pattern to confirm console output

```tsx
// main.tsx - Early load test
console.log('=== MAIN.TSX LOADED ===', new Date().toISOString());
console.warn('MAIN.TSX WARNING TEST');
console.error('MAIN.TSX ERROR TEST');

// App.tsx - Component load test  
console.log('=== APP.TSX LOADED ===', new Date().toISOString());

// Layout functions - Action test
console.log('=== LAYOUT CALLED ===', { width, height });
```

## Debug Verification Checklist
**Why**: Ensure complete console debugging functionality before Monaco Editor development
**How**: Verify these debug capabilities work properly
- [ ] Basic load logs appear on page open
- [ ] Action logs appear during user interactions
- [ ] All log levels work (log, warn, error, info)
- [ ] Logs persist through page refreshes
- [ ] Debug information helps identify code execution flow