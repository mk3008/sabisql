/**
 * PostgreSQL query executor with security and performance optimizations
 * Handles SQL execution with proper error handling and result formatting
 */

import { Client, QueryResult as PgQueryResult, FieldDef } from 'pg';
import { QueryResult, QueryError, ColumnInfo } from '@core/entities/query';

interface ExecutionOptions {
  readonly timeout?: number;
  readonly maxRows?: number;
  readonly enableExplain?: boolean;
}

interface PostgreSQLError extends Error {
  readonly code?: string;
  readonly position?: string;
}

// Execute SQL query with proper error handling and result formatting
export const executeQuery = async (
  client: Client,
  sql: string,
  options: ExecutionOptions = {}
): Promise<QueryResult> => {
  const startTime = Date.now();
  const queryId = generateExecutionId();
  
  try {
    // Validate SQL input
    validateSqlInput(sql);
    
    // Apply execution options
    const processedSql = applyExecutionOptions(sql, options);
    
    // Execute query with timeout
    const result = await executeWithTimeout(client, processedSql, options.timeout);
    
    const executionTime = Date.now() - startTime;
    
    // Format columns information
    const columns = formatColumnInfo(result.fields);
    
    // Apply row limit if specified
    const rows = options.maxRows
      ? result.rows.slice(0, options.maxRows)
      : result.rows;
    
    return {
      queryId,
      rows: Object.freeze(rows),
      rowCount: result.rowCount || 0,
      columns: Object.freeze(columns),
      executionTimeMs: executionTime,
      executedAt: new Date()
    };
    
  } catch (error) {
    throw createExecutionError(queryId, error as Error, Date.now() - startTime);
  }
};

// Helper functions
function validateSqlInput(sql: string): void {
  if (!sql || sql.trim().length === 0) {
    throw new Error('SQL query cannot be empty');
  }
}

function applyExecutionOptions(sql: string, options: ExecutionOptions): string {
  let processedSql = sql;
  
  // Add LIMIT if maxRows is specified and no LIMIT already exists
  if (options.maxRows && !sql.toLowerCase().includes('limit')) {
    processedSql += ` LIMIT ${options.maxRows}`;
  }
  
  return processedSql;
}

async function executeWithTimeout(
  client: Client,
  sql: string,
  timeoutMs = 30000
): Promise<PgQueryResult> {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new Error(`Query timeout after ${timeoutMs}ms`));
    }, timeoutMs);
  });
  
  const queryPromise = client.query(sql);
  
  return Promise.race([queryPromise, timeoutPromise]);
}

function formatColumnInfo(fields: readonly FieldDef[]): ColumnInfo[] {
  return fields.map(field => ({
    name: field.name,
    dataTypeID: field.dataTypeID,
    dataTypeSize: field.dataTypeSize,
    dataTypeModifier: field.dataTypeModifier,
    format: field.format || 'text'
  }));
}

function createExecutionError(
  queryId: string,
  error: Error,
  _executionTimeMs: number
): QueryError {
  const pgError = error as PostgreSQLError;
  const result: QueryError = {
    queryId,
    message: error.message || 'Unknown error',
    executedAt: new Date()
  };
  
  if (pgError.code) {
    (result as { code?: string }).code = pgError.code;
  }
  
  if (pgError.position) {
    (result as { position?: number }).position = parseInt(pgError.position);
  }
  
  return result;
}

function generateExecutionId(): string {
  return `exec_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}
