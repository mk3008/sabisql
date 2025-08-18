import React from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';

interface WizardStep1Props {
  formData: WizardFormData;
  updateFormData: (updates: Partial<WizardFormData>) => void;
  errors: Record<string, string>;
}

export const WizardStep1: React.FC<WizardStep1Props> = ({
  formData,
  updateFormData,
  errors
}) => {
  return (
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
  );
};