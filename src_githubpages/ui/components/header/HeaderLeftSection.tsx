import React from 'react';

interface HeaderLeftSectionProps {
  onToggleLeftSidebar: () => void;
  leftSidebarVisible: boolean;
  isDemo?: boolean;
}

export const HeaderLeftSection: React.FC<HeaderLeftSectionProps> = ({
  onToggleLeftSidebar,
  leftSidebarVisible,
  isDemo
}) => {
  return (
    <div className="flex items-center gap-4">
      <button
        onClick={onToggleLeftSidebar}
        className="px-2 py-1 bg-dark-hover text-dark-text-primary rounded hover:bg-dark-active transition-colors text-sm"
        title="Toggle Left Sidebar"
      >
        {leftSidebarVisible ? '⟨' : '⟩'}
      </button>
      
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-bold text-dark-text-white">
          {isDemo ? 'sabisql[demo]' : 'sabisql'}
        </h1>
        <span className="text-xs text-dark-text-secondary">v1.2</span>
      </div>
    </div>
  );
};