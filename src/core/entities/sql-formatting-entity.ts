/**
 * SQL Formatting Entity
 * Business logic for SQL formatting operations and preferences management
 * Contains domain rules, validation logic, and formatting workflows
 */

// import { SqlFormatterOptions } from 'rawsql-ts';
// import { FormattingResult } from '../services/sql-formatting-service';

// Legacy interfaces for compatibility - will be refactored
interface LegacyFormattingOptions {
  readonly databaseType: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite';
  readonly indentSize: number;
  readonly keywordCase: 'upper' | 'lower' | 'preserve';
  readonly maxLineLength: number;
  readonly addSemicolon: boolean;
  readonly lineBreaksBefore: string[];
}

export interface SqlFormattingPreferences {
  readonly id: string;
  readonly name: string;
  readonly databaseType: 'postgres' | 'mysql' | 'sqlserver' | 'sqlite';
  readonly options: LegacyFormattingOptions;
  readonly isDefault: boolean;
  readonly createdAt: Date;
  readonly modifiedAt: Date;
  readonly userId?: string; // Optional for user-specific preferences
}

export interface SqlFormattingRequest {
  readonly id: string;
  readonly originalSql: string;
  readonly targetDatabase: LegacyFormattingOptions['databaseType'];
  readonly preferences?: Partial<LegacyFormattingOptions>;
  readonly requestedAt: Date;
  readonly requireValidation: boolean;
}

export interface SqlFormattingHistory {
  readonly requestId: string;
  readonly originalSql: string;
  readonly formattedSql: string;
  readonly success: boolean;
  readonly databaseType: LegacyFormattingOptions['databaseType'];
  readonly processingTimeMs: number;
  readonly error?: string;
  readonly warnings?: readonly string[];
  readonly completedAt: Date;
}

// Entity class with business logic methods
export class SqlFormattingEntity {
  constructor(
    private readonly preferences: SqlFormattingPreferences,
    private readonly history: readonly SqlFormattingHistory[] = []
  ) {}

  // Business rule: Validate formatting preferences consistency
  validateFormattingPreferences(): { isValid: boolean; errors: readonly string[] } {
    const errors: string[] = [];
    const options = this.preferences.options;

    // Rule 1: Indent size must be reasonable
    if (options.indentSize < 1 || options.indentSize > 8) {
      errors.push('Indent size must be between 1 and 8 spaces for readability');
    }

    // Rule 2: Max line length should be practical
    if (options.maxLineLength < 50 || options.maxLineLength > 200) {
      errors.push('Maximum line length must be between 50 and 200 characters for practical formatting');
    }

    // Rule 3: Database-specific validation
    if (options.databaseType === 'mysql' && !options.addSemicolon) {
      errors.push('MySQL formatting typically requires semicolon termination for compatibility');
    }

    // Rule 4: Keyword case consistency with line breaks
    if (options.keywordCase === 'preserve' && options.lineBreaksBefore.length > 0) {
      errors.push('Line break rules may not work effectively with preserved keyword case');
    }

    return {
      isValid: errors.length === 0,
      errors: Object.freeze(errors)
    };
  }

  // Business rule: Determine optimal formatting options based on SQL content
  getOptimalLegacyFormattingOptions(sqlContent: string): LegacyFormattingOptions {
    const baseOptions = { ...this.preferences.options };
    
    // Rule 1: Adjust line length based on query complexity
    const isComplexQuery = this.analyzeQueryComplexity(sqlContent);
    if (isComplexQuery) {
      baseOptions.maxLineLength = Math.min(baseOptions.maxLineLength + 20, 150);
    }

    // Rule 2: Database-specific optimizations
    if (this.preferences.databaseType === 'postgres') {
      // PostgreSQL prefers uppercase keywords and specific line breaks
      return {
        ...baseOptions,
        keywordCase: 'upper',
        lineBreaksBefore: ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'WITH']
      };
    }

    if (this.preferences.databaseType === 'mysql') {
      // MySQL typically uses semicolon termination
      return {
        ...baseOptions,
        addSemicolon: true,
        indentSize: 4 // Common MySQL convention
      };
    }

