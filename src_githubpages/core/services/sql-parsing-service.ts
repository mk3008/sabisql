/**
 * SQL parsing service using rawsql-ts
 * Provides pure functions for SQL analysis and CTE cursor detection
 */

import { SelectQueryParser, CTERegionDetector } from 'rawsql-ts';
import type { ParseResult, QueryStructure, CteInfo } from '../types/sql-types.js';
import { createSqlDecomposer } from './workspace-service.js';
import { SqlModelEntity } from '../entities/sql-model.js';


/**
 * Parse SQL and extract structure information
 */
export const parseSQL = (sql: string): ParseResult => {
  try {
    const query = SelectQueryParser.parse(sql);
    
    const structure: QueryStructure = {
      tables: [], // TODO: Extract tables from parsed query
      columns: [], // TODO: Extract columns from parsed query 
      ctes: [], // TODO: Extract CTEs from parsed query
      hasErrors: false,
      errorMessages: []
    };

    return {
      success: true,
      structure,
      rawResult: query
    };
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'SQL_PARSE_ERROR',
        message: error instanceof Error ? error.message : 'Unknown parsing error',
        context: { sql }
      }
    };
  }
};

/**
 * Convert Monaco Editor 2D coordinates to 1D position (character offset from start)
 * @param sql SQL content
 * @param line Line number (1-based)
 * @param column Column number (1-based)
 * @returns Character position from start of string
 */
const convertTo1DPosition = (sql: string, line: number, column: number): number => {
  // Monaco Editor uses LF (\n) as line separator regardless of platform
  // We need to count actual characters in the string, including \r if present
  let position = 0;
  let currentLine = 1;
  
  // Iterate through each character to handle any line ending format
  for (let i = 0; i < sql.length; i++) {
    if (currentLine === line) {
      // We've reached the target line, add column offset
      position += Math.max(0, column - 1);
      break;
    }
    
    const char = sql.charAt(i);
    position++;
    
    // Handle different line ending formats
    if (char === '\n') {
      currentLine++;
    } else if (char === '\r') {
      // Check if it's CRLF (\r\n) or just CR (\r)
      if (i + 1 < sql.length && sql.charAt(i + 1) === '\n') {
        // CRLF: increment position for \n as well
        position++;
        i++; // Skip the \n in next iteration
      }
      currentLine++;
    }
  }
  
  return Math.min(position, sql.length);
};

/**
 * Get CTE name at cursor position using rawsql-ts 0.11.30-beta feature
 * @param sql SQL query content
 * @param line Line number (1-based)
 * @param column Column number (1-based)
 * @returns CTE name if cursor is within a CTE, null otherwise
 */
export const getCteAtCursor = (sql: string, line: number, column: number): string | null => {
  const position1D = convertTo1DPosition(sql, line, column);
  
  try {
    // Use the correct CTERegionDetector.analyzeCursorPosition static method
    if (typeof CTERegionDetector.analyzeCursorPosition === 'function') {
      const cursorInfo = CTERegionDetector.analyzeCursorPosition(sql, position1D);
      
      // Extract CTE name from the correct structure: cteRegion.name
      const cteName = (cursorInfo as { cteRegion?: { name?: string } })?.cteRegion?.name || null;
      return cteName;
    }
    
    // Fallback: Manual CTE detection for older versions
    return detectCteAtPosition(sql, line, column);
  } catch (error) {
    console.warn('Failed to get CTE at cursor:', error);
    return null;
  }
};

/**
 * Fallback CTE detection for compatibility with older rawsql-ts versions
 * Improved version with proper parentheses matching
 */
