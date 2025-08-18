/**
 * Query Execution API Routes
 * Express routes for SQL query execution and management
 */

import { Router, Request, Response } from 'express';
import { createQueryExecutionService, QueryExecutionOptions } from '@core/services/query-execution-service';
import { ConnectionConfig } from '@core/entities/connection';
import { rateLimit } from 'express-rate-limit';
import { body, validationResult } from 'express-validator';

export interface QueryExecutionRouteConfig {
  readonly queryExecutionService: ReturnType<typeof createQueryExecutionService>;
  readonly maxQueryDuration: number;
  readonly maxResultRows: number;
}

// Rate limiting for query execution
const queryExecutionLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 50, // Allow 50 queries per 5 minutes per IP
  message: 'Too many query execution requests, please try again later'
});

// Input validation
const executeQueryValidation = [
  body('sql').isString().isLength({ min: 1 }).trim(),
  body('connection').isObject(),
  body('connection.host').isString().isLength({ min: 1 }),
  body('connection.port').isInt({ min: 1, max: 65535 }),
  body('connection.database').isString().isLength({ min: 1 }),
  body('connection.user').isString().isLength({ min: 1 }),
  body('connection.password').isString(),
  body('connection.ssl').optional().isBoolean(),
  body('options').optional().isObject(),
  body('options.timeout').optional().isInt({ min: 1000, max: 300000 }), // 1s to 5min
  body('options.maxRows').optional().isInt({ min: 1, max: 50000 }),
  body('options.includeMetadata').optional().isBoolean()
];

const validateQueryValidation = [
  body('sql').isString().isLength({ min: 1 }).trim()
];

const cancelQueryValidation = [
  body('queryId').isString().isLength({ min: 1 })
];

export const createQueryExecutionRouter = (config: QueryExecutionRouteConfig): Router => {
  const router = Router();
  const { queryExecutionService } = config;

  // Apply rate limiting to all routes
  router.use(queryExecutionLimit);

  // Execute SQL query
  router.post('/execute', executeQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql, connection, options = {} } = req.body;

      // Merge with default options and config limits
      const executionOptions: QueryExecutionOptions = {
        timeout: Math.min(options.timeout || 30000, config.maxQueryDuration),
        maxRows: Math.min(options.maxRows || 10000, config.maxResultRows),
        includeMetadata: options.includeMetadata !== false
      };

      // Validate connection configuration
      const connectionConfig: ConnectionConfig = {
        id: `temp_${Date.now()}`,
        name: 'Temporary Connection',
        host: connection.host,
        port: connection.port,
        database: connection.database,
        user: connection.user,
        password: connection.password,
        ssl: connection.ssl || false,
        createdAt: new Date(),
        lastUsed: new Date()
      };

      // Execute query
      const result = await queryExecutionService.executeQuery(sql, connectionConfig, executionOptions);

      if (result.success) {
        return res.json({
          success: true,
          result: {
            rows: result.rows,
            rowCount: result.rowCount,
            columns: result.columns,
            executionTime: result.executionTime,
            command: result.command
          }
        });
      } else {
        return res.status(400).json({
          success: false,
          error: result.error,
          executionTime: result.executionTime
        });
      }

    } catch (error) {
      return res.status(500).json({ 
        error: 'Query execution failed',
        message: (error as Error).message 
      });
    }
  });

  // Validate SQL query syntax
  router.post('/validate', validateQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { sql } = req.body;
      const validation = await queryExecutionService.validateQuery(sql);

      return res.json({
        success: true,
        validation: {
          isValid: validation.isValid,
          errors: validation.errors
        }
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Query validation failed',
        message: (error as Error).message 
      });
    }
  });

  // Cancel running query
  router.post('/cancel', cancelQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { queryId } = req.body;
      const cancelled = await queryExecutionService.cancelQuery(queryId);

      return res.json({
        success: true,
        cancelled
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Query cancellation failed',
        message: (error as Error).message 
      });
    }
  });

  // Test database connection
  router.post('/test-connection', executeQueryValidation, async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ 
          error: 'Validation error', 
          details: errors.array() 
        });
      }

      const { connection } = req.body;

      // Use simple SELECT query to test connection
      const testSql = 'SELECT version() AS postgresql_version, current_database() AS database_name';
      
      const connectionConfig: ConnectionConfig = {
        id: `test_${Date.now()}`,
        name: 'Connection Test',
        host: connection.host,
        port: connection.port,
        database: connection.database,
        user: connection.user,
        password: connection.password,
        ssl: connection.ssl || false,
        createdAt: new Date(),
        lastUsed: new Date()
      };

      const result = await queryExecutionService.executeQuery(testSql, connectionConfig, {
        timeout: 10000, // 10 seconds for connection test
        maxRows: 1,
        includeMetadata: false
      });

      if (result.success && result.rows && result.rows.length > 0) {
        return res.json({
          success: true,
          connectionInfo: {
            postgresql_version: result.rows[0].postgresql_version,
            database_name: result.rows[0].database_name,
            executionTime: result.executionTime
          }
        });
      } else {
        return res.status(400).json({
          success: false,
          error: result.error || 'Connection test failed'
        });
      }

    } catch (error) {
      return res.status(500).json({ 
        error: 'Connection test failed',
        message: (error as Error).message 
      });
    }
  });

  // Get query execution statistics
  router.get('/stats', async (_req: Request, res: Response) => {
    try {
      // TODO: Implement query execution statistics
      // This could include active queries, execution history, performance metrics, etc.
      
      return res.json({
        success: true,
        stats: {
          activeQueries: 0, // Placeholder
          totalExecutions: 0, // Placeholder
          avgExecutionTime: 0 // Placeholder
        }
      });

    } catch (error) {
      return res.status(500).json({ 
        error: 'Failed to get query stats',
        message: (error as Error).message 
      });
    }
  });

  return router;
};