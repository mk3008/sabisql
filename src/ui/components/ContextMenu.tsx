/**
 * Context Menu Component
 * Reusable context menu for right-click interactions
 */

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { VscIcon, IconName } from './icons/VscIcon';
import './icons/VscIcon.css';

export interface ContextMenuItem {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly disabled?: boolean;
  readonly danger?: boolean;
}

export interface ContextMenuProps {
  readonly items: readonly ContextMenuItem[];
  readonly position: { readonly x: number; readonly y: number };
  readonly isVisible: boolean;
  readonly onItemClick: (itemId: string) => void;
  readonly onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  items,
  position,
  isVisible,
  onItemClick,
  onClose
}) => {
  const { theme } = useTheme();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isVisible) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const menuStyles = {
    container: {
      position: 'fixed' as const,
      left: position.x,
      top: position.y,
      backgroundColor: theme.colors.surface,
      border: `1px solid ${theme.colors.border}`,
      borderRadius: theme.borderRadius.md,
      boxShadow: theme.shadows.lg,
      zIndex: 10000,
      minWidth: '120px',
      padding: '4px 0'
    },
    item: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 12px',
      cursor: 'pointer',
      fontSize: '0.8em',
      color: theme.colors.text,
      transition: 'background-color 0.1s ease',
      border: 'none',
      background: 'none',
      width: '100%',
      textAlign: 'left' as const
    },
    itemHover: {
      backgroundColor: theme.colors.accent + '20'
    },
    itemDisabled: {
      color: theme.colors.textSecondary,
      cursor: 'not-allowed',
      opacity: 0.6
    },
    itemDanger: {
      color: theme.colors.error
    }
  };

  const handleItemClick = (item: ContextMenuItem) => {
    if (!item.disabled) {
      onItemClick(item.id);
      onClose();
    }
  };

  const menuContent = (
    <div ref={menuRef} style={menuStyles.container}>
      {items.map(item => (
        <button
          key={item.id}
          style={{
            ...menuStyles.item,
            ...(item.disabled ? menuStyles.itemDisabled : {}),
            ...(item.danger ? menuStyles.itemDanger : {})
          }}
          onClick={() => handleItemClick(item)}
          disabled={item.disabled}
          onMouseEnter={(e) => {
            if (!item.disabled) {
              Object.assign(e.currentTarget.style, menuStyles.itemHover);
            }
          }}
          onMouseLeave={(e) => {
            Object.assign(e.currentTarget.style, { backgroundColor: 'transparent' });
          }}
        >
          {item.icon && (
            <VscIcon 
              name={item.icon} 
              size={14} 
              className={`vsc-icon ${item.danger ? 'vsc-icon--error' : ''}`}
            />
          )}
          {item.label}
        </button>
      ))}
    </div>
  );

  // Render context menu as a portal to avoid z-index stacking context issues
  return createPortal(menuContent, document.body);
};