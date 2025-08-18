import React from 'react';
import { WorkspaceEntity } from '@core/entities/workspace';
import { ThemeToggle } from '../ThemeToggle';

interface HeaderRightSectionProps {
  onToggleRightSidebar: () => void;
  rightSidebarVisible: boolean;
  onNewWorkspace: () => void;
  onOpenFile: () => void;
  onWorkspaceSave?: () => void;
  onViewFinalSql: () => void;
  currentWorkspace?: WorkspaceEntity | null;
  isCreating: boolean;
}

export const HeaderRightSection: React.FC<HeaderRightSectionProps> = ({
  onToggleRightSidebar,
  rightSidebarVisible,
  onNewWorkspace,
  onOpenFile,
  onWorkspaceSave,
  onViewFinalSql,
  currentWorkspace,
  isCreating
}) => {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center bg-dark-hover rounded">
        <button
          onClick={onNewWorkspace}
          className="px-3 py-1 bg-primary-600 text-white rounded-l hover:bg-primary-700 transition-colors text-sm font-medium"
          title="New Workspace"
          disabled={isCreating}
        >
          {isCreating ? 'Creating...' : 'New'}
        </button>
        <button
          onClick={onOpenFile}
          className="px-3 py-1 bg-primary-600 text-white rounded-r hover:bg-primary-700 transition-colors text-sm font-medium border-l border-primary-700"
          title="Open SQL File"
        >
          Open
        </button>
      </div>
      
      <button
        onClick={onWorkspaceSave}
        disabled={!currentWorkspace}
        className="px-3 py-1 bg-dark-hover text-dark-text-primary rounded hover:bg-dark-active transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        title="Save Workspace as JSON (Ctrl+Shift+W)"
      >
        Save Workspace
      </button>
      
      <button
        onClick={onViewFinalSql}
        disabled={!currentWorkspace}
        className="px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        title="View Final SQL (Production Ready)"
      >
        View Final SQL
      </button>
      
      <div className="w-px h-6 bg-dark-border-primary mx-2"></div>
      
      <ThemeToggle />
      
      <button
        onClick={onToggleRightSidebar}
        className="px-2 py-1 bg-dark-hover text-dark-text-primary rounded hover:bg-dark-active transition-colors text-sm"
        title="Toggle Right Sidebar"
      >
        {rightSidebarVisible ? '⟩' : '⟨'}
      </button>
    </div>
  );
};