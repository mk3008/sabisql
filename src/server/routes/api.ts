/**
 * API routes for PostgreSQL operations
 * RESTful endpoints for connection management and query execution
 */

import { Router, Request, Response } from 'express';
import { 
  listConnections, 
  getConnection, 
  saveConnection
} from '@adapters/security/credential-manager';
import { createConnection, testConnection } from '@adapters/postgresql/connection-manager';
import { executeQuery } from '@adapters/postgresql/query-executor';
import { createConnectionConfig } from '@core/entities/connection';

export const apiRoutes = Router();

// Connection management endpoints

// GET /api/connections - List all saved connections
apiRoutes.get('/connections', async (_req: Request, res: Response) => {
  try {
    const connections = await listConnections();
    res.json({ connections });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// POST /api/connections - Save a new connection
apiRoutes.post('/connections', async (req: Request, res: Response) => {
  try {
    const { name, host, port, database, user, password, ssl } = req.body;
    
    if (!name || !host || !port || !database || !user || !password) {
      res.status(400).json({ 
        error: 'Missing required connection parameters' 
      });
      return;
    }
    
    const connectionConfig = createConnectionConfig({
      id: `${user}@${host}:${port}/${database}`,
      name,
      host,
      port: parseInt(port),
      database,
      user,
      password,
      ssl: ssl || false
    });
    
    // Test connection before saving
    await testConnection(connectionConfig);
    
    // Save connection
    await saveConnection(connectionConfig);
    
    res.json({ 
      message: 'Connection saved successfully',
      connectionId: connectionConfig.id
    });
    
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});

// POST /api/query - Execute SQL query
apiRoutes.post('/query', async (req: Request, res: Response) => {
  try {
    const { connectionId, sql, options = {} } = req.body;
    
    if (!connectionId || !sql) {
      res.status(400).json({ 
        error: 'Connection ID and SQL query are required' 
      });
      return;
    }
    
    // Get connection configuration
    const connectionConfig = await getConnection(connectionId);
    if (!connectionConfig) {
      res.status(404).json({ error: 'Connection not found' });
      return;
    }
    
    // Create database connection
    const client = await createConnection(connectionConfig);
    
    try {
      // Execute query
      const result = await executeQuery(client, sql, options);
      
      res.json({
        success: true,
        result: {
          rows: result.rows,
          rowCount: result.rowCount,
          columns: result.columns,
          executionTimeMs: result.executionTimeMs
        }
      });
      
    } finally {
      await client.end();
    }
    
  } catch (error) {
    res.status(400).json({ 
      success: false,
      error: (error as Error).message 
    });
  }
});