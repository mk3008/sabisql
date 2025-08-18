import { useState, useCallback } from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';

// Wizard step type definition
type WizardStep = 1 | 2 | 3 | 4;

export interface UseWizardStateReturn {
  // Current step
  currentStep: WizardStep;
  setCurrentStep: (step: WizardStep) => void;
  
  // Form data
  formData: WizardFormData;
  setFormData: (data: WizardFormData) => void;
  updateFormData: (updates: Partial<WizardFormData>) => void;
  
  // Form errors
  errors: Record<string, string>;
  setErrors: (errors: Record<string, string>) => void;
  clearError: (field: string) => void;
  
  // Navigation
  handleNext: (validateStep: (step: WizardStep, formData: WizardFormData) => boolean) => void;
  handlePrev: () => void;
  handleComplete: (
    validateStep: (step: WizardStep, formData: WizardFormData) => boolean,
    onComplete: (formData: WizardFormData) => void
  ) => void;
  handleReset: () => void;
}

const initialFormData: WizardFormData = {
  workspaceName: '',
  selectionQuery: '',
  expectedValues: '',
  actualValues: '',
  withClause: ''
};

export const useWizardState = (): UseWizardStateReturn => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [formData, setFormData] = useState<WizardFormData>(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Function to update form data and clear related errors
  const updateFormData = useCallback((updates: Partial<WizardFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
    
    // Clear errors for updated fields
    const newErrors = { ...errors };
    Object.keys(updates).forEach(key => {
      delete newErrors[key];
    });
    setErrors(newErrors);
  }, [errors]);

  // Clear specific error
  const clearError = useCallback((field: string) => {
    const newErrors = { ...errors };
    delete newErrors[field];
    setErrors(newErrors);
  }, [errors]);

  // Move to next step
  const handleNext = useCallback((validateStep: (step: WizardStep, formData: WizardFormData) => boolean) => {
    const newErrors: Record<string, string> = {};

    // Validate current step using external validator
    if (!validateStep(currentStep, formData)) {
      // Validation failed, use basic validation fallback
      if (currentStep === 1) {
        if (!formData.selectionQuery.trim()) {
          newErrors.selectionQuery = 'Selection query is required';
        }
      }
    }

    setErrors(newErrors);
    
    if (Object.keys(newErrors).length === 0) {
      if (currentStep < 4) {
        setCurrentStep((prev) => (prev + 1) as WizardStep);
      }
    }
  }, [currentStep, formData]);

  // Go back to previous step
  const handlePrev = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as WizardStep);
    }
  }, [currentStep]);

  // Complete wizard processing
  const handleComplete = useCallback((
    validateStep: (step: WizardStep, formData: WizardFormData) => boolean,
    onComplete: (formData: WizardFormData) => void
  ) => {
    const newErrors: Record<string, string> = {};
    
    // Final validation using external validator
    if (!validateStep(4, formData)) {
      // Validation failed, use basic validation fallback
      if (!formData.selectionQuery.trim()) {
        newErrors.selectionQuery = 'Selection query is required';
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onComplete(formData);
    }
  }, [formData]);

  // Reset wizard to initial state
  const handleReset = useCallback(() => {
    setCurrentStep(1);
    setFormData(initialFormData);
    setErrors({});
  }, []);

  return {
    // Current step
    currentStep,
    setCurrentStep,
    
    // Form data
    formData,
    setFormData,
    updateFormData,
    
    // Form errors
    errors,
    setErrors,
    clearError,
    
    // Navigation
    handleNext,
    handlePrev,
    handleComplete,
    handleReset
  };
};