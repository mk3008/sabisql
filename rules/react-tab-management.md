# React Tab Management Patterns

Specialized patterns for managing tab state, preventing closure issues, and maintaining synchronization.

## Content-Based Tab Identification

### Content-Based Tab Identification
**Why**: State variables (activeTabId, selectedFile) can become stale in async operations due to closure captures. Content-based matching prevents query results from being assigned to wrong tabs during rapid tab switching.
**How**: Use content matching as primary identification method:
```typescript
// ❌ Wrong - relies on potentially stale activeTabId
const handleExecute = useCallback(async (sql) => {
  const result = await onExecuteQuery(sql);
  setTabs(prev => prev.map(tab => 
    tab.id === activeTabId ? { ...tab, queryResult: result } : tab
  ));
}, [activeTabId]);

// ✅ Correct - content-based identification
const handleExecute = async (sql) => {
  const matchingTab = tabs.find(tab => 
    sql.includes(tab.fileName) || 
    tab.content.substring(0, 100) === sql.substring(0, 100)
  );
  const targetTab = matchingTab || tabs.find(tab => tab.id === activeTabId);
  
  setTabs(prev => prev.map(tab => 
    tab.id === targetTab.id ? { ...tab, queryResult: result } : tab
  ));
};
```

### Synchronous State Updates for Tab Operations
**Why**: Tab switching must immediately sync all related state to prevent content/results mismatches. Async updates create race conditions where UI shows inconsistent state.
**How**: Update all tab-related state synchronously in single operation:
```typescript
// ✅ Correct - immediate sync of all tab state
const handleTabSwitch = (newTabId: string) => {
  setActiveTabId(newTabId);
  const selectedTab = tabs.find(tab => tab.id === newTabId);
  if (selectedTab) {
    onSelectedFileChange?.(selectedTab.fileName);
  }
};
```

### Multi-State Synchronization Prevention
**Why**: Having multiple state sources for the same conceptual data (activeTabId vs selectedFile) creates synchronization bugs that are difficult to debug and fix.
**How**: Use single source of truth for tab identity, derive other values:
```typescript
// ❌ Wrong - multiple state sources that can desync
const [activeTabId, setActiveTabId] = useState(defaultTab.id);
const [selectedFile, setSelectedFile] = useState(defaultTab.fileName);

// ✅ Correct - single source, derived values
const [activeTabId, setActiveTabId] = useState(defaultTab.id);
const activeTab = tabs.find(tab => tab.id === activeTabId);
const selectedFile = activeTab?.fileName;
```

## useCallback Closure Prevention

### Async Operation State Access
**Why**: useCallback captures state values at creation time. Async operations inside useCallback execute with stale state even with correct dependencies, causing data to be assigned to wrong components.
**How**: Avoid capturing state in async callbacks, use functional updates or refs:
```typescript
// ❌ Wrong - captures stale activeTabId
const handleAsync = useCallback(async (data) => {
  const result = await processData(data);
  updateState(activeTabId, result); // stale activeTabId
}, [activeTabId]);

// ✅ Correct - functional update with current state
const handleAsync = useCallback(async (data) => {
  const result = await processData(data);
  setTabs(currentTabs => {
    const activeTab = currentTabs.find(tab => tab.isActive);
    return currentTabs.map(tab => 
      tab.id === activeTab?.id ? { ...tab, result } : tab
    );
  });
}, []);
```

### Real-Time State Access Pattern
**Why**: For operations that need current state during async execution, refs provide access to live state values without closure capture issues.
**How**: Use useRef for accessing current state in async operations:
```typescript
const activeTabRef = useRef(activeTabId);
useEffect(() => {
  activeTabRef.current = activeTabId;
}, [activeTabId]);

const handleAsync = useCallback(async (data) => {
  const result = await processData(data);
  const currentTabId = activeTabRef.current; // Always current
  setTabs(prev => prev.map(tab => 
    tab.id === currentTabId ? { ...tab, result } : tab
  ));
}, []);
```

## State Synchronization Debugging

### Comprehensive State Logging
**Why**: Multi-state synchronization bugs are difficult to track without detailed logging of all state changes and their timing relationships.
**How**: Log all related state changes with timestamps and operation context:
```typescript
const logTabState = useCallback((operation: string, details?: any) => {
  console.log(`[${new Date().toISOString()}] Tab ${operation}:`, {
    activeTabId,
    selectedFile,
    tabCount: tabs.length,
    activeTabContent: tabs.find(t => t.id === activeTabId)?.content?.substring(0, 50),
    ...details
  });
}, [activeTabId, selectedFile, tabs]);

// Use in all tab operations
const handleTabSwitch = (newTabId: string) => {
  logTabState('SWITCH_START', { from: activeTabId, to: newTabId });
  setActiveTabId(newTabId);
  logTabState('SWITCH_END', { newTabId });
};
```

### State Validation Assertions
**Why**: Early detection of state inconsistencies prevents bugs from manifesting as user-visible issues in complex tab interactions.
**How**: Add validation checks after state updates:
```typescript
useEffect(() => {
  // Validate state consistency
  const activeTab = tabs.find(tab => tab.id === activeTabId);
  if (!activeTab) {
    console.error('Invalid state: activeTabId not found in tabs', {
      activeTabId,
      availableTabs: tabs.map(t => t.id)
    });
  }
  
  if (selectedFile && activeTab?.fileName !== selectedFile) {
    console.warn('State desync: selectedFile mismatch', {
      selectedFile,
      activeTabFileName: activeTab?.fileName
    });
  }
}, [activeTabId, selectedFile, tabs]);
```

## Key Rules
- **Content-based tab identification** - Match results to tabs by content, not just state variables
- **Single state source** - Avoid multiple state sources for same conceptual data
- **No useCallback for async with state** - Use functional updates or refs for current state access
- **Comprehensive state logging** - Log all tab operations with context for debugging
- **State validation** - Assert state consistency after updates to catch desync early