/**
 * VSCode Icon Component with Light/Dark Theme Support
 * Provides unified icon interface with automatic theme adaptation
 */

import React from 'react';
import { 
  // Database Icons
  VscDatabase, VscTable, VscKey, VscSymbolField, VscSymbolVariable,
  
  // File Operation Icons
  VscFile, VscSave, VscNewFile, VscRefresh, VscFolder, VscFolderOpened,
  
  // Editor Action Icons  
  VscPlay, VscDebugStart, VscSearch, VscSettings, VscCode, VscEdit,
  
  // Navigation Icons
  VscChevronRight, VscChevronDown, VscChevronLeft, VscChevronUp,
  VscArrowLeft, VscArrowRight, VscClose, VscAdd,
  
  // Status Icons
  VscCheck, VscError, VscWarning, VscInfo, VscLoading,
  
  // UI Icons
  VscMenu, VscEllipsis, VscFilter, VscExport,
  
  // Connection Icons
  VscPlug, VscSync, VscCloudDownload,
  
  // Layout Icons
  VscLayoutSidebarLeft, VscLayoutSidebarRight,
  
  // Misc Icons
  VscStarFull
} from 'react-icons/vsc';

// Icon name to component mapping
const ICON_MAP = {
  // Database
  'database': VscDatabase,
  'table': VscTable,
  'key': VscKey,
  'field': VscSymbolField,
  'column': VscSymbolVariable,
  
  // File Operations
  'file': VscFile,
  'save': VscSave,
  'new-file': VscNewFile,
  'refresh': VscRefresh,
  'folder': VscFolder,
  'folder-open': VscFolderOpened,
  
  // Editor Actions
  'play': VscPlay,
  'execute': VscDebugStart,
  'search': VscSearch,
  'settings': VscSettings,
  'code': VscCode,
  'edit': VscEdit,
  
  // Navigation
  'chevron-right': VscChevronRight,
  'chevron-down': VscChevronDown,
  'chevron-left': VscChevronLeft,
  'chevron-up': VscChevronUp,
  'arrow-left': VscArrowLeft,
  'arrow-right': VscArrowRight,
  'close': VscClose,
  'add': VscAdd,
  
  // Status
  'check': VscCheck,
  'error': VscError,
  'warning': VscWarning,
  'info': VscInfo,
  'loading': VscLoading,
  
  // UI
  'menu': VscMenu,
  'more': VscEllipsis,
  'ellipsis': VscEllipsis,
  'filter': VscFilter,
  'export': VscExport,
  
  // Connection
  'connect': VscPlug,
  'disconnect': VscPlug, // Using same icon for disconnect
  'sync': VscSync,
  'download': VscCloudDownload,
  
  // Layout
  'layout-sidebar-left': VscLayoutSidebarLeft,
  'layout-sidebar-right': VscLayoutSidebarRight,
  
  // Misc
  'star': VscStarFull,
} as const;

export type IconName = keyof typeof ICON_MAP;

export interface VscIconProps {
  /** Icon name from VSCode icon set */
  name: IconName;
  /** Icon size in pixels */
  size?: 10 | 12 | 14 | 16 | 20 | 24 | 32 | 48;
  /** Additional CSS classes */
  className?: string;
  /** Accessibility label */
  'aria-label'?: string;
  /** Click handler */
  onClick?: () => void;
  /** Whether the icon is clickable */
  clickable?: boolean;
  /** Custom color override */
  color?: string;
  /** Custom inline styles */
  style?: React.CSSProperties;
}

/**
 * VSCode Icon Component
 * 
 * Provides VSCode-like icons with automatic theme adaptation.
 * Colors are inherited from CSS variables for light/dark theme support.
 * 
 * @example
 * ```tsx
 * <VscIcon name="database" size={16} aria-label="Database" />
 * <VscIcon name="play" size={20} clickable onClick={handleExecute} />
 * ```
 */
export const VscIcon: React.FC<VscIconProps> = ({
  name,
  size = 16,
  className = '',
  'aria-label': ariaLabel,
  onClick,
  clickable = false,
  color,
  style,
  ...props
}) => {
  const IconComponent = ICON_MAP[name];
  
  if (!IconComponent) {
    console.warn(`VscIcon: Unknown icon name "${name}"`);
    return null;
  }

  const baseClasses = [
    'vsc-icon',
    clickable || onClick ? 'vsc-icon--clickable' : '',
    className
  ].filter(Boolean).join(' ');

  const iconProps = {
    size,
    className: baseClasses,
    'aria-label': ariaLabel || name,
    role: clickable || onClick ? 'button' : 'img',
    onClick: clickable || onClick ? onClick : undefined,
    style: { ...style, ...(color ? { color } : {}) },
    ...props
  };

  return <IconComponent {...iconProps} />;
};

/**
 * Icon Button Component
 * Wrapper for clickable icons with proper button semantics
 */
export interface IconButtonProps extends Omit<VscIconProps, 'clickable'> {
  /** Button title for tooltip */
  title?: string;
  /** Whether button is disabled */
  disabled?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  title,
  disabled = false,
  onClick,
  className = '',
  ...iconProps
}) => {
  const buttonClasses = [
    'vsc-icon-button',
    disabled ? 'vsc-icon-button--disabled' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={buttonClasses}
      aria-label={iconProps['aria-label'] || title}
    >
      <VscIcon 
        {...iconProps}
        clickable={false}
      />
    </button>
  );
};

export default VscIcon;