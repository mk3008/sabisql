/**
 * Configuration management CLI commands
 */

import { Command } from 'commander';
import { configManager } from '@core/config/app-config';

export function createConfigCommand(): Command {
  const cmd = new Command('config');
  cmd.description('Manage SabiSQL configuration');

  // Show current configuration
  cmd
    .command('show')
    .description('Display current configuration')
    .action(() => {
      configManager.printConfig();
    });

  // Create user config file
  cmd
    .command('init')
    .description('Create user configuration file (sabisql.config.json)')
    .action(() => {
      configManager.createUserConfig();
    });

  // Validate configuration
  cmd
    .command('validate')
    .description('Validate configuration and check port availability')
    .action(async () => {
      console.log('🔍 Validating configuration...');
      
      const config = configManager.getRuntimeConfig();
      
      // Check port availability
      const net = await import('net');
      
      const checkPort = (port: number, name: string): Promise<boolean> => {
        return new Promise((resolve) => {
          const server = net.createServer();
          
          server.listen(port, () => {
            server.close(() => {
              console.log(`✅ Port ${port} (${name}) is available`);
              resolve(true);
            });
          });
          
          server.on('error', () => {
            console.log(`❌ Port ${port} (${name}) is in use`);
            resolve(false);
          });
        });
      };

      const serverAvailable = await checkPort(config.server.port, 'server');
      const frontendAvailable = await checkPort(config.frontend.port, 'frontend');
      
      if (serverAvailable && frontendAvailable) {
        console.log('✅ Configuration is valid and ports are available');
      } else {
        console.log('⚠️  Some ports are in use. Consider changing port numbers in config file.');
        process.exit(1);
      }
    });

  return cmd;
}