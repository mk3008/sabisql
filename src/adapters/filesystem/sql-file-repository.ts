/**
 * Filesystem-based SQL File Repository
 * Implements SqlFileRepository interface using file system storage
 */

import { SqlFile, SqlFileMetadata, toMetadata } from '@core/entities/sql-file';
import { SqlFileRepository } from '@core/services/sql-file-service';
import { promises as fs } from 'fs';
import { join, dirname } from 'path';

export interface FilesystemSqlFileRepositoryConfig {
  readonly workspaceRoot: string;
  readonly metadataFileName: string;
  readonly encoding: 'utf-8';
}

const defaultConfig: FilesystemSqlFileRepositoryConfig = {
  workspaceRoot: './workspace',
  metadataFileName: '.sabisql-metadata.json',
  encoding: 'utf-8'
};

// File storage structure
interface StoredFileMetadata {
  readonly files: Record<string, SqlFileMetadata>;
}

export const createFilesystemSqlFileRepository = (
  config: FilesystemSqlFileRepositoryConfig = defaultConfig
): SqlFileRepository => {

  // Save SQL file to filesystem
  const save = async (file: SqlFile): Promise<void> => {
    try {
      // Ensure directory exists
      await ensureDirectoryExists(dirname(file.path));
      
      // Write file content
      await fs.writeFile(file.path, file.content, config.encoding);
      
      // Update metadata
      await updateMetadata(file.workspaceId, file);
      
    } catch (error) {
      throw new Error(`Failed to save file: ${(error as Error).message}`);
    }
  };

  // Load SQL file by ID
  const load = async (id: string): Promise<SqlFile | null> => {
    try {
      // Find file in metadata across all workspaces
      const filePath = await findFilePathById(id);
      if (!filePath) {
        return null;
      }

      // Load file content
      const content = await fs.readFile(filePath.path, config.encoding);
      
      // Reconstruct SqlFile from metadata and content
      const metadata = filePath.metadata;
      const file: SqlFile = {
        ...metadata,
        content,
        encoding: 'utf-8' as const
      };

      return file;
      
    } catch (error) {
      console.error(`Failed to load file ${id}:`, error);
      return null;
    }
  };

  // Load SQL file by path
  const loadByPath = async (path: string): Promise<SqlFile | null> => {
    try {
      // Check if file exists
      await fs.access(path);
      
      // Load content
      const content = await fs.readFile(path, config.encoding);
      
      // Find metadata by path
      const metadata = await findMetadataByPath(path);
      if (!metadata) {
        // Create minimal metadata if not found
        const stats = await fs.stat(path);
        const basicMetadata: SqlFileMetadata = {
          id: `file_${Date.now()}`,
          name: path.split('/').pop() || 'unknown',
          path,
          workspaceId: 'default',
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime,
          size: stats.size
        };
        
        return {
          ...basicMetadata,
          content,
          encoding: 'utf-8' as const
        };
      }

      return {
        ...metadata,
        content,
        encoding: 'utf-8' as const
      };
      
    } catch (error) {
      console.error(`Failed to load file by path ${path}:`, error);
      return null;
    }
  };

  // List SQL files in workspace
  const list = async (workspaceId: string): Promise<readonly SqlFileMetadata[]> => {
    try {
      const metadata = await loadMetadata(workspaceId);
      return Object.values(metadata.files);
      
    } catch (error) {
      console.error(`Failed to list files for workspace ${workspaceId}:`, error);
      return [];
    }
  };

  // Delete SQL file
  const delete_ = async (id: string): Promise<boolean> => {
    try {
      const filePath = await findFilePathById(id);
      if (!filePath) {
        return false;
      }

      // Delete file
      await fs.unlink(filePath.path);
      
      // Remove from metadata
      await removeFromMetadata(filePath.metadata.workspaceId, id);
      
      return true;
      
    } catch (error) {
      console.error(`Failed to delete file ${id}:`, error);
      return false;
    }
  };

  // Check if file exists
  const exists = async (path: string): Promise<boolean> => {
    try {
      await fs.access(path);
      return true;
    } catch {
      return false;
    }
  };

  // Helper functions
  async function ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }

  async function getMetadataFilePath(workspaceId: string): Promise<string> {
    const workspacePath = join(config.workspaceRoot, workspaceId);
    return join(workspacePath, config.metadataFileName);
  }

  async function loadMetadata(workspaceId: string): Promise<StoredFileMetadata> {
    try {
      const metadataPath = await getMetadataFilePath(workspaceId);
      await fs.access(metadataPath);
      
      const content = await fs.readFile(metadataPath, config.encoding);
      const parsed = JSON.parse(content);
      
      // Transform dates back to Date objects
      const files: Record<string, SqlFileMetadata> = {};
      for (const [id, file] of Object.entries(parsed.files || {})) {
        const fileData = file as SqlFileMetadata & { createdAt: string; modifiedAt: string };
        files[id] = {
          ...fileData,
          createdAt: new Date(fileData.createdAt),
          modifiedAt: new Date(fileData.modifiedAt)
        };
      }
      
      return { files };
      
    } catch {
      return { files: {} };
    }
  }

  async function updateMetadata(workspaceId: string, file: SqlFile): Promise<void> {
    const metadata = await loadMetadata(workspaceId);
    metadata.files[file.id] = toMetadata(file);
    
    const metadataPath = await getMetadataFilePath(workspaceId);
    await ensureDirectoryExists(dirname(metadataPath));
    
    await fs.writeFile(
      metadataPath, 
      JSON.stringify(metadata, null, 2), 
      config.encoding
    );
  }

  async function removeFromMetadata(workspaceId: string, fileId: string): Promise<void> {
    const metadata = await loadMetadata(workspaceId);
    delete metadata.files[fileId];
    
    const metadataPath = await getMetadataFilePath(workspaceId);
    await fs.writeFile(
      metadataPath,
      JSON.stringify(metadata, null, 2),
      config.encoding
    );
  }

  async function findFilePathById(id: string): Promise<{ path: string; metadata: SqlFileMetadata } | null> {
    try {
      // Search across all workspace metadata files
      const workspaces = await fs.readdir(config.workspaceRoot).catch(() => []);
      
      for (const workspace of workspaces) {
        const metadata = await loadMetadata(workspace);
        const fileMetadata = metadata.files[id];
        
        if (fileMetadata) {
          return {
            path: fileMetadata.path,
            metadata: fileMetadata
          };
        }
      }
      
      return null;
      
    } catch {
      return null;
    }
  }

  async function findMetadataByPath(path: string): Promise<SqlFileMetadata | null> {
    try {
      const workspaces = await fs.readdir(config.workspaceRoot).catch(() => []);
      
      for (const workspace of workspaces) {
        const metadata = await loadMetadata(workspace);
        
        for (const fileMetadata of Object.values(metadata.files)) {
          if (fileMetadata.path === path) {
            return fileMetadata;
          }
        }
      }
      
      return null;
      
    } catch {
      return null;
    }
  }

  return {
    save,
    load,
    loadByPath,
    list,
    delete: delete_,
    exists
  };
};