/**
 * Server command for starting the web interface
 */

import { Command } from 'commander';
import { startServer } from '@server/index';

export const serverCommand = new Command('server')
  .description('Start the web interface server')
  .option('-p, --port <port>', 'Server port', '3000')
  .option('--host <host>', 'Server host', 'localhost')
  .action(async (options) => {
    try {
      const { port, host } = options;
      
      console.log(`Starting ZoSQL server on http://${host}:${port}`);
      await startServer({ port: parseInt(port), host });
      
    } catch (error) {
      console.error('❌ Failed to start server:', (error as Error).message);
      process.exit(1);
    }
  });