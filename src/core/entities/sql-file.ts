/**
 * SQL File entity with functional programming patterns
 * Handles SQL file metadata and validation
 */

export interface SqlFile {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly content: string;
  readonly workspaceId: string;
  readonly createdAt: Date;
  readonly modifiedAt: Date;
  readonly size: number;
  readonly encoding: 'utf-8';
}

export interface SqlFileMetadata {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly workspaceId: string;
  readonly createdAt: Date;
  readonly modifiedAt: Date;
  readonly size: number;
}

export interface SqlFileValidationResult {
  readonly isValid: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

// Pure functions for SQL file operations
export const createSqlFile = (params: {
  name: string;
  path: string;
  content: string;
  workspaceId: string;
}): SqlFile => ({
  id: generateSqlFileId(),
  ...params,
  createdAt: new Date(),
  modifiedAt: new Date(),
  size: new TextEncoder().encode(params.content).length,
  encoding: 'utf-8'
});

export const updateSqlFileContent = (
  file: SqlFile,
  newContent: string
): SqlFile => ({
  ...file,
  content: newContent,
  modifiedAt: new Date(),
  size: new TextEncoder().encode(newContent).length
});

export const renameSqlFile = (
  file: SqlFile,
  newName: string,
  newPath?: string
): SqlFile => ({
  ...file,
  name: newName,
  path: newPath || file.path,
  modifiedAt: new Date()
});

export const toMetadata = (file: SqlFile): SqlFileMetadata => {
  const { content, ...metadata } = file;
  return metadata;
};

export const validateSqlFile = (file: Partial<SqlFile>): SqlFileValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Required field validation
  if (!file.name || file.name.trim().length === 0) {
    errors.push('File name is required');
  }

  if (!file.path || file.path.trim().length === 0) {
    errors.push('File path is required');
  }

  if (!file.workspaceId) {
    errors.push('Workspace ID is required');
  }

  // File name validation
  if (file.name && !isValidFileName(file.name)) {
    errors.push('Invalid file name format');
  }

  // File size validation
  if (file.content && file.content.length > 10 * 1024 * 1024) { // 10MB limit
    errors.push('File size exceeds 10MB limit');
  }

  // Content validation
  if (file.content && file.content.length === 0) {
    warnings.push('File content is empty');
  }

  return {
    isValid: errors.length === 0,
    errors: Object.freeze(errors),
    warnings: Object.freeze(warnings)
  };
};

export const validateSqlFileName = (name: string): boolean => {
  return isValidFileName(name) && name.toLowerCase().endsWith('.sql');
};

export const extractFileExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf('.');
  return lastDotIndex !== -1 ? filename.substring(lastDotIndex + 1) : '';
};

export const isValidSqlFile = (file: SqlFile): boolean => {
  const validation = validateSqlFile(file);
  return validation.isValid && validateSqlFileName(file.name);
};

// Helper functions
function generateSqlFileId(): string {
  return `sql_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
}

function isValidFileName(name: string): boolean {
  // Prevent directory traversal and invalid characters
  const invalidChars = /[<>:"|?*\x00-\x1f]/;
  const reservedNames = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
  
  return (
    name.length > 0 &&
    name.length <= 255 &&
    !invalidChars.test(name) &&
    !reservedNames.test(name.split('.')[0]) &&
    !name.startsWith('.') &&
    !name.endsWith('.') &&
    name.trim() === name
  );
}