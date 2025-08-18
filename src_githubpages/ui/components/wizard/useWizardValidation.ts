import { useState, useCallback } from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';
import { CteComposer } from '../../../utils/cte-composer';
import { PGlite } from '@electric-sql/pglite';

// Wizard step type definition
type WizardStep = 1 | 2 | 3 | 4;

interface ValidationResult {
  isValidating: boolean;
  success?: boolean;
  error?: string;
  resultRows?: number;
  matchedRows?: number;
}

export interface UseWizardValidationReturn {
  validationResult: ValidationResult;
  validateStep: (step: WizardStep, formData: WizardFormData) => boolean;
  validateTsvResults: (formData: WizardFormData) => Promise<void>;
}

export const useWizardValidation = (): UseWizardValidationReturn => {
  const [validationResult, setValidationResult] = useState<ValidationResult>({ isValidating: false });

  // Step validation function
  const validateStep = useCallback((step: WizardStep, formData: WizardFormData): boolean => {
    if (step === 1) {
      if (!formData.selectionQuery.trim()) {
        return false;
      }
    }
    return true;
  }, []);

  // TSV validation function - executes query and compares results
  const validateTsvResults = useCallback(async (formData: WizardFormData) => {
    if (!formData.selectionQuery.trim() || !formData.actualValues.trim()) {
      return;
    }

    setValidationResult({ isValidating: true });

    // Build final SQL using CteComposer to prevent WITH clause duplication
    let finalSql = formData.selectionQuery;
    if (formData.withClause.trim()) {
      try {
        // Use our internal CteComposer which properly handles rawsql-ts integration
        const composer = new CteComposer();
        
        // Use CteComposer to safely compose WITH clause with main query
        finalSql = composer.compose(formData.selectionQuery, formData.withClause);
      } catch (error) {
        console.error('CTE composition failed, falling back to string concatenation:', error);
        // Fallback to safe string concatenation only if CteComposer fails
        const withContent = formData.withClause.trim();
        if (withContent.toUpperCase().startsWith('WITH')) {
          finalSql = `${withContent}\n${formData.selectionQuery}`;
        } else {
          finalSql = `WITH ${withContent}\n${formData.selectionQuery}`;
        }
      }
    }

    try {
      // Parse actual values (current buggy results) from TSV for reproduction validation
      const actualValuesRows = formData.actualValues
        .trim()
        .split('\n')
        .map(row => row.split('\t').map(cell => cell.trim()));

      if (actualValuesRows.length === 0) {
        setValidationResult({ 
          isValidating: false, 
          success: false, 
          error: `No actual values to compare\n\nAttempted SQL:\n${finalSql}` 
        });
        return;
      }

      // Use PGlite to execute the query
      const db = new PGlite();

      // Execute the query
      const result = await db.query(finalSql);
      
      // Convert query results to comparable format
      const queryResultRows = result.rows.map(row => 
        Object.values(row as Record<string, unknown>).map(value => 
          value === null ? '' : String(value).trim()
        )
      );

      // Compare query results with actual values (for bug reproduction validation)
      let matchedRows = 0;
      const minRowCount = Math.min(actualValuesRows.length, queryResultRows.length);

      for (let i = 0; i < minRowCount; i++) {
        const actualValuesRow = actualValuesRows[i];
        const queryResultRow = queryResultRows[i];
        
        if (actualValuesRow.length === queryResultRow.length) {
          const isMatch = actualValuesRow.every((actualCell, colIndex) => 
            actualCell === queryResultRow[colIndex]
          );
          if (isMatch) matchedRows++;
        }
      }

      const success = matchedRows === actualValuesRows.length && 
                     actualValuesRows.length === queryResultRows.length;

      setValidationResult({
        isValidating: false,
        success,
        resultRows: queryResultRows.length,
        matchedRows,
        error: success ? undefined : 
          `${matchedRows}/${actualValuesRows.length} rows matched. Expected to reproduce ${actualValuesRows.length} actual result rows, got ${queryResultRows.length} query result rows.

Executed SQL:
${finalSql}

Query Results (first 3 rows):
${queryResultRows.slice(0, 3).map((row, i) => `Row ${i + 1}: [${row.join(', ')}]`).join('\n')}

Actual Values to Reproduce (first 3 rows):
${actualValuesRows.slice(0, 3).map((row, i) => `Row ${i + 1}: [${row.join(', ')}]`).join('\n')}`
      });

    } catch (error) {
      console.error('Query validation failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      setValidationResult({
        isValidating: false,
        success: false,
        error: `Query execution failed: ${errorMessage}

Attempted SQL:
${finalSql}

Troubleshooting:
1. Check SQL syntax - ensure proper escaping of quotes
2. Verify table/column names exist in the database context  
3. For syntax errors near "WITH", check proper WITH clause formatting
4. Ensure all referenced tables are properly defined in WITH clause data

Error Details:
${error instanceof Error && error.stack ? error.stack : 'No additional stack trace available'}`
      });
    }
  }, []);

  return {
    validationResult,
    validateStep,
    validateTsvResults
  };
};