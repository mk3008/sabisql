/**
 * SQL Formatting Use Case
 * High-level business logic orchestration for SQL formatting operations
 * Provides comprehensive formatting workflow with validation and error handling
 */

// import { SqlFormatterOptions } from 'rawsql-ts';
import { SqlFormattingService, FormattingResult } from '../services/sql-formatting-service';

// Legacy interface for compatibility
interface LegacyFormattingOptions {
  readonly databaseType: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite';
}

export interface FormatSqlUseCaseInput {
  readonly sql: string;
  readonly targetDatabase?: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite';
  readonly preferences?: {
    readonly validateFirst?: boolean;
    readonly preserveOriginalOnError?: boolean;
    readonly includeWarnings?: boolean;
  };
  readonly customLegacyFormattingOptions?: Partial<LegacyFormattingOptions>;
}

export interface FormatSqlUseCaseResult {
  readonly success: boolean;
  readonly originalSql: string;
  readonly formattedSql: string;
  readonly validationPassed?: boolean;
  readonly warnings?: readonly string[];
  readonly error?: string;
  readonly metadata: {
    readonly processedAt: Date;
    readonly databaseType: LegacyFormattingOptions['databaseType'];
    readonly formattingApplied: boolean;
    readonly validationPerformed: boolean;
  };
}

export interface FormatSqlUseCase {
  readonly formatSql: (input: FormatSqlUseCaseInput) => FormatSqlUseCaseResult;
  readonly validateAndFormat: (input: FormatSqlUseCaseInput) => FormatSqlUseCaseResult;
  readonly formatForDatabase: (sql: string, databaseType: LegacyFormattingOptions['databaseType']) => FormatSqlUseCaseResult;
}

