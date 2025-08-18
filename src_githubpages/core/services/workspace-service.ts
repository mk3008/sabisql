/**
 * Workspace Service - Functional Programming Approach
 * Pure functions for workspace operations, replacing Command pattern
 */

import { WorkspaceEntity } from '@core/entities/workspace';
import { SqlFormatterEntity } from '@core/entities/sql-formatter';
import { FilterConditionsEntity } from '@core/entities/filter-conditions';
import { TestValuesModel } from '@core/entities/test-values-model';
import { SqlDecomposerUseCase } from '@core/usecases/sql-decomposer-usecase';
import { SqlDecomposerParser } from '@adapters/parsers/sql-decomposer-parser';
import { CteDependencyAnalyzerAdapter } from '@adapters/dependency-analyzer/cte-dependency-analyzer-adapter';

/**
 * SQL Formatting Service - Functional Programming Approach  
 * Pure functions for SQL query formatting, replacing FormatQueryCommand
 */

import { SelectQueryParser } from 'rawsql-ts';

// Types for SQL formatting functionality
export interface SqlFormattingParams {
  readonly sql: string;
  readonly formatter?: SqlFormatterEntity;
}

export interface SqlFormattingOptions {
  readonly timeout?: number;
  readonly fallbackToOriginal?: boolean;
  readonly validateSyntax?: boolean;
}

export type SqlFormattingResult = 
  | { success: true; formattedSql: string; originalSql: string }
  | { success: false; error: string; originalSql: string };

// Pure validation functions
export const validateSqlFormatting = (params: SqlFormattingParams): string[] => {
  const errors: string[] = [];
  
  if (!params.sql || params.sql.trim().length === 0) {
    errors.push('SQL query is required');
  }
  
  return errors;
};

// Pure function to create default formatter if none provided
const createDefaultFormatter = (): SqlFormatterEntity => new SqlFormatterEntity();

// Pure function to attempt SQL parsing with rawsql-ts
const tryParseSql = (sql: string): { success: boolean; query?: unknown; error?: string } => {
  try {
    const query = SelectQueryParser.parse(sql);
    return { success: true, query };
  } catch (error) {
    console.debug('[SQL Parser] Failed to parse SQL:', sql.substring(0, 100), '...', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'SQL parsing failed'
    };
  }
};

// Pure function to format parsed SQL
const formatParsedSql = (query: unknown, formatter: SqlFormatterEntity): { success: boolean; formatted?: string; error?: string } => {
  try {
    const sqlFormatter = formatter.getSqlFormatter();
    const formatted = sqlFormatter.format(query as never);
    
    // Handle both string and object return types from formatter
    const formattedSql = typeof formatted === 'string' ? formatted : formatted.formattedSql;
    
    return { success: true, formatted: formattedSql };
  } catch (error) {
    console.debug('[SQL Formatter] Failed to format query:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'SQL formatting failed'
    };
  }
};

// Main SQL formatting function (pure, testable)
export const formatSqlQuery = (
  params: SqlFormattingParams, 
  options: SqlFormattingOptions = {}
): SqlFormattingResult => {
  // Validate input
  const validationErrors = validateSqlFormatting(params);
  if (validationErrors.length > 0) {
    return {
      success: false,
      error: `Validation failed: ${validationErrors.join(', ')}`,
      originalSql: params.sql
    };
  }

  // Use provided formatter or create default
  const formatter = params.formatter || createDefaultFormatter();
  
  // Attempt to parse SQL
  const parseResult = tryParseSql(params.sql);
  if (!parseResult.success) {
    const errorMessage = parseResult.error || 'Unknown parsing error';
    
    // Return original SQL if fallback is enabled (default behavior)
    if (options.fallbackToOriginal !== false) {
      console.warn('Failed to format SQL, returning original:', errorMessage);
      return {
        success: true,
        formattedSql: params.sql,
        originalSql: params.sql
      };
    }
    
    return {
      success: false,
      error: `SQL parsing failed: ${errorMessage}`,
      originalSql: params.sql
    };
  }

  // Attempt to format parsed SQL
  const formatResult = formatParsedSql(parseResult.query, formatter);
  if (!formatResult.success) {
    const errorMessage = formatResult.error || 'Unknown formatting error';
    
    // Return original SQL if fallback is enabled (default behavior)
    if (options.fallbackToOriginal !== false) {
      console.warn('Failed to format SQL, returning original:', errorMessage);
      return {
        success: true,
        formattedSql: params.sql,
        originalSql: params.sql
      };
    }
    
    return {
      success: false,
      error: `SQL formatting failed: ${errorMessage}`,
      originalSql: params.sql
    };
  }

  return {
    success: true,
    formattedSql: formatResult.formatted || params.sql,
    originalSql: params.sql
  };
};


