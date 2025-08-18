/**
 * Tab-related type definitions
 */

export type TabType = 'origin' | 'decompose' | 'compose';

export interface ExecutionResult {
  data?: Record<string, unknown>[];
  rowCount?: number;
  executionTime?: number;
  error?: string;
}

export interface TabState {
  sql: string;
  isExecuting: boolean;
  hasChanges: boolean;
  lastExecuted: Date | null;
  results: ExecutionResult | null;
  error: string | null;
}

