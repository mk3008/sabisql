/**
 * Custom hook for workspace creation with wizard integration
 */

import { useCallback } from 'react';
import { useWorkspace } from './useAppContext';
import { createWorkspace, CreateWorkspaceParams } from '@core/services/workspace-service';
import type { WizardFormData } from '../components/NewWorkspaceWizard';

export const useWorkspaceCreation = () => {
  const {
    isCreating,
    createError,
    startCreateWorkspace,
    createWorkspaceSuccess,
    createWorkspaceError,
  } = useWorkspace();

  /**
   * Create workspace from wizard form data
   */
  const createFromWizard = useCallback(async (wizardData: WizardFormData) => {
    startCreateWorkspace();

    try {
      // Convert wizard data to service parameters
      const params: CreateWorkspaceParams = {
        name: wizardData.workspaceName || 'Untitled Workspace',
        sql: wizardData.selectionQuery,
        expectedValues: wizardData.expectedValues || undefined,
        actualValues: wizardData.actualValues || undefined,
        withClause: wizardData.withClause || undefined,
      };

      // Create workspace using the service
      const workspaceEntity = await createWorkspace(params);
      
      // Return the WorkspaceEntity directly for UI use
      const workspace = workspaceEntity.toWorkspaceInterface();
      createWorkspaceSuccess(workspace);
      
      return { success: true, workspaceEntity };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      createWorkspaceError(errorMessage);
      
      return { success: false, error: errorMessage };
    }
  }, [startCreateWorkspace, createWorkspaceSuccess, createWorkspaceError]);

  /**
   * Create workspace with simplified parameters
   */
  const createSimple = useCallback(async (name: string, query: string) => {
    const wizardData: WizardFormData = {
      workspaceName: name,
      selectionQuery: query,
      expectedValues: '',
      actualValues: '',
      withClause: '',
    };

    return createFromWizard(wizardData);
  }, [createFromWizard]);

  return {
    // State
    isCreating,
    createError,
    
    // Actions
    createFromWizard,
    createSimple,
  };
};