// Safe formatting wrapper with comprehensive error handling
export const formatSqlSafely = (
  params: SqlFormattingParams,
  options: SqlFormattingOptions = {}
): SqlFormattingResult => {
  try {
    return formatSqlQuery(params, options);
  } catch (error) {
    return {
      success: false,
      error: `Safe formatting failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      originalSql: params.sql
    };
  }
};

// Utility function to check if SQL can be formatted
export const canFormatSql = (sql: string): boolean => {
  if (!sql || sql.trim().length === 0) {
    return false;
  }
  
  const parseResult = tryParseSql(sql);
  return parseResult.success;
};

// Utility function to get SQL formatting info
export const getSqlFormattingInfo = (sql: string): {
  canFormat: boolean;
  sqlType: string;
  complexity: 'LOW' | 'MEDIUM' | 'HIGH';
  estimatedTokens: number;
} => {
  const canFormat = canFormatSql(sql);
  
  // Basic SQL type detection
  const normalizedSql = sql.trim().toUpperCase();
  let sqlType = 'UNKNOWN';
  
  if (normalizedSql.startsWith('SELECT') || normalizedSql.startsWith('WITH')) {
    sqlType = 'SELECT';
  } else if (normalizedSql.startsWith('INSERT')) {
    sqlType = 'INSERT';
  } else if (normalizedSql.startsWith('UPDATE')) {
    sqlType = 'UPDATE';
  } else if (normalizedSql.startsWith('DELETE')) {
    sqlType = 'DELETE';
  }
  
  // Simple complexity estimation
  const keywordCount = (sql.match(/\b(SELECT|FROM|WHERE|JOIN|GROUP|ORDER|HAVING|WITH)\b/gi) || []).length;
  const complexity = keywordCount <= 5 ? 'LOW' : keywordCount <= 15 ? 'MEDIUM' : 'HIGH';
  
  // Rough token estimation
  const estimatedTokens = sql.split(/\s+/).length;
  
  return {
    canFormat,
    sqlType,
    complexity,
    estimatedTokens
  };
};

// Types for functional approach
export interface CreateWorkspaceParams {
  readonly name: string;
  readonly sql: string;
  readonly expectedValues?: string;
  readonly actualValues?: string;
  readonly withClause?: string;
}

export interface WorkspaceCreationResult {
  readonly success: boolean;
  readonly workspace?: WorkspaceEntity;
  readonly error?: string;
}

// Pure function for input validation
export const validateWorkspaceParams = (params: CreateWorkspaceParams): string[] => {
  const errors: string[] = [];
  
  if (!params.name || params.name.trim().length === 0) {
    errors.push('Workspace name is required');
  }
  
  if (!params.sql || params.sql.trim().length === 0) {
    errors.push('SQL query is required');
  }
  
  if (params.name && params.name.trim().length > 100) {
    errors.push('Workspace name must be 100 characters or less');
  }

  // Validate TSV format for expected/actual values if provided
  if (params.expectedValues && params.expectedValues.trim().length > 0) {
    if (!isValidTsvFormat(params.expectedValues)) {
      errors.push('Expected values must be in valid TSV format');
    }
  }

  if (params.actualValues && params.actualValues.trim().length > 0) {
    if (!isValidTsvFormat(params.actualValues)) {
      errors.push('Actual values must be in valid TSV format');
    }
  }
  
  return errors;
};

// Pure function to create decomposer dependencies
export const createSqlDecomposer = (): SqlDecomposerUseCase => {
  const parser = new SqlDecomposerParser();
  const analyzer = new CteDependencyAnalyzerAdapter();
  return new SqlDecomposerUseCase(parser, analyzer);
};

// Pure function to generate workspace ID
const generateWorkspaceId = (): string => 
  `workspace-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

// Pure function to create filename
const createWorkspaceFilename = (name: string): string => 
  `${name.trim().replace(/[^a-zA-Z0-9-_]/g, '_')}.sql`;

// Main workspace creation function
export const createWorkspace = async (params: CreateWorkspaceParams): Promise<WorkspaceEntity> => {
  // Validate input
  const validationErrors = validateWorkspaceParams(params);
  if (validationErrors.length > 0) {
    throw new Error(`Validation failed: ${validationErrors.join(', ')}`);
  }

  try {
    // Create formatter entity for use throughout the process
    const formatter = new SqlFormatterEntity();
    
    // Process SQL using functional composition - WITH clause will be decomposed into CTEs
    // Pass formatter to decomposer to ensure CTEs are properly formatted
    const decomposer = createSqlDecomposer();
    const models = await decomposer.decomposeSql(
      params.sql, 
      createWorkspaceFilename(params.name),
      formatter  // Pass formatter to ensure CTEs are formatted
    );
    
    // After decomposition, remove WITH clause from the main model's SQL
    // The main model should only contain the root SELECT query
    models.forEach(model => {
      if (model.type === 'main') {
        // Remove WITH clause from main model for display
        const rootQuerySql = removeWithClause(model.sqlWithoutCte);
        // Update the model's SQL directly
        model.sqlWithoutCte = rootQuerySql;
        model.editorContent = rootQuerySql;
      }
    });

    // Create test values model from withClause if provided
    const testValues = new TestValuesModel(params.withClause || '');

    // Create workspace entity using pure data transformation
    const workspace = new WorkspaceEntity(
      generateWorkspaceId(),
      params.name.trim(),
      createWorkspaceFilename(params.name),
      models,  // Models now have WITH clause removed from main model
      testValues,
      formatter,  // Use same formatter instance used for decomposition
      new FilterConditionsEntity(),
      {}, // modelFilterConditions
      true, // useSchemaCollector
      params.expectedValues || null, // expectedValues
      params.actualValues || null    // actualValues
    );

    return workspace;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    throw new Error(`Failed to create workspace: ${errorMessage}`);
  }
};

// Functional approach for workspace creation with result wrapper
export const createWorkspaceSafe = async (params: CreateWorkspaceParams): Promise<WorkspaceCreationResult> => {
  try {
    const workspace = await createWorkspace(params);
    return {
      success: true,
      workspace,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
};

// Utility functions for workspace operations
export const isValidWorkspaceName = (name: string): boolean =>
  name.trim().length > 0 && name.trim().length <= 100;

export const isValidSqlQuery = (sql: string): boolean =>
  sql.trim().length > 0;

export const sanitizeWorkspaceName = (name: string): string =>
  name.trim().replace(/[^a-zA-Z0-9-_\s]/g, '').substring(0, 100);

// TSV format validation utility
// Validates TSV data format (values only, no headers required)
export const isValidTsvFormat = (tsvData: string): boolean => {
  if (!tsvData || tsvData.trim().length === 0) {
    return true; // Empty is valid
  }

  try {
    const lines = tsvData.trim().split('\n');
    if (lines.length === 0) return true;

    // Check if all lines have the same number of tabs (consistent column count)
    // Since headers are not required, we just ensure consistent formatting
    const firstLineTabCount = (lines[0].match(/\t/g) || []).length;
    
    return lines.every(line => {
      const tabCount = (line.match(/\t/g) || []).length;
      return tabCount === firstLineTabCount;
    });
  } catch {
    return false;
  }
};

// Remove WITH clause from SQL query for root query display
// The WITH clause will be restored during execution
export const removeWithClause = (sql: string): string => {
  if (!sql || sql.trim().length === 0) {
    return sql;
  }

  const trimmedSql = sql.trim();
  
  // Remove leading comments to check for WITH clause
  const lines = trimmedSql.split('\n');
  let firstNonCommentLine = '';
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine.startsWith('--') && trimmedLine.length > 0) {
      firstNonCommentLine = trimmedLine;
      break;
    }
  }
  
  // Check if SQL starts with WITH (case insensitive)
  const withRegex = /^WITH\s*/i;
  if (!withRegex.test(firstNonCommentLine)) {
    return sql; // No WITH clause to remove
  }

  try {
    // More robust approach: Look for the final SELECT that's not part of a CTE definition
    
    // Track parentheses depth
    let parenDepth = 0;
    let lastSelectIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineUpper = line.toUpperCase().trim();
      
      // Update parentheses depth
      for (const char of line) {
        if (char === '(') parenDepth++;
        else if (char === ')') parenDepth--;
      }
      
      // Check if we've found the main SELECT statement
      // It should be at parentheses depth 0 and start with SELECT
      if (parenDepth === 0 && lineUpper.startsWith('SELECT')) {
        // Check if this is the final SELECT (not part of a CTE)
        // Look ahead to see if there's a comma indicating more CTEs
        const remainingText = lines.slice(i).join('\n').trim();
        
        // If the SELECT is followed by FROM (possibly on next lines), it's likely the main query
        // Or if it's the last statement or ends with semicolon
        if (remainingText.toUpperCase().includes('FROM') || 
            remainingText.endsWith(';') || 
            i === lines.length - 1) {
          lastSelectIndex = i;
          break;
        }
      }
    }
    
    if (lastSelectIndex >= 0) {
      // Return everything from the final SELECT onwards
      const rootSql = lines.slice(lastSelectIndex).join('\n').trim();
      return rootSql;
    }

    // If we couldn't parse it properly, return the original SQL
    console.warn('Unable to remove WITH clause from SQL, returning original');
    return sql;
    
  } catch (error) {
    console.warn('Error removing WITH clause:', error);
    return sql; // Return original SQL if parsing fails
  }
};

// Composition helpers
export const pipe = <T>(...fns: Array<(arg: T) => T>) => (value: T): T =>
  fns.reduce((acc, fn) => fn(acc), value);

export const compose = <T>(...fns: Array<(arg: T) => T>) => (value: T): T =>
  fns.reduceRight((acc, fn) => fn(acc), value);