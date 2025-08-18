/**
 * AppContext - Unified Global State Management
 * Functional programming approach with combined reducers
 */

import React, { createContext } from 'react';
import { WorkspaceEntity } from '@core/entities/workspace';
import type { editor } from 'monaco-editor';

// ============================================================================
// State Types
// ============================================================================

interface WorkspaceState {
  readonly workspace: WorkspaceEntity | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly isCreating: boolean;
  readonly createError: string | null;
}

interface EditorState {
  readonly editorRef: editor.IStandaloneCodeEditor | null;
  readonly content: string;
  readonly cursorPosition: { line: number; column: number };
}

interface UIState {
  readonly sidebarOpen: boolean;
  readonly theme: 'light' | 'dark';
  readonly panelSizes: {
    readonly sidebar: number;
    readonly editor: number;
    readonly output: number;
  };
}

// Combined app state
export interface AppState {
  readonly workspace: WorkspaceState;
  readonly editor: EditorState;
  readonly ui: UIState;
}

// ============================================================================
// Action Types
// ============================================================================

type WorkspaceAction =
  | { type: 'WORKSPACE_LOADING' }
  | { type: 'WORKSPACE_LOADED'; payload: WorkspaceEntity }
  | { type: 'WORKSPACE_ERROR'; payload: string }
  | { type: 'WORKSPACE_CLEAR' }
  | { type: 'WORKSPACE_CREATE_START' }
  | { type: 'WORKSPACE_CREATE_SUCCESS'; payload: WorkspaceEntity }
  | { type: 'WORKSPACE_CREATE_ERROR'; payload: string };

type EditorAction =
  | { type: 'EDITOR_SET_REF'; payload: editor.IStandaloneCodeEditor | null }
  | { type: 'EDITOR_UPDATE_CONTENT'; payload: string }
  | { type: 'EDITOR_UPDATE_CURSOR'; payload: { line: number; column: number } };

type UIAction =
  | { type: 'UI_TOGGLE_SIDEBAR' }
  | { type: 'UI_SET_THEME'; payload: 'light' | 'dark' }
  | { type: 'UI_UPDATE_PANEL_SIZE'; payload: { panel: keyof UIState['panelSizes']; size: number } };

export type AppAction = WorkspaceAction | EditorAction | UIAction;

// ============================================================================
// Initial State
// ============================================================================

export const initialAppState: AppState = {
  workspace: {
    workspace: null,
    isLoading: false,
    error: null,
    isCreating: false,
    createError: null,
  },
  editor: {
    editorRef: null,
    content: '',
    cursorPosition: { line: 1, column: 1 },
  },
  ui: {
    sidebarOpen: true,
    theme: 'dark', // Default to dark theme for SQL editing
    panelSizes: {
      sidebar: 250,
      editor: 600,
      output: 350,
    },
  },
};

// ============================================================================
// Reducers (Pure Functions)
// ============================================================================

// Workspace reducer
const workspaceReducer = (state: WorkspaceState, action: AppAction): WorkspaceState => {
  switch (action.type) {
    case 'WORKSPACE_LOADING':
      return { ...state, isLoading: true, error: null };
    
    case 'WORKSPACE_LOADED':
      return { 
        ...state, 
        workspace: action.payload, 
        isLoading: false, 
        error: null 
      };
    
    case 'WORKSPACE_ERROR':
      return { ...state, isLoading: false, error: action.payload };
    
    case 'WORKSPACE_CLEAR':
      return { 
        ...state, 
        workspace: null, 
        isLoading: false, 
        error: null 
      };

    case 'WORKSPACE_CREATE_START':
      return { 
        ...state, 
        isCreating: true, 
        createError: null 
      };

    case 'WORKSPACE_CREATE_SUCCESS':
      return {
        ...state,
        workspace: action.payload,
        isCreating: false,
        createError: null
      };

    case 'WORKSPACE_CREATE_ERROR':
      return {
        ...state,
        isCreating: false,
        createError: action.payload
      };
    
    default:
      return state;
  }
};

// Editor reducer
const editorReducer = (state: EditorState, action: AppAction): EditorState => {
  switch (action.type) {
    case 'EDITOR_SET_REF':
      return {
        ...state,
        editorRef: action.payload,
        content: action.payload ? action.payload.getValue() : '',
      };
    
    case 'EDITOR_UPDATE_CONTENT':
      return { ...state, content: action.payload };
    
    case 'EDITOR_UPDATE_CURSOR':
      return { ...state, cursorPosition: action.payload };
    
    default:
      return state;
  }
};

// UI reducer
const uiReducer = (state: UIState, action: AppAction): UIState => {
  switch (action.type) {
    case 'UI_TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    
    case 'UI_SET_THEME':
      return { ...state, theme: action.payload };
    
    case 'UI_UPDATE_PANEL_SIZE':
      return {
        ...state,
        panelSizes: {
          ...state.panelSizes,
          [action.payload.panel]: action.payload.size,
        },
      };
    
    default:
      return state;
  }
};

// Combined reducer using functional composition
export const appReducer = (state: AppState, action: AppAction): AppState => ({
  workspace: workspaceReducer(state.workspace, action),
  editor: editorReducer(state.editor, action),
  ui: uiReducer(state.ui, action),
});

// ============================================================================
// Context
// ============================================================================

interface AppContextType {
  readonly state: AppState;
  readonly dispatch: React.Dispatch<AppAction>;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);