const detectCteAtPosition = (sql: string, line: number, column: number): string | null => {
  try {
    const lines = sql.split('\n');
    if (line < 1 || line > lines.length) {
      return null;
    }

    // Find all CTE definitions with proper range detection
    const cteRegex = /(\w+)\s+AS\s*\(/gi;
    const cteRanges: Array<{ name: string; startLine: number; endLine: number; startPos: number; endPos: number }> = [];

    let match;
    let currentLine = 1;

    // Parse the entire SQL to find CTE ranges with proper parentheses matching
    for (let i = 0; i < sql.length; i++) {
      const char = sql.charAt(i);
      
      // Track line numbers
      if (char === '\n') {
        currentLine++;
      }
      
      // Check for CTE pattern starting at current position
      const remainingText = sql.substring(i);
      cteRegex.lastIndex = 0;
      match = cteRegex.exec(remainingText);
      
      if (match && match.index === 0) {
        const cteName = match[1];
        const cteStartPos = i;
        const cteStartLine = currentLine;
        
        // Find the matching closing parenthesis
        let parenCount = 0;
        let cteEndPos = i + match[0].length - 1; // Start after the opening parenthesis
        let cteEndLine = currentLine;
        
        for (let j = cteEndPos; j < sql.length; j++) {
          const c = sql.charAt(j);
          if (c === '\n') {
            cteEndLine++;
          } else if (c === '(') {
            parenCount++;
          } else if (c === ')') {
            if (parenCount === 0) {
              cteEndPos = j;
              break;
            }
            parenCount--;
          }
        }
        
        const cteRange = {
          name: cteName,
          startLine: cteStartLine,
          endLine: cteEndLine,
          startPos: cteStartPos,
          endPos: cteEndPos
        };
        cteRanges.push(cteRange);
        
        // Skip past this CTE to avoid re-detecting
        i = cteEndPos;
      }
    }

    // Convert cursor position to 1D for comparison
    const cursor1D = convertTo1DPosition(sql, line, column);

    // Check if cursor is within any CTE range (by character position, more accurate)
    for (const cte of cteRanges) {
      if (cursor1D >= cte.startPos && cursor1D <= cte.endPos) {
        return cte.name;
      }
    }

    // Fallback: check by line numbers (less accurate)
    for (const cte of cteRanges) {
      if (line >= cte.startLine && line <= cte.endLine) {
        return cte.name;
      }
    }

    return null;
  } catch (error) {
    console.warn('Fallback CTE detection failed:', error);
    return null;
  }
};

/**
 * Extract CTE information from SQL
 */
export const extractCteInfo = (sql: string): CteInfo[] => {
  const parseResult = parseSQL(sql);
  if (!parseResult.success || !parseResult.structure) {
    return [];
  }
  
  return parseResult.structure.ctes;
};

/**
 * Validate SQL syntax using rawsql-ts
 */
export const validateSQL = (sql: string): { isValid: boolean; errors: string[] } => {
  const parseResult = parseSQL(sql);
  
  if (!parseResult.success) {
    return {
      isValid: false,
      errors: [parseResult.error?.message || 'Unknown validation error']
    };
  }
  
  if (!parseResult.structure) {
    return {
      isValid: false,
      errors: ['Failed to parse SQL structure']
    };
  }
  
  return {
    isValid: !parseResult.structure.hasErrors,
    errors: parseResult.structure.errorMessages
  };
};

/**
 * Extract table and column information from parsed SQL
 */
export const extractSqlMetadata = (sql: string): {
  tables: string[];
  columns: string[];
  isValid: boolean;
  error?: string;
} => {
  try {
    const query = SelectQueryParser.parse(sql);
    const simpleQuery = query.type === 'WITH' ? query.toSimpleQuery() : query;
    
    // Extract table names from the query
    const tables: string[] = [];
    if (simpleQuery.tableList) {
      simpleQuery.tableList.forEach(table => {
        if (table.name) {
          tables.push(table.name);
        }
      });
    }
    
    // Extract column names from the query
    const columns: string[] = [];
    if (simpleQuery.columnList) {
      simpleQuery.columnList.forEach(column => {
        if (column.name && column.name !== '*') {
          columns.push(column.name);
        }
      });
    }
    
    return {
      tables: [...new Set(tables)], // Remove duplicates
      columns: [...new Set(columns)], // Remove duplicates
      isValid: true
    };
  } catch (error) {
    return {
      tables: [],
      columns: [],
      isValid: false,
      error: error instanceof Error ? error.message : 'Unknown parsing error'
    };
  }
};

/**
 * Build executable SQL for a specific CTE by resolving its dependencies
 * @param sql Full SQL query containing CTEs
 * @param cteName Name of the CTE to execute
 * @returns Executable SQL with proper WITH clause for the target CTE
 */
export const buildCteExecutableSQL = async (sql: string, cteName: string): Promise<string | null> => {
  try {
    // Use existing SqlDecomposer to parse and decompose the SQL
    const decomposer = createSqlDecomposer();
    const models = await decomposer.decomposeSql(sql, 'temp');
    
    // Find the target CTE model
    const targetCteModel = models.find((model: SqlModelEntity) => 
      model.type === 'cte' && model.name === cteName
    );
    
    if (!targetCteModel) {
      console.warn(`CTE "${cteName}" not found in SQL`);
      return null;
    }
    
    // Get all CTE dependencies in execution order
    const allCteModels = models.filter((model: SqlModelEntity) => model.type === 'cte');
    const executionOrder = getCteDependencyOrder(targetCteModel, allCteModels);
    
    // Build WITH clause with all required dependencies
    const withClauses = executionOrder.map((model: SqlModelEntity) => 
      `${model.name} AS (\n${model.sqlWithoutCte}\n)`
    );
    
    const withClause = `WITH ${withClauses.join(',\n')}`;
    return `${withClause}\nSELECT * FROM ${cteName}`;
    
  } catch (error) {
    console.warn('Failed to build CTE executable SQL:', error);
    return null;
  }
};

/**
 * Get CTE dependency order starting from target CTE
 */
const getCteDependencyOrder = (targetCte: SqlModelEntity, allCteModels: SqlModelEntity[]): SqlModelEntity[] => {
  const visited = new Set<string>();
  const result: SqlModelEntity[] = [];
  
  const visit = (cteModel: SqlModelEntity) => {
    if (visited.has(cteModel.name)) return;
    visited.add(cteModel.name);
    
    // First visit all dependencies
    for (const dependency of cteModel.dependents) {
      if (dependency.type === 'cte') {
        const depModel = allCteModels.find((model: SqlModelEntity) => model.name === dependency.name);
        if (depModel) {
          visit(depModel);
        }
      }
    }
    
    // Then add this CTE
    result.push(cteModel);
  };
  
  visit(targetCte);
  return result;
};


/**
 * Format SQL using rawsql-ts formatter with workspace settings
 */
export const formatSQL = (sql: string, formatterOptions?: Record<string, unknown>): string => {
  try {
    // Parse the SQL first to validate syntax
    const query = SelectQueryParser.parse(sql);
    
    // Use provided formatter options or default ones
    const options = formatterOptions || {
      identifierEscape: { start: "", end: "" },
      parameterSymbol: ":",
      parameterStyle: "named",
      indentSize: 4,
      indentChar: " ",
      newline: "\n",
      keywordCase: "lower",
      commaBreak: "before",
      andBreak: "before",
      exportComment: true
    };
    
    // Create SqlFormatter instance
    const { SqlFormatter } = require('rawsql-ts');
    const formatter = new SqlFormatter(options);
    
    // Format the parsed query
    const formatResult = formatter.format(query);
    
    // Return formatted SQL - handle both string and object formats
    return typeof formatResult === 'string' 
      ? formatResult 
      : formatResult.formattedSql || sql;
      
  } catch (error) {
    console.warn('Failed to format SQL:', error);
    return sql; // Return original if formatting fails
  }
};

/**
 * Format SQL using workspace formatter settings
 */
export const formatSQLWithWorkspace = (sql: string, workspace?: { formatter?: { getSqlFormatter: () => any } }): string => {
  try {
    if (!workspace?.formatter) {
      return formatSQL(sql);
    }
    
    // Parse the SQL first
    const query = SelectQueryParser.parse(sql);
    
    // Use workspace formatter
    const formatter = workspace.formatter.getSqlFormatter();
    const formatResult = formatter.format(query);
    
    // Return formatted SQL
    return typeof formatResult === 'string' 
      ? formatResult 
      : formatResult.formattedSql || sql;
      
  } catch (error) {
    console.warn('Failed to format SQL with workspace settings:', error);
    return formatSQL(sql); // Fallback to default formatting
  }
};