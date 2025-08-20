/**
 * Application Configuration Management
 * Handles configuration loading with environment variable override support
 */

import * as fs from 'fs';
import * as path from 'path';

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

class ConfigManager {
  private config: AppConfig | null = null;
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
      port: config.server.port,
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
export const getProxyTarget = () => configManager.getProxyTarget();