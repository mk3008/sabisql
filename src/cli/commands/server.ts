/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { startHonoServer } from '@server/index';
import { configManager } from '@core/config/app-config';
import { exec } from 'child_process';
import { existsSync } from 'fs';
import { resolve } from 'path';
import * as http from 'http';
import { IncomingMessage } from 'http';

/**
 * Check if frontend dev server is running
 */
async function checkFrontendAvailable(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.request({ host, port, method: 'HEAD', timeout: 1000 }, (res: IncomingMessage) => {
      resolve(res.statusCode === 200);
    });
    
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    
    req.end();
  });
}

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

      // Check if frontend is available (either dist or dev server)
      const frontendDistPath = resolve('./dist/ui');
      const hasFrontendDist = existsSync(frontendDistPath);
      const frontendDevRunning = await checkFrontendAvailable(host, frontendPort);
      
      if (!hasFrontendDist && !frontendDevRunning) {
        console.log('');
        console.log('⚠️  Frontend not available (neither built nor dev server running).');
        console.log('   For development: npm run dev:frontend');
        console.log('   For production: npm run build');
        console.log('');
      } else if (frontendDevRunning) {
        console.log('✅ Frontend dev server detected');
      } else if (hasFrontendDist) {
        console.log('✅ Frontend build detected');
      }

      // Start Hono server
      const serverResult = await startHonoServer({
        port,
        host,
        frontendPort,
        enableRateLimit: true
      });

      // Get the actual port in case it was dynamically assigned
      const actualPort = serverResult.port || port;

      console.log('');
      console.log('🎯 Available endpoints:');
      
      if (hasFrontendDist) {
        console.log(`  • 🌐 Web Interface: http://${host}:${actualPort}/ (built version)`);
      } else if (frontendDevRunning) {
        console.log(`  • 🌐 Web Interface: http://${host}:${frontendPort}/ (dev server) ← Main UI`);
      } else {
        console.log(`  • 🏠 API Server: http://${host}:${actualPort}/ (API endpoints only)`);
        console.log(`  • 🌐 For Web Interface, run: npm run dev:frontend → http://${host}:${frontendPort}/`);
      }
      
      console.log(`  • ❤️  Health Check: http://${host}:${actualPort}/api/health`);
      console.log(`  • 📁 SQL Files API: http://${host}:${actualPort}/api/sql-files`);
      console.log(`  • 🔍 SQL Parser API: http://${host}:${actualPort}/api/sql-parser`);
      console.log(`  • ⚡ Query Execution API: http://${host}:${actualPort}/api/query`);
      console.log('');
      
      // VSCode port notification guidance
      if (frontendDevRunning) {
        console.log('💡 If VSCode shows a port notification:');
        console.log(`   • Backend API Server (port ${actualPort}) = For developers only`);
        console.log(`   • Frontend Dev Server (port ${frontendPort}) = Main application ✅`);
        console.log('');
      }

      // Open browser if requested
      if (options.openBrowser) {
        if (hasFrontendDist) {
          console.log('🌐 Opening browser (built version)...');
          openBrowser(`http://${host}:${actualPort}/`);
        } else if (frontendDevRunning) {
          console.log('🌐 Opening browser (dev server)...');
          openBrowser(`http://${host}:${frontendPort}/`);
        } else {
          console.log('⚠️  Cannot open browser: Frontend not available.');
          console.log(`   Run npm run dev:frontend first, then access http://${host}:${frontendPort}/`);
        }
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