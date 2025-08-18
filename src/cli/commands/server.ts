/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { createSqlEditorServer } from '@server/index';
import { startHonoServer } from '@server/hono-server';
import { createFilesystemSqlFileRepository } from '@adapters/filesystem/sql-file-repository';

export const serverCommand = new Command('server')
  .description('Start SabiSQL web server with integrated SQL editor')
  .option('-p, --port <port>', 'Server port', '3000')
  .option('--host <host>', 'Server host', 'localhost')
  .option('--workspace <path>', 'Workspace directory for SQL files', './workspace')
  .option('--engine <engine>', 'Server engine (express|hono)', 'hono')
  .action(async (options) => {
    try {
      console.log('🚀 Starting SabiSQL Server...');
      console.log(`📋 Engine: ${options.engine.toUpperCase()}`);
      console.log('============================');

      const port = parseInt(options.port);
      const { host, workspace, engine } = options;

      if (engine === 'hono') {
        // Start Hono server
        console.log('🔥 Using Hono for high-performance HTTP handling');
        
        await startHonoServer({
          port,
          host,
          corsOrigin: `http://${host}:${port}`,
          enableRateLimit: true
        });
        
        console.log(`📁 Workspace directory: ${workspace}`);
        console.log('');
        console.log('🎯 Available endpoints:');
        console.log(`  • Health Check: http://${host}:${port}/api/health`);
        console.log(`  • SQL Files API: http://${host}:${port}/api/sql-files`);
        console.log(`  • SQL Parser API: http://${host}:${port}/api/sql-parser`);
        console.log(`  • Query Execution API: http://${host}:${port}/api/query`);
        console.log('');
        console.log('🛑 Press Ctrl+C to stop the server');
        
      } else if (engine === 'express') {
        // Legacy Express server
        console.log('⚡ Using Express for traditional HTTP handling');
        
        // Create filesystem repository for SQL file management
        const repository = createFilesystemSqlFileRepository({
          workspaceRoot: workspace,
          metadataFileName: '.sabisql-metadata.json',
          encoding: 'utf-8'
        });

        // Create integrated server with all services
        const server = createSqlEditorServer({
          port,
          host,
          corsOrigin: `http://${host}:${port}`,
          enableRateLimit: true,
          repository
        });

        // Start Express server
        await new Promise<void>((resolve, reject) => {
          const serverInstance = server.listen(port, host, () => {
            console.log(`✅ SabiSQL Server running at http://${host}:${port}`);
            console.log(`📁 Workspace directory: ${workspace}`);
            console.log('');
            console.log('🎯 Available endpoints:');
            console.log(`  • Web Interface: http://${host}:${port}`);
            console.log(`  • Health Check: http://${host}:${port}/health`);
            console.log(`  • SQL Files API: http://${host}:${port}/api/sql-files`);
            console.log(`  • SQL Parser API: http://${host}:${port}/api/sql-parser`);
            console.log(`  • Query Execution API: http://${host}:${port}/api/query`);
            console.log('');
            console.log('🛑 Press Ctrl+C to stop the server');
            resolve();
          });

          serverInstance.on('error', (error: Error) => {
            reject(error);
          });

          // Graceful shutdown
          process.on('SIGINT', () => {
            console.log('\n🛑 Shutting down SabiSQL Server...');
            serverInstance.close(() => {
              console.log('✅ Server stopped gracefully');
              process.exit(0);
            });
          });
        });
        
      } else {
        throw new Error(`Unknown server engine: ${engine}. Use 'express' or 'hono'`);
      }

      // Graceful shutdown for Hono
      if (engine === 'hono') {
        process.on('SIGINT', () => {
          console.log('\n🛑 Shutting down SabiSQL Server...');
          console.log('✅ Server stopped gracefully');
          process.exit(0);
        });
      }

    } catch (error) {
      console.error('❌ Server failed to start:', (error as Error).message);
      if ((error as any).code === 'EADDRINUSE') {
        console.error(`Port ${options.port} is already in use. Try a different port with --port option.`);
      } else if ((error as any).code === 'EACCES') {
        console.error(`Permission denied. Try running with sudo or use a port above 1024.`);
      }
      process.exit(1);
    }
  });