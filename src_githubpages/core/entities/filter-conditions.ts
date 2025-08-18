/**
 * Filter Conditions Entity
 * Core Layer - Manages rawsql-ts FilterConditions with JSON string GUI binding
 */

import { FilterConditions, SelectableColumnCollector, DuplicateDetectionMode, SelectQueryParser } from 'rawsql-ts';
import { SqlModelEntity } from './sql-model';

/**
 * Filter Conditions Entity for GUI binding
 * Wraps rawsql-ts FilterConditions with string-based GUI interface
 */
export class FilterConditionsEntity {
  constructor(
    public conditions: string = 'undefined'
  ) {}

  /**
   * Get parsed FilterConditions object from JSON string
   * @returns Parsed FilterConditions object, undefined if not set, or empty object if parsing fails
   */
  getFilterConditions(): FilterConditions | undefined {
    console.log('[DEBUG] FilterConditionsEntity.getFilterConditions - conditions string:', this.conditions);
    
    if (this.conditions === 'undefined') {
      console.log('[DEBUG] FilterConditionsEntity - returning undefined (conditions string is "undefined")');
      return undefined;
    }
    
    try {
      const parsed = JSON.parse(this.conditions);
      console.log('[DEBUG] FilterConditionsEntity - parsed conditions:', parsed);
      console.log('[DEBUG] FilterConditionsEntity - parsed conditions keys:', Object.keys(parsed || {}));
      return parsed as FilterConditions;
    } catch (error) {
      console.warn('Failed to parse filter conditions:', error);
      return {};
    }
  }

  /**
   * Update conditions from FilterConditions object
   * @param conditions - FilterConditions object to convert to string, or undefined to reset
   */
  setFilterConditions(conditions: FilterConditions | undefined): void {
    if (conditions === undefined) {
      this.conditions = 'undefined';
      return;
    }
    
    try {
      this.conditions = JSON.stringify(conditions, null, 2);
    } catch (error) {
      console.warn('Failed to stringify filter conditions:', error);
      this.conditions = 'undefined';
    }
  }

  /**
   * Generate template FilterConditions JSON from SQL models
   * Uses SelectableColumnCollector with upstream: true to get all available columns
   * @param sqlModels - Array of SQL models to analyze
   * @returns Template JSON string with undefined values
   */
  static generateTemplate(sqlModels: SqlModelEntity[]): string {
    try {
      console.log('[DEBUG] generateTemplate called with sqlModels:', sqlModels.length);
      sqlModels.forEach((model, i) => {
        console.log(`[DEBUG] sqlModel[${i}]:`, {
          type: model.type,
          name: model.name,
          hasOriginalSql: !!model.originalSql,
          originalSql: model.originalSql?.substring(0, 100) + '...'
        });
      });
      
      // Find main model with original SQL
      const mainModel = sqlModels.find(m => m.type === 'main' && m.originalSql);
      console.log('[DEBUG] Found mainModel:', !!mainModel, mainModel?.name);
      
      if (!mainModel || !mainModel.originalSql) {
        console.log('[DEBUG] No main model with originalSql found, using default template');
        return FilterConditionsEntity.getDefaultTemplate();
      }

      // Parse the SQL to collect columns
      const query = SelectQueryParser.parse(mainModel.originalSql);
      console.log('[DEBUG] Parsed query type:', query.constructor.name);
      console.log('[DEBUG] Query toString():', query.toString().substring(0, 200) + '...');
      
      // Try different SelectableColumnCollector configurations to debug the issue
      
      // First, try basic collection without upstream
      console.log('[DEBUG] Testing basic collection (no upstream)...');
      const basicCollector = new SelectableColumnCollector();
      const basicColumns = basicCollector.collect(query);
      console.log('[DEBUG] Basic collection result:', basicColumns.length, 'columns');
      console.log('[DEBUG] Basic columns:', basicColumns.map(c => c.name));
      
      // Then try with upstream - this should get ALL available columns
      console.log('[DEBUG] Testing upstream collection...');
      const collector = new SelectableColumnCollector(
        null, // tableColumnResolver
        false, // includeWildCard - set to false to exclude wildcard entries
        DuplicateDetectionMode.ColumnNameOnly, // Use column names only for simplicity
        { upstream: true } // Enable upstream resolution
      );
      
      // Also try with FullName mode to see if it makes a difference
      console.log('[DEBUG] Testing upstream collection with FullName mode...');
      const fullNameCollector = new SelectableColumnCollector(
        null, // tableColumnResolver
        false, // includeWildCard
        DuplicateDetectionMode.FullName,
        { upstream: true }
      );
      const fullNameColumns = fullNameCollector.collect(query);
      console.log('[DEBUG] FullName collection result:', fullNameColumns.length, 'columns');
      console.log('[DEBUG] FullName columns:', fullNameColumns.map(c => ({ name: c.name, qualifiedName: c.toString() })));
      
      // Try with includeWildCard: true to see if that makes a difference
      console.log('[DEBUG] Testing upstream collection with wildcard enabled...');
      const wildcardCollector = new SelectableColumnCollector(
        null, // tableColumnResolver
        true, // includeWildCard - try with true
        DuplicateDetectionMode.ColumnNameOnly,
        { upstream: true }
      );
      const wildcardColumns = wildcardCollector.collect(query);
      console.log('[DEBUG] Wildcard collection result:', wildcardColumns.length, 'columns');
      console.log('[DEBUG] Wildcard columns:', wildcardColumns.map(c => ({ name: c.name, qualifiedName: c.toString() })));

      // Decide which collector gave us the best results
      const allResults = [
        { name: 'basic', columns: basicColumns },
        { name: 'upstream', columns: collector.collect(query) },
        { name: 'fullName', columns: fullNameColumns },
        { name: 'wildcard', columns: wildcardColumns }
      ];
      
      console.log('[DEBUG] Collector results summary:');
      allResults.forEach(result => {
        console.log(`[DEBUG] ${result.name}: ${result.columns.length} columns - ${result.columns.map(c => c.name).join(', ')}`);
      });
      
      // Choose the result with the most columns (best coverage)
      const bestResult = allResults.reduce((best, current) => 
        current.columns.length > best.columns.length ? current : best
      );
      
      console.log(`[DEBUG] Using ${bestResult.name} collector result with ${bestResult.columns.length} columns`);
      const columns = bestResult.columns;
      
      // Generate template FilterConditions with all undefined values
      const template: FilterConditions = {};
      
      for (const column of columns) {
        const columnName = column.name;
        console.log('[DEBUG] Processing column:', columnName);
        
        // Skip wildcard columns explicitly
        if (columnName === '*' || columnName.includes('*')) {
          console.log('[DEBUG] Skipping wildcard column:', columnName);
          continue;
        }
        
        // Skip undefined/null column names
        if (!columnName || columnName.trim() === '') {
          console.log('[DEBUG] Skipping empty column name');
          continue;
        }
        
        // Generate empty conditions for all columns in template
        // ReGenerate should create completely fresh template without any preset values
        template[columnName] = {} as Record<string, unknown>;
        console.log('[DEBUG] Set empty conditions for column:', columnName);
      }

      return JSON.stringify(template, null, 2);
    } catch (error) {
      console.warn('Failed to generate template from SQL models:', error);
      return FilterConditionsEntity.getDefaultTemplate();
    }
  }

