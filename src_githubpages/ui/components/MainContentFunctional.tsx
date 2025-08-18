/**
 * MainContentFunctional - Full functional implementation
 * Phase 3: Complete migration from MVVM to functional React
 * CRITICAL: MonacoEditor key remains fixed for stability
 */

import React, { forwardRef, useImperativeHandle, useEffect, useRef, memo, useState, useCallback } from 'react';
import '../styles/tab-scrollbar.css';
import { WorkspaceEntity } from '@shared/types';
import { SqlModelEntity } from '@core/entities/sql-model';
import { DebugLogger } from '../../utils/debug-logger';

import { MonacoEditor } from './MonacoEditor';
import { QueryResults } from './QueryResults';
import { DataTabResults } from './DataTabResults';

// Import hooks
import { useMainContentState } from '@ui/hooks/useMainContentState';
import { useMainContentExecution } from '@ui/hooks/useMainContentExecution';
import { useCteDisplay } from '@ui/hooks/useCteDisplay';
import { buildCteExecutableSQL } from '../../core/services/sql-parsing-service.js';

export interface MainContentRef {
  openValuesTab: () => void;
  openExpectTab: () => void;
  openFormatterTab: () => void;
  openConditionTab: () => void;
  getCurrentSql: () => string;
  openSqlModel: (name: string, sql: string, type: 'main' | 'cte' | 'origin', modelEntity?: SqlModelEntity) => void;
  setCurrentModelEntity: (model: SqlModelEntity) => void;
  clearAllTabs: () => void;
  runStaticAnalysis: () => void;
  getWorkspace: () => WorkspaceEntity | null;
}

export interface MainContentProps {
  workspace: WorkspaceEntity | null;
  onWorkspaceChange?: (workspace: WorkspaceEntity) => void;
  onActiveTabChange?: (tabId: string | null) => void;
  onSqlExecuted?: (sql: string) => void;
  showSuccess?: (message: string) => void;
  showError?: (message: string) => void;
  showErrorWithDetails?: (message: string, details?: string, stack?: string) => void;
  onAnalysisUpdated?: () => void;
}

