/**
 * Express server for SabiSQL web interface
 * Provides HTTP API for PostgreSQL query execution and management
 */

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { apiRoutes } from './routes/api';
import { createSqlFilesRouter } from './routes/sql-files';
import { createSqlParserRouter } from './routes/sql-parser';
import { createQueryExecutionRouter } from './routes/query-execution';
import { securityMiddleware } from './middleware/security';
import { createSqlFileService } from '@core/services/sql-file-service';
import { createPostgreSqlParserService } from '@core/services/sql-parser-service';
import { createQueryExecutionService } from '@core/services/query-execution-service';

export interface ServerConfig {
  readonly port: number;
  readonly host: string;
  readonly corsOrigin?: string;
  readonly enableRateLimit?: boolean;
}

// Create and configure Express app
const createApp = (config: ServerConfig): express.Application => {
  const app = express();
  
  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'fonts.googleapis.com'],
        fontSrc: ["'self'", 'fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"]
      }
    }
  }));
  
  // CORS configuration
  app.use(cors({
    origin: config.corsOrigin || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  
  // Rate limiting
  if (config.enableRateLimit !== false) {
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // Limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again later.',
      standardHeaders: true,
      legacyHeaders: false
    });
    
    app.use(limiter);
  }
  
  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  
  // Custom security middleware
  app.use(securityMiddleware);
  
  // API routes
  app.use('/api', apiRoutes);
  
  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ 
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0-beta.1'
    });
  });
  
  // Error handling middleware
  app.use((err: Error, _req: express.Request, res: express.Response) => {
    console.error('Server error:', err);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  });
  
  return app;
};

// Start server
export const startServer = async (config: ServerConfig): Promise<void> => {
  const app = createApp(config);
  
  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, config.host, () => {
      console.log(`SabiSQL server running at http://${config.host}:${config.port}`);
      resolve();
    });
    
    server.on('error', (error: Error) => {
      reject(error);
    });
  });
};

// Default server configuration
// Express server with SQL operations support
export const createSqlEditorServer = (config: ServerConfig & {
  readonly repository: import('@core/services/sql-file-service').SqlFileRepository;
}) => {
  const app = createApp(config);
  // Services are now imported at the top of the file
  
  // Create services
  const sqlFileService = createSqlFileService(config.repository);
  const sqlParserService = createPostgreSqlParserService();
  const queryExecutionService = createQueryExecutionService();
  
  // Setup SQL API routes
  app.use('/api/sql-files', createSqlFilesRouter({
    sqlFileService,
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedExtensions: ['.sql', '.psql']
  }));
  
  app.use('/api/sql-parser', createSqlParserRouter({
    parserService: sqlParserService,
    defaultFormattingOptions: {
      indent: '  ',
      uppercase: true,
      linesBetweenQueries: 2,
      maxLineLength: 100,
      preserveComments: true
    }
  }));
  
  app.use('/api/query', createQueryExecutionRouter({
    queryExecutionService,
    maxQueryDuration: 5 * 60 * 1000, // 5 minutes
    maxResultRows: 50000
  }));
  
  return app;
};

export const defaultServerConfig: ServerConfig = {
  port: 3000,
  host: 'localhost',
  corsOrigin: 'http://localhost:3000',
  enableRateLimit: true
};