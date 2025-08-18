/**
 * FilterConditionsEntity editing tests
 */

import { describe, it, expect } from 'vitest';
import { FilterConditionsEntity } from '../../../src/core/entities/filter-conditions.js';
import { SqlModelEntity } from '../../../src/core/entities/sql-model.js';

describe('FilterConditionsEntity Editing', () => {
  it('should allow manual editing of filter conditions JSON', () => {
    // Arrange
    const filterConditions = new FilterConditionsEntity('{"user_id": {}, "name": {}}');
    
    // Act - User manually edits
    const userEditedJson = '{"user_id": {"=": 123}, "name": {"like": "test%"}}';
    filterConditions.displayString = userEditedJson;
    
    // Assert
    expect(filterConditions.displayString).toBe(userEditedJson);
    expect(filterConditions.conditions).toBe(userEditedJson);
    
    // Verify parsed conditions
    const parsed = filterConditions.getFilterConditions();
    expect(parsed).toEqual({
      user_id: { '=': 123 },
      name: { like: 'test%' }
    });
  });

  it('should generate editable template with empty objects', () => {
    // Arrange
    const models = [
      new SqlModelEntity(
        'main', 
        'test.sql', 
        'SELECT user_id, name FROM users',
        [],
        ['user_id', 'name'],
        'SELECT user_id, name FROM users'
      )
    ];
    
    // Act
    const template = FilterConditionsEntity.generateTemplate(models);
    
    // Assert - Template is generated (ID is empty, name has initial value)
    expect(template).toBe(JSON.stringify({
      user_id: {},
      name: { ilike: "%a%" }
    }, null, 2));
    
    // Verify it's valid JSON
    const parsed = JSON.parse(template);
    expect(parsed).toEqual({
      user_id: {},
      name: { ilike: "%a%" }
    });
  });

  it('should handle partial edits correctly', () => {
    // Arrange
    const filterConditions = new FilterConditionsEntity('{"user_id": {}, "name": {}}');
    
    // Act - User edits only user_id
    const partialEdit = '{"user_id": {"=": 456}, "name": {}}';
    filterConditions.displayString = partialEdit;
    
    // Assert
    const parsed = filterConditions.getFilterConditions();
    expect(parsed).toEqual({
      user_id: { '=': 456 },
      name: {}
    });
  });

  it('should preserve user edits even with invalid partial JSON', () => {
    // Arrange
    const filterConditions = new FilterConditionsEntity('{"user_id": {}, "name": {}}');
    
    // Act - User is editing (incomplete JSON)
    const incompleteJson = '{"user_id": {"=": 12';
    filterConditions.displayString = incompleteJson;
    
    // Assert - String is preserved
    expect(filterConditions.displayString).toBe(incompleteJson);
    
    // But parsing returns empty object due to invalid JSON
    const parsed = filterConditions.getFilterConditions();
    expect(parsed).toEqual({});
  });
});