/**
 * SQL parsing service using rawsql-ts
 * Provides pure functions for SQL analysis and CTE cursor detection
 */

import { SelectQueryParser, CTERegionDetector } from 'rawsql-ts';
import type { ParseResult, QueryStructure, CteInfo } from '../types/sql-types.js';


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
 * Validate SQL syntax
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
 * Format SQL using rawsql-ts formatter
 */
export const formatSQL = (sql: string): string => {
  try {
    // Use existing formatting functionality from workspace-service
    SelectQueryParser.parse(sql);
    // TODO: Implement formatting logic based on parsed query
    return sql; // Temporary fallback
  } catch (error) {
    console.warn('Failed to format SQL:', error);
    return sql; // Return original if formatting fails
  }
};