/**
 * Query command for executing SQL against saved connections
 */

import { Command } from 'commander';
import { getConnection } from '@adapters/security/credential-manager';
import { createConnection } from '@adapters/postgresql/connection-manager';
import { executeQuery } from '@adapters/postgresql/query-executor';
import { promises as fs } from 'fs';

export const queryCommand = new Command('query')
  .description('Execute SQL query against a saved connection')
  .requiredOption('-c, --connection <name>', 'Connection name')
  .option('-q, --query <sql>', 'SQL query to execute')
  .option('-f, --file <path>', 'SQL file to execute')
  .option('--format <format>', 'Output format (table|json|csv)', 'table')
  .action(async (options) => {
    try {
      const { connection: connectionName, query: sqlQuery, file, format } = options;
      
      if (!sqlQuery && !file) {
        console.error('❌ Either --query or --file must be provided');
        process.exit(1);
      }
      
      // Get saved connection
      const connectionConfig = await getConnection(connectionName);
      if (!connectionConfig) {
        console.error(`❌ Connection '${connectionName}' not found`);
        process.exit(1);
      }
      
      // Create connection
      const client = await createConnection(connectionConfig);
      
      let sql = sqlQuery;
      if (file) {
        sql = await fs.readFile(file, 'utf-8');
      }
      
      console.log('Executing query...');
      const result = await executeQuery(client, sql);
      
      // Format output
      switch (format) {
        case 'json':
          console.log(JSON.stringify(result.rows, null, 2));
          break;
        case 'csv':
          if (result.rows.length > 0) {
            const headers = Object.keys(result.rows[0]);
            console.log(headers.join(','));
            result.rows.forEach(row => {
              console.log(headers.map(h => row[h]).join(','));
            });
          }
          break;
        default:
          console.table(result.rows);
      }
      
      console.log(`✅ Query executed successfully (${result.rowCount} rows, ${result.executionTimeMs}ms)`);
      
      await client.end();
      
    } catch (error) {
      console.error('❌ Query execution failed:', (error as Error).message);
      process.exit(1);
    }
  });