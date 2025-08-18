/**
 * File Management Utilities
 * Handles SQL file operations with proper error handling
 */

export interface FileMetadata {
  name: string;
  size: number;
  lastModified: Date;
  type: string;
}

export interface ExportOptions {
  format: 'sql' | 'json' | 'csv';
  filename?: string;
  timestamp?: boolean;
}

/**
 * Opens a file dialog and reads the selected SQL file
 */
export const openSqlFile = (): Promise<{ content: string; metadata: FileMetadata }> => {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.sql,.txt';
    input.multiple = false;

    input.onchange = async (event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
      
      if (!file) {
        reject(new Error('No file selected'));
        return;
      }

      try {
        const content = await file.text();
        const metadata: FileMetadata = {
          name: file.name,
          size: file.size,
          lastModified: new Date(file.lastModified),
          type: file.type
        };

        resolve({ content, metadata });
      } catch (error) {
        reject(new Error(`Failed to read file: ${error instanceof Error ? error.message : 'Unknown error'}`));
      }
    };

    input.onerror = () => {
      reject(new Error('File selection failed'));
    };

    input.click();
  });
};

/**
 * Downloads content as a file
 */
export const downloadFile = (content: string, options: ExportOptions): void => {
  const { format, filename: customFilename, timestamp = true } = options;
  
  let mimeType: string;
  let extension: string;
  
  switch (format) {
    case 'sql':
      mimeType = 'text/sql';
      extension = 'sql';
      break;
    case 'json':
      mimeType = 'application/json';
      extension = 'json';
      break;
    case 'csv':
      mimeType = 'text/csv';
      extension = 'csv';
      break;
    default:
      throw new Error(`Unsupported format: ${format}`);
  }

  const timestampStr = timestamp 
    ? `_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`
    : '';
  
  const filename = customFilename 
    ? `${customFilename}${timestampStr}.${extension}`
    : `export${timestampStr}.${extension}`;

  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up the URL object
  setTimeout(() => URL.revokeObjectURL(url), 100);
};

/**
 * Copies content to clipboard with fallback for older browsers
 */
export const copyToClipboard = async (content: string): Promise<boolean> => {
  try {
    // Modern clipboard API
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(content);
      return true;
    }
    
    // Fallback for older browsers or non-secure contexts
    const textarea = document.createElement('textarea');
    textarea.value = content;
    textarea.style.position = 'fixed';
    textarea.style.left = '-999999px';
    textarea.style.top = '-999999px';
    
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    
    const result = document.execCommand('copy');
    document.body.removeChild(textarea);
    
    return result;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};

/**
 * Validates SQL file content
 */
export const validateSqlContent = (content: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!content || content.trim().length === 0) {
    errors.push('File is empty');
  }
  
  // Basic SQL validation
  const trimmed = content.trim().toLowerCase();
  const sqlKeywords = ['select', 'insert', 'update', 'delete', 'create', 'drop', 'alter', 'with'];
  const containsSql = sqlKeywords.some(keyword => trimmed.includes(keyword));
  
  if (!containsSql) {
    errors.push('File does not appear to contain SQL statements');
  }
  
  // Check for potential issues
  if (content.length > 1024 * 1024) { // 1MB
    errors.push('File is very large (>1MB) - performance may be affected');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Formats file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${Math.round(bytes / Math.pow(k, i) * 100) / 100} ${sizes[i]}`;
};

/**
 * Gets file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf('.');
  return lastDotIndex > 0 ? filename.slice(lastDotIndex + 1).toLowerCase() : '';
};

/**
 * Checks if file is a SQL file based on extension
 */
export const isSqlFile = (filename: string): boolean => {
  const extension = getFileExtension(filename);
  return ['sql', 'txt'].includes(extension);
};