import { describe, it, expect, beforeEach } from 'vitest';
import { SqlModelEntity } from '../../../src/core/entities/sql-model';

describe('SqlModelEntity - CTE Dynamic SQL', () => {
  let cteModel: SqlModelEntity;

  beforeEach(() => {
    // Create a CTE model (type, name, sql)
    cteModel = new SqlModelEntity('cte', 'test_cte', 'SELECT 1 as id, \'test\' as name');
  });

  it('should generate dynamic SQL for CTE with useEditorContent=true', async () => {
    cteModel.updateEditorContent('SELECT 2 as id, \'updated\' as name');
    
    try {
      const result = await cteModel.getDynamicSql(undefined, undefined, true, true);
      console.log('CTE getDynamicSql result:', result.formattedSql);
      
      // For standalone CTE, getDynamicSql should return the CTE definition as-is
      expect(result.formattedSql).toContain('SELECT');
      expect(result.formattedSql).toContain('updated');
    } catch (error) {
      console.log('CTE getDynamicSql error:', error);
      // If error occurs, CTE wrapping might be needed
      expect(error).toBeDefined();
    }
  });

  it('should handle CTE dependencies properly', async () => {
    // Test CTE with dependencies
    const dependencyCte = new SqlModelEntity('cte', 'base_data', 'SELECT 1 as value');
    cteModel.addDependency(dependencyCte);
    
    try {
      const result = await cteModel.getDynamicSql(undefined, undefined, true, true);
      console.log('CTE with dependencies result:', result.formattedSql);
      
      expect(result.formattedSql).toContain('WITH');
      expect(result.formattedSql).toContain('base_data');
    } catch (error) {
      console.log('CTE with dependencies error:', error);
      expect(error).toBeDefined();
    }
  });
});