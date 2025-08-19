/**
 * Hono server for SabiSQL web interface
 * Modern, fast HTTP API for PostgreSQL query execution and management
 */

import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
// Note: hono/rate-limiter might not be available, using simple rate limiting
import { validator } from 'hono/validator';
import { HTTPException } from 'hono/http-exception';

// Service imports
import { createPostgreSqlParserService } from '@core/services/sql-parser-service';
import { createQueryExecutionService } from '@core/services/query-execution-service';
import { ConnectionConfig } from '@core/entities/connection';

export interface HonoServerConfig {
  readonly port: number;
  readonly host: string;
  readonly corsOrigin?: string;
  readonly enableRateLimit?: boolean;
}

// Create services
const sqlParserService = createPostgreSqlParserService();
const queryExecutionService = createQueryExecutionService();

// Create Hono app
const app = new Hono();

// Global middleware
app.use('*', logger());
app.use('*', secureHeaders());

// CORS configuration
app.use('/api/*', cors({
  origin: (origin) => {
    // Allow all origins in development, restrict in production
    return origin || 'http://localhost:5173';
  },
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}));

// Simple rate limiting implementation
const requestCounts = new Map<string, { count: number; resetTime: number }>();

const queryRateLimit = async (c: any, next: any) => {
  const clientIP = c.env?.ip || c.req.header('x-forwarded-for') || 'unknown';
  const now = Date.now();
  const windowMs = 5 * 60 * 1000; // 5 minutes
  const limit = 50;
  
  const current = requestCounts.get(clientIP);
  
  if (!current || now > current.resetTime) {
    requestCounts.set(clientIP, { count: 1, resetTime: now + windowMs });
  } else {
    current.count++;
    if (current.count > limit) {
      throw new HTTPException(429, { message: 'Too many query execution requests, please try again later' });
    }
  }
  
  await next();
};

// Health check endpoint (before static files)
app.get('/api/health', (c) => {
  return c.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'sabisql-api'
  });
});

