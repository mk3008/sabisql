# React Best Practices

Core React patterns for hooks, state management, and component development.

## Hook Patterns

### useState Pattern
**Why**: Minimize state, derive values from existing state to reduce complexity
**How**: Store only essential state, calculate derived values in render

### useEffect Pattern  
**Why**: Cleanup prevents memory leaks and race conditions
**How**: Always return cleanup function for async operations

### Performance Hooks
**Why**: Prevent unnecessary re-renders and expensive recalculations
**How**: `useMemo` for calculations, `useCallback` for stable function references

### useCallback Dependency Array Rules
**Why**: Incorrect dependencies cause stale closures and mysterious bugs
**How**: Include ALL variables used inside the callback, prefer full state objects over partial dependencies
```typescript
// WRONG - stale closure risk
const handleClick = useCallback(() => {
  doSomething(appState.connectionConfig);
}, [appState.connectionConfig]); // Missing other appState properties

// CORRECT - fresh closure guaranteed
const handleClick = useCallback(() => {
  doSomething(appState.connectionConfig, appState.isConnected);
}, [appState]); // Include full state or all specific dependencies
```

## Functional Programming Core

### Use Function Components with Custom Hooks
**Why**: Hooks provide better composition and testing than classes
**How**: Extract logic into custom hooks, return only necessary values

### Pure State Updates  
**Why**: Predictable state changes prevent bugs and make debugging easier
**How**: Use `useReducer` for complex state, always return new objects

### Immutable Updates
**Why**: Prevents accidental mutations and enables React optimization
**How**: Use spread operator `[...array, newItem]` and object spread `{...obj, updates}`

### Function Composition
**Why**: Small, testable functions are easier to maintain and debug
**How**: Compose pure functions with `useMemo` for performance

### Component Structure
**Why**: Explicit prop types and function components improve maintainability
**How**: Define interface for props, use function components with TypeScript

## Component Organization

### File Size Management
**Why**: Large components are difficult for AI to process and edit effectively
**How**: See `rules/file-size-limits.md` for specific React component limits (300 lines max, 150 recommended)

### Component Composition Strategy
**Why**: Smaller, focused components are easier to maintain and test
**How**: Use component composition with prop drilling or context for data flow

### Refactoring Large Components
**Why**: Files >800 lines cause AI processing failures and development inefficiency
**How**: 
- Extract custom hooks for complex logic
- Split into smaller sub-components with clear responsibilities  
- Use composition patterns instead of large monolithic components
- Create separate files for types, constants, and utilities

## Cross-Component State Synchronization Debugging

### Problem Pattern: Component State Out of Sync
**Why**: Props passed between components contain stale values after state changes
**Symptoms**: Child components don't respond to parent state updates, callbacks use old values
**Common in**: Monaco Editor integration, form handling, complex state management

### Debugging Strategy
**Why**: Systematic debugging prevents hours of investigation  
**How**: Follow this debugging sequence:

#### Step 1: Trace Prop Flow
```typescript
// Add debug logs at each component boundary
const Parent = () => {
  const [appState, setAppState] = useState(initialState);
  
  const handleAction = useCallback(() => {
    console.log('Parent callback with state:', appState);
  }, [appState]); // Verify dependency array
  
  console.log('Parent render with state:', appState);
  return <Child onAction={handleAction} />;
};

const Child = ({ onAction }) => {
  console.log('Child received onAction:', onAction);
  return <button onClick={onAction}>Action</button>;
};
```

#### Step 2: Verify useCallback Dependencies
**Why**: Most cross-component sync issues stem from stale closures in useCallback
**How**: Check ALL variables used inside callback are in dependency array
```typescript
// This pattern often causes sync issues
const callback = useCallback(() => {
  // Uses: appState.connectionConfig, appState.isConnected, someOtherValue
  processData(appState.connectionConfig, appState.isConnected, someOtherValue);
}, [appState.connectionConfig]); // MISSING: appState.isConnected, someOtherValue

// Fixed version
const callback = useCallback(() => {
  processData(appState.connectionConfig, appState.isConnected, someOtherValue);
}, [appState, someOtherValue]); // Include all dependencies
```

#### Step 3: Test State Change Impact
**Why**: Verify callbacks update correctly when state changes
**How**: Force state change and test callback behavior
```typescript
// Before state change
console.log('Before:', handleAction.toString());
// Trigger state change
setAppState(newState);
// After state change - should be different function reference
console.log('After:', handleAction.toString());
```

## Specialized Patterns

### VSCode Icons Integration
**Why**: Consistent developer experience with Monaco Editor integration
**How**: See `rules/react-vscode-icons.md` for comprehensive VSCode icon patterns

### Tab State Management
**Why**: Complex tab interactions require specialized state patterns
**How**: See `rules/react-tab-management.md` for advanced tab state patterns

## Key Rules
- **Prefer hooks over classes** - Use function components with hooks
- **Calculate derived state** - Don't store what can be computed
- **Immutable updates** - Create new objects instead of mutating
- **Pure functions** - Separate side effects from business logic
- **Cleanup effects** - Always cleanup subscriptions and async operations
- **File size limits** - Follow file-size-limits.md guidelines for component sizing