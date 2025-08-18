/**
 * SQL Parser Service using rawsql-ts
 * Handles SQL parsing, formatting, and validation with PostgreSQL support
 * 
 * TODO: CRITICAL - Proper rawsql-ts integration needed
 * Current implementation is basic wrapper. Need to:
 * 1. Implement proper CTE parsing and decomposition
 * 2. Add table/column extraction using AST
 * 3. Implement query complexity analysis
 * 4. Add proper error handling and validation
 * 5. Reference original PGlite patterns for guidance
 */

import { SelectQueryParser, SqlFormatter, SelectQuery } from 'rawsql-ts';

export interface SqlParsingResult {
  readonly isValid: boolean;
  readonly query?: SelectQuery;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

export interface SqlFormattingOptions {
  readonly indent: string;
  readonly uppercase: boolean;
  readonly linesBetweenQueries: number;
  readonly maxLineLength: number;
  readonly preserveComments: boolean;
}

export interface SqlFormattingResult {
  readonly formattedSql: string;
  readonly success: boolean;
  readonly errors: readonly string[];
}

// Default formatting options for PostgreSQL
export const defaultPostgreSqlFormattingOptions: SqlFormattingOptions = {
  indent: '  ', // 2 spaces
  uppercase: true,
  linesBetweenQueries: 2,
  maxLineLength: 100,
  preserveComments: true
};

// Pure function to create SQL parser service
export const createSqlParserService = (
  _defaultOptions: SqlFormattingOptions = defaultPostgreSqlFormattingOptions
) => {
  // _defaultOptions is intentionally unused - may be used for future configuration
  
  // Parse SQL query using rawsql-ts
  const parseQuery = (sql: string): SqlParsingResult => {
    try {
      if (!sql || sql.trim().length === 0) {
        return {
          isValid: false,
          errors: ['SQL query cannot be empty'],
          warnings: []
        };
      }

      const query = SelectQueryParser.parse(sql);
      
      return {
        isValid: true,
        query,
        errors: [],
        warnings: []
      };
      
    } catch (error) {
      return {
        isValid: false,
        errors: [(error as Error).message || 'Failed to parse SQL query'],
        warnings: []
      };
    }
  };

  // Format SQL query with specified options
  const formatQuery = (
    sql: string, 
    _options: Partial<SqlFormattingOptions> = {}
  ): SqlFormattingResult => {
    // _options is intentionally unused - may be used for future formatting configuration
    try {
      // Parse the query first
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return {
          formattedSql: sql, // Return original SQL if parsing fails
          success: false,
          errors: parseResult.errors
        };
      }

      // Format the query using rawsql-ts SqlFormatter
      const formatter = new SqlFormatter();
      const formatResult = formatter.format(parseResult.query);

      return {
        formattedSql: formatResult.formattedSql || sql,
        success: true,
        errors: []
      };

    } catch (error) {
      return {
        formattedSql: sql, // Return original SQL on error
        success: false,
        errors: [(error as Error).message || 'Failed to format SQL query']
      };
    }
  };

  // Validate SQL syntax without parsing details
  const validateSyntax = (sql: string): SqlParsingResult => {
    return parseQuery(sql);
  };

  // Extract table names from SQL query
  const extractTableNames = (sql: string): readonly string[] => {
    try {
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return [];
      }

      // For now, return empty array - we'll implement table extraction later
      return [];
      
    } catch {
      return [];
    }
  };

  // Extract column names from SQL query
  const extractColumnNames = (sql: string): readonly string[] => {
    try {
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return [];
      }

      // For now, return empty array - we'll implement column extraction later
      return [];
      
    } catch {
      return [];
    }
  };

  // Check if SQL contains CTE (WITH clause)
  const hasCteClause = (sql: string): boolean => {
    try {
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return false;
      }

      // Simple check for WITH clause in SQL text
      return sql.toUpperCase().trim().startsWith('WITH');
      
    } catch {
      return false;
    }
  };

  // Convert CTE query to simple SELECT query
  const convertCteToSimple = (sql: string): SqlFormattingResult => {
    try {
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return {
          formattedSql: sql,
          success: false,
          errors: parseResult.errors
        };
      }

      // For now, just return the original SQL if it doesn't start with WITH
      if (!sql.toUpperCase().trim().startsWith('WITH')) {
        return {
          formattedSql: sql,
          success: true,
          errors: []
        };
      }

      // TODO: Implement CTE conversion using rawsql-ts proper API
      const formatter = new SqlFormatter();
      const formatResult = formatter.format(parseResult.query);

      return {
        formattedSql: formatResult.formattedSql || sql,
        success: true,
        errors: []
      };

    } catch (error) {
      return {
        formattedSql: sql,
        success: false,
        errors: [(error as Error).message || 'Failed to convert CTE query']
      };
    }
  };

  // Analyze query complexity
  const analyzeQueryComplexity = (sql: string): {
    readonly complexity: 'simple' | 'moderate' | 'complex';
    readonly metrics: {
      readonly tableCount: number;
      readonly columnCount: number;
      readonly hasJoins: boolean;
      readonly hasSubqueries: boolean;
      readonly hasCte: boolean;
    };
  } => {
    try {
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return {
          complexity: 'simple',
          metrics: {
            tableCount: 0,
            columnCount: 0,
            hasJoins: false,
            hasSubqueries: false,
            hasCte: false
          }
        };
      }

      // Simple complexity analysis based on SQL text patterns
      const tableCount = (sql.match(/\bFROM\s+\w+|\bJOIN\s+\w+/gi) || []).length;
      const columnCount = (sql.match(/SELECT\s+[^*]/gi) || []).length;
      const hasCte = sql.toUpperCase().includes('WITH');
      
      // Simple heuristics for complexity
      let complexity: 'simple' | 'moderate' | 'complex' = 'simple';
      
      if (hasCte || tableCount > 3 || columnCount > 10) {
        complexity = 'complex';
      } else if (tableCount > 1 || columnCount > 5) {
        complexity = 'moderate';
      }

      return {
        complexity,
        metrics: {
          tableCount,
          columnCount,
          hasJoins: tableCount > 1,
          hasSubqueries: false, // rawsql-ts doesn't easily expose this
          hasCte
        }
      };

    } catch {
      return {
        complexity: 'simple',
        metrics: {
          tableCount: 0,
          columnCount: 0,
          hasJoins: false,
          hasSubqueries: false,
          hasCte: false
        }
      };
    }
  };

  return Object.freeze({
    parseQuery,
    formatQuery,
    validateSyntax,
    extractTableNames,
    extractColumnNames,
    hasCteClause,
    convertCteToSimple,
    analyzeQueryComplexity
  });
};

// Utility functions for PostgreSQL-specific parsing
export const createPostgreSqlParserService = (
  customOptions?: Partial<SqlFormattingOptions>
) => {
  const options = {
    ...defaultPostgreSqlFormattingOptions,
    ...customOptions
  };
  
  return createSqlParserService(options);
};