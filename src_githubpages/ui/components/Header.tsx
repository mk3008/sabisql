import React from 'react';
import { WorkspaceEntity } from '@core/entities/workspace';
import { HeaderLeftSection } from './header/HeaderLeftSection';
import { HeaderRightSection } from './header/HeaderRightSection';
import { HeaderDialogs } from './header/HeaderDialogs';
import { useHeaderActions } from './header/useHeaderActions';

interface HeaderProps {
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  leftSidebarVisible: boolean;
  rightSidebarVisible: boolean;
  onFileOpen?: (file: File) => Promise<void>;  
  onWorkspaceCreated?: (workspace: WorkspaceEntity) => void;
  onWorkspaceSave?: () => void;
  onViewFinalSql?: () => Promise<{ sql: string; error?: string }>;
  currentWorkspace?: WorkspaceEntity | null;
  isDemo?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleLeftSidebar,
  onToggleRightSidebar,
  leftSidebarVisible,
  rightSidebarVisible,
  onFileOpen,
  onWorkspaceCreated,
  onWorkspaceSave,
  onViewFinalSql,
  currentWorkspace,
  isDemo
}) => {
  const {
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
  } = useHeaderActions({
    onWorkspaceCreated,
    onWorkspaceSave,
    onViewFinalSql,
    currentWorkspace
  });

  return (
    <header className="bg-dark-tertiary border-b border-dark-border-primary px-4 py-3 flex items-center justify-between h-header">
      {/* Left Section */}
      <HeaderLeftSection
        onToggleLeftSidebar={onToggleLeftSidebar}
        leftSidebarVisible={leftSidebarVisible}
        isDemo={isDemo}
      />

      {/* Center Section - Empty */}
      <div className="flex items-center gap-4">
        {/* Workspace name display removed */}
      </div>

      {/* Right Section */}
      <HeaderRightSection
        onToggleRightSidebar={onToggleRightSidebar}
        rightSidebarVisible={rightSidebarVisible}
        onNewWorkspace={openNewWorkspaceWizard}
        onOpenFile={openFileOpenDialog}
        onWorkspaceSave={onWorkspaceSave}
        onViewFinalSql={handleViewFinalSql}
        currentWorkspace={currentWorkspace}
        isCreating={isCreating}
      />

      {/* Dialogs */}
      <HeaderDialogs
        showNewWorkspaceWizard={showNewWorkspaceWizard}
        onCloseNewWorkspaceWizard={closeNewWorkspaceWizard}
        onWizardComplete={handleWizardComplete}
        showFileOpenDialog={showFileOpenDialog}
        onCloseFileOpenDialog={closeFileOpenDialog}
        onFileOpen={onFileOpen}
        onWorkspaceCreated={onWorkspaceCreated}
        showFinalSqlDialog={showFinalSqlDialog}
        onCloseFinalSqlDialog={closeFinalSqlDialog}
        finalSqlData={finalSqlData}
      />
    </header>
  );
};