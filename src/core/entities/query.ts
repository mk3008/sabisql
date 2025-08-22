/**
 * SQL query entity and result structures
 * Immutable data structures following functional programming principles
 */

export interface SqlQuery {
  readonly id: string;
  readonly sql: string;
  readonly connectionId: string;
  readonly createdAt: Date;
  readonly executedAt?: Date;
  readonly name?: string;
  readonly description?: string;
}

export interface QueryResult {
  readonly queryId: string;
  readonly rows: readonly Record<string, unknown>[];
  readonly rowCount: number;
  readonly columns: readonly ColumnInfo[];
  readonly executionTimeMs: number;
  readonly executedAt: Date;
}

export interface ColumnInfo {
  readonly name: string;
  readonly dataTypeID: number;
  readonly dataTypeSize: number;
  readonly dataTypeModifier: number;
  readonly format: string;
}

export interface QueryError {
  readonly queryId: string;
  readonly message: string;
  readonly code?: string;
  readonly position?: number;
  readonly executedAt: Date;
}

// Pure functions for query operations
export const createSqlQuery = (params: {
  sql: string;
  connectionId: string;
  name?: string;
  description?: string;
}): SqlQuery => ({
  id: generateQueryId(),
  createdAt: new Date(),
  ...params
});

export const markQueryExecuted = (query: SqlQuery): SqlQuery => ({
  ...query,
  executedAt: new Date()
});

export const createQueryResult = (
  queryId: string,
  rows: Record<string, unknown>[],
  columns: ColumnInfo[],
  executionTimeMs: number
): QueryResult => ({
  queryId,
  rows: Object.freeze(rows),
  rowCount: rows.length,
  columns: Object.freeze(columns),
  executionTimeMs,
  executedAt: new Date()
});

export const createQueryError = (
  queryId: string,
  message: string,
  code?: string,
  position?: number
): QueryError => ({
  queryId,
  message,
  ...(code && { code }),
  ...(position && { position }),
  executedAt: new Date()
});

export const validateSqlQuery = (query: Partial<SqlQuery>): string[] => {
  const errors: string[] = [];
  
  if (!query.sql || query.sql.trim().length === 0) {
    errors.push('SQL query cannot be empty');
  }
  if (!query.connectionId) {
    errors.push('Connection ID is required');
  }
  
  return errors;
};

// Helper function to generate unique query IDs
function generateQueryId(): string {
  return `query_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}