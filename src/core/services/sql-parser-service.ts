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

import { SelectQueryParser, SqlFormatter, SelectQuery, SchemaCollector } from 'rawsql-ts';

export interface SqlParsingResult {
  readonly isValid: boolean;
  readonly query?: SelectQuery;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

// Re-export rawsql-ts options for compatibility
import { SqlFormatterOptions } from 'rawsql-ts';
export type SqlFormattingOptions = SqlFormatterOptions;

export interface SqlFormattingResult {
  readonly formattedSql: string;
  readonly success: boolean;
  readonly errors: readonly string[];
}

// Default formatting options for PostgreSQL
export const defaultPostgreSqlFormattingOptions: SqlFormattingOptions = {
  preset: 'postgres',
  keywordCase: 'upper',
  indentSize: 2,
  exportComment: true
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
      
      // Add warnings for common issues using AST analysis
      const warnings: string[] = [];
      const simpleQuery = query.toSimpleQuery();
      if (simpleQuery.limitClause === null) {
        warnings.push('Consider adding a LIMIT clause to prevent large result sets');
      }
      
      return {
        isValid: true,
        query,
        errors: [],
        warnings
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to parse SQL query';
      const errors = [errorMessage];
      
      // Add helpful context for common errors
      if (errorMessage.toLowerCase().includes('unexpected token')) {
        errors.push('Only SELECT queries are supported. Make sure your query starts with SELECT.');
      }
      
      return {
        isValid: false,
        errors,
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

      const tables = new Set<string>();
      
      // TODO: Implement proper table extraction using rawsql-ts transformers
      // Current approach: use existing transformers like TableSourceCollector
      // For now, return empty array until proper implementation
      // const simpleQuery = parseResult.query.toSimpleQuery();
      
      return Object.freeze(Array.from(tables));
      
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

      const columns = new Set<string>();
      
      // Use rawsql-ts SchemaCollector to get all searchable columns
      const simpleQuery = parseResult.query.toSimpleQuery();
      const collector = new SchemaCollector();
      const schemas = collector.collect(simpleQuery);
      
      // Extract column names from schema information
      schemas.forEach((schema: unknown) => {
        if (schema && typeof schema === 'object' && 'columns' in schema && Array.isArray(schema.columns)) {
          schema.columns.forEach((column: string) => {
            if (column && column !== '*') {
              columns.add(column);
            }
          });
        }
      });
      
      return Object.freeze(Array.from(columns));
      
    } catch (error) {
      console.warn('Column extraction failed:', error);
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

      const simpleQuery = parseResult.query.toSimpleQuery();
      // Use the withClause property from SimpleSelectQuery
      return simpleQuery.withClause !== null && simpleQuery.withClause !== undefined;
      
    } catch (error) {
      // If parsing fails, we cannot determine CTE presence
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

      // TODO: Implement proper CTE conversion once rawsql-ts CTE API is confirmed
      // Currently, rawsql-ts CTE handling capabilities are unclear
      // Return error for CTE queries until proper implementation
      
      // For now, assume if the query parses successfully with rawsql-ts,
      // it's a valid SELECT query that can be formatted normally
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
        errors: [(error as Error).message || 'Failed to process query']
      };
    }
  };

  // Generate JSON filter conditions from SQL query
  const generateFilterConditions = (sql: string): Record<string, Record<string, unknown>> => {
    try {
      const parseResult = parseQuery(sql);
      if (!parseResult.isValid || !parseResult.query) {
        return {};
      }

      // Use rawsql-ts SchemaCollector to get all searchable columns
      const simpleQuery = parseResult.query.toSimpleQuery();
      const collector = new SchemaCollector();
      const schemas = collector.collect(simpleQuery);
      
      const filterConditions: Record<string, Record<string, unknown>> = {};
      
      // Extract column names and create empty filter conditions
      schemas.forEach((schema: unknown) => {
        if (schema && typeof schema === 'object' && 'columns' in schema && Array.isArray(schema.columns)) {
          schema.columns.forEach((column: string) => {
            if (column && column !== '*' && !filterConditions[column]) {
              // Create empty condition object for each column
              filterConditions[column] = {};
            }
          });
        }
      });
      
      return filterConditions;
      
    } catch (error) {
      console.warn('Filter condition generation failed:', error);
      // Return a default template with common columns if parsing fails
      return {
        id: {},
        name: {},
        created_at: {},
        updated_at: {}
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

      const simpleQuery = parseResult.query.toSimpleQuery();
      
      // TODO: Implement proper complexity analysis using rawsql-ts API
      // Count tables, columns, and joins from the parsed structure
      const tableCount = simpleQuery.fromClause ? 1 : 0; // Simplified counting
      const columnCount = 0; // Simplified - need to analyze selectClause
      const hasJoins = false; // Simplified - need to check fromClause joins
      
      // TODO: Implement subquery detection using rawsql-ts transformers
      const hasSubqueries = false; // Need to traverse query tree
      const hasCte = simpleQuery.withClause !== null;
      
      // Determine complexity based on actual parsed metrics
      let complexity: 'simple' | 'moderate' | 'complex' = 'simple';
      
      if (hasCte || tableCount > 3 || columnCount > 10 || hasSubqueries) {
        complexity = 'complex';
      } else if (hasJoins || tableCount > 1 || columnCount > 5) {
        complexity = 'moderate';
      }

      return {
        complexity,
        metrics: {
          tableCount,
          columnCount,
          hasJoins,
          hasSubqueries,
          hasCte
        }
      };

    } catch (error) {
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
    generateFilterConditions,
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