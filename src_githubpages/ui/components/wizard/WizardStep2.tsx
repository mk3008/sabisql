import React from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';

interface WizardStep2Props {
  formData: WizardFormData;
  updateFormData: (updates: Partial<WizardFormData>) => void;
  errors: Record<string, string>;
}

export const WizardStep2: React.FC<WizardStep2Props> = ({
  formData,
  updateFormData
}) => {
  return (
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
  );
};