    return baseOptions;
  }

  // Business rule: Track formatting performance and success metrics
  addFormattingHistory(result: SqlFormattingHistory): SqlFormattingEntity {
    // Rule: Limit history to prevent memory issues
    const maxHistorySize = 100;
    const newHistory = [result, ...this.history].slice(0, maxHistorySize);

    return new SqlFormattingEntity(this.preferences, newHistory);
  }

  // Business analytics: Get formatting success rate
  getFormattingSuccessMetrics(): {
    readonly totalRequests: number;
    readonly successRate: number;
    readonly averageProcessingTime: number;
    readonly mostCommonErrors: readonly string[];
  } {
    if (this.history.length === 0) {
      return {
        totalRequests: 0,
        successRate: 0,
        averageProcessingTime: 0,
        mostCommonErrors: []
      };
    }

    const successfulRequests = this.history.filter(h => h.success).length;
    const totalProcessingTime = this.history.reduce((sum, h) => sum + h.processingTimeMs, 0);
    
    // Collect and count error messages
    const errorCounts = new Map<string, number>();
    this.history
      .filter(h => !h.success && h.error)
      .forEach(h => {
        const error = h.error!;
        errorCounts.set(error, (errorCounts.get(error) || 0) + 1);
      });

    const mostCommonErrors = Array.from(errorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([error]) => error);

    return {
      totalRequests: this.history.length,
      successRate: successfulRequests / this.history.length,
      averageProcessingTime: totalProcessingTime / this.history.length,
      mostCommonErrors: Object.freeze(mostCommonErrors)
    };
  }

  // Business rule: Recommend formatting improvements based on history
  getFormattingRecommendations(): readonly string[] {
    const recommendations: string[] = [];
    const metrics = this.getFormattingSuccessMetrics();

    if (metrics.successRate < 0.8) {
      recommendations.push('Consider reviewing your SQL syntax - low formatting success rate detected');
    }

    if (metrics.averageProcessingTime > 1000) {
      recommendations.push('Large queries detected - consider breaking complex queries into smaller parts');
    }

    const complexQueryCount = this.history.filter(h => 
      h.originalSql.toLowerCase().includes('with') || 
      h.originalSql.toLowerCase().includes('union')
    ).length;

    if (complexQueryCount > this.history.length * 0.5) {
      recommendations.push('Many complex queries detected - consider using CTE optimization features');
    }

    // Database-specific recommendations
    if (this.preferences.databaseType === 'postgres') {
      const limitlessQueries = this.history.filter(h => 
        !h.originalSql.toLowerCase().includes('limit')
      ).length;
      
      if (limitlessQueries > this.history.length * 0.7) {
        recommendations.push('Consider adding LIMIT clauses to PostgreSQL queries for better performance');
      }
    }

    return Object.freeze(recommendations);
  }

  // Helper method: Analyze SQL query complexity
  private analyzeQueryComplexity(sqlContent: string): boolean {
    const complexityIndicators = [
      'union', 'with', 'case when', 'exists', 'not exists',
      'inner join', 'left join', 'right join', 'full join',
      'group by', 'having', 'window', 'over('
    ];

    const normalizedSql = sqlContent.toLowerCase();
    const complexityScore = complexityIndicators
      .filter(indicator => normalizedSql.includes(indicator))
      .length;

    return complexityScore >= 3; // Threshold for complex queries
  }

  // Getters for immutable access
  get formattingPreferences(): SqlFormattingPreferences {
    return { ...this.preferences };
  }

  get formattingHistory(): readonly SqlFormattingHistory[] {
    return [...this.history];
  }
}

// Factory functions for creating entities
export const createSqlFormattingEntity = (preferences: SqlFormattingPreferences): SqlFormattingEntity => {
  return new SqlFormattingEntity(preferences);
};

export const createDefaultPostgreSqlFormattingEntity = (userId?: string): SqlFormattingEntity => {
  const defaultPreferences: SqlFormattingPreferences = {
    id: generateFormattingPreferencesId(),
    name: 'Default PostgreSQL',
    databaseType: 'postgres',
    options: {
      databaseType: 'postgres',
      indentSize: 2,
      keywordCase: 'upper',
      lineBreaksBefore: ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'WITH'],
      maxLineLength: 120,
      addSemicolon: false
    },
    isDefault: true,
    createdAt: new Date(),
    modifiedAt: new Date(),
    ...(userId && { userId })
  };

  return createSqlFormattingEntity(defaultPreferences);
};

// Utility functions
const generateFormattingPreferencesId = (): string => {
  return `pref_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const generateFormattingRequestId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};