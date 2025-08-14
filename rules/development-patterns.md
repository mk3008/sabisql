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

## Core Patterns

```typescript
// MVVM: Separate UI from business logic
class SqlEditorViewModel extends BaseViewModel {
  private _sql = '';
  get sql() { return this._sql; }
  set sql(value: string) { this._sql = value; this.notifyChange('sql'); }
}

// Command: Encapsulate operations
interface Command<T> { execute(): Promise<T>; canExecute(): boolean; }
class ExecuteQueryCommand implements Command<QueryResult> {
  canExecute() { return this.sql.trim().length > 0; }
  async execute() { return await this.executor.execute(this.sql); }
}

// Repository: Data access abstraction
interface WorkspaceRepository {
  save(workspace: Workspace): Promise<void>;
  findById(id: string): Promise<Workspace | null>;
}

// Result: See rules/architecture-principles.md for error handling patterns
```