/**
 * SQL File Service with functional programming patterns
 * Handles SQL file CRUD operations with security and validation
 */

import { SqlFile, SqlFileMetadata, createSqlFile, updateSqlFileContent, renameSqlFile, validateSqlFile, toMetadata } from '../entities/sql-file';
import { promises as fs } from 'fs';
import { join, dirname, resolve } from 'path';

export interface SqlFileRepository {
  readonly save: (file: SqlFile) => Promise<void>;
  readonly load: (id: string) => Promise<SqlFile | null>;
  readonly loadByPath: (path: string) => Promise<SqlFile | null>;
  readonly list: (workspaceId: string) => Promise<readonly SqlFileMetadata[]>;
  readonly delete: (id: string) => Promise<boolean>;
  readonly exists: (path: string) => Promise<boolean>;
}

export interface SqlFileServiceConfig {
  readonly workspaceRoot: string;
  readonly maxFileSize: number;
  readonly allowedExtensions: readonly string[];
}

// Default configuration
export const defaultSqlFileServiceConfig: SqlFileServiceConfig = {
  workspaceRoot: './workspace',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  allowedExtensions: ['.sql', '.psql']
};

// Pure function to create SQL file service operations
export const createSqlFileService = (
  repository: SqlFileRepository,
  config: SqlFileServiceConfig = defaultSqlFileServiceConfig
) => {
  
  // Create a new SQL file
  const createFile = async (params: {
    name: string;
    content: string;
    workspaceId: string;
    directory?: string;
  }): Promise<SqlFile> => {
    const { name, content, workspaceId, directory = '' } = params;
    
    // Generate secure file path
    const filePath = generateSecureFilePath(name, workspaceId, directory, config);
    
    // Create file entity
    const file = createSqlFile({
      name,
      path: filePath,
      content,
      workspaceId
    });
    
    // Validate file
    const validation = validateSqlFile(file);
    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }
    
    // Check if file already exists
    if (await repository.exists(filePath)) {
      throw new Error(`File already exists: ${name}`);
    }
    
    // Ensure directory exists
    await ensureDirectoryExists(dirname(filePath));
    
    // Save file
    await repository.save(file);
    
    return file;
  };

  // Load SQL file by ID
  const loadFile = async (id: string): Promise<SqlFile | null> => {
    return await repository.load(id);
  };

  // Load SQL file by path
  const loadFileByPath = async (path: string): Promise<SqlFile | null> => {
    const securePath = sanitizePath(path, config);
    return await repository.loadByPath(securePath);
  };

  // Update SQL file content
  const updateFile = async (id: string, newContent: string): Promise<SqlFile> => {
    const existingFile = await repository.load(id);
    if (!existingFile) {
      throw new Error(`File not found: ${id}`);
    }

    const updatedFile = updateSqlFileContent(existingFile, newContent);
    
    // Validate updated file
    const validation = validateSqlFile(updatedFile);
    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }

    await repository.save(updatedFile);
    return updatedFile;
  };

  // Rename SQL file
  const renameFile = async (id: string, newName: string): Promise<SqlFile> => {
    const existingFile = await repository.load(id);
    if (!existingFile) {
      throw new Error(`File not found: ${id}`);
    }

    const newPath = generateSecureFilePath(newName, existingFile.workspaceId, '', config);
    
    // Check if target path already exists
    if (await repository.exists(newPath)) {
      throw new Error(`File already exists: ${newName}`);
    }

    const renamedFile = renameSqlFile(existingFile, newName, newPath);
    
    // Validate renamed file
    const validation = validateSqlFile(renamedFile);
    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }

    await repository.save(renamedFile);
    return renamedFile;
  };

  // Delete SQL file
  const deleteFile = async (id: string): Promise<boolean> => {
    return await repository.delete(id);
  };

  // List SQL files in workspace
  const listFiles = async (workspaceId: string): Promise<readonly SqlFileMetadata[]> => {
    return await repository.list(workspaceId);
  };

  // Get file metadata without content
  const getFileMetadata = async (id: string): Promise<SqlFileMetadata | null> => {
    const file = await repository.load(id);
    return file ? toMetadata(file) : null;
  };

  return Object.freeze({
    createFile,
    loadFile,
    loadFileByPath,
    updateFile,
    renameFile,
    deleteFile,
    listFiles,
    getFileMetadata
  });
};

// Security helper functions
function generateSecureFilePath(
  filename: string,
  workspaceId: string,
  directory: string,
  config: SqlFileServiceConfig
): string {
  // Sanitize inputs
  const safeName = sanitizeFilename(filename);
  const safeWorkspace = sanitizeWorkspaceId(workspaceId);
  const safeDirectory = sanitizeDirectory(directory);
  
  // Construct path within workspace root
  const workspacePath = join(config.workspaceRoot, safeWorkspace);
  const fullPath = safeDirectory 
    ? join(workspacePath, safeDirectory, safeName)
    : join(workspacePath, safeName);
  
  return resolve(fullPath);
}

function sanitizePath(path: string, config: SqlFileServiceConfig): string {
  const resolvedPath = resolve(path);
  const workspaceRoot = resolve(config.workspaceRoot);
  
  // Ensure path is within workspace root
  if (!resolvedPath.startsWith(workspaceRoot)) {
    throw new Error('Path outside workspace root');
  }
  
  return resolvedPath;
}

function sanitizeFilename(filename: string): string {
  // Remove dangerous characters and normalize
  let result = filename
    .replace(/[<>:"|?*]/g, '_')
    .replace(/^\.+/, '')
    .substring(0, 255)
    .trim();
  
  // Remove control characters (ASCII 0-31)
  result = result.replace(/./g, (char) => {
    const code = char.charCodeAt(0);
    return (code >= 0 && code <= 31) ? '_' : char;
  });
  
  return result;
}

function sanitizeWorkspaceId(workspaceId: string): string {
  // Ensure workspace ID is alphanumeric with underscores/hyphens
  return workspaceId
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .substring(0, 50);
}

function sanitizeDirectory(directory: string): string {
  if (!directory) return '';
  
  return directory
    .split('/')
    .map(segment => {
      let cleaned = segment.replace(/[<>:"|?*]/g, '_');
      // Remove control characters (ASCII 0-31)
      cleaned = cleaned.replace(/./g, (char) => {
        const code = char.charCodeAt(0);
        return (code >= 0 && code <= 31) ? '_' : char;
      });
      return cleaned;
    })
    .filter(segment => segment && segment !== '.' && segment !== '..')
    .join('/');
}

async function ensureDirectoryExists(dirPath: string): Promise<void> {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}