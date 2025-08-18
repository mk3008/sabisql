/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { createSqlEditorServer } from '@server/index';
import { createFilesystemSqlFileRepository } from '@adapters/filesystem/sql-file-repository';

export const serverCommand = new Command('server')
  .description('Start SabiSQL web server with integrated SQL editor')
  .option('-p, --port <port>', 'Server port', '3000')
  .option('--host <host>', 'Server host', 'localhost')
  .option('--workspace <path>', 'Workspace directory for SQL files', './workspace')
  .action(async (options) => {
    try {
      console.log('🚀 Starting SabiSQL Server...');
      console.log('============================');

      // Create filesystem repository for SQL file management
      const repository = createFilesystemSqlFileRepository({
        workspaceRoot: options.workspace,
        metadataFileName: '.sabisql-metadata.json',
        encoding: 'utf-8'
      });

      // Create integrated server with all services
      const server = createSqlEditorServer({
        port: parseInt(options.port),
        host: options.host,
        corsOrigin: `http://${options.host}:${options.port}`,
        enableRateLimit: true,
        repository
      });

      // Start server
      await new Promise<void>((resolve, reject) => {
        const serverInstance = server.listen(parseInt(options.port), options.host, () => {
          console.log(`✅ SabiSQL Server running at http://${options.host}:${options.port}`);
          console.log(`📁 Workspace directory: ${options.workspace}`);
          console.log('');
          console.log('🎯 Available endpoints:');
          console.log('  • Web Interface: http://' + options.host + ':' + options.port);
          console.log('  • Health Check: http://' + options.host + ':' + options.port + '/health');
          console.log('  • SQL Files API: http://' + options.host + ':' + options.port + '/api/sql-files');
          console.log('  • SQL Parser API: http://' + options.host + ':' + options.port + '/api/sql-parser');
          console.log('  • Query Execution API: http://' + options.host + ':' + options.port + '/api/query');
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