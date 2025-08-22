/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { startHonoServer } from '@server/index';
import { configManager } from '@core/config/app-config';
import { exec } from 'child_process';

/**
 * Open browser on the given URL
 */
function openBrowser(url: string): void {
  const start = process.platform === 'win32' ? 'start' : 
                process.platform === 'darwin' ? 'open' : 'xdg-open';
  
  exec(`${start} ${url}`, (error) => {
    if (error) {
      console.warn(`Could not open browser automatically: ${error.message}`);
      console.log(`Please manually open: ${url}`);
    }
  });
}

export const serverCommand = new Command('server')
  .description('Start SabiSQL web server with integrated SQL editor')
  .option('-p, --port <port>', 'Override server port from config')
  .option('--host <host>', 'Override server host from config')
  .option('--workspace <path>', 'Override workspace directory from config')
  .option('--show-config', 'Display current configuration and exit')
  .option('--open-browser', 'Automatically open browser after server starts')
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
      const serverResult = await startHonoServer({
        port,
        host,
        frontendPort,
        enableRateLimit: true
      });

      // Get the actual port in case it was dynamically assigned
      const actualPort = serverResult.port || port;
      const webUrl = `http://${host}:${actualPort}/`;

      console.log('');
      console.log('🎯 Available endpoints:');
      console.log(`  • Web Interface: ${webUrl}`);
      console.log(`  • Health Check: http://${host}:${actualPort}/api/health`);
      console.log(`  • SQL Files API: http://${host}:${actualPort}/api/sql-files`);
      console.log(`  • SQL Parser API: http://${host}:${actualPort}/api/sql-parser`);
      console.log(`  • Query Execution API: http://${host}:${actualPort}/api/query`);
      console.log('');

      // Open browser if requested
      if (options.openBrowser) {
        console.log('🌐 Opening browser...');
        openBrowser(webUrl);
      }

      console.log('🛑 Press Ctrl+C to stop the server');

      // Graceful shutdown
      process.on('SIGINT', () => {
        console.log('\n🛑 Shutting down SabiSQL Server...');
        console.log('✅ Server stopped gracefully');
        process.exit(0);
      });

    } catch (error) {
      console.error('❌ Server failed to start:', (error as Error).message);
      if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
        console.error(`Port ${options.port} is already in use. Try a different port with --port option.`);
      } else if ((error as NodeJS.ErrnoException).code === 'EACCES') {
        console.error(`Permission denied. Try running with sudo or use a port above 1024.`);
      }
      process.exit(1);
    }
  });