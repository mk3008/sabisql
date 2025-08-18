import { useState, useCallback, useEffect } from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';
import { WorkspaceEntity } from '@core/entities/workspace';
import { useWorkspaceCreation } from '../../hooks/useWorkspaceCreation';

interface UseHeaderActionsProps {
  onWorkspaceCreated?: (workspace: WorkspaceEntity) => void;
  onWorkspaceSave?: () => void;
  onViewFinalSql?: () => Promise<{ sql: string; error?: string }>;
  currentWorkspace?: WorkspaceEntity | null;
}

export interface UseHeaderActionsReturn {
  // Dialog states
  showNewWorkspaceWizard: boolean;
  showFileOpenDialog: boolean;
  showFinalSqlDialog: boolean;
  finalSqlData: {
    sql: string;
    error: string;
    isLoading: boolean;
  };
  
  // Workspace creation
  isCreating: boolean;
  
  // Dialog actions
  openNewWorkspaceWizard: () => void;
  closeNewWorkspaceWizard: () => void;
  openFileOpenDialog: () => void;
  closeFileOpenDialog: () => void;
  closeFinalSqlDialog: () => void;
  
  // Business actions
  handleWizardComplete: (formData: WizardFormData) => Promise<void>;
  handleViewFinalSql: () => Promise<void>;
}

export const useHeaderActions = ({
  onWorkspaceCreated,
  onWorkspaceSave,
  onViewFinalSql,
  currentWorkspace
}: UseHeaderActionsProps): UseHeaderActionsReturn => {
  // Dialog states
  const [showNewWorkspaceWizard, setShowNewWorkspaceWizard] = useState(false);
  const [showFileOpenDialog, setShowFileOpenDialog] = useState(false);
  const [showFinalSqlDialog, setShowFinalSqlDialog] = useState(false);
  const [finalSqlData, setFinalSqlData] = useState({ sql: '', error: '', isLoading: false });

  // Use workspace creation hook
  const { createFromWizard, isCreating } = useWorkspaceCreation();

  // Dialog actions
  const openNewWorkspaceWizard = useCallback(() => {
    setShowNewWorkspaceWizard(true);
  }, []);

  const closeNewWorkspaceWizard = useCallback(() => {
    setShowNewWorkspaceWizard(false);
  }, []);

  const openFileOpenDialog = useCallback(() => {
    setShowFileOpenDialog(true);
  }, []);

  const closeFileOpenDialog = useCallback(() => {
    setShowFileOpenDialog(false);
  }, []);

  const closeFinalSqlDialog = useCallback(() => {
    setShowFinalSqlDialog(false);
  }, []);

  // Business actions
  const handleWizardComplete = useCallback(async (formData: WizardFormData) => {
    try {
      const result = await createFromWizard(formData);
      
      if (result.success && result.workspaceEntity && onWorkspaceCreated) {
        // Pass the WorkspaceEntity directly to the callback
        onWorkspaceCreated(result.workspaceEntity);
        setShowNewWorkspaceWizard(false);
      }
    } catch (error) {
      console.error('Failed to create workspace from wizard:', error);
    }
  }, [createFromWizard, onWorkspaceCreated]);

  const handleViewFinalSql = useCallback(async () => {
    if (!currentWorkspace || !onViewFinalSql) return;

    setFinalSqlData({ sql: '', error: '', isLoading: true });
    setShowFinalSqlDialog(true);

    try {
      const result = await onViewFinalSql();
      setFinalSqlData({ 
        sql: result.sql, 
        error: result.error || '', 
        isLoading: false 
      });
    } catch (error) {
      setFinalSqlData({ 
        sql: '', 
        error: error instanceof Error ? error.message : 'Unknown error occurred', 
        isLoading: false 
      });
    }
  }, [currentWorkspace, onViewFinalSql]);

  // Keyboard shortcut for Save Workspace (Ctrl+Shift+W)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'W') {
        e.preventDefault();
        if (currentWorkspace && onWorkspaceSave) {
          onWorkspaceSave();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [currentWorkspace, onWorkspaceSave]);

  return {
    // States
    showNewWorkspaceWizard,
    showFileOpenDialog,
    showFinalSqlDialog,
    finalSqlData,
    isCreating,
    
    // Dialog actions
    openNewWorkspaceWizard,
    closeNewWorkspaceWizard,
    openFileOpenDialog,
    closeFileOpenDialog,
    closeFinalSqlDialog,
    
    // Business actions
    handleWizardComplete,
    handleViewFinalSql
  };
};