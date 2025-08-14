import React from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';
import { UseWizardValidationReturn } from './useWizardValidation';

interface WizardStep4Props {
  formData: WizardFormData;
  validationUtils: UseWizardValidationReturn;
}

export const WizardStep4: React.FC<WizardStep4Props> = ({
  formData,
  validationUtils
}) => {
  const { validationResult, validateTsvResults } = validationUtils;

  return (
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
            onClick={() => validateTsvResults(formData)}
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
        </div>
      )}
    </div>
  );
};