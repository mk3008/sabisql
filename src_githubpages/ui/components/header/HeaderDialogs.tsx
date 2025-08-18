import React from 'react';
import { NewWorkspaceWizard, WizardFormData } from '../NewWorkspaceWizard';
import { FileOpenDialog } from '../FileOpenDialog';
import { FinalSqlDialog } from '../FinalSqlDialog';
import { WorkspaceEntity } from '@core/entities/workspace';

interface HeaderDialogsProps {
  // New Workspace Wizard
  showNewWorkspaceWizard: boolean;
  onCloseNewWorkspaceWizard: () => void;
  onWizardComplete: (formData: WizardFormData) => Promise<void>;
  
  // File Open Dialog
  showFileOpenDialog: boolean;
  onCloseFileOpenDialog: () => void;
  onFileOpen?: (file: File) => Promise<void>;
  onWorkspaceCreated?: (workspace: WorkspaceEntity) => void;
  
  // Final SQL Dialog
  showFinalSqlDialog: boolean;
  onCloseFinalSqlDialog: () => void;
  finalSqlData: {
    sql: string;
    error: string;
    isLoading: boolean;
  };
}

export const HeaderDialogs: React.FC<HeaderDialogsProps> = ({
  showNewWorkspaceWizard,
  onCloseNewWorkspaceWizard,
  onWizardComplete,
  showFileOpenDialog,
  onCloseFileOpenDialog,
  onFileOpen,
  onWorkspaceCreated,
  showFinalSqlDialog,
  onCloseFinalSqlDialog,
  finalSqlData
}) => {
  return (
    <>
      <NewWorkspaceWizard
        isOpen={showNewWorkspaceWizard}
        onClose={onCloseNewWorkspaceWizard}
        onComplete={onWizardComplete}
      />
      
      <FileOpenDialog
        isOpen={showFileOpenDialog}
        onClose={onCloseFileOpenDialog}
        onFileOpen={onFileOpen}
        onWorkspaceOpen={async (workspaceData) => {
          if (onWorkspaceCreated) {
            // Convert unknown JSON data to WorkspaceEntity
            try {
              const workspace = WorkspaceEntity.fromJSON(workspaceData as Record<string, unknown>);
              onWorkspaceCreated(workspace);
            } catch (error) {
              console.error('Failed to convert workspace data:', error);
            }
          }
        }}
      />
      
      <FinalSqlDialog
        isOpen={showFinalSqlDialog}
        onClose={onCloseFinalSqlDialog}
        finalSql={finalSqlData.sql}
        isLoading={finalSqlData.isLoading}
        error={finalSqlData.error}
      />
    </>
  );
};