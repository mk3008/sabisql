/**
 * Secure credential management using OS keyring
 * Handles storage and retrieval of database connection credentials
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { ConnectionConfig, ConnectionSummary, toSummary } from '@core/entities/connection';

// Dynamic keytar import interface
interface KeytarModule {
  setPassword(service: string, account: string, password: string): Promise<void>;
  getPassword(service: string, account: string): Promise<string | null>;
  deletePassword(service: string, account: string): Promise<boolean>;
}

const SERVICE_NAME = 'sabisql';
const CONNECTIONS_KEY = 'saved-connections';

// Fallback storage for WSL/environments where keyring is not available
const FALLBACK_DIR = path.join(os.homedir(), '.sabisql');
const FALLBACK_FILE = path.join(FALLBACK_DIR, 'connections.json');

// Check if keyring is available
let useKeyring = true;
let keytar: KeytarModule | null = null;

// Dynamic keytar loading
const loadKeytar = async (): Promise<KeytarModule | null> => {
  if (process.env.SKIP_KEYTAR === 'true') {
    console.log('SKIP_KEYTAR is set, using fallback storage only');
    return null;
  }
  
  try {
    const keytarModule = await import('keytar');
    return keytarModule.default || keytarModule;
  } catch (error) {
    console.warn('keytar not available, using fallback storage:', (error as Error).message);
    return null;
  }
};

// Test keyring availability on first use
const testKeyring = async (): Promise<boolean> => {
  try {
    if (!keytar) return false;
    await keytar.setPassword(SERVICE_NAME, 'test', 'test');
    await keytar.deletePassword(SERVICE_NAME, 'test');
    return true;
  } catch (error) {
    console.warn('Keyring not available, using fallback storage:', (error as Error).message);
    return false;
  }
};

// Initialize keyring availability check
let keyringChecked = false;

// Types for secure storage
interface StoredConnectionData {
  readonly connections: readonly ConnectionSummary[];
}

// Ensure keyring availability is checked
const ensureKeyringCheck = async (): Promise<void> => {
  if (!keyringChecked) {
    keytar = await loadKeytar();
    useKeyring = keytar !== null && await testKeyring();
    keyringChecked = true;
  }
};

// Fallback storage functions
const saveFallback = async (data: StoredConnectionData): Promise<void> => {
  if (!fs.existsSync(FALLBACK_DIR)) {
    fs.mkdirSync(FALLBACK_DIR, { recursive: true, mode: 0o700 });
  }
  fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2), { mode: 0o600 });
};

const loadFallback = async (): Promise<StoredConnectionData> => {
  if (!fs.existsSync(FALLBACK_FILE)) {
    return { connections: [] };
  }
  const data = fs.readFileSync(FALLBACK_FILE, 'utf8');
  const parsed = JSON.parse(data);
  
  // Transform dates
  const connections = parsed.connections.map((conn: ConnectionSummary & { createdAt: string; lastUsed: string }) => ({
    ...conn,
    createdAt: new Date(conn.createdAt),
    lastUsed: new Date(conn.lastUsed)
  }));
  
  return { connections };
};

// Save connection credentials securely
export const saveConnection = async (config: ConnectionConfig): Promise<void> => {
  try {
    await ensureKeyringCheck();
    
    // Get existing connections
    const existingData = await getStoredConnectionsData();
    const existingConnections = existingData.connections.filter(
      conn => conn.id !== config.id
    );
    
    // Add new connection (without password for keyring, with password for fallback)
    const newConnection = toSummary(config);
    const updatedConnections = [...existingConnections, newConnection];
    
    if (useKeyring && keytar) {
      // Save password in OS keyring
      const passwordKey = `${SERVICE_NAME}:${config.id}:password`;
      await keytar.setPassword(SERVICE_NAME, passwordKey, config.password);
      
      // Save connection metadata without password
      const updatedData: StoredConnectionData = {
        connections: updatedConnections
      };
      
      await keytar.setPassword(
        SERVICE_NAME,
        CONNECTIONS_KEY,
        JSON.stringify(updatedData)
      );
    } else {
      // Fallback: save everything to file (less secure but functional)
      const connectionWithPassword = { ...newConnection, password: config.password };
      const updatedData = {
        connections: [...existingConnections, connectionWithPassword]
      };
      await saveFallback(updatedData);
    }
    
  } catch (error) {
    throw new Error(`Failed to save connection: ${(error as Error).message}`);
  }
};

// Get connection with credentials
export const getConnection = async (
  connectionId: string
): Promise<ConnectionConfig | null> => {
  try {
    await ensureKeyringCheck();
    
    if (useKeyring && keytar) {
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
    } else {
      // Fallback: load from file
      const data = await loadFallback();
      const connection = data.connections.find(conn => conn.id === connectionId);
      return connection ? connection as ConnectionConfig : null;
    }
    
  } catch (error) {
    throw new Error(`Failed to retrieve connection: ${(error as Error).message}`);
  }
};

// List all saved connections (without passwords)
export const listConnections = async (): Promise<readonly ConnectionSummary[]> => {
  try {
    await ensureKeyringCheck();
    
    const data = await getStoredConnectionsData();
    return data.connections.map(conn => ({
      id: conn.id,
      name: conn.name,
      host: conn.host,
      port: conn.port,
      database: conn.database,
      user: conn.user,
      ssl: conn.ssl,
      createdAt: conn.createdAt,
      lastUsed: conn.lastUsed
    } as ConnectionSummary));
  } catch (error) {
    throw new Error(`Failed to list connections: ${(error as Error).message}`);
  }
};

// Delete connection and its credentials
export const deleteConnection = async (connectionId: string): Promise<boolean> => {
  try {
    await ensureKeyringCheck();
    
    // Get existing connections
    const existingData = await getStoredConnectionsData();
    const connectionExists = existingData.connections.some(conn => conn.id === connectionId);
    
    if (!connectionExists) {
      return false; // Connection not found
    }
    
    // Remove connection from list
    const updatedConnections = existingData.connections.filter(conn => conn.id !== connectionId);
    
    if (useKeyring && keytar) {
      // Delete password from OS keyring
      const passwordKey = `${SERVICE_NAME}:${connectionId}:password`;
      try {
        await keytar.deletePassword(SERVICE_NAME, passwordKey);
      } catch {
        // Ignore errors deleting password (might not exist)
      }
      
      // Update connection list without the deleted connection
      const updatedData: StoredConnectionData = {
        connections: updatedConnections
      };
      
      await keytar.setPassword(
        SERVICE_NAME,
        CONNECTIONS_KEY,
        JSON.stringify(updatedData)
      );
    } else {
      // Fallback: update file without the deleted connection
      const updatedData = {
        connections: updatedConnections
      };
      await saveFallback(updatedData);
    }
    
    return true;
    
  } catch (error) {
    throw new Error(`Failed to delete connection: ${(error as Error).message}`);
  }
};

// Helper function to get stored connections data
const getStoredConnectionsData = async (): Promise<StoredConnectionData> => {
  try {
    await ensureKeyringCheck();
    
    if (useKeyring && keytar) {
      const storedData = await keytar.getPassword(SERVICE_NAME, CONNECTIONS_KEY);
      
      if (!storedData) {
        return { connections: [] };
      }
      
      const parsed = JSON.parse(storedData);
      
      // Validate and transform dates
      const connections = parsed.connections.map((conn: ConnectionSummary & { createdAt: string; lastUsed: string }) => ({
        ...conn,
        createdAt: new Date(conn.createdAt),
        lastUsed: new Date(conn.lastUsed)
      }));
      
      return { connections };
    } else {
      return await loadFallback();
    }
    
  } catch (error) {
    // If parsing fails, return empty data
    return { connections: [] };
  }
};