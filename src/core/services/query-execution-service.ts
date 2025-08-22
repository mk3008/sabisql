/**
 * Query Execution Service
 * Handles PostgreSQL query execution with security and performance controls
 */

import { Client } from 'pg';
import { ConnectionConfig } from '@core/entities/connection';
import { SelectQueryParser, SqlFormatter, DynamicQueryBuilder } from 'rawsql-ts';

export interface QueryExecutionResult {
  readonly success: boolean;
  readonly rows?: readonly Record<string, unknown>[];
  readonly rowCount: number;
  readonly columns?: readonly ColumnInfo[];
  readonly executionTime: number;
  readonly error?: string;
  readonly command?: string;
}

export interface ColumnInfo {
  readonly name: string;
  readonly dataTypeID: number;
  readonly dataType: string;
  readonly format: string;
  readonly nullable: boolean;
}

export interface ConnectionTestResult {
  readonly success: boolean;
  readonly error?: string;
  readonly serverInfo?: {
    readonly version: string;
    readonly host: string;
    readonly port: number;
    readonly database: string;
  };
}

export interface QueryExecutionOptions {
  readonly timeout?: number; // milliseconds
  readonly maxRows?: number;
  readonly includeMetadata?: boolean;
}

export interface QueryExecutionService {
  readonly executeQuery: (
    sql: string,
    connection: ConnectionConfig,
    options?: QueryExecutionOptions
  ) => Promise<QueryExecutionResult>;
  readonly validateQuery: (sql: string) => Promise<{ isValid: boolean; errors: readonly string[] }>;
  readonly cancelQuery: (queryId: string) => Promise<boolean>;
  readonly testConnection: (config: ConnectionConfig) => Promise<ConnectionTestResult>;
}

// Default execution options
export const defaultQueryExecutionOptions: QueryExecutionOptions = {
  timeout: 30000, // 30 seconds
  maxRows: 10000,
  includeMetadata: true
};

// Active query tracking
const activeQueries = new Map<string, { client: Client; startTime: number }>();

