# Development Patterns

Essential TypeScript design patterns and restrictions.

## Fallback Logic Prohibition (CRITICAL)

**NO fallbacks without explicit business justification.**

### FORBIDDEN Patterns
```typescript
// Silent defaults hide errors
const data = getData() || [];
if (!result) return defaultValue;
```

### REQUIRED Pattern
```typescript
const data = getData();
if (!data) {
  // FALLBACK JUSTIFICATION: API timeout, show cached data
  // Business: Keep UI responsive during outages
  // Risk: Stale data, user notified via toast
  logger.warn('Using cached data due to API timeout');
  return getCachedData();
}
```

**Enforcement**: Missing justification = automatic code rejection.

## File Size Management During Development

### Early Detection Pattern
**Why**: Catching file size issues early prevents expensive refactoring later  
**How**: Monitor line count during development, start refactoring at 250 lines (before hitting limits)

### Progressive Refactoring Strategy
**Why**: Large files become unmaintainable and inefficient for AI processing
**How**: Extract utilities first, then custom hooks, then sub-components as size grows

## Cross-Component State Synchronization
**Why**: React state sync issues are common in complex applications
**How**: See `rules/react-best-practices.md` for comprehensive debugging strategy including prop flow tracing, useCallback dependency checking, and state change impact testing

## Core Patterns

```typescript
// Functional Components: React hooks for state management
const SqlEditor: React.FC = () => {
  const [sql, setSql] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  
  const handleExecuteQuery = useCallback(async () => {
    if (sql.trim().length === 0) return;
    setIsExecuting(true);
    try {
      await executeQuery(sql);
    } finally {
      setIsExecuting(false);
    }
  }, [sql]);

  return <div>...</div>;
};

// Service Functions: Pure functions for business logic
interface QueryExecutionService {
  executeQuery(sql: string, connection: ConnectionConfig): Promise<QueryResult>;
  formatSql(sql: string): Promise<string>;
}

// Repository Pattern: Data access with functional approach
interface WorkspaceRepository {
  saveFile(filePath: string, content: string): Promise<void>;
  loadFile(filePath: string): Promise<string>;
  listFiles(): Promise<string[]>;
}

// Result: See rules/architecture-principles.md for error handling patterns
```