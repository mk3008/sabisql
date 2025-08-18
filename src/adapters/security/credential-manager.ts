/**
 * Secure credential management using OS keyring
 * Handles storage and retrieval of database connection credentials
 */

import * as keytar from 'keytar';
import { ConnectionConfig, ConnectionSummary, toSummary } from '@core/entities/connection';

const SERVICE_NAME = 'zosql-editor';
const CONNECTIONS_KEY = 'saved-connections';

// Types for secure storage
interface StoredConnectionData {
  readonly connections: readonly ConnectionSummary[];
}

// Save connection credentials securely
export const saveConnection = async (config: ConnectionConfig): Promise<void> => {
  try {
    // Save password in OS keyring
    const passwordKey = `${SERVICE_NAME}:${config.id}:password`;
    await keytar.setPassword(SERVICE_NAME, passwordKey, config.password);
    
    // Get existing connections
    const existingData = await getStoredConnectionsData();
    const existingConnections = existingData.connections.filter(
      conn => conn.id !== config.id
    );
    
    // Add new connection (without password)
    const newConnection = toSummary(config);
    const updatedConnections = [...existingConnections, newConnection];
    
    // Save connection metadata
    const updatedData: StoredConnectionData = {
      connections: updatedConnections
    };
    
    await keytar.setPassword(
      SERVICE_NAME,
      CONNECTIONS_KEY,
      JSON.stringify(updatedData)
    );
    
  } catch (error) {
    throw new Error(`Failed to save connection: ${(error as Error).message}`);
  }
};

// Get connection with credentials
export const getConnection = async (
  connectionId: string
): Promise<ConnectionConfig | null> => {
  try {
    const data = await getStoredConnectionsData();
    const summary = data.connections.find(conn => conn.id === connectionId);
    
    if (!summary) {
      return null;
    }
    
    // Retrieve password from keyring
    const passwordKey = `${SERVICE_NAME}:${connectionId}:password`;
    const password = await keytar.getPassword(SERVICE_NAME, passwordKey);
    
    if (!password) {
      throw new Error('Password not found in keyring');
    }
    
    // Reconstruct full connection config
    const config: ConnectionConfig = {
      ...summary,
      password
    };
    
    return config;
    
  } catch (error) {
    throw new Error(`Failed to retrieve connection: ${(error as Error).message}`);
  }
};

// List all saved connections (without passwords)
export const listConnections = async (): Promise<readonly ConnectionSummary[]> => {
  try {
    const data = await getStoredConnectionsData();
    return data.connections;
  } catch (error) {
    throw new Error(`Failed to list connections: ${(error as Error).message}`);
  }
};

// Helper function to get stored connections data
const getStoredConnectionsData = async (): Promise<StoredConnectionData> => {
  try {
    const storedData = await keytar.getPassword(SERVICE_NAME, CONNECTIONS_KEY);
    
    if (!storedData) {
      return { connections: [] };
    }
    
    const parsed = JSON.parse(storedData);
    
    // Validate and transform dates
    const connections = parsed.connections.map((conn: any) => ({
      ...conn,
      createdAt: new Date(conn.createdAt),
      lastUsed: new Date(conn.lastUsed)
    }));
    
    return { connections };
    
  } catch (error) {
    // If parsing fails, return empty data
    return { connections: [] };
  }
};