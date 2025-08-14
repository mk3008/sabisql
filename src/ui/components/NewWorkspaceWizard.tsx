import React from 'react';
import './NewWorkspaceWizard.css';
import {
  WizardStep1,
  WizardStep2,
  WizardStep3,
  WizardStep4,
  useWizardState,
  useWizardPrompt,
  useWizardValidation
} from './wizard';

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

export const NewWorkspaceWizard: React.FC<NewWorkspaceWizardProps> = ({
  isOpen,
  onClose,
  onComplete
}) => {
  // Use extracted hooks for state management
  const wizardState = useWizardState();
  const promptUtils = useWizardPrompt();
  const validationUtils = useWizardValidation();

  const { currentStep, formData, errors, handleNext, handlePrev, handleReset } = wizardState;

  // Handle wizard completion
  const handleWizardComplete = () => {
    wizardState.handleComplete(
      validationUtils.validateStep,
      (formData: WizardFormData) => {
        onComplete(formData);
        handleReset();
      }
    );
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
          {currentStep === 1 && (
            <WizardStep1
              formData={formData}
              updateFormData={wizardState.updateFormData}
              errors={errors}
            />
          )}
          
          {currentStep === 2 && (
            <WizardStep2
              formData={formData}
              updateFormData={wizardState.updateFormData}
              errors={errors}
            />
          )}
          
          {currentStep === 3 && (
            <WizardStep3
              formData={formData}
              updateFormData={wizardState.updateFormData}
              errors={errors}
              promptUtils={promptUtils}
            />
          )}
          
          {currentStep === 4 && (
            <>
              <WizardStep4
                formData={formData}
                validationUtils={validationUtils}
              />
              
              {/* Ready to create message */}
              <div className="text-sm text-dark-text-muted bg-dark-primary p-3 rounded mt-4">
                ✅ Ready to create your workspace with the configured settings above.
              </div>
              
              {/* Validation failure hint */}
              {validationUtils.validationResult.success === false && (
                <div className="text-xs text-dark-text-muted mt-3 italic">
                  💡 Validation failure doesn't prevent workspace creation - you can continue to create the workspace.
                </div>
              )}
            </>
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
                  onClick={() => handleNext(validationUtils.validateStep)}
                  disabled={currentStep === 1 && !formData.selectionQuery.trim()}
                >
                  Next
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={handleWizardComplete}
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