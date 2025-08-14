import React from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';
import { UseWizardPromptReturn } from './useWizardPrompt';

interface WizardStep3Props {
  formData: WizardFormData;
  updateFormData: (updates: Partial<WizardFormData>) => void;
  errors: Record<string, string>;
  promptUtils: UseWizardPromptReturn;
}

export const WizardStep3: React.FC<WizardStep3Props> = ({
  formData,
  updateFormData,
  errors,
  promptUtils
}) => {
  return (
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
              checked={promptUtils.useSchemaCollector}
              onChange={(e) => promptUtils.setUseSchemaCollector(e.target.checked)}
              className="w-4 h-4 rounded border border-dark-border-primary bg-dark-background checked:bg-primary-600"
            />
            Use Schema Collector
          </label>
        </div>
        
        <button
          onClick={() => promptUtils.copyPrompt(formData)}
          disabled={!formData.selectionQuery.trim()}
          className="btn btn-primary w-full"
          title="Copy AI prompt to clipboard for generating mock data"
        >
          📋 Copy AI Prompt
          {promptUtils.copyPromptStatus && (
            <span className="text-xs opacity-80 ml-2">({promptUtils.copyPromptStatus})</span>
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
  );
};