export const createQueryExecutionService = (): QueryExecutionService => {
  
  const executeQuery = async (
    sql: string,
    connection: ConnectionConfig,
    options: QueryExecutionOptions = defaultQueryExecutionOptions
  ): Promise<QueryExecutionResult> => {
    const queryId = generateQueryId();
    const startTime = Date.now();
    
    let client: Client | null = null;
    
    try {
      // Input validation
      if (!sql || sql.trim().length === 0) {
        throw new Error('SQL query cannot be empty');
      }
      
      // Security checks
      const securityCheck = validateQuerySecurity(sql);
      if (!securityCheck.isValid) {
        throw new Error(`Security validation failed: ${securityCheck.errors.join(', ')}`);
      }
      
      // Create PostgreSQL client
      client = new Client({
        host: connection.host,
        port: connection.port,
        database: connection.database,
        user: connection.user,
        password: connection.password,
        ssl: connection.ssl,
        query_timeout: options.timeout || defaultQueryExecutionOptions.timeout,
        statement_timeout: options.timeout || defaultQueryExecutionOptions.timeout
      });
      
      // Track active query
      activeQueries.set(queryId, { client, startTime });
      
      // Connect to database
      await client.connect();
      
      // Execute query with row limit using rawsql-ts
      const maxRows = options.maxRows || defaultQueryExecutionOptions.maxRows!;
      const limitedSql = applyRowLimitWithRawSqlTs(sql, maxRows);
      
      const result = await client.query(limitedSql);
      const executionTime = Date.now() - startTime;
      
      // Process columns metadata
      const columns: ColumnInfo[] = options.includeMetadata 
        ? result.fields?.map(field => ({
            name: field.name,
            dataTypeID: field.dataTypeID,
            dataType: getPostgreSQLTypeName(field.dataTypeID),
            format: field.format || 'text',
            nullable: true // PostgreSQL doesn't provide this info directly
          })) || []
        : [];
      
      return {
        success: true,
        rows: result.rows || [],
        rowCount: result.rowCount || 0,
        columns: options.includeMetadata ? columns : [],
        executionTime,
        command: result.command
      };
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = (error as Error).message;
      
      return {
        success: false,
        rows: [],
        rowCount: 0,
        executionTime,
        error: sanitizeErrorMessage(errorMessage)
      };
      
    } finally {
      // Cleanup
      activeQueries.delete(queryId);
      if (client) {
        try {
          await client.end();
        } catch {
          // Ignore connection cleanup errors
        }
      }
    }
  };
  
  const validateQuery = async (sql: string): Promise<{ isValid: boolean; errors: readonly string[] }> => {
    const errors: string[] = [];
    
    try {
      // Basic SQL validation
      if (!sql || sql.trim().length === 0) {
        errors.push('SQL query cannot be empty');
      }
      
      // Security validation
      const securityCheck = validateQuerySecurity(sql);
      if (!securityCheck.isValid) {
        errors.push(...securityCheck.errors);
      }
      
      // TODO: Integrate with rawsql-ts for syntax validation
      
      return {
        isValid: errors.length === 0,
        errors: Object.freeze(errors)
      };
      
    } catch (error) {
      errors.push(`Validation error: ${(error as Error).message}`);
      return {
        isValid: false,
        errors: Object.freeze(errors)
      };
    }
  };
  
  const cancelQuery = async (queryId: string): Promise<boolean> => {
    try {
      const activeQuery = activeQueries.get(queryId);
      if (activeQuery) {
        await activeQuery.client.end();
        activeQueries.delete(queryId);
        return true;
      }
      return false;
      
    } catch {
      return false;
    }
  };
  
  const testConnection = async (config: ConnectionConfig): Promise<ConnectionTestResult> => {
    let client: Client | null = null;
    
    try {
      // Create PostgreSQL client
      client = new Client({
        host: config.host,
        port: config.port,
        database: config.database,
        user: config.user,
        password: config.password,
        ssl: config.ssl || false,
        connectionTimeoutMillis: 10000, // 10 second timeout
        query_timeout: 5000, // 5 second query timeout
      });
      
      // Connect to database
      await client.connect();
      
      // Get server information
      const versionResult = await client.query('SELECT version() as version');
      const version = versionResult.rows[0]?.version || 'Unknown';
      
      // Get current database name (should match config.database)
      const dbResult = await client.query('SELECT current_database() as database');
      const currentDatabase = dbResult.rows[0]?.database || config.database;
      
      return {
        success: true,
        serverInfo: {
          version,
          host: config.host,
          port: config.port,
          database: currentDatabase
        }
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown connection error';
      
      return {
        success: false,
        error: sanitizeErrorMessage(errorMessage)
      };
    } finally {
      // Always close the connection
      if (client) {
        try {
          await client.end();
        } catch (closeError) {
          console.warn('Error closing test connection:', closeError);
        }
      }
    }
  };

  return Object.freeze({
    executeQuery,
    validateQuery,
    cancelQuery,
    testConnection
  });
};

// Helper functions
function generateQueryId(): string {
  return `query_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

function validateQuerySecurity(sql: string): { isValid: boolean; errors: readonly string[] } {
  // Use rawsql-ts for validation - only SELECT queries are allowed
  // rawsql-ts can only parse SELECT queries, making it inherently secure
  const errors: string[] = [];
  
  if (!sql || sql.trim().length === 0) {
    errors.push('SQL query cannot be empty');
    return {
      isValid: false,
      errors: Object.freeze(errors)
    };
  }
  
  try {
    // Attempt to parse with rawsql-ts - this will only succeed for SELECT queries
    SelectQueryParser.parse(sql);
    // If parsing succeeds, the query is safe (SELECT only)
    return {
      isValid: true,
      errors: Object.freeze([])
    };
  } catch (error) {
    // If parsing fails, it's either invalid SQL or non-SELECT query
    const errorMessage = error instanceof Error ? error.message : 'Invalid SQL query';
    errors.push(`Query validation failed: ${errorMessage}`);
    errors.push('Only SELECT queries are allowed for security reasons');
    
    return {
      isValid: false,
      errors: Object.freeze(errors)
    };
  }
}

function applyRowLimitWithRawSqlTs(sql: string, maxRows: number): string {
  try {
    // Parse the SQL using rawsql-ts
    const query = SelectQueryParser.parse(sql);
    const simpleQuery = query.toSimpleQuery();
    
    // Check if LIMIT clause already exists
    if (simpleQuery.limitClause !== null) {
      // LIMIT already exists, return original SQL
      return sql;
    }
    
    // Apply LIMIT using rawsql-ts proper API
    // First try: Use DynamicQueryBuilder if it has LIMIT functionality
    try {
      const builder = new DynamicQueryBuilder();
      
      // Check if the builder has a method to add LIMIT clause
      if (typeof (builder as unknown as { addLimit?: (sql: string, maxRows: number) => unknown }).addLimit === 'function') {
        const limitedQuery = (builder as unknown as { addLimit: (sql: string, maxRows: number) => unknown }).addLimit(sql, maxRows);
        return typeof limitedQuery === "string" ? limitedQuery : (limitedQuery as { toSqlString: () => string }).toSqlString();
      }
    } catch (builderError) {
      console.warn('DynamicQueryBuilder LIMIT approach failed:', builderError);
    }
    
    // Try to directly modify the simple query's limitClause if it's mutable
    try {
      // Attempt to set limitClause directly on the simpleQuery object
      const mutableSimpleQuery = simpleQuery as { limitClause?: unknown };
      
      // Save original limitClause in case we need to restore it
      const originalLimitClause = mutableSimpleQuery.limitClause;
      
      try {
        // Set the LIMIT clause
        mutableSimpleQuery.limitClause = {
          count: maxRows,
          offset: null
        };
        
        // Try to regenerate SQL from the modified query
        const formatter = new SqlFormatter();
        const formatResult = formatter.format(query);
        
        // Handle both string and object return types from formatter
        const formattedSql = typeof formatResult === 'string' ? formatResult : formatResult.formattedSql;
        
        return formattedSql;
        
      } catch (directModificationError) {
        // Restore original limitClause if modification failed
        mutableSimpleQuery.limitClause = originalLimitClause;
        throw directModificationError;
      }
      
    } catch (directError) {
      console.warn('Direct limitClause modification failed:', directError);
      // No string concatenation fallback - rawsql-ts only
      throw new Error(`Unable to apply LIMIT clause using rawsql-ts: ${directError}`);
    }
    
  } catch (error) {
    // If parsing fails, it's not a valid SELECT query
    // Return original SQL as-is (it will likely fail at execution, which is expected)
    return sql;
  }
}

function sanitizeErrorMessage(message: string): string {
  // Remove potentially sensitive information from error messages
  return message
    .replace(/password=[^;]*/gi, 'password=***')
    .replace(/host=[^;]*/gi, 'host=***')
    .replace(/user=[^;]*/gi, 'user=***');
}

function getPostgreSQLTypeName(dataTypeID: number): string {
  // PostgreSQL OID to type name mapping (subset)
  const typeMap: Record<number, string> = {
    16: 'BOOLEAN',
    17: 'BYTEA',
    20: 'BIGINT',
    21: 'SMALLINT',
    23: 'INTEGER',
    25: 'TEXT',
    700: 'REAL',
    701: 'DOUBLE PRECISION',
    1043: 'VARCHAR',
    1082: 'DATE',
    1083: 'TIME',
    1114: 'TIMESTAMP',
    1184: 'TIMESTAMPTZ',
    1700: 'NUMERIC',
    2950: 'UUID',
    3802: 'JSON',
    3803: 'JSONB'
  };
  
  return typeMap[dataTypeID] || `UNKNOWN(${dataTypeID})`;
}

