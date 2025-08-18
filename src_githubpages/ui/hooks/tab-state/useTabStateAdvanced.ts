/**
 * Advanced tab state hook with functional patterns
 * Enhanced hook using functional state management
 * Extracted from useTabState.ts for better modularity
 */

import { useState, useCallback, useMemo } from 'react';
import { Tab } from '@shared/types';
import * as Option from '../../../lib/functional/option.js';
import { 
  findTabByIdFunc, 
  filterTabsFunc, 
  sortTabsFunc, 
  getTabStatisticsFunc,
  updateTabByIdFunc 
} from './tabUtilities';
import { UseTabStateReturn } from './useTabState';

export interface UseTabStateAdvancedReturn extends UseTabStateReturn {
  // Enhanced functionality
  findTab: (id: string) => Option.Option<Tab>;
  filterTabs: (criteria: Parameters<typeof filterTabsFunc>[1]) => Tab[];
  sortTabs: (criteria?: Parameters<typeof sortTabsFunc>[1], order?: Parameters<typeof sortTabsFunc>[2]) => Tab[];
  getStatistics: () => ReturnType<typeof getTabStatisticsFunc>;
  updateTab: (id: string, updates: Partial<Tab>) => boolean;
  activeTabOption: Option.Option<Tab>;
}

/**
 * Functional version: Use tab state with functional patterns
 * Enhanced hook using functional state management
 */
export const useTabStateAdvanced = (initialTabs: Tab[] = []): UseTabStateAdvancedReturn => {
  const [tabs, setTabs] = useState<Tab[]>(initialTabs);
  const [activeTabId, setActiveTabIdState] = useState<string>('');
  
  // Convert active tab to Option type
  const activeTab = useMemo(() => 
    tabs.find(tab => tab.id === activeTabId) || null,
    [tabs, activeTabId]
  );
  
  const activeTabOption = Option.fromNullable(activeTab);
  
  // Enhanced functionality
  const findTab = useCallback((id: string): Option.Option<Tab> => {
    return findTabByIdFunc(tabs, id);
  }, [tabs]);
  
  const filterTabs = useCallback((criteria: Parameters<typeof filterTabsFunc>[1]) => {
    return filterTabsFunc(tabs, criteria);
  }, [tabs]);
  
  const sortTabs = useCallback((
    criteria: Parameters<typeof sortTabsFunc>[1] = 'index',
    order: Parameters<typeof sortTabsFunc>[2] = 'asc'
  ) => {
    return sortTabsFunc(tabs, criteria, order);
  }, [tabs]);
  
  const getStatistics = useCallback(() => {
    return getTabStatisticsFunc(tabs);
  }, [tabs]);
  
  const updateTab = useCallback((id: string, updates: Partial<Tab>): boolean => {
    const updatedTabsOption = updateTabByIdFunc(tabs, id, updates);
    
    if (Option.isSome(updatedTabsOption)) {
      setTabs(updatedTabsOption.value);
      return true;
    }
    
    return false;
  }, [tabs]);
  
  // Original functionality (backward compatible)
  const setActiveTabId = useCallback((id: string) => {
    if (tabs.some(tab => tab.id === id)) {
      setActiveTabIdState(id);
    }
  }, [tabs]);
  
  const hasTab = useCallback((id: string) => {
    return tabs.some(tab => tab.id === id);
  }, [tabs]);
  
  const getTab = useCallback((id: string) => {
    return tabs.find(tab => tab.id === id);
  }, [tabs]);
  
  const syncFromViewModel = useCallback((vmTabs: Tab[], vmActiveTabId: string) => {
    setTabs(vmTabs);
    setActiveTabIdState(vmActiveTabId);
  }, []);

  return {
    // Original interface
    tabs,
    activeTabId,
    activeTab,
    setActiveTabId,
    syncFromViewModel,
    hasTab,
    getTab,
    
    // Enhanced functionality
    findTab,
    filterTabs,
    sortTabs,
    getStatistics,
    updateTab,
    activeTabOption
  };
};