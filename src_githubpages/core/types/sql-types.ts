/**
 * SQL parsing and analysis type definitions
 */

export interface CteInfo {
  name: string;
  sql: string;
  startPosition?: {
    line: number;
    column: number;
  };
  endPosition?: {
    line: number;
    column: number;
  };
}

export interface QueryStructure {
  tables: string[];
  columns: string[];
  ctes: CteInfo[];
  hasErrors: boolean;
  errorMessages: string[];
}

export interface AppError {
  code: string;
  message: string;
  context?: Record<string, unknown>;
}

export interface ParseResult {
  success: boolean;
  structure?: QueryStructure;
  rawResult?: unknown;
  error?: AppError;
}

export interface CursorPosition {
  line: number;
  column: number;
}

export interface CteAtCursorResult {
  cteName: string | null;
  position: CursorPosition;
}