/**
 * useSqlFormatter Hook - Functional Programming Approach
 * Pure functional hook for SQL formatting operations
 */

import { useCallback, useState } from 'react';
import { formatSqlSafely } from '@core/services/workspace-service';

// Types for SQL formatting
export interface SqlFormatOptions {
  readonly indent: number;
  readonly uppercase: boolean;
  readonly keywordCase: 'upper' | 'lower' | 'capitalize';
  readonly commaStyle: 'leading' | 'trailing';
  readonly lineLength: number;
}

export interface FormatResult {
  readonly success: boolean;
  readonly formattedSql?: string;
  readonly error?: string;
  readonly executionTime: number;
}

// Pure functions for SQL formatting logic
const defaultFormatOptions: SqlFormatOptions = {
  indent: 2,
  uppercase: true,
  keywordCase: 'upper',
  commaStyle: 'trailing',
  lineLength: 120,
};

const validateSqlForFormatting = (sql: string): boolean =>
  sql.trim().length > 0;

const formatExecutionTime = (startTime: number): number =>
  Date.now() - startTime;

// SQL formatting service function (pure)
const formatSqlQuery = async (sql: string): Promise<FormatResult> => {
  const startTime = Date.now();
  
  if (!validateSqlForFormatting(sql)) {
    return {
      success: false,
      error: 'SQL query is empty or invalid',
      executionTime: formatExecutionTime(startTime),
    };
  }

  try {
    // Use functional service for formatting
    const { SqlFormatterEntity } = await import('@core/entities/sql-formatter');
    
    // Create formatter with default options
    const formatter = new SqlFormatterEntity();
    
    // Use service function
    const result = formatSqlSafely({ sql, formatter });
    
    if (result.success) {
      return {
        success: true,
        formattedSql: result.formattedSql,
        executionTime: formatExecutionTime(startTime),
      };
    } else {
      return {
        success: false,
        error: result.error,
        executionTime: formatExecutionTime(startTime),
      };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Formatting failed',
      executionTime: formatExecutionTime(startTime),
    };
  }
};

/**
 * Hook return type
 */
export interface UseSqlFormatterReturn {
  // State
  readonly isFormatting: boolean;
  readonly lastFormatResult: FormatResult | null;
  readonly formatOptions: SqlFormatOptions;
  
  // Actions
  readonly formatSql: (sql: string, _options?: Partial<SqlFormatOptions>) => Promise<FormatResult>;
  readonly setFormatOptions: (options: Partial<SqlFormatOptions>) => void;
  readonly resetOptions: () => void;
  readonly clearResult: () => void;
}

/**
 * Functional hook for SQL formatting operations
 */
export const useSqlFormatter = (
  initialOptions?: Partial<SqlFormatOptions>
): UseSqlFormatterReturn => {
  // Local state for formatting operations
  const [isFormatting, setIsFormatting] = useState(false);
  const [lastFormatResult, setLastFormatResult] = useState<FormatResult | null>(null);
  const [formatOptions, setFormatOptionsState] = useState<SqlFormatOptions>(() => ({
    ...defaultFormatOptions,
    ...initialOptions,
  }));

  // Format SQL with current options
  const formatSql = useCallback(async (
    sql: string
  ): Promise<FormatResult> => {
    
    
    setIsFormatting(true);
    
    try {
      const result = await formatSqlQuery(sql);
      setLastFormatResult(result);
      return result;
    } finally {
      setIsFormatting(false);
    }
  }, []);

  // Update format options
  const setFormatOptions = useCallback((options: Partial<SqlFormatOptions>) => {
    setFormatOptionsState(current => ({ ...current, ...options }));
  }, []);

  // Reset to default options
  const resetOptions = useCallback(() => {
    setFormatOptionsState({ ...defaultFormatOptions, ...initialOptions });
  }, [initialOptions]);

  // Clear last result
  const clearResult = useCallback(() => {
    setLastFormatResult(null);
  }, []);

  return {
    // State
    isFormatting,
    lastFormatResult,
    formatOptions,
    
    // Actions
    formatSql,
    setFormatOptions,
    resetOptions,
    clearResult,
  };
};

// Utility functions for SQL formatting
export const getFormattingPresets = () => ({
  compact: {
    indent: 0,
    uppercase: false,
    keywordCase: 'lower' as const,
    commaStyle: 'trailing' as const,
    lineLength: 200,
  },
  standard: {
    indent: 2,
    uppercase: true,
    keywordCase: 'upper' as const,
    commaStyle: 'trailing' as const,
    lineLength: 120,
  },
  verbose: {
    indent: 4,
    uppercase: true,
    keywordCase: 'upper' as const,
    commaStyle: 'leading' as const,
    lineLength: 80,
  },
});

export const applyFormattingPreset = (
  preset: keyof ReturnType<typeof getFormattingPresets>
): SqlFormatOptions => {
  const presets = getFormattingPresets();
  return { ...defaultFormatOptions, ...presets[preset] };
};

// ===== SQL PROCESSING INTEGRATION =====

/**
 * Enhanced SQL processing with rawsql-ts integration
 * Provides validation, formatting, and metadata extraction
 */

import { useToast } from './useToast';
import type { WorkspaceEntity } from '@shared/types';

