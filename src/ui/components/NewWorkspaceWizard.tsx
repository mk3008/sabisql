import React, { useState } from 'react';
import './NewWorkspaceWizard.css';
import { CteComposer } from '../../utils/cte-composer';
import { PGlite } from '@electric-sql/pglite';

// Type definition for managing wizard state
export interface WizardFormData {
  workspaceName: string;
  selectionQuery: string;
  expectedValues: string;
  actualValues: string;
  withClause: string;
}

interface NewWorkspaceWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (formData: WizardFormData) => void;
}

// Wizard step type definition
type WizardStep = 1 | 2 | 3 | 4;

export const NewWorkspaceWizard: React.FC<NewWorkspaceWizardProps> = ({
  isOpen,
  onClose,
  onComplete
}) => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [formData, setFormData] = useState<WizardFormData>({
    workspaceName: '',
    selectionQuery: '',
    expectedValues: '',
    actualValues: '',
    withClause: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [useSchemaCollector, setUseSchemaCollector] = useState(true);
  const [copyPromptStatus, setCopyPromptStatus] = useState('');
  const [validationResult, setValidationResult] = useState<{
    isValidating: boolean;
    success?: boolean;
    error?: string;
    resultRows?: number;
    matchedRows?: number;
  }>({ isValidating: false });

  // Function to update form data
  const updateFormData = (updates: Partial<WizardFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
    
    // Clear errors
    const newErrors = { ...errors };
    Object.keys(updates).forEach(key => {
      delete newErrors[key];
    });
    setErrors(newErrors);

    // Reset validation results when SQL-related data changes
    if (updates.selectionQuery !== undefined || updates.withClause !== undefined || updates.expectedValues !== undefined) {
      setValidationResult({ isValidating: false });
    }
  };

  // Validation function
  const validateStep = (step: WizardStep): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.selectionQuery.trim()) {
        newErrors.selectionQuery = 'Selection query is required';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // TSV validation function - executes query and compares results
  const validateTsvResults = async () => {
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
          error: `No actual values to compare

Attempted SQL:
${finalSql}` 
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
  };

  // Copy prompt functionality
  const copyPrompt = async () => {
    try {
      setCopyPromptStatus('Copying...');
      
      if (!formData.selectionQuery.trim()) {
        throw new Error('No SQL query found');
      }

      const prompt = await generatePrompt(formData.selectionQuery, useSchemaCollector);
      
      await navigator.clipboard.writeText(prompt);
      setCopyPromptStatus('Copied!');
      setTimeout(() => setCopyPromptStatus(''), 2000);
      
    } catch (error) {
      console.error('Copy prompt failed:', error);
      setCopyPromptStatus('Failed');
      setTimeout(() => setCopyPromptStatus(''), 2000);
      
      setErrors({ 
        ...errors, 
        copyPrompt: error instanceof Error ? error.message : 'Failed to copy prompt' 
      });
    }
  };

  const generatePrompt = async (sql: string, useSchemaCollector: boolean): Promise<string> => {
    // Build the base prompt
    let prompt = `I want to run this SQL without database environment dependencies.
Please create only the WITH clause to define the necessary tables as mock tables using VALUES statements without changing the original SQL.
Please respond with only the WITH clause, no SELECT statements are needed.`;

    // Add actual values information if available
    if (formData.actualValues && formData.actualValues.trim()) {
      const actualValuesLines = formData.actualValues.trim().split('\n');
      const sampleCount = Math.min(3, actualValuesLines.length);
      const sampleData = actualValuesLines.slice(0, sampleCount).join('\n');
      
      prompt += `\n\nFor reference, here are some actual data samples (TSV format):
\`\`\`
${sampleData}${actualValuesLines.length > 3 ? '\n... (more rows available)' : ''}
\`\`\`
Please use similar data patterns and realistic values when creating the mock tables.`;
    }

    if (!useSchemaCollector) {
      // AI-assisted mode
      prompt += `\n\nSQL Query:
\`\`\`sql
${sql}
\`\`\``;
      
      return prompt;
    }

    // Schema-aware mode (simplified for now)
    try {
      // TODO: Implement schema extraction using rawsql-ts
      const mockTables = ['users(id, name, email)', 'orders(id, user_id, amount)'];
      const tableDescriptions = mockTables.join(', ');

      prompt += `\n\nThe SQL uses these tables: ${tableDescriptions}`;
      prompt += `\n\nSQL Query:
\`\`\`sql
${sql}
\`\`\``;

      return prompt;
    } catch (error) {
      throw new Error(`Schema analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please fix the SQL query to resolve ambiguous column references (e.g., use table.column instead of column).`);
    }
  };

  // Move to next step
  const handleNext = () => {
    if (validateStep(currentStep)) {
      if (currentStep < 4) {
        setCurrentStep((prev) => (prev + 1) as WizardStep);
      }
    }
  };

  // Go back to previous step
  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStep);
      // Reset validation results when going back to allow fresh validation
      setValidationResult({ isValidating: false });
    }
  };

  // Complete wizard processing
  const handleComplete = () => {
    if (validateStep(4)) {
      onComplete(formData);
      handleReset();
    }
  };

  // Reset wizard
  const handleReset = () => {
    setCurrentStep(1);
    setFormData({
      workspaceName: '',
      selectionQuery: '',
      expectedValues: '',
      actualValues: '',
      withClause: ''
    });
    setErrors({});
  };

  // Close modal
  const handleClose = () => {
    handleReset();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="wizard-overlay">
      <div className="wizard-modal">
        <div className="wizard-header">
          <h2>Create New Workspace</h2>
          <button className="wizard-close-btn" onClick={handleClose}>
            ×
          </button>
        </div>

        {/* Progress stepper */}
        <div className="wizard-stepper">
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              className={`wizard-step ${currentStep >= step ? 'active' : ''} ${
                currentStep === step ? 'current' : ''
              }`}
            >
              <div className="step-number">{step}</div>
              <div className="step-label">
                {step === 1 && 'Query Setup'}
                {step === 2 && 'Test Values'}
                {step === 3 && 'Data Setup'}
                {step === 4 && 'Summary'}
              </div>
            </div>
          ))}
        </div>

        <div className="wizard-content">
          {/* Step 1: Query input */}
          {currentStep === 1 && (
            <div className="wizard-step-content">
              <h3>Step 1: Query Setup</h3>
              
              <div className="form-group">
                <label htmlFor="workspaceName">
                  Workspace Name <span className="optional">(optional)</span>
                </label>
                <input
                  id="workspaceName"
                  type="text"
                  value={formData.workspaceName}
                  onChange={(e) => updateFormData({ workspaceName: e.target.value })}
                  placeholder="Enter workspace name"
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label htmlFor="selectionQuery">
                  Selection Query <span className="required">*</span>
                </label>
                <div className="help-text">
                  Enter your SQL query. You can include WITH clauses if needed.
                </div>
                <textarea
                  id="selectionQuery"
                  value={formData.selectionQuery}
                  onChange={(e) => updateFormData({ selectionQuery: e.target.value })}
                  placeholder="SELECT * FROM table WHERE condition..."
                  className={`form-textarea ${errors.selectionQuery ? 'error' : ''}`}
                  rows={8}
                />
                {errors.selectionQuery && (
                  <div className="error-message">{errors.selectionQuery}</div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Test values input */}
          {currentStep === 2 && (
            <div className="wizard-step-content">
              <h3>Step 2: Test Values Setup</h3>
              
              <div className="form-group">
                <label htmlFor="expectedValues">
                  Expected Values <span className="optional">(optional)</span>
                </label>
                <div className="help-text">Please enter in TSV format (tab-separated values only, no headers)</div>
                <textarea
                  id="expectedValues"
                  value={formData.expectedValues}
                  onChange={(e) => updateFormData({ expectedValues: e.target.value })}
                  placeholder="value1&#9;value2&#9;value3&#10;value4&#9;value5&#9;value6"
                  className="form-textarea"
                  rows={6}
                />
              </div>

              <div className="form-group">
                <label htmlFor="actualValues">
                  Actual Values <span className="optional">(optional)</span>
                </label>
                <div className="help-text">Please enter in TSV format (tab-separated values only, no headers)</div>
                <textarea
                  id="actualValues"
                  value={formData.actualValues}
                  onChange={(e) => updateFormData({ actualValues: e.target.value })}
                  placeholder="value1&#9;value2&#9;value3&#10;value4&#9;value5&#9;value6"
                  className="form-textarea"
                  rows={6}
                />
              </div>
            </div>
          )}

          {/* Step 3: Data Setup with CopyPrompt */}
          {currentStep === 3 && (
            <div className="wizard-step-content">
              <h3>Step 3: Data Setup</h3>
              
              <div className="form-group">
                <label htmlFor="withClause">
                  WITH Clause Data <span className="optional">(optional)</span>
                </label>
                <div className="help-text">Please enter test data in WITH clause format</div>
                <textarea
                  id="withClause"
                  value={formData.withClause}
                  onChange={(e) => updateFormData({ withClause: e.target.value })}
                  placeholder="test_table AS (&#10;  SELECT 'value1' as column1, 'value2' as column2&#10;  UNION ALL&#10;  SELECT 'value3' as column1, 'value4' as column2&#10;)"
                  className="form-textarea"
                  rows={8}
                />
              </div>

              {/* Copy Prompt Section */}
              <div className="copy-prompt-section">
                <h4>AI-Assisted Data Generation</h4>
                <div className="help-text">You can also use AI to create mock data. Use the generated prompt with your preferred AI assistant (ChatGPT, Claude, etc.)</div>
                
                <div className="form-group">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={useSchemaCollector}
                      onChange={(e) => setUseSchemaCollector(e.target.checked)}
                      className="w-4 h-4 rounded border border-dark-border-primary bg-dark-background checked:bg-primary-600"
                    />
                    Use Schema Collector
                  </label>
                </div>
                
                <button
                  onClick={copyPrompt}
                  disabled={!formData.selectionQuery.trim()}
                  className="btn btn-primary w-full"
                  title="Copy AI prompt to clipboard for generating mock data"
                >
                  📋 Copy AI Prompt
                  {copyPromptStatus && (
                    <span className="text-xs opacity-80 ml-2">({copyPromptStatus})</span>
                  )}
                </button>
                
                {errors.copyPrompt && (
                  <div className="error-message">{errors.copyPrompt}</div>
                )}
                
                {/* Usage Hint */}
                <div className="text-xs text-dark-text-muted bg-dark-primary p-3 rounded mt-3">
                  💡 <strong>How to use:</strong>
                  <ol className="mt-2 ml-4 space-y-1">
                    <li>1. Click "Copy AI Prompt" to copy the prompt to your clipboard</li>
                    <li>2. Paste it into ChatGPT, Claude, or your preferred AI assistant</li>
                    <li>3. Copy the generated WITH clause from AI response</li>
                    <li>4. Paste it back into the textarea above</li>
                  </ol>
                  {formData.actualValues && formData.actualValues.trim() && (
                    <div className="mt-2 text-green-400">
                      ✨ The prompt will include your actual values as reference data for more realistic results.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Configuration Summary */}
          {currentStep === 4 && (
            <div className="wizard-step-content">
              <h3>Step 4: Configuration Summary</h3>
              
              {/* Final confirmation preview */}
              <div className="preview-section">
                <h4>Review Your Configuration</h4>
                <div className="preview-item">
                  <strong>Workspace Name:</strong> {formData.workspaceName || '(auto-generated)'}
                </div>
                <div className="preview-item">
                  <strong>Selection Query:</strong> {formData.selectionQuery ? 'configured' : '(not set)'}
                  {formData.selectionQuery && (
                    <div className="text-xs text-dark-text-secondary mt-1 pl-4 border-l-2 border-primary-600">
                      {formData.selectionQuery.substring(0, 100)}{formData.selectionQuery.length > 100 ? '...' : ''}
                    </div>
                  )}
                </div>
                <div className="preview-item">
                  <strong>Expected Values:</strong> {formData.expectedValues ? 'configured' : '(not set)'}
                  {formData.expectedValues && (
                    <div className="text-xs text-dark-text-secondary mt-1">
                      {formData.expectedValues.split('\n').length} rows configured
                    </div>
                  )}
                </div>
                <div className="preview-item">
                  <strong>Actual Values:</strong> {formData.actualValues ? 'configured' : '(not set)'}
                  {formData.actualValues && (
                    <div className="text-xs text-dark-text-secondary mt-1">
                      {formData.actualValues.split('\n').length} rows configured
                    </div>
                  )}
                </div>
                <div className="preview-item">
                  <strong>WITH Clause Data:</strong> {formData.withClause ? 'configured' : '(not set)'}
                  {formData.withClause && (
                    <div className="text-xs text-dark-text-secondary mt-1 pl-4 border-l-2 border-primary-600">
                      {formData.withClause.substring(0, 100)}{formData.withClause.length > 100 ? '...' : ''}
                    </div>
                  )}
                </div>
              </div>

              {/* TSV Validation Section */}
              {formData.expectedValues && formData.expectedValues.trim() && (
                <div className="preview-section">
                  <h4>Bug Reproduction Validation</h4>
                  <div className="text-sm text-dark-text-muted mb-3">
                    Verify that your SQL query can reproduce the current bug by comparing query results with actual (buggy) values.
                  </div>
                  
                  <button
                    onClick={validateTsvResults}
                    disabled={validationResult.isValidating}
                    className="btn btn-primary mb-4"
                    title="Execute query and verify it reproduces the actual buggy results"
                  >
                    {validationResult.isValidating ? '🔄 Validating...' : '🧪 Validate Bug Reproduction'}
                  </button>

                  {/* Validation Results */}
                  {(validationResult.success !== undefined || validationResult.error) && (
                    <div className={`p-3 rounded border ${
                      validationResult.success 
                        ? 'bg-green-900/20 border-green-500 text-green-400'
                        : 'bg-red-900/20 border-red-500 text-red-400'
                    }`}>
                      {validationResult.success ? (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">✅</span>
                            <strong>Bug Reproduction Successful!</strong>
                          </div>
                          <div className="text-sm">
                            All {validationResult.matchedRows} rows matched the actual buggy results. Your SQL query correctly reproduces the issue!
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-lg">⚠️</span>
                            <strong>Bug Reproduction Failed</strong>
                          </div>
                          <pre className="text-sm whitespace-pre-wrap bg-dark-bg-secondary p-3 rounded border border-dark-border text-left overflow-auto max-h-64">
                            {validationResult.error}
                          </pre>
                          {validationResult.matchedRows !== undefined && (
                            <div className="text-sm mt-1">
                              Matched: {validationResult.matchedRows}/{formData.expectedValues.split('\n').length} rows
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-xs text-dark-text-muted mt-3 italic">
                    💡 Validation failure doesn't prevent workspace creation - you can continue to create the workspace.
                  </div>
                </div>
              )}

              <div className="text-sm text-dark-text-muted bg-dark-primary p-3 rounded mt-4">
                ✅ Ready to create your workspace with the configured settings above.
              </div>
            </div>
          )}
        </div>

        {/* Footer (navigation buttons) */}
        <div className="wizard-footer">
          <div className="wizard-buttons">
            <button
              className="btn btn-secondary"
              onClick={handleClose}
            >
              Cancel
            </button>
            
            <div className="nav-buttons">
              {currentStep > 1 && (
                <button
                  className="btn btn-outline"
                  onClick={handlePrev}
                >
                  Back
                </button>
              )}
              
              {currentStep < 4 ? (
                <button
                  className="btn btn-primary"
                  onClick={handleNext}
                  disabled={currentStep === 1 && !formData.selectionQuery.trim()}
                >
                  Next
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={handleComplete}
                >
                  Create
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};