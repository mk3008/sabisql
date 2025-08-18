/**
 * Database connection configuration entity
 * Immutable data structure following functional programming principles
 */

export interface ConnectionConfig {
  readonly id: string;
  readonly name: string;
  readonly host: string;
  readonly port: number;
  readonly database: string;
  readonly user: string;
  readonly password: string;
  readonly ssl: boolean;
  readonly createdAt: Date;
  readonly lastUsed: Date;
}

export interface ConnectionSummary {
  readonly id: string;
  readonly name: string;
  readonly host: string;
  readonly port: number;
  readonly database: string;
  readonly user: string;
  readonly ssl: boolean;
  readonly createdAt: Date;
  readonly lastUsed: Date;
}

// Pure functions for connection operations
export const createConnectionConfig = (params: {
  id: string;
  name: string;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl: boolean;
}): ConnectionConfig => ({
  ...params,
  createdAt: new Date(),
  lastUsed: new Date()
});

export const updateLastUsed = (config: ConnectionConfig): ConnectionConfig => ({
  ...config,
  lastUsed: new Date()
});

export const toSummary = (config: ConnectionConfig): ConnectionSummary => {
  const { password: _password, ...summary } = config;
  return summary;
};

export const validateConnectionConfig = (config: Partial<ConnectionConfig>): string[] => {
  const errors: string[] = [];
  
  if (!config.host) errors.push('Host is required');
  if (!config.port || config.port < 1 || config.port > 65535) {
    errors.push('Valid port number (1-65535) is required');
  }
  if (!config.database) errors.push('Database name is required');
  if (!config.user) errors.push('Username is required');
  if (!config.password) errors.push('Password is required');
  
  return errors;
};