interface SqlProcessingOptions {
  format?: {
    useWorkspaceSettings?: boolean;
    customOptions?: Record<string, unknown>;
  };
  validate?: {
    includeCteValidation?: boolean;
    validateWithPostgreSQL?: boolean;
  };
  metadata?: {
    extractTables?: boolean;
    extractColumns?: boolean;
    extractCtes?: boolean;
  };
}

interface SqlProcessingResult {
  originalSql: string;
  formattedSql: string;
  isValid: boolean;
  errors: string[];
  metadata: {
    tables: string[];
    columns: string[];
    ctes: string[];
    hasWithClause: boolean;
    queryType: string;
  };
  executionReady: boolean;
}

/**
 * Enhanced hook with SQL processing pipeline integration
 */
export const useSqlProcessing = (workspace?: WorkspaceEntity) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<SqlProcessingResult | null>(null);
  const { showSuccess, showError } = useToast();

  // Format SQL using API endpoint
  const formatSqlAdvanced = useCallback(async (
    sql: string, 
    options: SqlProcessingOptions['format'] = {}
  ): Promise<string> => {
    if (!sql.trim()) {
      showError('SQL is required');
      return sql;
    }

    setIsProcessing(true);
    try {
      const response = await fetch('/api/format-sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sql, 
          validateOnly: false,
          includeMetadata: false,
          ...options 
        })
      });

      const result = await response.json();
      
      if (result.success) {
        showSuccess('SQL formatted successfully');
        return result.formattedSql;
      } else {
        showError(`Formatting failed: ${result.error}`);
        return sql;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      showError(`Formatting error: ${errorMessage}`);
      return sql;
    } finally {
      setIsProcessing(false);
    }
  }, [showSuccess, showError]);

  // Validate SQL syntax
  const validateSqlSyntax = useCallback(async (
    sql: string,
    options: SqlProcessingOptions['validate'] = {}
  ): Promise<boolean> => {
    if (!sql.trim()) {
      showError('SQL is required');
      return false;
    }

    setIsProcessing(true);
    try {
      const response = await fetch('/api/validate-sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sql,
          includePGValidation: options.validateWithPostgreSQL || false
        })
      });

      const result = await response.json();
      
      if (response.ok && result.isValid) {
        showSuccess('SQL syntax is valid');
        return true;
      } else {
        const errorMsg = result.rawsqlValidation?.error || result.error || 'Validation failed';
        showError(`SQL validation failed: ${errorMsg}`);
        return false;
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      showError(`Validation error: ${errorMessage}`);
      return false;
    } finally {
      setIsProcessing(false);
    }
  }, [showSuccess, showError]);

  // Process SQL through complete pipeline
  const processSqlComplete = useCallback(async (
    sql: string,
    options: SqlProcessingOptions = {}
  ): Promise<SqlProcessingResult | null> => {
    if (!sql.trim()) {
      showError('SQL is required');
      return null;
    }

    setIsProcessing(true);
    try {
      // Use the format endpoint with metadata extraction
      const response = await fetch('/api/format-sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sql, 
          validateOnly: false,
          includeMetadata: true,
          ...options.format
        })
      });

      const result = await response.json();
      
      const processedResult: SqlProcessingResult = {
        originalSql: sql,
        formattedSql: result.formattedSql || sql,
        isValid: result.isValid,
        errors: result.error ? [result.error] : [],
        metadata: {
          tables: [], // TODO: Extract from result.metadata
          columns: [], // TODO: Extract from result.metadata  
          ctes: result.metadata?.cteNames || [],
          hasWithClause: result.metadata?.hasWithClause || false,
          queryType: result.metadata?.queryType || 'UNKNOWN'
        },
        executionReady: result.isValid && !result.error
      };
      
      setLastResult(processedResult);
      
      if (processedResult.isValid) {
        showSuccess('SQL processed successfully');
      } else {
        showError(`SQL processing failed: ${processedResult.errors.join(', ')}`);
      }
      
      return processedResult;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      showError(`Processing error: ${errorMessage}`);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [showSuccess, showError]);

  // Get SQL metadata without formatting
  const getSqlMetadata = useCallback(async (sql: string) => {
    if (!sql.trim()) {
      return {
        tables: [],
        columns: [],
        ctes: [],
        hasWithClause: false,
        queryType: 'UNKNOWN'
      };
    }

    try {
      const response = await fetch('/api/format-sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          sql, 
          validateOnly: true,
          includeMetadata: true
        })
      });

      const result = await response.json();
      
      return {
        tables: [], // TODO: Extract from result.metadata
        columns: [], // TODO: Extract from result.metadata
        ctes: result.metadata?.cteNames || [],
        hasWithClause: result.metadata?.hasWithClause || false,
        queryType: result.metadata?.queryType || 'UNKNOWN'
      };
    } catch (error) {
      console.warn('Failed to get SQL metadata:', error);
      return {
        tables: [],
        columns: [],
        ctes: [],
        hasWithClause: false,
        queryType: 'UNKNOWN'
      };
    }
  }, []);

  // Check if SQL is execution ready
  const isExecutionReady = useCallback((sql: string): boolean => {
    return lastResult?.originalSql === sql && lastResult?.executionReady || false;
  }, [lastResult]);

  return {
    // Enhanced functions
    formatSqlAdvanced,
    validateSqlSyntax,
    processSqlComplete,
    getSqlMetadata,
    
    // State helpers
    isExecutionReady,
    lastResult,
    
    // Processing state
    isProcessing
  };
};