  /**
   * Get default template when SQL analysis fails
   */
  private static getDefaultTemplate(): string {
    const defaultTemplate: FilterConditions = {
      id: {} as Record<string, unknown>, // Empty condition for id
      name: {} as Record<string, unknown>, // Empty condition for name
      created_at: {} as Record<string, unknown>, // Empty condition for created_at
      status: {} as Record<string, unknown>, // Empty condition for status
    };

    return JSON.stringify(defaultTemplate, null, 2);
  }

  /**
   * Initialize template from SQL models
   * @param sqlModels - Array of SQL models to analyze
   */
  initializeFromModels(sqlModels: SqlModelEntity[]): void {
    try {
      this.conditions = FilterConditionsEntity.generateTemplate(sqlModels);
    } catch (error) {
      console.warn('Failed to initialize filter conditions from models:', error);
      this.conditions = FilterConditionsEntity.getDefaultTemplate();
    }
  }

  /**
   * Reset to default template
   */
  reset(): void {
    this.conditions = FilterConditionsEntity.getDefaultTemplate();
  }

  /**
   * Validate JSON format
   * @returns true if valid JSON, false otherwise
   */
  isValid(): boolean {
    try {
      JSON.parse(this.conditions);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get formatted JSON string for display
   * @returns Formatted JSON string
   */
  getFormattedString(): string {
    try {
      const parsed = JSON.parse(this.conditions);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return this.conditions;
    }
  }

  /**
   * Clone the filter conditions entity
   */
  clone(): FilterConditionsEntity {
    return new FilterConditionsEntity(this.conditions);
  }

  /**
   * Convert to plain object for serialization
   */
  toJSON(): { conditions: string } {
    return {
      conditions: this.conditions
    };
  }

  /**
   * Create from plain object (for deserialization)
   */
  static fromJSON(data: { conditions?: string }): FilterConditionsEntity {
    return new FilterConditionsEntity(data.conditions || '{}');
  }

  /**
   * Get display string for GUI binding (getter property)
   */
  get displayString(): string {
    return this.conditions;
  }

  /**
   * Set display string for GUI binding (setter property)
   */
  set displayString(value: string) {
    this.conditions = value;
  }

  /**
   * Get string representation
   */
  toString(): string {
    return this.conditions;
  }
}