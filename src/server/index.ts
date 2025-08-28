/**
 * Hono server for SabiSQL web interface
 * Modern, fast HTTP API for PostgreSQL query execution and management
 */

import { Hono, Context, Next } from 'hono';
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
import { configManager } from '@core/config/app-config';

export interface HonoServerConfig {
  readonly port: number;
  readonly host: string;
  readonly corsOrigin?: string;
  readonly enableRateLimit?: boolean;
  readonly frontendPort?: number;
}

// Create services
const sqlParserService = createPostgreSqlParserService();
const queryExecutionService = createQueryExecutionService();

// Create Hono app
const app = new Hono();

// Log all incoming requests
app.use('*', async (c, next) => {
  console.log(`🌐 INCOMING: ${c.req.method} ${c.req.url}`);
  if (c.req.method !== 'GET') {
    try {
      const bodyText = await c.req.text();
      console.log(`🌐 BODY:`, bodyText);
    } catch (error) {
      console.log(`🌐 BODY: Unable to read body`, error);
    }
  }
  await next();
});

// Global middleware
// logger()を条件付きで無効化 - console.logの問題を回避
const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
if (!isDevelopment) {
  app.use('*', logger()); 
}
app.use('*', secureHeaders());

// CORS will be configured dynamically in startHonoServer function

// Simple rate limiting implementation
const requestCounts = new Map<string, { count: number; resetTime: number }>();

