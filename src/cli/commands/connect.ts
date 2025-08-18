/**
 * Connect command for saving PostgreSQL connections securely
 */

import { Command } from 'commander';
import { testConnection } from '@adapters/postgresql/connection-manager';
import { saveConnection } from '@adapters/security/credential-manager';
import { createConnectionConfig } from '@core/entities/connection';
import { promptPassword } from '../utils/password-prompt';

export const connectCommand = new Command('connect')
  .description('Connect to a PostgreSQL database and save credentials')
  .requiredOption('-h, --host <host>', 'Database host')
  .requiredOption('-p, --port <port>', 'Database port', '5432')
  .requiredOption('-d, --database <database>', 'Database name')
  .requiredOption('-u, --user <user>', 'Database user')
  .option('-n, --name <name>', 'Connection name for reference')
  .option('--ssl', 'Use SSL connection', false)
  .action(async (options) => {
    try {
      const { host, port, database, user, name, ssl } = options;
      
      // Prompt for password securely
      const password = await promptPassword('Database password: ');
      
      const connectionConfig = createConnectionConfig({
        id: name || `${user}@${host}:${port}/${database}`,
        name: name || `${host}:${port}/${database}`,
        host,
        port: parseInt(port),
        database,
        user,
        password,
        ssl: ssl || false
      });
      
      // Test connection
      console.log('Testing connection...');
      await testConnection(connectionConfig);
      console.log('✅ Connection successful');
      
      // Save credentials securely
      await saveConnection(connectionConfig);
      console.log(`✅ Connection '${connectionConfig.name}' saved successfully`);
      
    } catch (error) {
      console.error('❌ Connection failed:', (error as Error).message);
      process.exit(1);
    }
  });