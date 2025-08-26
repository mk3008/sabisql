/**
 * SQL Formatting Command
 * Implements Command pattern for SQL formatting operations
 * Orchestrates SqlFormattingService while maintaining separation of concerns
 */

import { SqlFormatterOptions } from 'rawsql-ts';
import { SqlFormattingService, FormattingResult } from '../services/sql-formatting-service';

export interface FormatSqlCommandInput {
  readonly sql: string;
  readonly databaseType?: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite';
  readonly customOptions?: Partial<SqlFormatterOptions>;
}

export interface FormatSqlCommandResult extends FormattingResult {
  readonly input: FormatSqlCommandInput;
  readonly processedAt: Date;
}

// Command interface for dependency injection and testing
export interface FormatSqlCommand {
  readonly execute: (input: FormatSqlCommandInput) => FormatSqlCommandResult;
}

// Factory function to create SQL formatting commands
export const createFormatSqlCommand = (
  formattingService: SqlFormattingService
): FormatSqlCommand => {

  const execute = (input: FormatSqlCommandInput): FormatSqlCommandResult => {
    // Validate input
    if (!input.sql || input.sql.trim().length === 0) {
      return {
        success: false,
        formattedSql: '',
        error: '[FORMAT_SQL_COMMAND] Invalid input: SQL query cannot be empty. Please provide a valid SQL query.',
        input,
        processedAt: new Date()
      };
    }

    try {
      // Delegate to formatting service based on input parameters
      let result: FormattingResult;
      
      if (input.databaseType) {
        // Use database-specific formatting
        result = formattingService.formatSqlForDatabase(input.sql, input.databaseType);
      } else if (input.customOptions) {
        // Use custom formatting options
        result = formattingService.formatSql(input.sql, input.customOptions);
      } else {
        // Use default formatting
        result = formattingService.formatSql(input.sql);
      }

      // Return enriched result with command metadata
      return {
        ...result,
        input,
        processedAt: new Date()
      };

    } catch (error) {
      // Handle unexpected errors with proper context
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      return {
        success: false,
        formattedSql: input.sql, // Fallback to original SQL
        error: `[FORMAT_SQL_COMMAND] System error: Command execution failed - ${errorMessage}. This appears to be an application issue.`,
        input,
        processedAt: new Date()
      };
    }
  };

  return Object.freeze({
    execute
  });
};

// Validation-only command variant
export const createValidateSqlCommand = (
  formattingService: SqlFormattingService
): FormatSqlCommand => {

  const execute = (input: FormatSqlCommandInput): FormatSqlCommandResult => {
    if (!input.sql || input.sql.trim().length === 0) {
      return {
        success: false,
        formattedSql: '',
        error: '[VALIDATE_SQL_COMMAND] Invalid input: SQL query cannot be empty. Please provide a valid SQL query.',
        input,
        processedAt: new Date()
      };
    }

    try {
      // Use validation method instead of formatting
      const result = formattingService.validateSqlSyntax(input.sql);

      return {
        ...result,
        input,
        processedAt: new Date()
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      return {
        success: false,
        formattedSql: input.sql,
        error: `[VALIDATE_SQL_COMMAND] System error: Validation failed - ${errorMessage}. This appears to be an application issue.`,
        input,
        processedAt: new Date()
      };
    }
  };

  return Object.freeze({
    execute
  });
};