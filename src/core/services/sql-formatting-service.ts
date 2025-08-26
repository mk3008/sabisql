/**
 * SQL Formatting Service using rawsql-ts
 * Provides database-specific SQL formatting with comprehensive error handling
 * 
 * Replaces API-based formatting with local rawsql-ts implementation
 * Supports PostgreSQL, MySQL, SQL Server, and generic SQL formatting styles
 */

import { SelectQueryParser, SqlFormatter, SelectQuery, SqlFormatterOptions } from 'rawsql-ts';

export interface FormattingResult {
  readonly success: boolean;
  readonly formattedSql: string;
  readonly error?: string;
  readonly warnings?: readonly string[];
}

// Service interface for dependency injection
export interface SqlFormattingService {
  readonly formatSql: (sql: string, options?: Partial<SqlFormatterOptions>) => FormattingResult;
  readonly formatSqlForDatabase: (sql: string, preset: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite') => FormattingResult;
  readonly validateSqlSyntax: (sql: string) => FormattingResult;
}

// Internal SQL processing utilities
const parseWithRawsqlTs = (sql: string): { success: boolean; query?: SelectQuery; error?: string } => {
  try {
    if (!sql || sql.trim().length === 0) {
      return {
        success: false,
        error: '[SQL_FORMATTING] Invalid input: Empty SQL query. Please provide a valid SELECT statement.'
      };
    }

    const query = SelectQueryParser.parse(sql);
    return { success: true, query };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown parsing error';
    
    // Provide context-specific error messages
    if (errorMessage.toLowerCase().includes('unexpected token')) {
      return {
        success: false,
        error: '[SQL_FORMATTING] Invalid input: SQL syntax error detected. Please verify your SELECT statement syntax.'
      };
    }
    
    if (errorMessage.toLowerCase().includes('select')) {
      return {
        success: false,
        error: '[SQL_FORMATTING] Invalid input: Only SELECT queries are supported. Please provide a valid SELECT statement.'
      };
    }

    return {
      success: false,
      error: `[SQL_FORMATTING] Parsing error: ${errorMessage}. Please check your SQL syntax and try again.`
    };
  }
};

const formatWithRawsqlTs = (query: SelectQuery, options?: Partial<SqlFormatterOptions>): FormattingResult => {
  try {
    const formatter = new SqlFormatter(options);
    const formatResult = formatter.format(query);

    if (!formatResult.formattedSql) {
      return {
        success: false,
        formattedSql: '',
        error: '[SQL_FORMATTING] System error: Formatter returned empty result. This appears to be an application issue.'
      };
    }

    return {
      success: true,
      formattedSql: formatResult.formattedSql
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown formatting error';
    return {
      success: false,
      formattedSql: '',
      error: `[SQL_FORMATTING] System error: Formatting failed - ${errorMessage}. This appears to be an application issue.`
    };
  }
};

// Factory function using rawsql-ts directly
export const createSqlFormattingService = (
  defaultOptions?: Partial<SqlFormatterOptions>
): SqlFormattingService => {

  const formatSql = (sql: string, customOptions?: Partial<SqlFormatterOptions>): FormattingResult => {
    // Merge options with defaults
    const options: Partial<SqlFormatterOptions> = {
      ...defaultOptions,
      ...customOptions
    };

    // Parse SQL with rawsql-ts
    const parseResult = parseWithRawsqlTs(sql);
    if (!parseResult.success || !parseResult.query) {
      return {
        success: false,
        formattedSql: sql, // Return original SQL on parsing failure
        error: parseResult.error || 'Unknown parsing error'
      };
    }

    // Format with rawsql-ts
    return formatWithRawsqlTs(parseResult.query, options);
  };

  const formatSqlForDatabase = (sql: string, preset: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite'): FormattingResult => {
    const options: Partial<SqlFormatterOptions> = { preset };
    return formatSql(sql, options);
  };

  const validateSqlSyntax = (sql: string): FormattingResult => {
    const parseResult = parseWithRawsqlTs(sql);
    
    if (!parseResult.success) {
      return {
        success: false,
        formattedSql: sql,
        error: parseResult.error || 'Unknown parsing error'
      };
    }

    return {
      success: true,
      formattedSql: sql // Return original SQL for validation-only operation
    };
  };

  return Object.freeze({
    formatSql,
    formatSqlForDatabase,
    validateSqlSyntax
  });
};