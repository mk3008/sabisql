/**
 * SQL Files API Routes
 * Express routes for SQL file CRUD operations
 */

import { Router, Request, Response } from 'express';
import { SqlFileRepository } from '@core/services/sql-file-service';
import { createSqlFileService, SqlFileServiceConfig } from '@core/services/sql-file-service';
import { rateLimit } from 'express-rate-limit';
import { body, param, query, validationResult } from 'express-validator';

export interface SqlFilesRouteConfig {
  readonly sqlFileService: ReturnType<typeof createSqlFileService>;
  readonly maxFileSize: number;
  readonly allowedExtensions: readonly string[];
}

// Rate limiting for file operations
const fileOperationsLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many file operations, please try again later'
});

// Input validation middleware
const createFileValidation = [
  body('name').isString().isLength({ min: 1, max: 255 }).trim(),
  body('content').isString(),
  body('workspaceId').isString().isLength({ min: 1, max: 50 }),
  body('directory').optional().isString().isLength({ max: 255 })
];

const updateFileValidation = [
  param('id').isString().isLength({ min: 1 }),
  body('content').isString()
];

const renameFileValidation = [
  param('id').isString().isLength({ min: 1 }),
  body('newName').isString().isLength({ min: 1, max: 255 }).trim()
];

const workspaceValidation = [
  param('workspaceId').isString().isLength({ min: 1, max: 50 })
];

const fileIdValidation = [
  param('id').isString().isLength({ min: 1 })
];

export const createSqlFilesRouter = (config: SqlFilesRouteConfig): Router => {
  const router = Router();
  const { sqlFileService } = config;

  // Apply rate limiting to all routes
  router.use(fileOperationsLimit);

  // Create new SQL file
  router.post('/files', createFileValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { name, content, workspaceId, directory } = req.body;
      
      const file = await sqlFileService.createFile({
        name,
        content,
        workspaceId,
        directory
      });

      res.status(201).json({
        success: true,
        file: {
          id: file.id,
          name: file.name,
          path: file.path,
          workspaceId: file.workspaceId,
          size: file.size,
          createdAt: file.createdAt,
          modifiedAt: file.modifiedAt
        }
      });

    } catch (error) {
      const errorMessage = (error as Error).message;
      res.status(400).json({ 
        error: 'Failed to create file',
        message: errorMessage 
      });
    }
  });

  // Get SQL file by ID
  router.get('/files/:id', fileIdValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { id } = req.params;
      const file = await sqlFileService.loadFile(id);

      if (!file) {
        return res.status(404).json({ 
          error: 'File not found' 
        });
      }

      res.json({
        success: true,
        file
      });

    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to load file',
        message: (error as Error).message 
      });
    }
  });

  // Get file metadata (without content)
  router.get('/files/:id/metadata', fileIdValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { id } = req.params;
      const metadata = await sqlFileService.getFileMetadata(id);

      if (!metadata) {
        return res.status(404).json({ 
          error: 'File not found' 
        });
      }

      res.json({
        success: true,
        metadata
      });

    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to load file metadata',
        message: (error as Error).message 
      });
    }
  });

  // Update SQL file content
  router.put('/files/:id', updateFileValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { id } = req.params;
      const { content } = req.body;

      const updatedFile = await sqlFileService.updateFile(id, content);

      res.json({
        success: true,
        file: {
          id: updatedFile.id,
          name: updatedFile.name,
          path: updatedFile.path,
          workspaceId: updatedFile.workspaceId,
          size: updatedFile.size,
          modifiedAt: updatedFile.modifiedAt
        }
      });

    } catch (error) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes('not found')) {
        return res.status(404).json({ 
          error: 'File not found' 
        });
      }

      res.status(400).json({ 
        error: 'Failed to update file',
        message: errorMessage 
      });
    }
  });

  // Rename SQL file
  router.patch('/files/:id/rename', renameFileValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { id } = req.params;
      const { newName } = req.body;

      const renamedFile = await sqlFileService.renameFile(id, newName);

      res.json({
        success: true,
        file: {
          id: renamedFile.id,
          name: renamedFile.name,
          path: renamedFile.path,
          workspaceId: renamedFile.workspaceId,
          modifiedAt: renamedFile.modifiedAt
        }
      });

    } catch (error) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes('not found')) {
        return res.status(404).json({ 
          error: 'File not found' 
        });
      }

      res.status(400).json({ 
        error: 'Failed to rename file',
        message: errorMessage 
      });
    }
  });

  // Delete SQL file
  router.delete('/files/:id', fileIdValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { id } = req.params;
      const deleted = await sqlFileService.deleteFile(id);

      if (!deleted) {
        return res.status(404).json({ 
          error: 'File not found' 
        });
      }

      res.json({
        success: true,
        message: 'File deleted successfully'
      });

    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to delete file',
        message: (error as Error).message 
      });
    }
  });

  // List files in workspace
  router.get('/workspaces/:workspaceId/files', workspaceValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { workspaceId } = req.params;
      const files = await sqlFileService.listFiles(workspaceId);

      res.json({
        success: true,
        files: files.map(file => ({
          id: file.id,
          name: file.name,
          path: file.path,
          workspaceId: file.workspaceId,
          size: file.size,
          createdAt: file.createdAt,
          modifiedAt: file.modifiedAt
        }))
      });

    } catch (error) {
      res.status(500).json({ 
        error: 'Failed to list files',
        message: (error as Error).message 
      });
    }
  });

  return router;
};