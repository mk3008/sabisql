/**
 * PostgreSQL connection manager with secure connection pooling
 * Follows functional programming principles and security best practices
 */

import { Pool, Client, PoolConfig } from 'pg';
import { ConnectionConfig } from '@core/entities/connection';

// Connection pool management
const connectionPools = new Map<string, Pool>();

// Pure function to create pool configuration
const createPoolConfig = (config: ConnectionConfig): PoolConfig => ({
  host: config.host,
  port: config.port,
  database: config.database,
  user: config.user,
  password: config.password,
  ssl: config.ssl,
  max: 10, // Maximum number of clients in pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Connection timeout
  statement_timeout: 30000, // Statement timeout
  query_timeout: 30000, // Query timeout
});

// Create a new PostgreSQL connection
export const createConnection = async (
  config: ConnectionConfig
): Promise<Client> => {
  const client = new Client({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    ssl: config.ssl,
    statement_timeout: 30000,
    query_timeout: 30000,
  });

  try {
    await client.connect();
    return client;
  } catch (error) {
    throw new Error(`Failed to connect to database: ${(error as Error).message}`);
  }
};

// Test connection functionality
export const testConnection = async (config: ConnectionConfig): Promise<boolean> => {
  const client = await createConnection(config);
  try {
    await client.query('SELECT 1');
    return true;
  } catch (error) {
    throw new Error(`Connection test failed: ${(error as Error).message}`);
  } finally {
    await client.end();
  }
};

// Get or create connection pool
export const getConnectionPool = (config: ConnectionConfig): Pool => {
  const poolKey = `${config.host}:${config.port}/${config.database}`;
  
  if (!connectionPools.has(poolKey)) {
    const poolConfig = createPoolConfig(config);
    const pool = new Pool(poolConfig);
    
    // Handle pool errors
    pool.on('error', (err: Error) => {
      console.error('Unexpected error on idle client', err);
    });
    
    connectionPools.set(poolKey, pool);
  }
  
  return connectionPools.get(poolKey)!;
};

// Validate connection configuration before creating connection
export const validateConnectionConfig = (config: ConnectionConfig): void => {
  if (!config.host || config.host.trim().length === 0) {
    throw new Error('Host is required');
  }
  
  if (!config.port || config.port < 1 || config.port > 65535) {
    throw new Error('Valid port number (1-65535) is required');
  }
  
  if (!config.database || config.database.trim().length === 0) {
    throw new Error('Database name is required');
  }
  
  if (!config.user || config.user.trim().length === 0) {
    throw new Error('Username is required');
  }
  
  if (!config.password || config.password.trim().length === 0) {
    throw new Error('Password is required');
  }
};