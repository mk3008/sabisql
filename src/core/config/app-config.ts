/**
 * Application Configuration Management
 * Handles configuration loading with environment variable override support
 */

import * as fs from 'fs';
import * as path from 'path';
import * as net from 'net';

export interface AppConfig {
  readonly server: {
    readonly port: number;
    readonly host: string;
  };
  readonly frontend: {
    readonly port: number;
    readonly host: string;
  };
  readonly proxy: {
    readonly enabled: boolean;
    readonly target: string;
  };
  readonly workspace: {
    readonly path: string;
  };
}

export interface RuntimeConfig extends AppConfig {
  readonly isDevelopment: boolean;
  readonly isProduction: boolean;
}

/**
 * Find an available port starting from a given port number
 */
export async function findAvailablePort(startPort: number = 3000, maxAttempts: number = 100): Promise<number> {
  for (let port = startPort; port < startPort + maxAttempts; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found in range ${startPort}-${startPort + maxAttempts}`);
}

/**
 * Check if a port is available
 */
export function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    
    server.listen(port, () => {
      server.once('close', () => {
        resolve(true);
      });
      server.close();
    });
    
    server.on('error', () => {
      resolve(false);
    });
  });
}

class ConfigManager {
  private config: AppConfig | null = null;
  private actualServerPort: number | null = null;
  private readonly configPaths = [
    // User-specific config (highest priority)
    path.join(process.cwd(), 'sabisql.config.json'),
    // Project-specific config
    path.join(process.cwd(), 'config/local.json'),
    // Default config (lowest priority)
    path.join(process.cwd(), 'config/default.json')
  ];

  /**
   * Load configuration with environment variable overrides
   */
  private loadConfig(): AppConfig {
    if (this.config) {
      return this.config;
    }

    // Try to load config file (first available wins)
    let fileConfig: Partial<AppConfig> = {};
    
    for (const configPath of this.configPaths) {
      try {
        if (fs.existsSync(configPath)) {
          const content = fs.readFileSync(configPath, 'utf-8');
          fileConfig = JSON.parse(content);
          console.log(`📄 Loaded config from: ${configPath}`);
          break;
        }
      } catch (error) {
        console.warn(`⚠️  Failed to load config from ${configPath}:`, error instanceof Error ? error.message : 'Unknown error');
      }
    }

    // Apply environment variable overrides
    const config: AppConfig = {
      server: {
        port: Number(process.env.SABISQL_SERVER_PORT) || fileConfig.server?.port || 3002,
        host: process.env.SABISQL_SERVER_HOST || fileConfig.server?.host || 'localhost'
      },
      frontend: {
        port: Number(process.env.SABISQL_FRONTEND_PORT) || fileConfig.frontend?.port || 3001,
        host: process.env.SABISQL_FRONTEND_HOST || fileConfig.frontend?.host || 'localhost'
      },
      proxy: {
        enabled: process.env.SABISQL_PROXY_ENABLED === 'false' ? false : (fileConfig.proxy?.enabled ?? true),
        target: process.env.SABISQL_PROXY_TARGET || fileConfig.proxy?.target || 'auto'
      },
      workspace: {
        path: process.env.SABISQL_WORKSPACE_PATH || fileConfig.workspace?.path || './workspace'
      }
    };

    this.config = config;
    return config;
  }

  /**
   * Get runtime configuration with environment flags
   */
  public getRuntimeConfig(): RuntimeConfig {
    const baseConfig = this.loadConfig();
    const nodeEnv = process.env.NODE_ENV || 'development';
    
    return {
      ...baseConfig,
      isDevelopment: nodeEnv === 'development',
      isProduction: nodeEnv === 'production'
    };
  }

  /**
   * Get base configuration
   */
  public getConfig(): AppConfig {
    return this.loadConfig();
  }

  /**
   * Get server configuration
   */
  public getServerConfig() {
    const config = this.loadConfig();
    return {
      port: this.actualServerPort || config.server.port,
      host: config.server.host,
      workspacePath: path.resolve(config.workspace.path)
    };
  }

  /**
   * Get server configuration with dynamic port allocation
   */
  public async getServerConfigAsync() {
    const config = this.loadConfig();
    
    // If we already found an available port, use it
    if (this.actualServerPort) {
      return {
        port: this.actualServerPort,
        host: config.server.host,
        workspacePath: path.resolve(config.workspace.path)
      };
    }

    // Try the configured port first
    const preferredPort = config.server.port;
    
    try {
      if (await isPortAvailable(preferredPort)) {
        this.actualServerPort = preferredPort;
        console.log(`✅ Using configured port: ${preferredPort}`);
      } else {
        console.warn(`⚠️  Configured port ${preferredPort} is in use, finding alternative...`);
        this.actualServerPort = await findAvailablePort(preferredPort);
        console.log(`✅ Using available port: ${this.actualServerPort}`);
      }
    } catch (error) {
      console.error('❌ Failed to find available port, using configured port:', error);
      this.actualServerPort = preferredPort;
    }

    return {
      port: this.actualServerPort,
      host: config.server.host,
      workspacePath: path.resolve(config.workspace.path)
    };
  }

  /**
   * Get proxy target URL for frontend development
   */
  public getProxyTarget(): string {
    const config = this.loadConfig();
    
    if (config.proxy.target === 'auto') {
      return `http://${config.server.host}:${config.server.port}`;
    }
    
    return config.proxy.target;
  }

  /**
   * Create user config file template
   */
  public createUserConfig(): void {
    const userConfigPath = path.join(process.cwd(), 'sabisql.config.json');
    
    if (fs.existsSync(userConfigPath)) {
      console.log('📄 User config file already exists:', userConfigPath);
      return;
    }

    const defaultConfig = this.loadConfig();
    const userConfig = {
      ...defaultConfig,
      _comments: {
        server: "Backend server configuration",
        frontend: "Frontend development server configuration", 
        proxy: "Development proxy settings",
        workspace: "SQL files workspace directory"
      }
    };

    try {
      fs.writeFileSync(userConfigPath, JSON.stringify(userConfig, null, 2));
      console.log('✅ Created user config file:', userConfigPath);
      console.log('💡 You can now customize port numbers and other settings');
    } catch (error) {
      console.error('❌ Failed to create user config:', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Print current configuration for debugging
   */
  public printConfig(): void {
    const config = this.getRuntimeConfig();
    console.log('\n🔧 SabiSQL Configuration:');
    console.log(`📡 Server: http://${config.server.host}:${config.server.port}`);
    console.log(`🌐 Frontend: http://${config.frontend.host}:${config.frontend.port}`);
    console.log(`🔄 Proxy: ${config.proxy.enabled ? 'enabled' : 'disabled'} -> ${this.getProxyTarget()}`);
    console.log(`📁 Workspace: ${config.workspace.path}`);
    console.log(`🏷️  Environment: ${config.isDevelopment ? 'development' : 'production'}\n`);
  }
}

// Singleton instance
export const configManager = new ConfigManager();

// Convenience exports
export const getConfig = () => configManager.getRuntimeConfig();
export const getServerConfig = () => configManager.getServerConfig();
export const getServerConfigAsync = () => configManager.getServerConfigAsync();
export const getProxyTarget = () => configManager.getProxyTarget();

// Utility exports are now direct function exports above