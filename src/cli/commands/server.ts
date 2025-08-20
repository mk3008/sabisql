/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { startHonoServer } from '@server/index';
import { configManager } from '@core/config/app-config';

export const serverCommand = new Command('server')
  .description('Start SabiSQL web server with integrated SQL editor')
  .option('-p, --port <port>', 'Override server port from config')
  .option('--host <host>', 'Override server host from config')
  .option('--workspace <path>', 'Override workspace directory from config')
  .option('--show-config', 'Display current configuration and exit')
  .action(async (options) => {
    try {
      // Show config and exit if requested
      if (options.showConfig) {
        configManager.printConfig();
        return;
      }

      console.log('🚀 Starting SabiSQL Server...');
      console.log('🔥 Using Hono for high-performance HTTP handling');
      console.log('============================');

      // Get configuration with CLI overrides
      const config = configManager.getServerConfig();
      const fullConfig = configManager.getConfig();
      const port = options.port ? parseInt(options.port) : config.port;
      const host = options.host || config.host;
      const workspace = options.workspace || config.workspacePath;
      const frontendPort = fullConfig.frontend?.port || 3003;

      // Display effective configuration
      console.log(`📡 Server: http://${host}:${port}`);
      console.log(`🖥️  Frontend: http://${host}:${frontendPort}`);
      console.log(`📁 Workspace: ${workspace}`);

      // Start Hono server
      await startHonoServer({
        port,
        host,
        frontendPort,
        enableRateLimit: true
      });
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