const queryRateLimit = async (c: Context, next: Next) => {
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
    service: 'sabisql-api',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Server configuration endpoint for frontend discovery
app.get('/api/config/server-info', (c) => {
  const serverConfig = configManager.getServerConfig();
  
  return c.json({
    port: serverConfig.port,
    host: serverConfig.host,
    baseUrl: `http://${serverConfig.host}:${serverConfig.port}`,
    timestamp: new Date().toISOString()
  });
});

// Connection management endpoints
app.post('/api/connections/save',
  validator('json', (value) => {
    const { host, port, database, user, password, id } = value;
    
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
    
    // Validate ID if provided (for edit mode)
    if (id !== undefined && (typeof id !== 'string' || id.length === 0)) {
      throw new HTTPException(400, { message: 'Connection ID must be a non-empty string' });
    }
    
    return value;
  }),
  async (c) => {
    try {
      const { host, port, database, user, password, name, ssl, id } = await c.req.json();
      
      // Import credential manager
      const { saveConnection, getConnection } = await import('@adapters/security/credential-manager');
      
      // Determine if this is an edit (id provided) or new connection
      const isEdit = !!id;
      let existingConnection: ConnectionConfig | null = null;
      
      console.log(`[CONNECTIONS] ${isEdit ? 'Editing' : 'Creating'} connection${isEdit ? ` with ID: ${id}` : ''}`);
      
      if (isEdit) {
        // Get existing connection to preserve createdAt
        existingConnection = await getConnection(id);
        if (!existingConnection) {
          throw new Error('Connection not found for editing');
        }
      }
      
      // Create connection config
      const config: ConnectionConfig = {
        id: isEdit ? id : `conn_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
        name: name || `${user}@${host}:${port}/${database}`,
        host,
        port,
        database,
        user,
        password,
        ssl: ssl || false,
        createdAt: isEdit ? existingConnection!.createdAt : new Date(),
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

// Delete connection endpoint
app.delete('/api/connections/:id', async (c) => {
  try {
    const connectionId = c.req.param('id');
    
    if (!connectionId) {
      throw new HTTPException(400, { message: 'Connection ID is required' });
    }
    
    // Import credential manager
    const { deleteConnection } = await import('@adapters/security/credential-manager');
    
    const deleted = await deleteConnection(connectionId);
    
    if (!deleted) {
      throw new HTTPException(404, { message: 'Connection not found' });
    }
    
    return c.json({
      success: true,
      message: 'Connection deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete connection error:', error);
    
    if (error instanceof HTTPException) {
      throw error;
    }
    
    return c.json({
      success: false,
      message: 'Failed to delete connection',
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
      
      console.log('Executing query:', sql);
      console.log('Connection config:', { host: connection.host, database: connection.database, user: connection.user });
      
      // Execute query with default options
      const result = await queryExecutionService.executeQuery(sql, connection, {
        maxRows: 1000,
        timeout: 30000
      });
      
      console.log('Query execution result:', result);
      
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

// Generate JSON filter conditions endpoint
app.post('/api/sql-parser/generate-filter-conditions',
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
      
      const filterConditions = sqlParserService.generateFilterConditions(sql);
      
      return c.json({
        success: true,
        filterConditions,
        sql: sql.trim()
      });
      
    } catch (error) {
      console.error('Filter condition generation error:', error);
      
      return c.json({
        success: false,
        message: 'Failed to generate filter conditions',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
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
      
      // Create corresponding JSON metadata file
      const jsonFileName = filename.replace('.sql', '.json');
      const jsonFilePath = path.join(workspaceDir, jsonFileName);
      
      const metadata = {
        fileName: filename,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
        version: 1,
        description: '',
        tags: [],
        executionHistory: []
      };
      
      await fs.writeFile(jsonFilePath, JSON.stringify(metadata, null, 2), 'utf-8');
      
      return c.json({ 
        success: true,
        message: 'File saved successfully',
        filename,
        path: filePath,
        metadataFile: jsonFileName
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
      } catch (error: unknown) {
        if (error instanceof Error && 'code' in error && error.code !== 'ENOENT') {
          throw error;
        }
      }
      
      // Rename file
      await fs.rename(oldPath, newPath);
      
      // Also rename the corresponding JSON metadata file
      const oldJsonFilename = oldFilename.replace('.sql', '.json');
      const newJsonFilename = newFilename.replace('.sql', '.json');
      const oldJsonPath = path.join(workspaceDir, oldJsonFilename);
      const newJsonPath = path.join(workspaceDir, newJsonFilename);
      
      try {
        await fs.access(oldJsonPath);
        await fs.rename(oldJsonPath, newJsonPath);
        
        // Update the fileName field in the JSON metadata
        try {
          const metadata = JSON.parse(await fs.readFile(newJsonPath, 'utf-8'));
          metadata.fileName = newFilename;
          metadata.lastModified = new Date().toISOString();
          await fs.writeFile(newJsonPath, JSON.stringify(metadata, null, 2), 'utf-8');
        } catch (err) {
          console.warn('Failed to update metadata fileName:', err);
        }
      } catch {
        // JSON file doesn't exist, that's okay
      }
      
      return c.json({ 
        success: true,
        message: 'File renamed successfully',
        oldName: oldFilename,
        newName: newFilename,
        oldMetadata: oldJsonFilename,
        newMetadata: newJsonFilename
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
    
    // Also delete the corresponding JSON metadata file
    const jsonFilename = filename.replace('.sql', '.json');
    const jsonFilePath = path.join(workspaceDir, jsonFilename);
    
    try {
      await fs.unlink(jsonFilePath);
    } catch {
      // JSON file doesn't exist, that's okay
    }
    
    return c.json({ 
      success: true,
      message: 'File deleted successfully',
      filename,
      deletedMetadata: jsonFilename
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

// Get individual SQL file content
app.get('/api/sql-files/:filename', async (c) => {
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
    
    // Read file content
    const content = await fs.readFile(filePath, 'utf-8');
    console.log('📖 SERVER READ: Reading file', filename);
    console.log('📖 SERVER READ: Content from disk:', JSON.stringify(content)); 
    console.log('📖 SERVER READ: Content length:', content.length);
    
    // Ensure corresponding JSON metadata file exists
    const jsonFileName = filename.replace('.sql', '.json');
    const jsonFilePath = path.join(workspaceDir, jsonFileName);
    
    let metadata;
    try {
      const existingJson = await fs.readFile(jsonFilePath, 'utf-8');
      metadata = JSON.parse(existingJson);
    } catch {
      // JSON file doesn't exist, create new one
      const stats = await fs.stat(filePath);
      metadata = {
        fileName: filename,
        createdAt: stats.birthtime.toISOString(),
        lastModified: stats.mtime.toISOString(),
        version: 1,
        description: '',
        tags: [],
        executionHistory: []
      };
      await fs.writeFile(jsonFilePath, JSON.stringify(metadata, null, 2), 'utf-8');
    }
    
    return c.json({ 
      success: true,
      filename,
      content,
      metadata
    });
    
  } catch (error) {
    console.error('Failed to read SQL file:', error);
    
    if (error instanceof HTTPException) {
      throw error;
    }
    
    return c.json({
      success: false,
      message: 'Failed to read SQL file',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, 500);
  }
});

// Update SQL file content (for saving from editor)
app.put('/api/sql-files/:filename/content',
  validator('json', (value) => {
    const { content } = value;
    
    if (typeof content !== 'string') {
      throw new HTTPException(400, { message: 'Content must be a string' });
    }
    
    return { content };
  }),
  async (c) => {
    try {
      const filename = c.req.param('filename');
      const { content } = c.req.valid('json');
      console.log('🌍 SERVER SAVE: Saving file', filename);
      console.log('🌍 SERVER SAVE: Content being saved:', JSON.stringify(content));
      console.log('🌍 SERVER SAVE: Content length:', content.length);
      
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const workspaceDir = path.join(process.cwd(), 'workspace');
      console.log('📁 Server: Workspace directory:', workspaceDir);
      
      // Ensure workspace directory exists
      try {
        await fs.mkdir(workspaceDir, { recursive: true });
      } catch {
        // Directory already exists
      }
      
      const filePath = path.join(workspaceDir, filename);
      console.log('📝 Server: Writing to file:', filePath);
      
      // Write file content
      await fs.writeFile(filePath, content, 'utf-8');
      console.log('✅ Server: File written successfully');
      
      // Create/update corresponding JSON metadata file
      const jsonFileName = filename.replace('.sql', '.json');
      const jsonFilePath = path.join(workspaceDir, jsonFileName);
      
      const metadata = {
        fileName: filename,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
        version: 1,
        description: '',
        tags: [],
        executionHistory: []
      };
      
      // Only create JSON if it doesn't exist, otherwise update lastModified
      try {
        const existingJson = await fs.readFile(jsonFilePath, 'utf-8');
        const existingMetadata = JSON.parse(existingJson);
        existingMetadata.lastModified = new Date().toISOString();
        await fs.writeFile(jsonFilePath, JSON.stringify(existingMetadata, null, 2), 'utf-8');
      } catch {
        // JSON file doesn't exist, create new one
        await fs.writeFile(jsonFilePath, JSON.stringify(metadata, null, 2), 'utf-8');
      }
      
      console.log('🎉 Server: Save operation completed successfully');
      return c.json({ 
        success: true,
        message: 'File saved successfully',
        filename,
        metadataFile: jsonFileName
      });
      
    } catch (error) {
      console.error('❌ Server: Failed to save SQL file:', error);
      
      if (error instanceof HTTPException) {
        throw error;
      }
      
      return c.json({
        success: false,
        message: 'Failed to save SQL file',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
    }
  }
);

// Update JSON metadata file (for filter conditions)
app.put('/api/sql-files/:filename/metadata',
  validator('json', (value) => {
    if (typeof value !== 'object' || value === null) {
      throw new HTTPException(400, { message: 'Metadata must be an object' });
    }
    
    return value;
  }),
  async (c) => {
    try {
      const filename = c.req.param('filename');
      const metadata = c.req.valid('json');
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const workspaceDir = path.join(process.cwd(), 'workspace');
      
      // Ensure workspace directory exists
      try {
        await fs.mkdir(workspaceDir, { recursive: true });
      } catch {
        // Directory already exists
      }
      
      // Convert .sql filename to .json filename
      const jsonFileName = filename.endsWith('.sql') 
        ? filename.replace('.sql', '.json') 
        : filename.endsWith('.json') 
          ? filename 
          : `${filename}.json`;
      
      const jsonFilePath = path.join(workspaceDir, jsonFileName);
      
      let existingMetadata;
      try {
        const existingJson = await fs.readFile(jsonFilePath, 'utf-8');
        existingMetadata = JSON.parse(existingJson);
      } catch {
        // JSON file doesn't exist, create new metadata structure
        existingMetadata = {
          fileName: filename,
          createdAt: new Date().toISOString(),
          lastModified: new Date().toISOString(),
          version: 1,
          description: '',
          tags: [],
          executionHistory: []
        };
      }
      
      // Merge the new metadata with existing, preserving structure
      const updatedMetadata = {
        ...existingMetadata,
        ...metadata,
        lastModified: new Date().toISOString()
      };
      
      // Write updated metadata to JSON file
      await fs.writeFile(jsonFilePath, JSON.stringify(updatedMetadata, null, 2), 'utf-8');
      
      return c.json({ 
        success: true,
        message: 'Metadata updated successfully',
        filename: jsonFileName,
        metadata: updatedMetadata
      });
      
    } catch (error) {
      console.error('Failed to update metadata:', error);
      
      if (error instanceof HTTPException) {
        throw error;
      }
      
      return c.json({
        success: false,
        message: 'Failed to update metadata',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 500);
    }
  }
);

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

// Start server function with port collision handling
export const startHonoServer = async (config: HonoServerConfig): Promise<{ port: number; server: ReturnType<typeof serve> }> => {
  // Import port availability functions
  const { isPortAvailable, findAvailablePort } = await import('@core/config/app-config');
  
  let actualPort = config.port;
  
  // Check if the configured port is available
  try {
    if (!(await isPortAvailable(config.port))) {
      console.warn(`⚠️  Port ${config.port} is in use, finding alternative...`);
      actualPort = await findAvailablePort(config.port);
      console.log(`✅ Found available port: ${actualPort}`);
    }
  } catch (error) {
    console.error('❌ Failed to check port availability:', error);
    // Continue with configured port as fallback
  }
  
  // Configure CORS origins - generate dynamically for port range
  const allowedOrigins = [];
  
  // Add configured frontend ports
  const frontendPort = config.frontendPort || 3012;
  allowedOrigins.push(
    `http://${config.host}:${frontendPort}`,
    `http://127.0.0.1:${frontendPort}`,
    `http://localhost:${frontendPort}`
  );
  
  // Add dynamic port range for development scenarios
  const basePort = Math.min(config.port, frontendPort);
  for (let port = basePort; port < basePort + 10; port++) {
    allowedOrigins.push(`http://localhost:${port}`);
  }
  
  if (config.corsOrigin) {
    allowedOrigins.push(config.corsOrigin);
  }
  
  // Configure CORS middleware dynamically
  app.use('/api/*', cors({
    origin: allowedOrigins,
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }));
  
  console.log(`🚀 Starting Hono server on ${config.host}:${actualPort}`);
  console.log(`🔗 CORS allowed origins: ${allowedOrigins.join(', ')}`);
  
  return new Promise<{ port: number; server: ReturnType<typeof serve> }>((resolve, reject) => {
    try {
      const server = serve({
        fetch: app.fetch,
        port: actualPort,
        hostname: config.host,
      }, () => {
        console.log(`✅ Hono server running at http://${config.host}:${actualPort}`);
        console.log(`📊 Health check: http://${config.host}:${actualPort}/api/health`);
        resolve({ port: actualPort, server });
      });
      
      // Handle server errors
      server.on?.('error', (error: Error) => {
        console.error('❌ Server error:', error);
        reject(error);
      });
      
    } catch (error) {
      console.error('❌ Failed to start server:', error);
      reject(error);
    }
  });
};
