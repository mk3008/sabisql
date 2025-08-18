/**
 * Tab state reducer and actions - Functional state management
 * Extracted from useTabState.ts for better organization
 */

import { Tab } from '@shared/types';
import { addTabToArrayFunc, removeTabByIdFunc, updateTabByIdFunc } from './tabUtilities';
import * as Option from '../../../lib/functional/option.js';

export type TabStateAction = 
  | { type: 'ADD_TAB'; payload: { tab: Tab; position?: number } }
  | { type: 'REMOVE_TAB'; payload: { id: string } }
  | { type: 'UPDATE_TAB'; payload: { id: string; updates: Partial<Tab> } }
  | { type: 'SET_ACTIVE_TAB'; payload: { id: string } }
  | { type: 'MOVE_TAB'; payload: { id: string; newPosition: number } };

export interface TabState {
  tabs: Tab[];
  activeTabId: string;
}

/**
 * Tab state reducer for complex state management
 */
export const tabStateReducerFunc = (
  state: TabState,
  action: TabStateAction
): TabState => {
  switch (action.type) {
    case 'ADD_TAB': {
      const { tab, position } = action.payload;
      const newTabs = addTabToArrayFunc(state.tabs, tab, position);
      return {
        ...state,
        tabs: newTabs,
        activeTabId: tab.id // Auto-select newly added tab
      };
    }
    
    case 'REMOVE_TAB': {
      const { id } = action.payload;
      const { tabs: newTabs } = removeTabByIdFunc(state.tabs, id);
      
      let newActiveTabId = state.activeTabId;
      
      // If we removed the active tab, select another one
      if (state.activeTabId === id && newTabs.length > 0) {
        newActiveTabId = newTabs[0].id;
      } else if (newTabs.length === 0) {
        newActiveTabId = '';
      }
      
      return {
        ...state,
        tabs: newTabs,
        activeTabId: newActiveTabId
      };
    }
    
    case 'UPDATE_TAB': {
      const { id, updates } = action.payload;
      const updatedTabsOption = updateTabByIdFunc(state.tabs, id, updates);
      
      if (Option.isSome(updatedTabsOption)) {
        return {
          ...state,
          tabs: updatedTabsOption.value
        };
      }
      
      return state; // No change if tab not found
    }
    
    case 'SET_ACTIVE_TAB': {
      const { id } = action.payload;
      
      // Only set if tab exists
      if (state.tabs.some(tab => tab.id === id)) {
        return {
          ...state,
          activeTabId: id
        };
      }
      
      return state; // No change if tab doesn't exist
    }
    
    case 'MOVE_TAB': {
      const { id, newPosition } = action.payload;
      const tabIndex = state.tabs.findIndex(tab => tab.id === id);
      
      if (tabIndex === -1 || newPosition < 0 || newPosition >= state.tabs.length) {
        return state; // Invalid move
      }
      
      const newTabs = [...state.tabs];
      const [movedTab] = newTabs.splice(tabIndex, 1);
      newTabs.splice(newPosition, 0, movedTab);
      
      return {
        ...state,
        tabs: newTabs
      };
    }
    
    default:
      return state;
  }
};

/**
 * Action creators for tab state management
 */
export const createTabStateActionsFunc = () => ({
  addTab: (tab: Tab, position?: number): TabStateAction => ({
    type: 'ADD_TAB',
    payload: { tab, position }
  }),
  
  removeTab: (id: string): TabStateAction => ({
    type: 'REMOVE_TAB',
    payload: { id }
  }),
  
  updateTab: (id: string, updates: Partial<Tab>): TabStateAction => ({
    type: 'UPDATE_TAB',
    payload: { id, updates }
  }),
  
  setActiveTab: (id: string): TabStateAction => ({
    type: 'SET_ACTIVE_TAB',
    payload: { id }
  }),
  
  moveTab: (id: string, newPosition: number): TabStateAction => ({
    type: 'MOVE_TAB',
    payload: { id, newPosition }
  })
});