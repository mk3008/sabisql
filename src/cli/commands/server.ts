/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { startHonoServer } from '@server/index';

export const serverCommand = new Command('server')
  .description('Start SabiSQL web server with integrated SQL editor')
  .option('-p, --port <port>', 'Server port', '3000')
  .option('--host <host>', 'Server host', 'localhost')
  .option('--workspace <path>', 'Workspace directory for SQL files', './workspace')
  .action(async (options) => {
    try {
      console.log('🚀 Starting SabiSQL Server...');
      console.log('🔥 Using Hono for high-performance HTTP handling');
      console.log('============================');

      const port = parseInt(options.port);
      const { host, workspace } = options;

      // Start Hono server
      await startHonoServer({
        port,
        host,
        corsOrigin: `http://${host}:${port}`,
        enableRateLimit: true
      });
      
      console.log(`📁 Workspace directory: ${workspace}`);
      console.log('');
      console.log('🎯 Available endpoints:');
      console.log(`  • Web Interface: http://${host}:${port}/`);
      console.log(`  • Health Check: http://${host}:${port}/api/health`);
      console.log(`  • SQL Files API: http://${host}:${port}/api/sql-files`);
      console.log(`  • SQL Parser API: http://${host}:${port}/api/sql-parser`);
      console.log(`  • Query Execution API: http://${host}:${port}/api/query`);
      console.log('');
      console.log('🛑 Press Ctrl+C to stop the server');

      // Graceful shutdown
      process.on('SIGINT', () => {
        console.log('\n🛑 Shutting down SabiSQL Server...');
        console.log('✅ Server stopped gracefully');
        process.exit(0);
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