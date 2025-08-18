import { describe, it, expect } from 'vitest';
import { decomposeSQL } from '../src/sql-decomposer';

describe('SQL Formatter Configuration', () => {
  it('should format decomposed SQL with specified style', () => {
    const sql = `
      WITH user_stats AS (
        SELECT user_id, COUNT(*) as count, SUM(amount) as total
        FROM orders 
        WHERE created_at >= '2024-01-01' AND status = 'completed'
        GROUP BY user_id
      )
      SELECT * FROM user_stats
    `;
    
    const result = decomposeSQL(sql, 'output');
    const cteContent = result.files[0].content;
    
    // Verify default format style
    expect(cteContent).toContain('select');  // Keywords are lowercase
    expect(cteContent).toContain('user_id'); // Identifiers without quotes
    expect(cteContent).toContain('count(*)'); // Functions are lowercase
    expect(cteContent).toContain('from'); // from is lowercase
    expect(cteContent).toContain('where'); // where is lowercase
    expect(cteContent).toContain('and'); // and is lowercase
    expect(cteContent).toContain('group by'); // group by is lowercase
    
    // Verify format structure
    expect(cteContent).toContain('\n    '); // 4-space indentation
    expect(cteContent).toMatch(/select\n {4}/); // Newline and indent after SELECT
    expect(cteContent).toMatch(/\n {4}, /); // Comma at line start (commaBreak: before)
    expect(cteContent).toMatch(/\nfrom\n {4}/); // Newlines before and after FROM
    expect(cteContent).toMatch(/\nwhere\n {4}/); // Newlines before and after WHERE
    expect(cteContent).toMatch(/\n {4}and /); // AND at line start (andBreak: before)
    
    // Verify that quotes are removed
    expect(cteContent).not.toContain('"user_id"');
    expect(cteContent).not.toContain('"orders"');
  });
});