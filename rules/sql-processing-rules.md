# SQL Processing Rules

Core rules for SQL parsing, processing, and PostgreSQL execution.

## rawsql-ts Usage (MANDATORY)
ALL SQL parsing must use rawsql-ts - no exceptions.

```typescript
import {SelectQueryParser,SqlFormatter,FormatterOptions} from 'rawsql-ts';

// SQL parsing
export function analyzeSql(sql: string) {
  const query = SelectQueryParser.parse(sql);
  return {tables: query.tableList, columns: query.columnList, conditions: query.whereClause};
}

// SQL formatting - use Workspace settings
export function formatSql(query: SelectQuery, workspace: Workspace): string {
  const options: FormatterOptions = {
    indent: ' '.repeat(workspace.formatterStyle.indentSize),
    uppercase: workspace.formatterStyle.uppercase,
    linesBetweenQueries: workspace.formatterStyle.linesBetweenQueries
  };
  return new SqlFormatter(options).format(query).formattedSql;
}

// Forbidden: Regex parsing/string manipulation
function parseSqlBad(sql: string) {
  const tableMatch = sql.match(/FROM\s+(\w+)/i); // NEVER DO THIS
}
```

## CTE Handling (MANDATORY)
```typescript
// Always convert WITH clauses to SimpleSelectQuery
export function processCteQuery(sql: string): SelectQuery {
  const query = SelectQueryParser.parse(sql);
  return query.type === 'WITH' ? query.toSimpleQuery() : query;
}
```

## PostgreSQL Execution (CRITICAL)
Use node-postgres (pg) library for actual database operations. Validate SQL syntax using rawsql-ts before execution.

```typescript
import { Pool } from 'pg';

// SQL syntax validation before execution
export async function validateAndExecute(sql: string, pool: Pool): Promise<QueryResult> {
  // 1. Parse and validate syntax using rawsql-ts
  try {
    SelectQueryParser.parse(sql);
  } catch (error) {
    throw new ValidationError('Invalid SQL syntax', error);
  }
  
  // 2. Execute on PostgreSQL
  try {
    const result = await pool.query(sql);
    return result;
  } catch (error) {
    throw new ExecutionError('Query execution failed', error);
  }
}

// Connection pool management
export function createConnectionPool(config: ConnectionConfig): Pool {
  return new Pool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    ssl: config.ssl,
    max: 10, // Maximum connections
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });
}
```

## Security Constraints (CRITICAL)
Never store passwords in plain text. Use secure credential management.

```typescript
// ✅ Secure: Runtime password input
const password = await promptPassword('Database password: ');

// ✅ Secure: OS keyring integration
const password = await keytar.getPassword('zosql-editor', username);

// ❌ FORBIDDEN: Plain text storage
const config = { password: 'secret123' }; // NEVER DO THIS
await fs.writeFile('config.json', JSON.stringify(config)); // FORBIDDEN
```