// Connection management endpoints
app.post('/api/connections/save',
  validator('json', (value) => {
    const { host, port, database, user, password } = value;
    
    if (!host || typeof host !== 'string') {
      throw new HTTPException(400, { message: 'Database host is required' });
    }
    
    if (!port || typeof port !== 'number' || port < 1 || port > 65535) {
      throw new HTTPException(400, { message: 'Valid database port (1-65535) is required' });
    }
    
    if (!database || typeof database !== 'string') {
      throw new HTTPException(400, { message: 'Database name is required' });
    }
    
    if (!user || typeof user !== 'string') {
      throw new HTTPException(400, { message: 'Database user is required' });
    }
    
    if (!password || typeof password !== 'string') {
      throw new HTTPException(400, { message: 'Database password is required' });
    }
    
    return value;
  }),
  async (c) => {
    try {
      const { host, port, database, user, password, name, ssl } = await c.req.json();
      
      // Import credential manager
      const { saveConnection } = await import('@adapters/security/credential-manager');
      
      // Create connection config
      const config: ConnectionConfig = {
        id: `conn_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
        name: name || `${user}@${host}:${port}/${database}`,
        host,
        port,
        database,
        user,
        password,
        ssl: ssl || false,
        createdAt: new Date(),
        lastUsed: new Date()
      };
      
      // Save connection securely
      await saveConnection(config);
      
      return c.json({
        success: true,
        message: 'Connection saved successfully',
        connectionId: config.id
      });
      
    } catch (error) {
      console.error('Save connection error:', error);
      return c.json({
        success: false,
        message: 'Failed to save connection',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
    }
  }
);

app.get('/api/connections/list', async (c) => {
  try {
    // Import credential manager
    const { listConnections } = await import('@adapters/security/credential-manager');
    
    const connections = await listConnections();
    
    return c.json({
      success: true,
      connections
    });
    
  } catch (error) {
    console.error('List connections error:', error);
    return c.json({
      success: false,
      message: 'Failed to list connections',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

app.get('/api/connections/:id', async (c) => {
  try {
    const connectionId = c.req.param('id');
    
    if (!connectionId) {
      throw new HTTPException(400, { message: 'Connection ID is required' });
    }
    
    // Import credential manager
    const { getConnection } = await import('@adapters/security/credential-manager');
    
    const connection = await getConnection(connectionId);
    
    if (!connection) {
      throw new HTTPException(404, { message: 'Connection not found' });
    }
    
    return c.json({
      success: true,
      connection
    });
    
  } catch (error) {
    console.error('Get connection error:', error);
    
    if (error instanceof HTTPException) {
      throw error;
    }
    
    return c.json({
      success: false,
      message: 'Failed to get connection',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

// Database connection test endpoint
app.post('/api/query/test-connection', 
  validator('json', (value) => {
    const { host, port, database, user, password } = value;
    
    if (!host || typeof host !== 'string') {
      throw new HTTPException(400, { message: 'Database host is required' });
    }
    
    if (!port || typeof port !== 'number' || port < 1 || port > 65535) {
      throw new HTTPException(400, { message: 'Valid database port (1-65535) is required' });
    }
    
    if (!database || typeof database !== 'string') {
      throw new HTTPException(400, { message: 'Database name is required' });
    }
    
    if (!user || typeof user !== 'string') {
      throw new HTTPException(400, { message: 'Database user is required' });
    }
    
    if (!password || typeof password !== 'string') {
      throw new HTTPException(400, { message: 'Database password is required' });
    }
    
    return value;
  }),
  async (c) => {
    try {
      const { host, port, database, user, password, ssl } = await c.req.json();
      
      // Create temporary ConnectionConfig for testing
      const testConfig: ConnectionConfig = {
        id: `test_${Date.now()}`,
        name: `Test connection to ${host}:${port}/${database}`,
        host,
        port,
        database,
        user,
        password,
        ssl: ssl || false,
        createdAt: new Date(),
        lastUsed: new Date()
      };
      
      // Test the connection using query execution service
      const testResult = await queryExecutionService.testConnection(testConfig);
      
      if (testResult.success) {
        return c.json({
          success: true,
          message: 'Connection successful',
          serverInfo: testResult.serverInfo
        });
      } else {
        return c.json({
          success: false,
          message: testResult.error || 'Connection failed',
          error: testResult.error
        }, 400);
      }
    } catch (error) {
      console.error('Connection test error:', error);
      return c.json({
        success: false,
        message: 'Connection test failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
    }
  }
);

// Query execution endpoint
app.post('/api/query/execute', 
  queryRateLimit,
  validator('json', (value) => {
    const { sql, connection } = value;
    
    // Validate required fields
    if (!sql || typeof sql !== 'string' || sql.trim().length === 0) {
      throw new HTTPException(400, { message: 'SQL query is required and must be non-empty' });
    }
    
    if (!connection || typeof connection !== 'object') {
      throw new HTTPException(400, { message: 'Database connection configuration is required' });
    }
    
    const { host, port, database, user, password, id, name, ssl } = connection;
    
    if (!host || typeof host !== 'string') {
      throw new HTTPException(400, { message: 'Database host is required' });
    }
    
    if (!port || typeof port !== 'number' || port < 1 || port > 65535) {
      throw new HTTPException(400, { message: 'Valid database port (1-65535) is required' });
    }
    
    if (!database || typeof database !== 'string') {
      throw new HTTPException(400, { message: 'Database name is required' });
    }
    
    if (!user || typeof user !== 'string') {
      throw new HTTPException(400, { message: 'Database user is required' });
    }
    
    // Create proper ConnectionConfig
    const connectionConfig: ConnectionConfig = {
      id: id || `conn_${Date.now()}`,
      name: name || `${host}:${port}/${database}`,
      host,
      port,
      database,
      user,
      password: password || '',
      ssl: ssl || false,
      createdAt: new Date(),
      lastUsed: new Date()
    };
    
    return {
      sql: sql.trim(),
      connection: connectionConfig
    };
  }),
  async (c) => {
    try {
      const { sql, connection } = c.req.valid('json');
      
      // Execute query with default options
      const result = await queryExecutionService.executeQuery(sql, connection, {
        maxRows: 1000,
        timeout: 30000
      });
      
      return c.json(result);
      
    } catch (error) {
      console.error('Query execution error:', error);
      
      if (error instanceof Error) {
        throw new HTTPException(500, { 
          message: 'Query execution failed',
          cause: error.message
        });
      }
      
      throw new HTTPException(500, { message: 'Internal server error' });
    }
  }
);

// SQL parsing endpoint
app.post('/api/sql-parser/parse',
  validator('json', (value) => {
    const { sql } = value;
    
    if (!sql || typeof sql !== 'string' || sql.trim().length === 0) {
      throw new HTTPException(400, { message: 'SQL query is required and must be non-empty' });
    }
    
    return { sql: sql.trim() };
  }),
  async (c) => {
    try {
      const { sql } = c.req.valid('json');
      
      const parseResult = sqlParserService.parseQuery(sql);
      
      return c.json({
        isValid: parseResult.isValid,
        errors: parseResult.errors,
        warnings: parseResult.warnings,
        // Don't include the actual query object to avoid serialization issues
        hasQuery: !!parseResult.query
      });
      
    } catch (error) {
      console.error('SQL parsing error:', error);
      
      throw new HTTPException(500, { 
        message: 'SQL parsing failed',
        cause: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// SQL formatting endpoint
app.post('/api/sql-parser/format',
  validator('json', (value) => {
    const { sql, options } = value;
    
    if (!sql || typeof sql !== 'string' || sql.trim().length === 0) {
      throw new HTTPException(400, { message: 'SQL query is required and must be non-empty' });
    }
    
    return { 
      sql: sql.trim(),
      options: options || {}
    };
  }),
  async (c) => {
    try {
      const { sql, options } = c.req.valid('json');
      
      const formatResult = sqlParserService.formatQuery(sql, options);
      
      return c.json(formatResult);
      
    } catch (error) {
      console.error('SQL formatting error:', error);
      
      throw new HTTPException(500, { 
        message: 'SQL formatting failed',
        cause: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
);

// SQL file operations endpoints
app.get('/api/sql-files', async (c) => {
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    
    // Create workspace directory if it doesn't exist
    const workspaceDir = path.join(process.cwd(), 'workspace');
    try {
      await fs.mkdir(workspaceDir, { recursive: true });
    } catch (error) {
      // Directory might already exist, ignore
    }
    
    // Read SQL files from workspace directory
    const files = await fs.readdir(workspaceDir);
    const sqlFiles = files.filter(file => file.endsWith('.sql'));
    
    const fileDetails = await Promise.all(
      sqlFiles.map(async (file) => {
        const filePath = path.join(workspaceDir, file);
        const stats = await fs.stat(filePath);
        
        return {
          name: file,
          path: filePath,
          lastModified: stats.mtime.toISOString(),
          size: stats.size
        };
      })
    );
    
    return c.json({ 
      success: true,
      files: fileDetails.sort((a, b) => a.name.localeCompare(b.name))
    });
  } catch (error) {
    console.error('Failed to list SQL files:', error);
    return c.json({
      success: false,
      message: 'Failed to retrieve SQL files',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

app.post('/api/sql-files',
  validator('json', (value) => {
    const { name, content } = value;
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      throw new HTTPException(400, { message: 'File name is required' });
    }
    
    if (content === undefined || typeof content !== 'string') {
      throw new HTTPException(400, { message: 'File content is required' });
    }
    
    return { 
      name: name.trim(),
      content 
    };
  }),
  async (c) => {
    try {
      const { name, content } = c.req.valid('json');
      const fs = await import('fs/promises');
      const path = await import('path');
      
      // Create workspace directory if it doesn't exist
      const workspaceDir = path.join(process.cwd(), 'workspace');
      await fs.mkdir(workspaceDir, { recursive: true });
      
      // Ensure filename ends with .sql
      const filename = name.endsWith('.sql') ? name : `${name}.sql`;
      const filePath = path.join(workspaceDir, filename);
      
      // Write file to workspace
      await fs.writeFile(filePath, content, 'utf8');
      
      return c.json({ 
        success: true,
        message: 'File saved successfully',
        filename,
        path: filePath
      }, 201);
      
    } catch (error) {
      console.error('Failed to save SQL file:', error);
      return c.json({
        success: false,
        message: 'Failed to save SQL file',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
    }
  }
);

// File rename endpoint
app.put('/api/sql-files/:filename',
  validator('json', (value) => {
    const { newName } = value;
    
    if (!newName || typeof newName !== 'string' || newName.trim().length === 0) {
      throw new HTTPException(400, { message: 'New file name is required' });
    }
    
    return { 
      newName: newName.trim()
    };
  }),
  async (c) => {
    try {
      const oldFilename = c.req.param('filename');
      const { newName } = c.req.valid('json');
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const workspaceDir = path.join(process.cwd(), 'workspace');
      
      // Ensure new filename ends with .sql
      const newFilename = newName.endsWith('.sql') ? newName : `${newName}.sql`;
      
      const oldPath = path.join(workspaceDir, oldFilename);
      const newPath = path.join(workspaceDir, newFilename);
      
      // Check if old file exists
      try {
        await fs.access(oldPath);
      } catch {
        throw new HTTPException(404, { message: 'File not found' });
      }
      
      // Check if new filename already exists
      try {
        await fs.access(newPath);
        throw new HTTPException(409, { message: 'File with new name already exists' });
      } catch (error: any) {
        if (error.code !== 'ENOENT') {
          throw error;
        }
      }
      
      // Rename file
      await fs.rename(oldPath, newPath);
      
      return c.json({ 
        success: true,
        message: 'File renamed successfully',
        oldName: oldFilename,
        newName: newFilename
      });
      
    } catch (error) {
      console.error('Failed to rename SQL file:', error);
      
      if (error instanceof HTTPException) {
        throw error;
      }
      
      return c.json({
        success: false,
        message: 'Failed to rename SQL file',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
    }
  }
);

// File delete endpoint
app.delete('/api/sql-files/:filename', async (c) => {
  try {
    const filename = c.req.param('filename');
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const workspaceDir = path.join(process.cwd(), 'workspace');
    const filePath = path.join(workspaceDir, filename);
    
    // Check if file exists
    try {
      await fs.access(filePath);
    } catch {
      throw new HTTPException(404, { message: 'File not found' });
    }
    
    // Delete file
    await fs.unlink(filePath);
    
    return c.json({ 
      success: true,
      message: 'File deleted successfully',
      filename
    });
    
  } catch (error) {
    console.error('Failed to delete SQL file:', error);
    
    if (error instanceof HTTPException) {
      throw error;
    }
    
    return c.json({
      success: false,
      message: 'Failed to delete SQL file',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

// Error handler
app.onError((err, c) => {
  console.error('Hono error:', err);
  
  if (err instanceof HTTPException) {
    return c.json({
      error: err.message,
      status: err.status
    }, err.status);
  }
  
  return c.json({
    error: 'Internal server error',
    status: 500
  }, 500);
});

// Serve static files from dist/ui directory (after API routes)
app.use('/*', serveStatic({ 
  root: './dist/ui',
  index: 'index.html'
}));

// 404 handler for non-existing files
app.notFound((c) => {
  return c.json({
    error: 'Not found',
    status: 404,
    path: c.req.path
  }, 404);
});

// Start server function
export const startHonoServer = (config: HonoServerConfig): Promise<void> => {
  return new Promise((resolve) => {
    console.log(`🚀 Starting Hono server on ${config.host}:${config.port}`);
    
    serve({
      fetch: app.fetch,
      port: config.port,
      hostname: config.host,
    }, () => {
      console.log(`✅ Hono server running at http://${config.host}:${config.port}`);
      console.log(`📊 Health check: http://${config.host}:${config.port}/api/health`);
      resolve();
    });
  });
};

export { app };