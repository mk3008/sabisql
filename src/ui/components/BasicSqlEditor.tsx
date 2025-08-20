/**
 * Basic SQL Editor Component
 * まず編集可能な状態を確認するための基本エディタ
 */

import React, { useState, useCallback } from 'react';

export interface BasicSqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute?: (sql: string) => void;
  height?: string | number;
}

export const BasicSqlEditor: React.FC<BasicSqlEditorProps> = ({
  value,
  onChange,
  onExecute,
  height = 400
}) => {
  const [sqlContent, setSqlContent] = useState(value);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setSqlContent(newValue);
    onChange(newValue);
  }, [onChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      if (onExecute) {
        onExecute(sqlContent);
      }
    }
  }, [onExecute, sqlContent]);

  return (
    <div style={{ 
      width: '100%', 
      height: typeof height === 'string' ? height : `${height}px`,
      minHeight: typeof height === 'string' && height === '100%' ? '400px' : '300px', // Minimum 400px for 100% height
      border: '1px solid #ddd',
      borderRadius: '4px',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{
        padding: '8px',
        backgroundColor: '#f5f5f5',
        borderBottom: '1px solid #ddd',
        fontSize: '12px',
        color: '#666',
        flexShrink: 0 // Prevent header from shrinking
      }}>
        Basic SQL Editor (Press Ctrl+Enter to execute) - Height: {typeof height === 'string' ? height : `${height}px`}
      </div>
      <textarea
        value={sqlContent}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        style={{
          flex: 1,
          minHeight: '250px', // Minimum textarea height
          border: 'none',
          outline: 'none',
          padding: '12px',
          fontFamily: 'Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
          fontSize: '14px',
          lineHeight: '1.5',
          resize: 'vertical', // Allow vertical resize
          backgroundColor: '#fff'
        }}
        placeholder="Enter your SQL query here..."
      />
    </div>
  );
};