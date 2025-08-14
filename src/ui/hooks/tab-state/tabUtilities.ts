/**
 * Tab utility functions - Pure functional tab operations
 * Extracted from useTabState.ts for better modularity
 */

import { Tab } from '@shared/types';
import * as Result from '../../../lib/functional/result.js';
import * as Option from '../../../lib/functional/option.js';

/**
 * Find tab by ID using functional Option pattern
 */
export const findTabByIdFunc = (tabs: Tab[], id: string): Option.Option<Tab> => {
  const tab = tabs.find(t => t.id === id);
  return Option.fromNullable(tab);
};

/**
 * Validate tab object structure
 */
export const validateTabFunc = (tab: unknown): Result.Result<Tab, string> => {
  if (!tab || typeof tab !== 'object') {
    return Result.err('Tab must be an object');
  }
  
  const t = tab as Record<string, unknown>;
  
  if (!t.id || typeof t.id !== 'string') {
    return Result.err('Tab must have a string id');
  }
  
  if (!t.title || typeof t.title !== 'string') {
    return Result.err('Tab must have a string title');
  }
  
  if (!t.type || typeof t.type !== 'string') {
    return Result.err('Tab must have a string type');
  }
  
  if (t.content === undefined || typeof t.content !== 'string') {
    return Result.err('Tab must have string content');
  }
  
  if (typeof t.isDirty !== 'boolean') {
    return Result.err('Tab must have boolean isDirty');
  }
  
  return Result.ok(t as unknown as Tab);
};

/**
 * Filter tabs by criteria
 */
export const filterTabsFunc = (
  tabs: Tab[], 
  criteria: {
    type?: string[];
    isDirty?: boolean;
    title?: string;
    content?: string;
    hasQueryResult?: boolean;
  }
): Tab[] => {
  return tabs.filter(tab => {
    // Filter by type
    if (criteria.type && !criteria.type.includes(tab.type)) {
      return false;
    }
    
    // Filter by dirty state
    if (criteria.isDirty !== undefined && tab.isDirty !== criteria.isDirty) {
      return false;
    }
    
    // Filter by title (substring match)
    if (criteria.title && !tab.title.toLowerCase().includes(criteria.title.toLowerCase())) {
      return false;
    }
    
    // Filter by content (substring match)
    if (criteria.content && !tab.content.toLowerCase().includes(criteria.content.toLowerCase())) {
      return false;
    }
    
    // Filter by query result existence
    if (criteria.hasQueryResult !== undefined) {
      const hasResult = !!tab.queryResult;
      if (hasResult !== criteria.hasQueryResult) {
        return false;
      }
    }
    
    return true;
  });
};

/**
 * Sort tabs by various criteria
 */
export const sortTabsFunc = (
  tabs: Tab[], 
  criteria: 'id' | 'title' | 'type' | 'index' = 'index',
  order: 'asc' | 'desc' = 'asc'
): Tab[] => {
  const sortedTabs = [...tabs].sort((a, b) => {
    let comparison = 0;
    
    switch (criteria) {
      case 'id':
        comparison = a.id.localeCompare(b.id);
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'type':
        comparison = a.type.localeCompare(b.type);
        break;
      case 'index':
      default:
        // Maintain original order for index sorting
        comparison = 0;
        break;
    }
    
    return order === 'desc' ? -comparison : comparison;
  });
  
  return sortedTabs;
};

/**
 * Get tab statistics
 */
export const getTabStatisticsFunc = (tabs: Tab[]): {
  total: number;
  byType: Record<string, number>;
  dirty: number;
  clean: number;
  withResults: number;
  withoutResults: number;
  averageContentLength: number;
} => {
  const byType: Record<string, number> = {};
  let dirty = 0;
  let clean = 0;
  let withResults = 0;
  let withoutResults = 0;
  let totalContentLength = 0;
  
  tabs.forEach(tab => {
    // Count by type
    byType[tab.type] = (byType[tab.type] || 0) + 1;
    
    // Count dirty/clean
    if (tab.isDirty) {
      dirty++;
    } else {
      clean++;
    }
    
    // Count with/without results
    if (tab.queryResult) {
      withResults++;
    } else {
      withoutResults++;
    }
    
    // Sum content length
    totalContentLength += tab.content.length;
  });
  
  return {
    total: tabs.length,
    byType,
    dirty,
    clean,
    withResults,
    withoutResults,
    averageContentLength: tabs.length > 0 ? totalContentLength / tabs.length : 0
  };
};

/**
 * Update tab by ID
 */
export const updateTabByIdFunc = (
  tabs: Tab[], 
  id: string, 
  updates: Partial<Tab>
): Option.Option<Tab[]> => {
  const tabIndex = tabs.findIndex(tab => tab.id === id);
  
  if (tabIndex === -1) {
    return Option.none;
  }
  
  const updatedTabs = [...tabs];
  updatedTabs[tabIndex] = { ...tabs[tabIndex], ...updates };
  
  return Option.some(updatedTabs);
};

/**
 * Add tab to array at specified position
 */
export const addTabToArrayFunc = (tabs: Tab[], newTab: Tab, position?: number): Tab[] => {
  // Validate that tab doesn't already exist
  if (tabs.some(tab => tab.id === newTab.id)) {
    return tabs; // Don't add duplicate
  }
  
  if (position === undefined || position >= tabs.length) {
    return [...tabs, newTab];
  }
  
  const result = [...tabs];
  result.splice(Math.max(0, position), 0, newTab);
  return result;
};

/**
 * Remove tab by ID
 */
export const removeTabByIdFunc = (tabs: Tab[], id: string): {
  tabs: Tab[];
  removedTab: Tab | null;
  wasActive: boolean;
} => {
  const tabIndex = tabs.findIndex(tab => tab.id === id);
  
  if (tabIndex === -1) {
    return {
      tabs,
      removedTab: null,
      wasActive: false
    };
  }
  
  const removedTab = tabs[tabIndex];
  const newTabs = tabs.filter(tab => tab.id !== id);
  
  return {
    tabs: newTabs,
    removedTab,
    wasActive: false // Note: This utility doesn't track active state
  };
};