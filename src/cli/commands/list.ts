/**
 * List connections command for displaying saved database connections
 */

import { Command } from 'commander';
import { listConnections } from '@adapters/security/credential-manager';

export const listConnectionsCommand = new Command('list')
  .description('List all saved database connections')
  .action(async () => {
    try {
      const connections = await listConnections();
      
      if (connections.length === 0) {
        console.log('No saved connections found. Use "sabisql connect" to add a connection.');
        return;
      }
      
      console.log('Saved connections:');
      console.table(connections.map(conn => ({
        Name: conn.name,
        Host: conn.host,
        Port: conn.port,
        Database: conn.database,
        User: conn.user,
        SSL: conn.ssl ? 'Yes' : 'No',
        'Last Used': conn.lastUsed.toLocaleDateString()
      })));
      
    } catch (error) {
      console.error('❌ Failed to list connections:', (error as Error).message);
      process.exit(1);
    }
  });