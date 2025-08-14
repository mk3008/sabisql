/**
 * Tab state management module
 * Centralized exports for all tab state functionality
 */

// Main hooks
export { useTabState, type UseTabStateReturn } from './useTabState';
export { useTabStateAdvanced, type UseTabStateAdvancedReturn } from './useTabStateAdvanced';

// Utilities
export {
  findTabByIdFunc,
  validateTabFunc,
  filterTabsFunc,
  sortTabsFunc,
  getTabStatisticsFunc,
  updateTabByIdFunc,
  addTabToArrayFunc,
  removeTabByIdFunc
} from './tabUtilities';

// Reducer and actions
export {
  tabStateReducerFunc,
  createTabStateActionsFunc,
  type TabStateAction,
  type TabState
} from './tabStateReducer';