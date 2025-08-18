/**
 * useTabState - Refactored to use modular tab state management
 * DEPRECATED: Use tab-state/useTabState or tab-state/useTabStateAdvanced instead
 * This file maintained for backward compatibility
 */

// Re-export the main functionality from the new modular structure
export { useTabState, type UseTabStateReturn } from './tab-state';
export { useTabStateAdvanced as useTabStateFunc, type UseTabStateAdvancedReturn } from './tab-state';

// Re-export utilities for backward compatibility
export {
  findTabByIdFunc,
  validateTabFunc,
  filterTabsFunc,
  sortTabsFunc,
  getTabStatisticsFunc,
  updateTabByIdFunc,
  addTabToArrayFunc,
  removeTabByIdFunc,
  tabStateReducerFunc,
  createTabStateActionsFunc,
  type TabStateAction
} from './tab-state';