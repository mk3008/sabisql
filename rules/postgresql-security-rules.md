# PostgreSQL Security Rules

Critical security guidelines for PostgreSQL connection management and credential handling.

## Credential Management (CRITICAL)

### NEVER Store Passwords in Plain Text
**Why**: Plain text passwords in config files create security vulnerabilities
**How**: Use secure alternatives for credential storage and retrieval

```typescript
// ❌ FORBIDDEN: Plain text storage
interface BadConfig {
  password: string; // NEVER store passwords directly
}
const config = { password: 'secret123' };
await fs.writeFile('config.json', JSON.stringify(config));

// ✅ SECURE: Runtime input or OS keyring
interface SecureConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  // password NOT included - retrieved securely
}
```

### Use Secure Password Input
**Why**: Interactive password input prevents credential exposure in command history or config files
**How**: Implement hidden terminal input for password collection

```typescript
import { createInterface } from 'readline';

// ✅ SECURE: Hidden password input
async function promptPassword(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    rl.question(prompt, (password) => {
      rl.close();
      resolve(password);
    });
    
    // Hide input characters
    rl._writeToOutput = () => {};
  });
}

const password = await promptPassword('Database password: ');
```

### Implement OS Keyring Integration
**Why**: OS keyring provides encrypted, secure credential storage managed by the operating system
**How**: Use keytar library for cross-platform keyring access

```typescript
import * as keytar from 'keytar';

// ✅ SECURE: OS keyring storage
export class SecureCredentialManager {
  private readonly SERVICE_NAME = 'zosql-editor';
  
  async saveCredentials(connectionName: string, username: string, password: string): Promise<void> {
    const account = `${connectionName}:${username}`;
    await keytar.setPassword(this.SERVICE_NAME, account, password);
  }
  
  async getCredentials(connectionName: string, username: string): Promise<string | null> {
    const account = `${connectionName}:${username}`;
    return await keytar.getPassword(this.SERVICE_NAME, account);
  }
  
  async deleteCredentials(connectionName: string, username: string): Promise<boolean> {
    const account = `${connectionName}:${username}`;
    return await keytar.deletePassword(this.SERVICE_NAME, account);
  }
}
```

## Connection Security (CRITICAL)

### Always Use SSL in Production
**Why**: Unencrypted connections expose data and credentials in transit
**How**: Configure SSL/TLS for all production PostgreSQL connections

```typescript
// ✅ SECURE: SSL configuration
export function createSecurePool(config: ConnectionConfig): Pool {
  return new Pool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    ssl: {
      rejectUnauthorized: true, // Verify SSL certificates
      ca: config.sslCertificate, // CA certificate if needed
    },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });
}

// ⚠️ DEVELOPMENT ONLY: Allow non-SSL for local development
const isDevelopment = process.env.NODE_ENV === 'development';
const ssl = isDevelopment ? false : { rejectUnauthorized: true };
```

### Implement Connection Timeout Protection
**Why**: Prevents hanging connections and resource exhaustion
**How**: Configure appropriate timeout values for connection management

```typescript
// ✅ SECURE: Timeout configuration
const connectionConfig = {
  connectionTimeoutMillis: 2000,     // Connection establishment timeout
  idleTimeoutMillis: 30000,          // Idle connection timeout  
  statementTimeout: 30000,           // Individual query timeout
  query_timeout: 30000,              // Overall query timeout
};
```

## Memory Security (CRITICAL)

### Clear Sensitive Data from Memory
**Why**: Passwords lingering in memory can be accessed through memory dumps
**How**: Explicitly clear password strings after use

```typescript
// ✅ SECURE: Memory cleanup
export class SecureConnectionManager {
  private passwords = new Map<string, string>();
  
  async connect(config: ConnectionConfig, password: string): Promise<Pool> {
    try {
      const pool = new Pool({ ...config, password });
      
      // Clear password from memory immediately
      password = '';
      if (global.gc) {
        global.gc(); // Force garbage collection if available
      }
      
      return pool;
    } catch (error) {
      // Clear password even on failure
      password = '';
      throw error;
    }
  }
  
  cleanup(): void {
    this.passwords.clear();
  }
}
```

## File Permission Security (CRITICAL)

### Protect Configuration Files
**Why**: Configuration files may contain sensitive connection information
**How**: Set restrictive file permissions for security files

```typescript
import { chmod } from 'fs/promises';

// ✅ SECURE: File permission management
export async function saveSecureConfig(filePath: string, config: ConnectionConfig): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(config, null, 2));
  
  // Set file permissions to owner read/write only (600)
  await chmod(filePath, 0o600);
  
  console.log(`Config saved with secure permissions: ${filePath}`);
}
```

## Logging Security (CRITICAL)

### Never Log Sensitive Information
**Why**: Connection strings and passwords in logs create security vulnerabilities
**How**: Sanitize all log output to remove credentials

```typescript
// ✅ SECURE: Sanitized logging
export function logConnection(config: ConnectionConfig): void {
  const sanitized = {
    host: config.host,
    port: config.port,
    database: config.database,
    username: config.username,
    // password: NEVER log passwords
    ssl: config.ssl ? 'enabled' : 'disabled'
  };
  
  console.log('Connecting to PostgreSQL:', sanitized);
}

// ❌ FORBIDDEN: Logging connection strings or passwords
function badLogging(connectionString: string) {
  console.log('Connection:', connectionString); // May contain password
}
```

## Error Handling Security (CRITICAL)

### Sanitize Error Messages
**Why**: Database errors may expose connection details or schema information
**How**: Create user-friendly error messages without exposing internal details

```typescript
// ✅ SECURE: Sanitized error handling
export function handleConnectionError(error: Error): never {
  // Log full error for debugging (server-side only)
  console.error('Connection error (internal):', error);
  
  // Provide sanitized error to user
  if (error.message.includes('ECONNREFUSED')) {
    throw new Error('Unable to connect to database. Please check connection settings.');
  } else if (error.message.includes('authentication failed')) {
    throw new Error('Authentication failed. Please check username and password.');
  } else {
    throw new Error('Database connection failed. Please check your configuration.');
  }
}
```

## Validation Rules (CRITICAL)

### Validate All Connection Parameters
**Why**: Invalid or malicious connection parameters can cause security issues
**How**: Implement strict validation for all connection inputs

```typescript
// ✅ SECURE: Connection parameter validation
export function validateConnectionConfig(config: ConnectionConfig): void {
  // Validate host (prevent injection)
  if (!/^[a-zA-Z0-9.-]+$/.test(config.host)) {
    throw new Error('Invalid host format');
  }
  
  // Validate port range
  if (config.port < 1 || config.port > 65535) {
    throw new Error('Invalid port number');
  }
  
  // Validate database name (alphanumeric + underscore only)
  if (!/^[a-zA-Z0-9_]+$/.test(config.database)) {
    throw new Error('Invalid database name format');
  }
  
  // Validate username (prevent injection)
  if (!/^[a-zA-Z0-9_]+$/.test(config.username)) {
    throw new Error('Invalid username format');
  }
}
```