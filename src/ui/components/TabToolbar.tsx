/**
 * TabToolbar - Enhanced toolbar with CTE name display
 */

import React from 'react';

interface TabToolbarProps {
  isExecuting: boolean;
  currentCte: string | null;
  onRun: () => void;
  onSave: () => void;
  onFormat: () => void;
  canSave: boolean;
  className?: string;
}

export const TabToolbar: React.FC<TabToolbarProps> = ({
  isExecuting,
  currentCte,
  onRun,
  onSave,
  onFormat,
  canSave,
  className = ""
}) => {
  return (
    <div className={`bg-dark-secondary border-b border-dark-border-primary px-4 py-2 ${className}`}>
      <div className="flex items-center justify-between">
        {/* Left side - CTE name display */}
        <div className="flex items-center gap-2 text-sm min-h-[24px] flex-1 min-w-0 overflow-hidden">
          {currentCte && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-900/30 border border-blue-500/50 rounded-md">
              <span className="text-blue-400 text-xs font-medium">CTE:</span>
              <span className="text-blue-200 font-mono text-sm">{currentCte}</span>
            </div>
          )}
        </div>
        
        {/* Right side - action buttons */}
        <div className="flex items-center gap-2">
          <button 
            onClick={onRun}
            disabled={isExecuting}
            className="px-3 py-1 bg-success text-white rounded hover:bg-green-600 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            title="Run Query (Ctrl+Enter)"
          >
            {isExecuting ? 'Running...' : 'Run'}
          </button>
          
          <button 
            onClick={onSave}
            disabled={!canSave}
            className="px-3 py-1 bg-dark-hover text-text-primary rounded hover:bg-dark-active transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            title="Save changes to model (Ctrl+S)"
          >
            Save
          </button>
          
          <button 
            onClick={onFormat}
            className="px-3 py-1 bg-dark-hover text-text-primary rounded hover:bg-dark-active transition-colors text-sm"
            title="Format Query"
          >
            Format
          </button>
        </div>
      </div>
    </div>
  );
};