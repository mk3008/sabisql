/**
 * FilterConditions Debug Tests
 * Testing column collection from "SELECT user_id, name FROM users;"
 */

import { describe, it, expect } from 'vitest';
import { FilterConditionsEntity } from '@core/entities/filter-conditions';
import { SqlModelEntity } from '@core/entities/sql-model';
import { SelectQueryParser, SelectableColumnCollector, DuplicateDetectionMode } from 'rawsql-ts';

describe('FilterConditions Debug - Column Collection', () => {
  const testSql = 'SELECT user_id, name FROM users;';
  
  const complexCTESql = `
-- CTE query with multiple common table expressions
WITH order_totals AS (
    SELECT product_id, SUM(quantity) as total_quantity
    FROM orders
    GROUP BY product_id
),
product_summary AS (
    SELECT p.product_id, p.product_name, ot.total_quantity
    FROM products p
    JOIN order_totals ot ON p.product_id = ot.product_id
),
filtered_products AS (
    SELECT product_id, product_name, total_quantity
    FROM product_summary
    WHERE total_quantity > 100
),
top_products AS (
    SELECT product_id, product_name, total_quantity,
           ROW_NUMBER() OVER (ORDER BY total_quantity DESC) as rank
    FROM filtered_products
),
final_selection AS (
    SELECT product_id, product_name, total_quantity
    FROM top_products
    WHERE rank <= 10
)
SELECT product_id, product_name, total_quantity
FROM final_selection
ORDER BY total_quantity DESC;`;
  
  it('should parse SQL correctly with rawsql-ts', () => {
    const query = SelectQueryParser.parse(testSql);
    expect(query).toBeDefined();
    console.log('[DEBUG] Parsed query type:', query.constructor.name);
  });

  it('should collect columns from SELECT user_id, name FROM users', () => {
    const query = SelectQueryParser.parse(testSql);
    
    const collector = new SelectableColumnCollector(
      null, // tableColumnResolver
      false, // includeWildCard
      DuplicateDetectionMode.ColumnNameOnly,
      { upstream: true } // Enable upstream collection
    );

    const columns = collector.collect(query);
    
    console.log('[DEBUG] Collected columns:', columns);
    console.log('[DEBUG] Column count:', columns.length);
    
    columns.forEach((col, index) => {
      console.log(`[DEBUG] Column ${index}:`, {
        name: col.name,
        type: col.constructor.name,
        toString: col.toString()
      });
    });

    // Should collect user_id and name
    expect(columns.length).toBeGreaterThan(0);
    
    const columnNames = columns.map(col => col.name);
    expect(columnNames).toContain('user_id');
    expect(columnNames).toContain('name');
  });

  it('should generate proper FilterConditions template', () => {
    const sqlModel = new SqlModelEntity(
      'main',
      'main.sql',
      testSql,
      [],
      undefined,
      testSql // originalSql
    );

    const template = FilterConditionsEntity.generateTemplate([sqlModel]);
    
    console.log('[DEBUG] Generated template:', template);
    
    // Should not be empty object
    expect(template).not.toBe('{}');
    
    // Should be valid JSON
    const parsed = JSON.parse(template);
    expect(typeof parsed).toBe('object');
    
    // Should contain user_id and name properties
    expect(parsed).toHaveProperty('user_id');
    expect(parsed).toHaveProperty('name');
    
    console.log('[DEBUG] Parsed template structure:', Object.keys(parsed));
    console.log('[DEBUG] user_id conditions:', parsed.user_id);
    console.log('[DEBUG] name conditions:', parsed.name);
  });

  it('should initialize FilterConditionsEntity from SQL models correctly', () => {
    const sqlModel = new SqlModelEntity(
      'main',
      'main.sql',
      testSql,
      [],
      undefined,
      testSql // originalSql
    );

    const filterConditions = new FilterConditionsEntity();
    filterConditions.initializeFromModels([sqlModel]);
    
    console.log('[DEBUG] FilterConditions displayString:', filterConditions.displayString);
    
    // Should not be 'undefined'
    expect(filterConditions.displayString).not.toBe('undefined');
    
    // Should not be empty object
    expect(filterConditions.displayString).not.toBe('{}');
    
    // Should be valid JSON with user_id and name
    const parsed = JSON.parse(filterConditions.displayString);
    expect(parsed).toHaveProperty('user_id');
    expect(parsed).toHaveProperty('name');
  });

  it('should test demo workspace FilterConditions initialization', () => {
    // Create the same SQL model as in demo workspace factory
    const mainSql = `-- Main query that will be executed
SELECT user_id, name FROM users;`;

    const sqlModel = new SqlModelEntity(
      'main',
      'main.sql',
      mainSql,
      [],
      undefined,
      mainSql // originalSql
    );

    const filterConditions = new FilterConditionsEntity();
    filterConditions.initializeFromModels([sqlModel]);
    
    console.log('[DEBUG] Demo FilterConditions result:', filterConditions.displayString);
    
    // Parse and verify structure
    const parsed = JSON.parse(filterConditions.displayString);
    console.log('[DEBUG] Demo parsed structure:', parsed);
    
    // Should have the columns from the main SQL
    expect(parsed).toHaveProperty('user_id');
    expect(parsed).toHaveProperty('name');
    
    // Each column should have empty condition object (not undefined)
    expect(typeof parsed.user_id).toBe('object');
    expect(typeof parsed.name).toBe('object');
  });

  it('should debug CTE column collection issue - this is the problematic case', () => {
    console.log('[DEBUG] Starting CTE column collection test');
    console.log('[DEBUG] CTE SQL length:', complexCTESql.length);
    
    const query = SelectQueryParser.parse(complexCTESql);
    console.log('[DEBUG] Parsed CTE query type:', query.constructor.name);

    // Test basic column collection (without upstream)
    const basicCollector = new SelectableColumnCollector();
    const basicColumns = basicCollector.collect(query);
    console.log('[DEBUG] Basic collection - columns:', basicColumns.map(c => ({ name: c.name, type: c.constructor.name })));
    console.log('[DEBUG] Basic collection - count:', basicColumns.length);

    // Test upstream column collection (this should include CTE columns)
    const upstreamCollector = new SelectableColumnCollector(
      null, // tableColumnResolver
      false, // includeWildCard - set to false to exclude wildcard entries
      DuplicateDetectionMode.ColumnNameOnly, // Use column names only for simplicity
      { upstream: true } // Enable upstream resolution
    );

    const upstreamColumns = upstreamCollector.collect(query);
    console.log('[DEBUG] Upstream collection - columns:', upstreamColumns.map(c => ({ name: c.name, type: c.constructor.name })));
    console.log('[DEBUG] Upstream collection - count:', upstreamColumns.length);

    // Now test with SqlModelEntity
    const sqlModel = new SqlModelEntity(
      'main',
      'main.sql',
      complexCTESql,
      [],
      undefined,
      complexCTESql // originalSql
    );

    console.log('[DEBUG] Testing with SqlModelEntity');
    const template = FilterConditionsEntity.generateTemplate([sqlModel]);
    
    console.log('[DEBUG] Generated template from CTE SQL:', template);
    
    const parsed = JSON.parse(template);
    console.log('[DEBUG] Parsed template structure:', Object.keys(parsed));
    console.log('[DEBUG] Parsed template content:', parsed);
    
    // Expected columns: product_id, product_name, total_quantity
    // If upstream is working, we should get these columns
    expect(Object.keys(parsed).length).toBeGreaterThan(0);
    
    // Check for expected columns
    const expectedColumns = ['product_id', 'product_name', 'total_quantity'];
    expectedColumns.forEach(col => {
      if (Object.prototype.hasOwnProperty.call(parsed, col)) {
        console.log(`[DEBUG] Found expected column: ${col}`);
      } else {
        console.log(`[DEBUG] Missing expected column: ${col}`);
      }
    });
  });

  it('should test upstream option with sales aggregation SQL - the specific case from user requirements', () => {
    // The exact SQL from user requirements
    const salesAggregationSql = `-- 商品ごとの売上集計をするクエリ（売上と商品を結合）
WITH
  products AS (
    SELECT product_id, product_name FROM products_table
  ),
  sales AS (
    SELECT sale_id, sale_date, product_id, quantity FROM sales_table
  ),
  filtered_sales AS (
    -- ここで売上をフィルタ（欠陥: 期間条件が厳しすぎてデータが減りすぎ）
    SELECT * FROM sales WHERE sale_date >= '2025-01-01' AND sale_date <= '2025-01-05'
  ),
  joined_data AS (
    -- 売上と商品を結合
    SELECT s.sale_id, s.product_id, p.product_name, s.quantity
    FROM filtered_sales s
    INNER JOIN products p ON s.product_id = p.product_id
  ),
  aggregated AS (
    -- 商品ごとの合計数量を算出
    SELECT product_id, product_name, SUM(quantity) AS total_quantity
    FROM joined_data
    GROUP BY product_id, product_name
  )
SELECT * FROM aggregated order by product_id`;

    console.log('\n[TEST] Starting sales aggregation SQL upstream option test');
    console.log('[TEST] SQL query:', salesAggregationSql.substring(0, 100) + '...');
    
    const query = SelectQueryParser.parse(salesAggregationSql);
    console.log('[TEST] Parsed query type:', query.constructor.name);

    // Test without upstream (baseline)
    console.log('\n[TEST] === Testing WITHOUT upstream option ===');
    const basicCollector = new SelectableColumnCollector(
      null, // tableColumnResolver
      false, // includeWildCard
      DuplicateDetectionMode.ColumnNameOnly
      // No upstream option
    );
    const basicColumns = basicCollector.collect(query);
    console.log('[TEST] Basic collection (no upstream) result:');
    console.log('[TEST] - Column count:', basicColumns.length);
    console.log('[TEST] - Column names:', basicColumns.map(c => c.name));

    // Test with upstream option
    console.log('\n[TEST] === Testing WITH upstream option ===');
    const upstreamCollector = new SelectableColumnCollector(
      null, // tableColumnResolver
      false, // includeWildCard
      DuplicateDetectionMode.ColumnNameOnly,
      { upstream: true } // Enable upstream resolution
    );
    const upstreamColumns = upstreamCollector.collect(query);
    console.log('[TEST] Upstream collection result:');
    console.log('[TEST] - Column count:', upstreamColumns.length);
    console.log('[TEST] - Column names:', upstreamColumns.map(c => c.name));
    
    // Detailed column analysis
    console.log('\n[TEST] === Detailed column analysis ===');
    upstreamColumns.forEach((col, index) => {
      console.log(`[TEST] Column ${index + 1}:`, {
        name: col.name,
        type: col.constructor.name,
        toString: col.toString(),
        // Try to get more detailed info if available
        qualifiedName: col.toString(),
      });
    });

    // Test with FilterConditionsEntity template generation
    console.log('\n[TEST] === Testing FilterConditionsEntity template generation ===');
    const sqlModel = new SqlModelEntity(
      'main',
      'sales_aggregation.sql',
      salesAggregationSql,
      [],
      undefined,
      salesAggregationSql // originalSql
    );

    const template = FilterConditionsEntity.generateTemplate([sqlModel]);
    console.log('[TEST] Generated template:', template);
    
    const parsed = JSON.parse(template);
    console.log('[TEST] Template column count:', Object.keys(parsed).length);
    console.log('[TEST] Template columns:', Object.keys(parsed));

    // Test additional upstream collection configurations to understand the issue
    console.log('\n[TEST] === Testing different upstream configurations ===');
    
    // Test 1: upstream with ignoreCaseAndUnderscore option
    const upstreamIgnoreCaseCollector = new SelectableColumnCollector(
      null, // tableColumnResolver
      false, // includeWildCard
      DuplicateDetectionMode.ColumnNameOnly,
      { upstream: true, ignoreCaseAndUnderscore: true }
    );
    const upstreamIgnoreCaseColumns = upstreamIgnoreCaseCollector.collect(query);
    console.log('[TEST] Upstream + ignoreCaseAndUnderscore result:');
    console.log('[TEST] - Column count:', upstreamIgnoreCaseColumns.length);
    console.log('[TEST] - Column names:', upstreamIgnoreCaseColumns.map(c => c.name));

    // Test 2: upstream with includeWildCard enabled
    const upstreamWildcardCollector = new SelectableColumnCollector(
      null, // tableColumnResolver
      true, // includeWildCard - enable
      DuplicateDetectionMode.ColumnNameOnly,
      { upstream: true }
    );
    const upstreamWildcardColumns = upstreamWildcardCollector.collect(query);
    console.log('[TEST] Upstream + includeWildCard result:');
    console.log('[TEST] - Column count:', upstreamWildcardColumns.length);
    console.log('[TEST] - Column names:', upstreamWildcardColumns.map(c => c.name));

    // Test 3: upstream with FullName duplicate detection
    const upstreamFullNameCollector = new SelectableColumnCollector(
      null, // tableColumnResolver
      false, // includeWildCard
      DuplicateDetectionMode.FullName,
      { upstream: true }
    );
    const upstreamFullNameColumns = upstreamFullNameCollector.collect(query);
    console.log('[TEST] Upstream + FullName duplicate detection result:');
    console.log('[TEST] - Column count:', upstreamFullNameColumns.length);
    console.log('[TEST] - Column names:', upstreamFullNameColumns.map(c => c.name));
    console.log('[TEST] - Qualified names:', upstreamFullNameColumns.map(c => c.toString()));

    // Expected behavior comparison
    console.log('\n[TEST] === Expected vs Actual Results ===');
    console.log('[TEST] Current result (final SELECT only):', basicColumns.map(c => c.name));
    console.log('[TEST] Expected with upstream (all CTE columns):', [
      'sale_id', 'sale_date', 'product_id', 'product_name', 'quantity', 'total_quantity'
    ]);
    console.log('[TEST] Actual with upstream:', upstreamColumns.map(c => c.name));

    // Validation
    expect(basicColumns.length).toBeGreaterThan(0);
    expect(upstreamColumns.length).toBeGreaterThanOrEqual(basicColumns.length);
    
    // Check if upstream provides more columns than basic
    if (upstreamColumns.length > basicColumns.length) {
      console.log('[TEST] ✅ SUCCESS: Upstream option provides more columns');
    } else {
      console.log('[TEST] ⚠️  WARNING: Upstream option does not provide more columns');
    }

    // Check for specific expected columns in upstream result
    const expectedUpstreamColumns = ['sale_id', 'sale_date', 'product_id', 'product_name', 'quantity', 'total_quantity'];
    const actualUpstreamNames = upstreamColumns.map(c => c.name);
    
    expectedUpstreamColumns.forEach(expectedCol => {
      if (actualUpstreamNames.includes(expectedCol)) {
        console.log(`[TEST] ✅ Found expected upstream column: ${expectedCol}`);
      } else {
        console.log(`[TEST] ❌ Missing expected upstream column: ${expectedCol}`);
      }
    });
  });

  it.only('should test rawsql-ts documentation example - CTE with upstream collection', () => {
    // Use the exact example from rawsql-ts documentation for comparison
    const docExampleSql = `
      WITH user_stats AS (
        SELECT u.id, u.name, u.email, COUNT(p.id) as post_count
        FROM users u
        LEFT JOIN posts p ON u.id = p.user_id
        GROUP BY u.id, u.name, u.email
      )
      SELECT us.name, us.post_count
      FROM user_stats us
      WHERE us.post_count > 5
    `;

    console.log('\n[DOC-TEST] Testing rawsql-ts documentation example');
    console.log('[DOC-TEST] SQL:', docExampleSql.trim());
    
    const query = SelectQueryParser.parse(docExampleSql);
    console.log('[DOC-TEST] Parsed query type:', query.constructor.name);

    // Basic collection - should get only referenced columns (name, post_count)
    console.log('\n[DOC-TEST] === Basic collection ===');
    const basicCollector = new SelectableColumnCollector();
    const basicColumns = basicCollector.collect(query);
    console.log('[DOC-TEST] Basic collection result:', basicColumns.map(c => c.name));
    console.log('[DOC-TEST] Basic collection count:', basicColumns.length);

    // Upstream collection - should get all available columns (name, post_count, id, email)
    console.log('\n[DOC-TEST] === Upstream collection ===');
    const upstreamCollector = new SelectableColumnCollector(
      null, false, DuplicateDetectionMode.ColumnNameOnly, 
      { upstream: true }
    );
    const upstreamColumns = upstreamCollector.collect(query);
    console.log('[DOC-TEST] Upstream collection result:', upstreamColumns.map(c => c.name));
    console.log('[DOC-TEST] Upstream collection count:', upstreamColumns.length);

    // Verification
    console.log('\n[DOC-TEST] === Verification ===');
    console.log('[DOC-TEST] Expected basic columns:', ['name', 'post_count']);
    console.log('[DOC-TEST] Expected upstream columns:', ['name', 'post_count', 'id', 'email']);
    
    // Check if behavior matches documentation
    const basicNames = basicColumns.map(c => c.name).sort();
    const upstreamNames = upstreamColumns.map(c => c.name).sort();
    
    console.log('[DOC-TEST] Actual basic columns (sorted):', basicNames);
    console.log('[DOC-TEST] Actual upstream columns (sorted):', upstreamNames);
    
    // Expected behavior from documentation
    const expectedBasic = ['name', 'post_count'].sort();
    const expectedUpstream = ['name', 'post_count', 'id', 'email'].sort();
    
    console.log('[DOC-TEST] Does basic match expected?', 
      JSON.stringify(basicNames) === JSON.stringify(expectedBasic));
    console.log('[DOC-TEST] Does upstream match expected?', 
      JSON.stringify(upstreamNames) === JSON.stringify(expectedUpstream));
    
    expect(basicColumns.length).toBeGreaterThan(0);
    expect(upstreamColumns.length).toBeGreaterThanOrEqual(basicColumns.length);
  });

  
  it('should test user request SQL - 売上集計クエリ with upstream collection', () => {
    const userSql = `-- 商品ごとの売上集計をするクエリ（売上と商品を結合）
WITH
  products AS (
    SELECT product_id, product_name FROM products_table
  ),
  sales AS (
    SELECT sale_id, sale_date, product_id, quantity FROM sales_table
  ),
  filtered_sales AS (
    -- ここで売上をフィルタ（欠陥: 期間条件が厳しすぎてデータが減りすぎ）
    SELECT * FROM sales WHERE sale_date >= '2025-01-01' AND sale_date <= '2025-01-05'
  ),
  joined_data AS (
    -- 売上と商品を結合
    SELECT s.sale_id, s.product_id, p.product_name, s.quantity
    FROM filtered_sales s
    INNER JOIN products p ON s.product_id = p.product_id
  ),
  aggregated AS (
    -- 商品ごとの合計数量を算出
    SELECT product_id, product_name, SUM(quantity) AS total_quantity
    FROM joined_data
    GROUP BY product_id, product_name
  )
SELECT * FROM aggregated order by product_id`;

    console.log('[USER-SQL-TEST] Testing user request SQL');
    console.log('[USER-SQL-TEST] SQL:', userSql);
    
    const query = SelectQueryParser.parse(userSql);
    console.log('[USER-SQL-TEST] Parsed query type:', query.constructor.name);
    
    // Basic collection
    const basicCollector = new SelectableColumnCollector();
    const basicColumns = basicCollector.collect(query);
    console.log('[USER-SQL-TEST] Basic collection result:', basicColumns.map(c => c.name));
    console.log('[USER-SQL-TEST] Basic collection count:', basicColumns.length);
    
    // Upstream collection
    const upstreamCollector = new SelectableColumnCollector(
      null, false, DuplicateDetectionMode.ColumnNameOnly,
      { upstream: true }
    );
    const upstreamColumns = upstreamCollector.collect(query);
    console.log('[USER-SQL-TEST] Upstream collection result:', upstreamColumns.map(c => c.name));
    console.log('[USER-SQL-TEST] Upstream collection count:', upstreamColumns.length);
    
    // Expected columns from CTEs:
    // products: product_id, product_name
    // sales: sale_id, sale_date, product_id, quantity
    // filtered_sales: sale_id, sale_date, product_id, quantity (SELECT *)
    // joined_data: sale_id, product_id, product_name, quantity
    // aggregated: product_id, product_name, total_quantity
    // Expected unique columns: sale_id, sale_date, product_id, product_name, quantity, total_quantity
    
    console.log('[USER-SQL-TEST] Expected upstream columns should include: sale_id, sale_date, product_id, product_name, quantity, total_quantity');
    
    // Verify that upstream includes more columns than basic
    expect(upstreamColumns.length).toBeGreaterThan(basicColumns.length);
    
    // Check if upstream includes CTE columns
    const upstreamNames = upstreamColumns.map(c => c.name);
    expect(upstreamNames).toContain('sale_id');
    expect(upstreamNames).toContain('sale_date'); 
    expect(upstreamNames).toContain('quantity');
  });
});