// Factory function following hexagonal architecture patterns
export const createFormatSqlUseCase = (
  formattingService: SqlFormattingService
): FormatSqlUseCase => {

  const formatSql = (input: FormatSqlUseCaseInput): FormatSqlUseCaseResult => {
    const processedAt = new Date();
    const defaultDatabase: LegacyFormattingOptions['databaseType'] = 'postgres';
    const targetDatabase = input.targetDatabase || defaultDatabase;

    // Input validation
    if (!input.sql || input.sql.trim().length === 0) {
      return {
        success: false,
        originalSql: input.sql || '',
        formattedSql: input.sql || '',
        error: '[FORMAT_SQL_USECASE] Invalid input: SQL query cannot be empty. Please provide a valid SELECT statement.',
        metadata: {
          processedAt,
          databaseType: targetDatabase,
          formattingApplied: false,
          validationPerformed: false
        }
      };
    }

    try {
      let formatResult: FormattingResult;

      // Apply formatting based on input configuration
      // Use database-specific formatting only
      formatResult = formattingService.formatSqlForDatabase(input.sql, targetDatabase);

      // Handle formatting failure with graceful degradation
      if (!formatResult.success) {
        const shouldPreserveOriginal = input.preferences?.preserveOriginalOnError !== false;
        
        return {
          success: false,
          originalSql: input.sql,
          formattedSql: shouldPreserveOriginal ? input.sql : '',
          error: formatResult.error || 'Unknown formatting error',
          metadata: {
            processedAt,
            databaseType: targetDatabase,
            formattingApplied: false,
            validationPerformed: false
          }
        };
      }

      // Successful formatting
      return {
        success: true,
        originalSql: input.sql,
        formattedSql: formatResult.formattedSql,
        ...(input.preferences?.includeWarnings && formatResult.warnings ? { warnings: formatResult.warnings } : {}),
        metadata: {
          processedAt,
          databaseType: targetDatabase,
          formattingApplied: true,
          validationPerformed: false
        }
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      const shouldPreserveOriginal = input.preferences?.preserveOriginalOnError !== false;

      return {
        success: false,
        originalSql: input.sql,
        formattedSql: shouldPreserveOriginal ? input.sql : '',
        error: `[FORMAT_SQL_USECASE] System error: Formatting failed - ${errorMessage}. This appears to be an application issue.`,
        metadata: {
          processedAt,
          databaseType: targetDatabase,
          formattingApplied: false,
          validationPerformed: false
        }
      };
    }
  };

  const validateAndFormat = (input: FormatSqlUseCaseInput): FormatSqlUseCaseResult => {
    const processedAt = new Date();
    const defaultDatabase: LegacyFormattingOptions['databaseType'] = 'postgres';
    const targetDatabase = input.targetDatabase || defaultDatabase;

    // Input validation
    if (!input.sql || input.sql.trim().length === 0) {
      return {
        success: false,
        originalSql: input.sql || '',
        formattedSql: input.sql || '',
        validationPassed: false,
        error: '[FORMAT_SQL_USECASE] Invalid input: SQL query cannot be empty. Please provide a valid SELECT statement.',
        metadata: {
          processedAt,
          databaseType: targetDatabase,
          formattingApplied: false,
          validationPerformed: true
        }
      };
    }

    try {
      // Step 1: Validate SQL syntax
      const validationResult = formattingService.validateSqlSyntax(input.sql);
      
      if (!validationResult.success) {
        return {
          success: false,
          originalSql: input.sql,
          formattedSql: input.preferences?.preserveOriginalOnError !== false ? input.sql : '',
          validationPassed: false,
          error: validationResult.error || 'Unknown validation error',
          metadata: {
            processedAt,
            databaseType: targetDatabase,
            formattingApplied: false,
            validationPerformed: true
          }
        };
      }

      // Step 2: Apply formatting after successful validation
      const formatInput: FormatSqlUseCaseInput = {
        ...input,
        preferences: {
          ...input.preferences,
          includeWarnings: true // Always include warnings in validate-and-format workflow
        }
      };

      const formatResult = formatSql(formatInput);

      return {
        ...formatResult,
        validationPassed: true,
        metadata: {
          ...formatResult.metadata,
          validationPerformed: true
        }
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      const shouldPreserveOriginal = input.preferences?.preserveOriginalOnError !== false;

      return {
        success: false,
        originalSql: input.sql,
        formattedSql: shouldPreserveOriginal ? input.sql : '',
        validationPassed: false,
        error: `[FORMAT_SQL_USECASE] System error: Validation workflow failed - ${errorMessage}. This appears to be an application issue.`,
        metadata: {
          processedAt,
          databaseType: targetDatabase,
          formattingApplied: false,
          validationPerformed: false
        }
      };
    }
  };

  const formatForDatabase = (sql: string, databaseType: LegacyFormattingOptions['databaseType']): FormatSqlUseCaseResult => {
    return formatSql({
      sql,
      targetDatabase: databaseType,
      preferences: {
        validateFirst: false,
        preserveOriginalOnError: true,
        includeWarnings: true
      }
    });
  };

  return Object.freeze({
    formatSql,
    validateAndFormat,
    formatForDatabase
  });
};

// Convenience factory functions for common use cases
export const createPostgreSqlFormattingUseCase = (formattingService: SqlFormattingService) => {
  const useCase = createFormatSqlUseCase(formattingService);
  
  return {
    ...useCase,
    formatPostgreSql: (sql: string) => useCase.formatForDatabase(sql, 'postgres')
  };
};

export const createMultiDatabaseFormattingUseCase = (formattingService: SqlFormattingService) => {
  const useCase = createFormatSqlUseCase(formattingService);
  
  return {
    ...useCase,
    formatForPostgreSQL: (sql: string) => useCase.formatForDatabase(sql, 'postgres'),
    formatForMySQL: (sql: string) => useCase.formatForDatabase(sql, 'mysql'),
    formatForSqlServer: (sql: string) => useCase.formatForDatabase(sql, 'sqlserver'),
    formatGeneric: (sql: string) => useCase.formatForDatabase(sql, 'sqlite')
  };
};