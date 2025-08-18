/**
 * Custom hooks for AppContext
 * Provides convenient access to app state and actions
 */

import { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import type { AppState, AppAction } from '../context/AppContext';
import { WorkspaceEntity } from '@core/entities/workspace';
import type { editor } from 'monaco-editor';

type UIState = AppState['ui'];

interface AppContextType {
  readonly state: AppState;
  readonly dispatch: React.Dispatch<AppAction>;
}

/**
 * Hook to access the full app context
 */
export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  
  return context;
};

/**
 * Hook to access workspace state and actions
 */
export const useWorkspace = () => {
  const { state, dispatch } = useAppContext();
  
  return {
    // State
    workspace: state.workspace.workspace,
    isLoading: state.workspace.isLoading,
    error: state.workspace.error,
    isCreating: state.workspace.isCreating,
    createError: state.workspace.createError,
    
    // Actions
    loadWorkspace: (workspace: WorkspaceEntity) => 
      dispatch({ type: 'WORKSPACE_LOADED', payload: workspace }),
    
    setLoading: () => 
      dispatch({ type: 'WORKSPACE_LOADING' }),
    
    setError: (error: string) => 
      dispatch({ type: 'WORKSPACE_ERROR', payload: error }),
    
    clearWorkspace: () => 
      dispatch({ type: 'WORKSPACE_CLEAR' }),
    
    startCreateWorkspace: () => 
      dispatch({ type: 'WORKSPACE_CREATE_START' }),
    
    createWorkspaceSuccess: (workspace: WorkspaceEntity) => 
      dispatch({ type: 'WORKSPACE_CREATE_SUCCESS', payload: workspace }),
    
    createWorkspaceError: (error: string) => 
      dispatch({ type: 'WORKSPACE_CREATE_ERROR', payload: error }),
  };
};

/**
 * Hook to access editor state and actions
 */
export const useEditor = () => {
  const { state, dispatch } = useAppContext();
  
  return {
    // State
    editorRef: state.editor.editorRef,
    content: state.editor.content,
    cursorPosition: state.editor.cursorPosition,
    
    // Actions
    setEditorRef: (ref: editor.IStandaloneCodeEditor | null) => 
      dispatch({ type: 'EDITOR_SET_REF', payload: ref }),
    
    updateContent: (content: string) => 
      dispatch({ type: 'EDITOR_UPDATE_CONTENT', payload: content }),
    
    updateCursor: (position: { line: number; column: number }) => 
      dispatch({ type: 'EDITOR_UPDATE_CURSOR', payload: position }),
  };
};

/**
 * Hook to access UI state and actions
 */
export const useUI = () => {
  const { state, dispatch } = useAppContext();
  
  return {
    // State
    sidebarOpen: state.ui.sidebarOpen,
    theme: state.ui.theme,
    panelSizes: state.ui.panelSizes,
    
    // Actions
    toggleSidebar: () => 
      dispatch({ type: 'UI_TOGGLE_SIDEBAR' }),
    
    setTheme: (theme: 'light' | 'dark') => 
      dispatch({ type: 'UI_SET_THEME', payload: theme }),
    
    updatePanelSize: (panel: string, size: number) => 
      dispatch({ 
        type: 'UI_UPDATE_PANEL_SIZE', 
        payload: { panel: panel as keyof UIState['panelSizes'], size } 
      }),
  };
};