const MainContentFunctionalComponent = forwardRef<MainContentRef, MainContentProps>(({ 
  workspace,
  onWorkspaceChange,
  onActiveTabChange,
  onSqlExecuted,
  showSuccess,
  showError,
  showErrorWithDetails,
  onAnalysisUpdated
}, ref) => {
  // Suppress unused variable warnings
  void onWorkspaceChange;
  void showErrorWithDetails;
  
  // Use hooks for all state and logic
  const state = useMainContentState();
  const execution = useMainContentExecution();
  const cteDisplay = useCteDisplay();
  
  // Local UI state
  const tabContainerRef = useRef<HTMLDivElement>(null);
  const [searchTerm] = useState<string | undefined>(undefined);
  const [editorHeight, setEditorHeight] = useState<number>(60); // Percentage for editor height
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [useSchemaCollector, setUseSchemaCollector] = useState<boolean>(true); // Default to true
  const [showErrorDetail, setShowErrorDetail] = useState<string | null>(null); // For error detail modal
  const [lastExecutedCte, setLastExecutedCte] = useState<string | null>(null); // Track last executed CTE name
  
  // Load workspace tabs when workspace changes
  const workspaceId = workspace?.id;
  const lastWorkspaceIdRef = useRef<string | null>(null);
  
  useEffect(() => {
    if (workspace && workspace.id !== lastWorkspaceIdRef.current) {
      DebugLogger.debug('MainContentFunctional', 'Loading workspace tabs for new workspace:', workspace.id);
      state.loadWorkspaceTabs(workspace);
      lastWorkspaceIdRef.current = workspace.id;
    }
  }, [workspaceId, workspace]); // eslint-disable-line react-hooks/exhaustive-deps -- Only depend on workspaceId to prevent infinite loops
  
  // Notify parent of active tab changes
  useEffect(() => {
    onActiveTabChange?.(state.activeTabId);
    
    // Clear CTE display when tab changes to non-origin tab
    if (state.activeTab?.type !== 'origin') {
      cteDisplay.clearCte();
    }
    
    // Auto-scroll to active tab
    if (state.activeTabId && tabContainerRef.current) {
      const tabContainer = tabContainerRef.current;
      const activeTabElement = tabContainer.querySelector(`[data-tab-id="${state.activeTabId}"]`) as HTMLElement;
      
      if (activeTabElement) {
        const containerRect = tabContainer.getBoundingClientRect();
        const tabRect = activeTabElement.getBoundingClientRect();
        
        if (tabRect.left < containerRect.left || tabRect.right > containerRect.right) {
          const scrollLeft = activeTabElement.offsetLeft - (tabContainer.clientWidth / 2) + (activeTabElement.clientWidth / 2);
          tabContainer.scrollTo({
            left: Math.max(0, scrollLeft),
            behavior: 'smooth'
          });
        }
      }
    }
  }, [state.activeTabId, state.activeTab?.type, onActiveTabChange, cteDisplay]);
  
  // Handle keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.ctrlKey && event.key === 's') {
        event.preventDefault();
        if (state.activeTab?.isDirty && state.activeTabId) {
          state.saveTab(state.activeTabId, workspace || undefined);
          showSuccess?.('Tab saved');
        }
      } else if (event.ctrlKey && event.key === 'Enter') {
        event.preventDefault();
        if (state.activeTab && !state.isExecuting) {
          if (state.activeTab.type === 'values' && workspace) {
            state.setIsExecuting(true);
            state.setResultsVisible(true); // Show results area immediately
            execution.executeDataTabQueries(
              workspace,
              (results) => {
                state.setDataTabResults(results);
                state.setResultsVisible(true);
                state.setIsExecuting(false);
                showSuccess?.('Data queries executed');
              },
              (error) => {
                state.setIsExecuting(false);
                showError?.(error);
              }
            );
          } else if (state.activeTab.type === 'expect' && workspace) {
            // Handle expect tab Ctrl+Enter - same as Run & Compare button
            const mainModel = workspace.getMainModels()[0];
            if (!mainModel) {
              showError?.('No main SQL model found in workspace');
              return;
            }
            
            state.setIsExecuting(true);
            state.setResultsVisible(true);
            
            // Create a temporary tab model map with the main model
            const tempTabModelMap = new Map();
            tempTabModelMap.set('expect', mainModel);
            
            execution.executeQuery(
              // Execute main query from expect tab context
              { 
                id: 'expect', 
                title: 'expect', 
                type: 'expect', 
                content: mainModel.sqlWithoutCte, 
                isDirty: false 
              },
              workspace,
              tempTabModelMap,
              (result) => {
                state.setTabQueryResult(state.activeTab!.id, result);
                state.setResultsVisible(true);
                state.setIsExecuting(false);
                showSuccess?.('Root query executed - check diff with expected values');
              },
              (error) => {
                state.setIsExecuting(false);
                showError?.(error);
              },
              onSqlExecuted
            );
          } else {
            state.setIsExecuting(true);
            state.setResultsVisible(true); // Show results area immediately
            execution.executeQuery(
              state.activeTab,
              workspace,
              state.tabModelMap,
              (result) => {
                state.setTabQueryResult(state.activeTab!.id, result);
                state.setResultsVisible(true);
                state.setIsExecuting(false);
              },
              (error) => {
                state.setIsExecuting(false);
                showError?.(error);
              },
              onSqlExecuted
            );
          }
        }
      } else if (event.ctrlKey && event.shiftKey && event.key === 'A') {
        event.preventDefault();
        if (workspace) {
          execution.runStaticAnalysis(
            workspace,
            state.tabs,
            (tabId: string) => state.saveTab(tabId, workspace || undefined),
            () => {
              showSuccess?.('Static analysis complete');
              onAnalysisUpdated?.();
            }
          );
        }
      } else if (event.altKey && event.key === 'Enter') {
        event.preventDefault();
        // Execute CTE if available and in origin tab
        if (state.activeTab?.type === 'origin' && cteDisplay.currentCte && !state.isExecuting) {
          handleCteExecution();
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, execution, workspace, onSqlExecuted, showSuccess, showError, onAnalysisUpdated, cteDisplay.currentCte]);
  
  // Imperative interface
  useImperativeHandle(ref, () => ({
    openValuesTab: () => {
      if (workspace) {
        state.openTestValues(workspace);
      }
    },
    openExpectTab: () => {
      if (workspace) {
        const expectContent = workspace.expectedValues || '';
        state.addTab({
          id: 'expect',
          title: 'expect',
          type: 'expect',
          content: expectContent,
          isDirty: false
        });
      }
    },
    openFormatterTab: () => {
      if (workspace) {
        state.addTab({
          id: 'formatter',
          title: 'formatter',
          type: 'formatter',
          content: JSON.stringify(workspace.formatter.toJSON(), null, 2),
          isDirty: false
        });
      }
    },
    openConditionTab: () => {
      if (workspace) {
        state.addTab({
          id: 'condition',
          title: 'condition',
          type: 'condition',
          content: JSON.stringify(workspace.filterConditions.toJSON(), null, 2),
          isDirty: false
        });
      }
    },
    getCurrentSql: () => state.activeTab?.content || '',
    openSqlModel: (name: string, sql: string, type: 'main' | 'cte' | 'origin', modelEntity?: SqlModelEntity) => {
      if (modelEntity) {
        state.openSqlModel(modelEntity);
      } else {
        // Special handling for origin tab title
        const title = name === 'origin' ? '*origin' : name;
        
        state.addTab({
          id: name,
          title: title,
          type: type,
          content: sql,
          isDirty: false
        });
      }
    },
    setCurrentModelEntity: (model: SqlModelEntity) => {
      if (state.activeTab) {
        state.setTabModel(state.activeTab.id, model);
      }
    },
    clearAllTabs: () => {
      state.resetState();
    },
    runStaticAnalysis: () => {
      if (workspace) {
        execution.runStaticAnalysis(
          workspace,
          state.tabs,
          (tabId: string) => state.saveTab(tabId, workspace || undefined),
          () => {
            showSuccess?.('Static analysis complete');
            onAnalysisUpdated?.();
          }
        );
      }
    },
    getWorkspace: () => workspace
  }), [state, execution, workspace, showSuccess, onAnalysisUpdated]);
  
  // CTE execution handler - executes CTE and shows result in current origin tab
  const handleCteExecution = useCallback(async () => {
    if (!cteDisplay.currentCte || !state.activeTab || !workspace || state.activeTab.type !== 'origin') {
      return;
    }

    const cteName = cteDisplay.currentCte;
    const sql = state.activeTab.content;

    try {
      // Build executable SQL for the CTE
      const executableSql = await buildCteExecutableSQL(sql, cteName);
      
      if (!executableSql) {
        showError?.(`Failed to build executable SQL for CTE: ${cteName}`);
        return;
      }

      // Create a temporary tab object for execution (not added to tab list)
      const tempCteTab = {
        id: state.activeTab.id, // Use same ID as origin tab
        title: state.activeTab.title,
        type: 'origin' as const,
        content: executableSql, // Use the executable CTE SQL
        isDirty: false
      };

      // Execute the CTE query and show results in current origin tab
      state.setIsExecuting(true);
      state.setResultsVisible(true);
      
      execution.executeQuery(
        tempCteTab,
        workspace,
        state.tabModelMap,
        (result) => {
          // Set the result on the current origin tab
          state.setTabQueryResult(state.activeTab!.id, result);
          state.setResultsVisible(true);
          state.setIsExecuting(false);
          setLastExecutedCte(cteName); // Track that this was a CTE execution
        },
        (error) => {
          state.setIsExecuting(false);
          showError?.(error);
        },
        onSqlExecuted
      );

    } catch (error) {
      showError?.(`Error executing CTE "${cteName}": ${error instanceof Error ? error.message : String(error)}`);
    }
  }, [cteDisplay.currentCte, state, workspace, execution, showError, onSqlExecuted, setLastExecutedCte]);

  // Event handlers
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey && event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      
      // Execute query directly from Monaco editor
      if (state.activeTab && !state.isExecuting) {
        if (state.activeTab.type === 'values' && workspace) {
          state.setIsExecuting(true);
          state.setResultsVisible(true); // Show results area immediately
          execution.executeDataTabQueries(
            workspace,
            (results) => {
              state.setDataTabResults(results);
              state.setResultsVisible(true);
              state.setIsExecuting(false);
              showSuccess?.('Data queries executed');
            },
            (error) => {
              state.setIsExecuting(false);
              showError?.(error);
            }
          );
        } else if (state.activeTab.type === 'expect' && workspace) {
          // Handle expect tab Ctrl+Enter - same as Run & Compare button
          const mainModel = workspace.getMainModels()[0];
          if (!mainModel) {
            showError?.('No main SQL model found in workspace');
            return;
          }
          
          state.setIsExecuting(true);
          state.setResultsVisible(true);
          
          // Create a temporary tab model map with the main model
          const tempTabModelMap = new Map();
          tempTabModelMap.set('expect', mainModel);
          
          execution.executeQuery(
            // Execute main query from expect tab context
            { 
              id: 'expect', 
              title: 'expect', 
              type: 'expect', 
              content: mainModel.sqlWithoutCte, 
              isDirty: false 
            },
            workspace,
            tempTabModelMap,
            (result) => {
              state.setTabQueryResult(state.activeTab!.id, result);
              state.setResultsVisible(true);
              state.setIsExecuting(false);
              showSuccess?.('Root query executed - check diff with expected values');
            },
            (error) => {
              state.setIsExecuting(false);
              showError?.(error);
            },
            onSqlExecuted
          );
        } else if (workspace) {
          state.setIsExecuting(true);
          state.setResultsVisible(true); // Show results area immediately
          execution.executeQuery(
            state.activeTab,
            workspace,
            state.tabModelMap,
            (result) => {
              state.setTabQueryResult(state.activeTab!.id, result);
              state.setResultsVisible(true);
              state.setIsExecuting(false);
              setLastExecutedCte(null); // Clear CTE tracking for full query execution
            },
            (error) => {
              state.setIsExecuting(false);
              showError?.(error);
            },
            onSqlExecuted
          );
        }
      }
    } else if (event.ctrlKey && event.key === 's') {
      event.preventDefault();
      event.stopPropagation();
      
      // Save directly from Monaco editor
      if (state.activeTab?.isDirty && state.activeTabId) {
        state.saveTab(state.activeTabId, workspace || undefined);
        showSuccess?.('Tab saved');
      }
    } else if (event.altKey && event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      
      // Execute CTE if available and in origin tab
      if (state.activeTab?.type === 'origin' && cteDisplay.currentCte && !state.isExecuting) {
        handleCteExecution();
      }
    }
  };
  
  const handleTabWheel = (event: React.WheelEvent) => {
    const container = event.currentTarget;
    if (event.deltaY !== 0) {
      event.preventDefault();
      container.scrollLeft += event.deltaY;
    }
  };
  
  // Splitter resize handlers
  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback((event: MouseEvent) => {
    if (!isResizing || !containerRef.current) return;

    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const mouseY = event.clientY - containerRect.top;
    const containerHeight = containerRect.height;
    const newEditorHeight = (mouseY / containerHeight) * 100;
    
    // Apply constraints: editor 30-80%, results 20-70%
    const minEditorHeight = 30;
    const maxEditorHeight = 80;
    
    const constrainedHeight = Math.max(minEditorHeight, Math.min(maxEditorHeight, newEditorHeight));
    setEditorHeight(constrainedHeight);
  }, [isResizing]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  // Add global mouse event listeners when resizing
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);
  
  // Helper functions
  const getTabIcon = (tabType: string): string => {
    switch (tabType) {
      case 'main': return '📄';
      case 'origin': return '📋';
      case 'cte': return '🔗';
      case 'values': return '📊';
      case 'expect': return '🎯';
      case 'formatter': return '🔧';
      case 'condition': return '⚙️';
      default: return '📝';
    }
  };
  
  const getTabTitle = (tab: { title: string; type: string; id?: string }): string => {
    switch (tab.type) {
      case 'main': return '*root';
      case 'origin': return '*origin';
      case 'values': return '*data';
      case 'expect': return '*expect';
      default: return tab.title;
    }
  };
  
  // Check display conditions - unified logic for all tab types  
  const showDataTabResults = state.activeTab?.type === 'values' && (state.resultsVisible || state.dataTabResults.size > 0);
  const showQueryResults = state.resultsVisible && state.activeTab?.queryResult && (state.activeTab?.type !== 'values' && state.activeTab?.type !== 'expect');
  const showExpectResults = state.activeTab?.type === 'expect' && state.resultsVisible && state.activeTab?.queryResult;
  
  
  // Dynamic sizing based on whether results are shown
  const shouldShowResults = showDataTabResults || showQueryResults || showExpectResults;
  
  return (
    <main className="h-screen flex flex-col bg-dark-primary text-text-primary overflow-hidden w-full max-w-full">
      {/* Tabs */}
      <div className="flex-shrink-0 border-b border-dark-border-primary" style={{ backgroundColor: '#1a1a1a' }}>
        <div 
          className="flex overflow-x-auto scrollbar-hide min-w-max" 
          onWheel={handleTabWheel}
          ref={tabContainerRef}
        >
          {state.tabs.map((tab) => (
            <div
              key={tab.id}
              data-tab-id={tab.id}
              className={`flex-shrink-0 px-4 py-2 border-r border-dark-border-primary cursor-pointer select-none flex items-center gap-2 hover:bg-dark-hover transition-colors duration-150 relative ${
                tab.id === state.activeTabId 
                  ? 'text-dark-text-white z-10' 
                  : 'text-dark-text-primary hover:text-text-primary'
              }`}
              style={{
                backgroundColor: tab.id === state.activeTabId ? '#252526' : '#1a1a1a'
              }}
              onClick={() => state.setActiveTab(tab.id)}
            >
              {/* Active tab bottom accent */}
              {tab.id === state.activeTabId && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-600"></div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-xs">{getTabIcon(tab.type)}</span>
                <span className="text-sm whitespace-nowrap">{getTabTitle(tab)}</span>
              </div>
              {tab.isDirty && <span className="text-xs text-primary-400">●</span>}
              {state.tabs.length > 1 && (
                <button
                  className="ml-1 text-xs text-dark-text-secondary hover:text-dark-text-primary focus:outline-none"
                  onClick={(e) => {
                    e.stopPropagation();
                    state.closeTab(tab.id);
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden w-full max-w-full">
        {!state.activeTab ? (
          <div className="h-full flex items-center justify-center text-text-muted bg-dark-primary">
            <div className="text-center">
              <div className="text-4xl mb-4">📄</div>
              <div className="text-lg">No tabs open</div>
              <div className="text-sm opacity-75">Open a SQL model to start editing</div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden w-full max-w-full">
            {/* Dynamic Toolbar based on tab type */}
            {state.activeTab.type === 'values' ? (
              /* Data Tab Toolbar */
              <div className="bg-dark-secondary border-b border-dark-border-primary px-4 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {/* Copy Prompt Settings */}
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-2 text-sm text-text-primary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useSchemaCollector}
                          onChange={(e) => setUseSchemaCollector(e.target.checked)}
                          className="w-4 h-4 text-accent-primary bg-dark-primary border-border-secondary rounded focus:ring-accent-primary focus:ring-2"
                        />
                        use schema collector
                      </label>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        // TODO: Implement copyPrompt functionality
                        showSuccess?.('Copy Prompt clicked');
                      }}
                      className="px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors text-sm"
                      title="Copy AI prompt to clipboard for generating test data"
                    >
                      Copy Prompt
                    </button>
                    
                    <button 
                      onClick={() => {
                        if (workspace) {
                          state.setIsExecuting(true);
          state.setResultsVisible(true); // Show results area immediately
                          execution.executeDataTabQueries(
                            workspace,
                            (results) => {
                              state.setDataTabResults(results);
                              state.setResultsVisible(true);
                              state.setIsExecuting(false);
                              showSuccess?.('Data queries executed');
                            },
                            (error) => {
                              state.setIsExecuting(false);
                              showError?.(error);
                            }
                          );
                        }
                      }}
                      disabled={state.isExecuting}
                      className="px-3 py-1 bg-success text-white rounded hover:bg-green-600 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Run Query (Ctrl+Enter)"
                    >
                      Run
                    </button>
                    
                    <button 
                      onClick={() => {
                        if (state.activeTab && state.activeTab.isDirty) {
                          state.saveTab(state.activeTab.id, workspace || undefined);
                        }
                      }}
                      disabled={!state.activeTab?.isDirty}
                      className="px-3 py-1 bg-dark-hover text-text-primary rounded hover:bg-dark-active transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Save changes to workspace"
                    >
                      Save
                    </button>
                  </div>
                </div>
                
                {/* Description */}
                <div className="mt-2 text-xs text-text-secondary">
                  Generate AI prompts to create WITH clauses with mock data for your SQL queries. 
                  Enable "use schema collector" for table structure analysis.
                </div>
              </div>
            ) : state.activeTab.type === 'expect' ? (
              /* Expect Tab Toolbar */
              <div className="bg-dark-secondary border-b border-dark-border-primary px-4 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-dark-text-secondary">Expected values for test validation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        if (workspace && state.activeTab) {
                          const mainModel = workspace.getMainModels()[0];
                          if (!mainModel) {
                            showError?.('No main SQL model found in workspace');
                            return;
                          }
                          
                          state.setIsExecuting(true);
                          state.setResultsVisible(true);
                          
                          // Create a temporary tab model map with the main model
                          const tempTabModelMap = new Map();
                          tempTabModelMap.set('expect', mainModel);
                          
                          execution.executeQuery(
                            // Execute main query from expect tab context
                            { 
                              id: 'expect', 
                              title: 'expect', 
                              type: 'expect', 
                              content: mainModel.sqlWithoutCte, 
                              isDirty: false 
                            },
                            workspace,
                            tempTabModelMap,
                            (result) => {
                              state.setTabQueryResult(state.activeTab!.id, result);
                              state.setResultsVisible(true);
                              state.setIsExecuting(false);
                              showSuccess?.('Root query executed - check diff with expected values');
                            },
                            (error) => {
                              state.setIsExecuting(false);
                              showError?.(error);
                            },
                            onSqlExecuted
                          );
                        }
                      }}
                      disabled={state.isExecuting}
                      className="px-3 py-1 bg-success text-white rounded hover:bg-green-600 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Execute root query and compare with expected values"
                    >
                      Run & Compare
                    </button>
                    
                    <button 
                      onClick={() => {
                        if (state.activeTab && state.activeTab.isDirty && workspace) {
                          // Save expected values to workspace - handled in saveTab
                          state.saveTab(state.activeTab.id, workspace);
                          showSuccess?.('Expected values saved');
                        }
                      }}
                      disabled={!state.activeTab?.isDirty}
                      className="px-3 py-1 bg-dark-hover text-text-primary rounded hover:bg-dark-active transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Save expected values to workspace"
                    >
                      Save
                    </button>
                  </div>
                </div>
                
                {/* Description */}
                <div className="mt-2 text-xs text-text-secondary">
                  Define expected query results in SQL format. Use "Run & Compare" to execute the root query and see differences.
                </div>
              </div>
            ) : (
              /* Default Toolbar for root/CTE tabs */
              <div className="bg-dark-secondary border-b border-dark-border-primary px-4 py-2">
                <div className="flex items-center justify-between">
                  {/* Left side - validation errors */}
                  <div className="flex items-center gap-2 text-sm min-h-[24px] flex-1 min-w-0 overflow-hidden">
                    
                    {/* Validation errors */}
                    {(() => {
                      // Get validation error for current tab
                      if (!workspace || !state.activeTab || (state.activeTab.type !== 'main' && state.activeTab.type !== 'cte')) {
                        return null;
                      }
                      
                      const model = state.tabModelMap.get(state.activeTab.id);
                      if (!model) return null;
                      
                      const validationResult = workspace.getValidationResult(model.name);
                      if (!validationResult || validationResult.success) return null;
                      
                      const errorMessage = validationResult.error || '';
                      
                      if (errorMessage.includes('Parse error') || errorMessage.includes('SQL Parse Error:')) {
                        return (
                          <span 
                            className="text-error cursor-pointer hover:text-red-300 hover:underline flex items-center gap-1" 
                            onClick={() => setShowErrorDetail(errorMessage)}
                            title="Click to view full error message"
                          >
                            <span>❌</span>
                            <span className="truncate">Parse error</span>
                            <span className="text-xs opacity-75">📋</span>
                          </span>
                        );
                      }
                      
                      if (errorMessage.includes('Analysis error')) {
                        return (
                          <span 
                            className="text-error cursor-pointer hover:text-red-300 hover:underline flex items-center gap-1" 
                            onClick={() => setShowErrorDetail(errorMessage)}
                            title="Click to view full error message"
                          >
                            <span>❌</span>
                            <span className="truncate">Analysis error</span>
                            <span className="text-xs opacity-75">📋</span>
                          </span>
                        );
                      }
                      
                      if (errorMessage.includes('Unresolved columns:')) {
                        const unresolvedMatch = errorMessage.match(/Unresolved columns: (.+)/);
                        if (unresolvedMatch) {
                          const columns = unresolvedMatch[1].trim();
                          return (
                            <span 
                              className="text-error cursor-pointer hover:text-red-300 hover:underline flex items-center gap-1" 
                              onClick={() => setShowErrorDetail(errorMessage)}
                              title="Click to view full error message and details"
                            >
                              <span>❌</span>
                              <span className="truncate">Unresolved columns: {columns}</span>
                              <span className="text-xs opacity-75">📋</span>
                            </span>
                          );
                        }
                      }
                      
                      return (
                        <span 
                          className="text-error cursor-pointer hover:text-red-300 hover:underline flex items-center gap-1" 
                          onClick={() => setShowErrorDetail(errorMessage)}
                          title="Click to view full error message"
                        >
                          <span>❌</span>
                          <span className="truncate">{errorMessage.length > 50 ? `${errorMessage.substring(0, 50)}...` : errorMessage}</span>
                          <span className="text-xs opacity-75">📋</span>
                        </span>
                      );
                    })()}
                  </div>
                  
                  {/* Right side - buttons */}
                  <div className="flex items-center gap-2">
                    {/* CTE display and execution - only show for origin tab */}
                    {state.activeTab?.type === 'origin' && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-dark-text-secondary">
                          CTE: <span className="text-dark-text-white font-medium">{cteDisplay.currentCte || 'null'}</span>
                        </span>
                        <button
                          disabled={!cteDisplay.currentCte || state.isExecuting}
                          onClick={handleCteExecution}
                          className="px-3 py-1 bg-success text-white rounded hover:bg-green-600 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                          title={cteDisplay.currentCte ? `Execute CTE: ${cteDisplay.currentCte} (Alt+Enter)` : 'No CTE detected'}
                        >
                          Run CTE
                        </button>
                      </div>
                    )}
                    
                    <button 
                      onClick={() => {
                        if (state.activeTab && workspace && !state.isExecuting) {
                          state.setIsExecuting(true);
          state.setResultsVisible(true); // Show results area immediately
                          execution.executeQuery(
                            state.activeTab,
                            workspace,
                            state.tabModelMap,
                            (result) => {
                              state.setTabQueryResult(state.activeTab!.id, result);
                              state.setResultsVisible(true);
                              state.setIsExecuting(false);
                              setLastExecutedCte(null); // Clear CTE tracking for full query execution
                            },
                            (error) => {
                              state.setIsExecuting(false);
                              showError?.(error);
                            },
                            onSqlExecuted
                          );
                        }
                      }}
                      disabled={state.isExecuting}
                      className="px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Run Query (Ctrl+Enter)"
                    >
                      Run Query
                    </button>
                    
                    <button 
                      onClick={() => {
                        if (state.activeTab && state.activeTab.isDirty) {
                          state.saveTab(state.activeTab.id, workspace || undefined);
                          showSuccess?.('Tab saved');
                        }
                      }}
                      disabled={!state.activeTab?.isDirty}
                      className="px-3 py-1 bg-dark-hover text-text-primary rounded hover:bg-dark-active transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Save changes to model (Ctrl+S)"
                    >
                      Save
                    </button>
                    
                    <button 
                      onClick={() => {
                        if (state.activeTab && workspace) {
                          execution.formatQuery(
                            state.activeTab,
                            workspace,
                            (formattedSql) => {
                              state.updateTabContent(state.activeTab!.id, formattedSql);
                              showSuccess?.('Query formatted');
                            },
                            (error) => showError?.(error)
                          );
                        }
                      }}
                      className="px-3 py-1 bg-dark-hover text-text-primary rounded hover:bg-dark-active transition-colors text-sm"
                      title="Format Query"
                    >
                      Format
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            {/* SQL Editor and Results Layout */}
            <div className="flex-1 flex flex-col min-h-0" ref={containerRef}>
              {/* SQL Editor Area - Dynamic height based on splitter */}
              <div 
                className="flex flex-col bg-dark-primary"
                style={{
                  height: shouldShowResults ? `${editorHeight}%` : '100%',
                  minHeight: shouldShowResults ? '200px' : '300px'
                }}
              >
                <MonacoEditor
                  key="main-editor-unified"
                  value={state.activeTab.content}
                  onChange={(value) => {
                    DebugLogger.debug('MainContentFunctional', `Monaco onChange for tab: ${state.activeTab!.id}, length: ${value.length}`);
                    state.updateTabContent(state.activeTab!.id, value);
                  }}
                  onCursorPositionChange={(cteName) => {
                    // Only detect CTE for origin tab
                    if (state.activeTab?.type === 'origin') {
                      cteDisplay.setCurrentCte(cteName);
                    } else {
                      cteDisplay.setCurrentCte(null);
                    }
                  }}
                  language="sql"
                  height="100%"
                  isMainEditor={true}
                  onKeyDown={handleKeyDown}
                  workspace={workspace}
                  searchTerm={searchTerm}
                  options={{
                    wordWrap: 'off',
                    minimap: { enabled: false },
                    folding: true,
                  }}
                />
              </div>
              
              {/* Interactive Resizer - Only visible when results are shown */}
              {shouldShowResults && (
                <div 
                  className="h-1 bg-dark-border-primary hover:bg-primary-600 cursor-row-resize transition-colors duration-150 flex-shrink-0"
                  onMouseDown={handleMouseDown}
                  style={{
                    backgroundColor: isResizing ? '#007acc' : undefined
                  }}
                />
              )}
              
              {/* SQL Results Area - Simplified structure */}
              {shouldShowResults && (
                <div 
                  className="relative bg-dark-secondary border-t border-dark-border-primary"
                  style={{
                    height: `${100 - editorHeight}%`,
                    minHeight: '200px'
                  }}
                >
                  {state.isExecuting ? (
                    // Loading state
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-accent-primary mb-4"></div>
                        <div className="text-text-secondary">
                          {state.activeTab.type === 'values' ? 'Executing queries...' : 'Executing query...'}
                        </div>
                      </div>
                    </div>
                  ) : state.activeTab.type === 'values' && showDataTabResults ? (
                    // Data tab results - absolute positioning for complete control
                    <DataTabResults results={state.dataTabResults} workspace={workspace} />
                  ) : state.activeTab.type === 'expect' && showExpectResults ? (
                    // Expect tab results - Show actual vs expected comparison
                    <div className="absolute inset-0 flex flex-col">
                      <div className="bg-dark-tertiary border-b border-dark-border-primary p-2 flex items-center justify-between">
                        <h3 className="text-sm font-medium text-dark-text-white">Query Results vs Expected Values</h3>
                        <button
                          onClick={() => state.closeResults()}
                          className="text-dark-text-secondary hover:text-dark-text-primary text-sm"
                        >
                          ✕ Close
                        </button>
                      </div>
                      <div className="flex-1 grid grid-cols-2 gap-2 p-2 overflow-hidden">
                        {/* Actual Results */}
                        <div className="flex flex-col border border-dark-border-primary rounded">
                          <div className="bg-dark-secondary p-2 border-b border-dark-border-primary">
                            <h4 className="text-sm font-medium text-dark-text-white">Actual Results</h4>
                          </div>
                          <div className="flex-1 overflow-hidden">
                            <QueryResults
                              result={state.activeTab.queryResult || null}
                              isVisible={true}
                              onClose={() => {}}
                            />
                          </div>
                        </div>
                        
                        {/* Diff Analysis */}
                        <div className="flex flex-col border border-dark-border-primary rounded">
                          <div className="bg-dark-secondary p-2 border-b border-dark-border-primary">
                            <h4 className="text-sm font-medium text-dark-text-white">Comparison Analysis</h4>
                          </div>
                          <div className="flex-1 overflow-auto bg-dark-primary p-3">
                            {(() => {
                              if (!state.activeTab?.queryResult || !state.activeTab.content) {
                                return <div className="text-dark-text-secondary text-sm">No data to compare</div>;
                              }

                              // Parse expected values (TSV format)
                              const expectedRows = state.activeTab.content
                                .trim()
                                .split('\n')
                                .map(row => row.split('\t').map(cell => cell.trim()));

                              // Parse actual results
                              const actualRows = (state.activeTab.queryResult.rows || [])
                                .map((row: Record<string, unknown>) => 
                                  Object.values(row).map(value => 
                                    value === null ? '' : String(value).trim()
                                  )
                                );

                              // Compare results
                              let matchedRows = 0;
                              const maxRows = Math.max(expectedRows.length, actualRows.length);
                              
                              interface ColumnDiff {
                                colIndex: number;
                                expected: string;
                                actual: string;
                              }
                              
                              interface RowDiff {
                                rowIndex: number;
                                columnDiffs: ColumnDiff[];
                              }
                              
                              const diffs: RowDiff[] = [];

                              for (let i = 0; i < maxRows; i++) {
                                const expectedRow = expectedRows[i] || [];
                                const actualRow = actualRows[i] || [];
                                const maxCols = Math.max(expectedRow.length, actualRow.length);
                                
                                let isRowMatch = true;
                                const rowDiff: RowDiff = { rowIndex: i + 1, columnDiffs: [] };
                                
                                for (let j = 0; j < maxCols; j++) {
                                  const expected = expectedRow[j] || '';
                                  const actual = actualRow[j] || '';
                                  
                                  if (expected !== actual) {
                                    isRowMatch = false;
                                    rowDiff.columnDiffs.push({
                                      colIndex: j + 1,
                                      expected: expected || '(empty)',
                                      actual: actual || '(empty)'
                                    });
                                  }
                                }
                                
                                if (isRowMatch && expectedRow.length > 0 && actualRow.length > 0) {
                                  matchedRows++;
                                } else if (!isRowMatch || expectedRow.length === 0 || actualRow.length === 0) {
                                  diffs.push(rowDiff);
                                }
                              }

                              const allMatch = matchedRows === expectedRows.length && 
                                               expectedRows.length === actualRows.length && 
                                               diffs.length === 0;

                              return (
                                <div className="space-y-3">
                                  {/* Summary */}
                                  <div className={`p-3 rounded border ${
                                    allMatch 
                                      ? 'bg-green-900/20 border-green-500 text-green-400'
                                      : 'bg-red-900/20 border-red-500 text-red-400'
                                  }`}>
                                    <div className="flex items-center gap-2 mb-1">
                                      <span>{allMatch ? '✅' : '❌'}</span>
                                      <strong>{allMatch ? 'Perfect Match!' : 'Differences Found'}</strong>
                                    </div>
                                    <div className="text-xs">
                                      {matchedRows}/{expectedRows.length} rows matched • 
                                      Expected: {expectedRows.length} rows • 
                                      Actual: {actualRows.length} rows
                                    </div>
                                  </div>

                                  {/* Differences */}
                                  {!allMatch && (
                                    <div className="space-y-2">
                                      <h5 className="text-sm font-medium text-dark-text-white">Differences:</h5>
                                      <div className="max-h-64 overflow-auto space-y-2">
                                        {diffs.map((diff, index) => (
                                          <div key={index} className="bg-dark-secondary border border-red-500/30 rounded p-2">
                                            <div className="text-xs font-medium text-red-400 mb-1">Row {diff.rowIndex}:</div>
                                            {diff.columnDiffs.length === 0 ? (
                                              <div className="text-xs text-dark-text-secondary">Row exists only in one result set</div>
                                            ) : (
                                              <div className="space-y-1">
                                                {diff.columnDiffs.map((colDiff: ColumnDiff, colIndex: number) => (
                                                  <div key={colIndex} className="text-xs">
                                                    <span className="text-dark-text-secondary">Col {colDiff.colIndex}:</span>
                                                    <div className="ml-2">
                                                      <div className="text-red-400">- Expected: "{colDiff.expected}"</div>
                                                      <div className="text-blue-400">+ Actual: "{colDiff.actual}"</div>
                                                    </div>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : state.activeTab.type !== 'values' && state.activeTab.type !== 'expect' && showQueryResults ? (
                    // SQL/CTE tab results - QueryResults handles header/data separation
                    <div className="absolute inset-0">
                      <QueryResults
                        result={state.activeTab.queryResult || null}
                        isVisible={true}
                        onClose={() => state.closeResults()}
                        title={lastExecutedCte ? `CTE: ${lastExecutedCte} Results` : "Query Results"}
                      />
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Error Detail Modal */}
      {showErrorDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-dark-secondary border border-dark-border-primary rounded-lg max-w-6xl max-h-[90vh] w-full mx-4 flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-dark-border-primary">
              <h3 className="text-lg font-semibold text-dark-text-white flex items-center gap-2">
                <span>❌</span>
                <span>Validation Error Details</span>
              </h3>
              <button
                onClick={() => setShowErrorDetail(null)}
                className="text-dark-text-secondary hover:text-dark-text-primary text-xl leading-none"
                title="Close"
              >
                ✕
              </button>
            </div>
            
            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-4">
              <div className="space-y-4">
                {/* Copy Button */}
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(showErrorDetail).then(() => {
                        showSuccess?.('Error message copied to clipboard');
                      }).catch(() => {
                        showError?.('Failed to copy to clipboard');
                      });
                    }}
                    className="px-3 py-1 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors text-sm"
                    title="Copy error message to clipboard"
                  >
                    📋 Copy Error
                  </button>
                </div>
                
                {/* Error Message */}
                <div className="bg-dark-primary border border-dark-border-primary rounded p-4 overflow-auto max-h-96">
                  <pre className="text-sm text-dark-text-primary whitespace-pre-wrap font-mono leading-relaxed break-words overflow-wrap-anywhere min-w-0 w-full">
                    {showErrorDetail}
                  </pre>
                </div>
                
                {/* Tips */}
                <div className="bg-dark-tertiary border border-dark-border-primary rounded p-3">
                  <h4 className="text-sm font-medium text-dark-text-white mb-2">💡 Troubleshooting Tips:</h4>
                  <ul className="text-xs text-dark-text-secondary space-y-1">
                    <li>• Check for syntax errors in your SQL query</li>
                    <li>• Verify table and column names exist in your schema</li>
                    <li>• Ensure all CTEs are properly defined before being used</li>
                    <li>• Run static analysis (Ctrl+Shift+A) to validate all dependencies</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
});

// Memoize for performance - only re-render when workspace actually changes
export const MainContentFunctional = memo(MainContentFunctionalComponent, (prevProps, nextProps) => {
  // Same workspace instance - no re-render needed
  if (prevProps.workspace === nextProps.workspace) {
    return true;
  }
  
  // One is null, other is not - re-render needed
  if (!prevProps.workspace || !nextProps.workspace) {
    return false;
  }
  
  // Different workspace instances - only re-render if content actually changed
  return (
    prevProps.workspace.id === nextProps.workspace.id &&
    prevProps.workspace.name === nextProps.workspace.name &&
    prevProps.workspace.openedObjects.length === nextProps.workspace.openedObjects.length
  );
});