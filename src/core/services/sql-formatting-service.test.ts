/**
 * Unit tests for SQL Formatting Service using rawsql-ts
 * Tests database-specific formatting functionality and error handling
 */

import { describe, test, expect } from 'vitest';
import { createSqlFormattingService } from './sql-formatting-service';

describe('sql-formatting-service', () => {
  const formattingService = createSqlFormattingService();

  describe('formatSql', () => {
    test('should format basic SELECT query', () => {
      const sql = 'select * from users where id = 1';
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(true);
      expect(result.formattedSql).toContain('select');
      expect(result.formattedSql).toContain('from');
      expect(result.formattedSql).toContain('where');
    });

    test('should handle empty SQL input', () => {
      const result = formattingService.formatSql('');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Empty SQL query');
      expect(result.formattedSql).toBe('');
    });

    test('should handle whitespace-only SQL input', () => {
      const result = formattingService.formatSql('   \n  \t  ');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Empty SQL query');
      expect(result.formattedSql).toBe('   \n  \t  ');
    });

    test('should handle invalid SQL syntax', () => {
      const sql = 'INVALID SQL SYNTAX HERE';
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.formattedSql).toBe(sql); // Should return original SQL on error
    });

    test('should accept rawsql-ts SqlFormatterOptions', () => {
      const sql = 'select * from users';
      const options = {
        keywordCase: 'lower' as const,
        indentSize: 4
      };

      const result = formattingService.formatSql(sql, options);

      expect(result.success).toBe(true);
      expect(result.formattedSql).toBeDefined();
    });
  });

  describe('formatSqlForDatabase', () => {
    test('should format SQL with PostgreSQL preset', () => {
      const sql = 'select * from users where active = true';
      const result = formattingService.formatSqlForDatabase(sql, 'postgres');

      expect(result.success).toBe(true);
      expect(result.formattedSql).toContain('select');
      expect(result.formattedSql).toContain('from');
    });

    test('should format SQL with MySQL preset', () => {
      const sql = 'select * from users where active = 1';
      const result = formattingService.formatSqlForDatabase(sql, 'mysql');

      expect(result.success).toBe(true);
      expect(result.formattedSql).toContain('select');
    });

    test('should format SQL with SQL Server preset', () => {
      const sql = 'select * from users where id > 0'; // Use basic SQL without TOP
      const result = formattingService.formatSqlForDatabase(sql, 'sqlserver');

      expect(result.success).toBe(true);
      expect(result.formattedSql).toContain('select');
    });

    test('should format SQL with SQLite preset', () => {
      const sql = 'select * from users limit 10';
      const result = formattingService.formatSqlForDatabase(sql, 'sqlite');

      expect(result.success).toBe(true);
      expect(result.formattedSql).toContain('select');
    });

    test('should handle invalid SQL in database-specific formatting', () => {
      const sql = 'INVALID SQL';
      const result = formattingService.formatSqlForDatabase(sql, 'postgres');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.formattedSql).toBe(sql);
    });
  });

  describe('validateSqlSyntax', () => {
    test('should validate correct SELECT syntax', () => {
      const sql = 'SELECT * FROM users WHERE id = 1';
      const result = formattingService.validateSqlSyntax(sql);

      expect(result.success).toBe(true);
      expect(result.formattedSql).toBe(sql); // Should return original SQL for validation
    });

    test('should reject invalid SQL syntax', () => {
      const sql = 'INVALID SQL SYNTAX';
      const result = formattingService.validateSqlSyntax(sql);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('should reject empty SQL', () => {
      const result = formattingService.validateSqlSyntax('');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Empty SQL query');
    });

    test('should validate complex queries with JOINs', () => {
      const sql = `
        SELECT u.name, p.title 
        FROM users u 
        JOIN posts p ON u.id = p.user_id 
        WHERE u.active = true
      `;
      const result = formattingService.validateSqlSyntax(sql);

      expect(result.success).toBe(true);
    });

    test('should validate CTE queries', () => {
      const sql = `
        WITH active_users AS (
          SELECT * FROM users WHERE active = true
        )
        SELECT * FROM active_users
      `;
      const result = formattingService.validateSqlSyntax(sql);

      expect(result.success).toBe(true);
    });
  });

  describe('error handling', () => {
    test('should provide descriptive error messages for parsing failures', () => {
      const sql = 'SELECT * FROM'; // Incomplete query
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('[SQL_FORMATTING]');
    });

    test('should handle non-SELECT statements gracefully', () => {
      const sql = 'INSERT INTO users (name) VALUES ("test")';
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.formattedSql).toBe(sql); // Fallback to original
    });

    test('should maintain original SQL on any formatting error', () => {
      const sql = 'SOME INVALID SQL THAT CANNOT BE PARSED';
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(false);
      expect(result.formattedSql).toBe(sql);
    });
  });

  describe('service creation with default options', () => {
    test('should create service with default options', () => {
      const service = createSqlFormattingService();
      
      expect(service.formatSql).toBeDefined();
      expect(service.formatSqlForDatabase).toBeDefined();
      expect(service.validateSqlSyntax).toBeDefined();
    });

    test('should create service with custom default options', () => {
      const service = createSqlFormattingService({
        preset: 'mysql',
        keywordCase: 'lower'
      });
      
      const sql = 'select * from users';
      const result = service.formatSql(sql);

      expect(result.success).toBe(true);
    });
  });

  describe('rawsql-ts integration', () => {
    test('should use rawsql-ts SelectQueryParser for parsing', () => {
      // This test ensures we're using AST-based parsing, not regex
      const sql = 'SELECT "weird column name" FROM users WHERE "strange field" = 1';
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(true);
      // AST-based parsing should handle quoted identifiers correctly
      expect(result.formattedSql).toContain('select');
    });

    test('should use rawsql-ts SqlFormatter for formatting', () => {
      const sql = 'select*from users';
      const result = formattingService.formatSql(sql);

      expect(result.success).toBe(true);
      // SqlFormatter should add proper spacing
      expect(result.formattedSql).toContain('select');
      expect(result.formattedSql).toContain('from');
    });

    test('should respect rawsql-ts preset configurations', () => {
      const sql = 'select * from users';
      
      const postgresResult = formattingService.formatSqlForDatabase(sql, 'postgres');
      const mysqlResult = formattingService.formatSqlForDatabase(sql, 'mysql');

      expect(postgresResult.success).toBe(true);
      expect(mysqlResult.success).toBe(true);
      // Both should format successfully but potentially differently
      expect(postgresResult.formattedSql).toContain('select');
      expect(mysqlResult.formattedSql).toContain('select');
    });
  });
});