/**
 * SqlModelEntity Unit Tests
 * Core Layer Entity Tests
 */

import { describe, it, expect } from 'vitest';
import { SqlModelEntity } from '@core/entities/sql-model';

describe('SqlModelEntity', () => {
  describe('getFullSql', () => {
    it('should return original SQL for main type when no test values', () => {
      const originalSql = 'WITH users AS (SELECT 1) SELECT * FROM users';
      const mainModel = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT * FROM users',
        [],
        undefined,
        originalSql
      );

      const result = mainModel.getFullSql();

      expect(result).toBe(originalSql);
    });

    it('should return query without WITH clause when no dependencies', () => {
      const model = new SqlModelEntity(
        'main',
        'simple.sql',
        'SELECT 1',
        []
      );

      const result = model.getFullSql();

      expect(result).toBe('SELECT 1');
    });

    it('should construct full SQL with dependencies', () => {
      const usersModel = new SqlModelEntity(
        'cte',
        'users',
        'VALUES (1, \'Alice\'), (2, \'Bob\')',
        [],
        ['id', 'name']
      );

      const mainModel = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT * FROM users',
        [usersModel]
      );

      const result = mainModel.getFullSql();

      expect(result).toContain('WITH users(id, name) AS');
      expect(result).toContain('VALUES (1, \'Alice\'), (2, \'Bob\')');
      expect(result).toContain('SELECT * FROM users');
    });

    it('should include test values in WITH clause', async () => {
      const model = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT * FROM test_data',
        []
      );

      const testValues = 'test_data(id, name) AS (VALUES (1, \'Test\'))';
      const result = await model.getFullSql(testValues);

      expect(result).toContain('WITH test_data(id, name) AS (VALUES (1, \'Test\'))');
      expect(result).toContain('SELECT * FROM test_data');
    });

    it('should combine test values and dependencies', async () => {
      const usersModel = new SqlModelEntity(
        'cte',
        'users',
        'SELECT * FROM base_users',
        [],
        ['id', 'name']
      );

      const mainModel = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT * FROM test_data JOIN users ON test_data.id = users.id',
        [usersModel]
      );

      const testValues = 'test_data(id, name) AS (VALUES (1, \'Test\'))';
      const result = await mainModel.getFullSql(testValues);

      expect(result).toContain('WITH test_data(id, name) AS (VALUES (1, \'Test\'))');
      expect(result).toContain('users(id, name) AS');
      expect(result).toContain('SELECT * FROM base_users');
      expect(result).toContain('SELECT * FROM test_data JOIN users');
    });

    it('should handle complex dependency chains', async () => {
      const baseModel = new SqlModelEntity(
        'cte',
        'base',
        'SELECT 1 as id',
        []
      );

      const level1Model = new SqlModelEntity(
        'cte',
        'level1',
        'SELECT * FROM base',
        [baseModel]
      );

      const level2Model = new SqlModelEntity(
        'cte',
        'level2',
        'SELECT * FROM level1',
        [level1Model]
      );

      const mainModel = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT * FROM level2',
        [level2Model]
      );

      const result = await mainModel.getFullSql();

      const withIndex = result.indexOf('WITH');
      const selectIndex = result.lastIndexOf('SELECT * FROM level2');
      
      expect(withIndex).toBe(0);
      expect(selectIndex > withIndex).toBe(true);
      expect(result).toContain('base AS');
      expect(result).toContain('level1 AS');
      expect(result).toContain('level2 AS');
    });
  });

  describe('dependency management', () => {
    it('should add and check dependencies', () => {
      const dep1 = new SqlModelEntity('cte', 'dep1', 'SELECT 1', []);
      const dep2 = new SqlModelEntity('cte', 'dep2', 'SELECT 2', []);
      const model = new SqlModelEntity('main', 'test', 'SELECT * FROM dep1', []);

      model.addDependency(dep1);
      model.addDependency(dep2);

      expect(model.dependsOn('dep1')).toBe(true);
      expect(model.dependsOn('dep2')).toBe(true);
      expect(model.dependsOn('missing')).toBe(false);
    });

    it('should remove dependencies', () => {
      const dep1 = new SqlModelEntity('cte', 'dep1', 'SELECT 1', []);
      const model = new SqlModelEntity('main', 'test', 'SELECT * FROM dep1', [dep1]);

      model.removeDependency('dep1');

      expect(model.dependsOn('dep1')).toBe(false);
      expect(model.dependents).toHaveLength(0);
    });

    it('should get dependent names', () => {
      const dep1 = new SqlModelEntity('cte', 'dep1', 'SELECT 1', []);
      const dep2 = new SqlModelEntity('cte', 'dep2', 'SELECT 2', []);
      const model = new SqlModelEntity('main', 'test', 'SELECT *', [dep1, dep2]);

      const names = model.getDependentNames();

      expect(names).toEqual(['dep1', 'dep2']);
    });
  });

  describe('parseTestValues', () => {
    it('should handle WITH keyword removal', async () => {
      const model = new SqlModelEntity('main', 'test', 'SELECT 1', []);
      const testValues = 'WITH users AS (SELECT 1), orders AS (SELECT 2)';
      
      const result = await model.getFullSql(testValues);
      
      // Should contain the CTEs without duplicate WITH
      expect(result.match(/WITH/g)?.length).toBe(1);
      expect(result).toContain('users AS (SELECT 1)');
      expect(result).toContain('orders AS (SELECT 2)');
    });
  });

  describe('schema validation with SELECT *', () => {
    it('should validate CTE with SELECT * successfully', async () => {
      // Create a CTE with explicit column selection
      const salesCte = new SqlModelEntity(
        'cte',
        'sales',
        'SELECT "sale_id", "product_id", "quantity", "sale_date" FROM "sales_table"',
        [],
        ['sale_id', 'product_id', 'quantity', 'sale_date']
      );

      // Create a CTE that uses SELECT * from the first CTE
      const filteredSalesCte = new SqlModelEntity(
        'cte', 
        'filtered_sales',
        'SELECT * FROM "sales" WHERE "sale_date" >= \'2025-01-01\' AND "sale_date" <= \'2025-01-05\'',
        [salesCte]
      );

      // Create products CTE
      const productsCte = new SqlModelEntity(
        'cte',
        'products',
        'SELECT "product_id", "product_name" FROM "products_table"',
        [],
        ['product_id', 'product_name']
      );

      // Create main query that joins filtered_sales with products
      const mainModel = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT "s"."sale_id", "s"."product_id", "p"."product_name", "s"."quantity" FROM "filtered_sales" AS "s" INNER JOIN "products" AS "p" ON "s"."product_id" = "p"."product_id"',
        [filteredSalesCte, productsCte]
      );

      // This should not throw an error about undefined columns
      const validationResult = await mainModel.validateSchema();
      
      expect(validationResult.success).toBe(true);
      if (!validationResult.success) {
        console.error('Validation failed:', validationResult.error);
      }
    });

    it('should generate correct full SQL with SELECT * CTE', async () => {
      // Create the same model structure as above
      const salesCte = new SqlModelEntity(
        'cte',
        'sales',
        'SELECT "sale_id", "product_id", "quantity", "sale_date" FROM "sales_table"',
        [],
        ['sale_id', 'product_id', 'quantity', 'sale_date']
      );

      const filteredSalesCte = new SqlModelEntity(
        'cte', 
        'filtered_sales',
        'SELECT * FROM "sales" WHERE "sale_date" >= \'2025-01-01\' AND "sale_date" <= \'2025-01-05\'',
        [salesCte]
      );

      const productsCte = new SqlModelEntity(
        'cte',
        'products',
        'SELECT "product_id", "product_name" FROM "products_table"',
        [],
        ['product_id', 'product_name']
      );

      const mainModel = new SqlModelEntity(
        'main',
        'test.sql',
        'SELECT "s"."sale_id", "s"."product_id", "p"."product_name", "s"."quantity" FROM "filtered_sales" AS "s" INNER JOIN "products" AS "p" ON "s"."product_id" = "p"."product_id"',
        [filteredSalesCte, productsCte]
      );

      const fullSql = await mainModel.getFullSql();
      
      // Verify the generated SQL contains all CTEs and the main query
      expect(fullSql).toContain('WITH "sales" AS');
      expect(fullSql).toContain('SELECT "sale_id", "product_id", "quantity", "sale_date" FROM "sales_table"');
      expect(fullSql).toContain('"filtered_sales" AS');
      expect(fullSql).toContain('SELECT * FROM "sales"');
      expect(fullSql).toContain('"products" AS');
      expect(fullSql).toContain('SELECT "product_id", "product_name" FROM "products_table"');
      expect(fullSql).toContain('SELECT "s"."sale_id", "s"."product_id", "p"."product_name", "s"."quantity"');
    });
  });
});