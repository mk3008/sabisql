# SQL Processing Rules

Critical rules for SQL parsing, validation, and execution quality.

## rawsql-ts Usage (MANDATORY)

### AST-Based Parsing Only
**Why**: String manipulation and regex parsing leads to parsing errors, injection vulnerabilities, and incorrect analysis. AST-based parsing provides reliable structure analysis.
**How**: Use SelectQueryParser exclusively with proper error handling
```typescript
import { SelectQueryParser, SqlFormatter } from 'rawsql-ts';

// CORRECT: AST-based parsing
export function parseSQL(sql: string): ParsedQuery {
  try {
    const query = SelectQueryParser.parse(sql);
    return { success: true, query, error: null };
  } catch (error) {
    return { success: false, query: null, error: error.message };
  }
}
```

### Extract Metadata from AST
**Why**: Prevents incorrect table/column detection that causes IntelliSense and validation failures
**How**: Use query.tableList and query.columnList properties
```typescript
// CORRECT: Extract from parsed AST
export function extractMetadata(sql: string): SqlMetadata {
  const query = SelectQueryParser.parse(sql);
  const simpleQuery = query.type === 'WITH' ? query.toSimpleQuery() : query;
  
  return {
    tables: simpleQuery.tableList?.map(t => t.name) || [],
    columns: simpleQuery.columnList?.map(c => c.name) || []
  };
}
```

## File Operation Safety (CRITICAL)

### All File Operations Must Have Error Handling
**Why**: SQL processing often involves reading/writing workspace files. Unsafe file operations cause application crashes and data loss.
**How**: Follow comprehensive file safety patterns - see `rules/file-operation-safety.md`
```typescript
// CORRECT: Safe SQL file operations  
export function loadSqlFile(filePath: string): SqlContent | null {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return { sql: content, path: filePath };
  } catch (error) {
    console.warn(`SQL file not readable: ${filePath}`);
    return null;
  }
}
```

## CTE Processing (MANDATORY)

### Use toSimpleQuery for CTE Conversion
**Why**: Ensures consistent processing of WITH clauses and prevents CTE parsing errors
**How**: Always convert WITH queries to SimpleSelectQuery before analysis
```typescript
export function processCTE(sql: string): ProcessedQuery {
  const query = SelectQueryParser.parse(sql);
  const simpleQuery = query.type === 'WITH' ? query.toSimpleQuery() : query;
  return analyzeQuery(simpleQuery);
}
```

## Error Handling Standards (CRITICAL)

### SQL Processing Error Types
**Why**: Enables proper error categorization and user-friendly error reporting
**How**: Use specific error types for different failure modes
```typescript
export class SqlParsingError extends Error {
  constructor(message: string, public readonly sql: string, cause?: Error) {
    super(message);
    this.name = 'SqlParsingError';
    this.cause = cause;
  }
}

export class FileOperationError extends Error {
  constructor(message: string, public readonly operation: string, public readonly path: string) {
    super(message);
    this.name = 'FileOperationError';
  }
}
```

## Quality Gates for SQL Processing

### Pre-commit Validation
**Why**: Prevents commit of incomplete SQL processing implementations
**How**: All SQL processing files must pass these checks
- No TODO comments in production SQL parsing code
- All file operations wrapped in try-catch
- All rawsql-ts usage follows AST-based patterns
- No string/regex-based SQL parsing

### Implementation Completeness
**Why**: Prevents deployment of placeholder implementations that cause runtime failures
**How**: SQL services must implement all declared methods with proper error handling