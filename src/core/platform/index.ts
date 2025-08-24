/// <reference types="../../vite-env" />
/**
 * Platform Detection Utilities
 * Determines the current runtime environment for conditional behavior
 */

interface ElectronAPI {
  isElectron?: boolean;
  getVersion?(): string;
  serverPort?: number;
  isDev?: boolean;
  getServerPort?(): Promise<number>;
  readFile?(filepath: string): Promise<string>;
  writeFile?(filepath: string, content: string): Promise<void>;
  showOpenDialog?(): Promise<{ canceled: boolean; filePaths: string[] }>;
  showSaveDialog?(): Promise<{ canceled: boolean; filePath: string }>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export type Platform = 'electron' | 'web' | 'node';

// Helper function to safely access window object
const getWindowObject = (): Window | undefined => {
  try {
    return typeof globalThis !== 'undefined' && 'window' in globalThis ? 
           (globalThis as typeof globalThis & { window?: Window }).window : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Detects the current platform/environment
 */
export const getPlatform = (): Platform => {
  const windowObj = getWindowObject();
  
  // Check if we're in an Electron renderer process
  if (windowObj && windowObj.electronAPI?.isElectron) {
    return 'electron';
  }
  
  // Check if we're in a browser environment (window exists)
  if (windowObj) {
    return 'web';
  }
  
  // Must be in Node.js environment
  return 'node';
};

/**
 * Check if running in Electron
 */
export const isElectron = (): boolean => getPlatform() === 'electron';

/**
 * Check if running in web browser
 */
export const isWeb = (): boolean => getPlatform() === 'web';

/**
 * Check if running in Node.js
 */
export const isNode = (): boolean => getPlatform() === 'node';

// Cache for discovered API base URL
let discoveredApiBaseUrl: string | null = null;

/**
 * Discover the actual API server port by trying common ports
 */
export const discoverApiBaseUrl = async (): Promise<string> => {
  if (discoveredApiBaseUrl) {
    return discoveredApiBaseUrl;
  }

  // Common ports to try (optimized order: current frontend port first, then alternatives)
  const currentPort = window.location.port ? parseInt(window.location.port, 10) : 3014;
  const candidatePorts = [
    currentPort, // Try current frontend port first (likely to be API server)
    3013, 3014, 3015, 3016, 3017, 3018
  ].filter((port, index, arr) => arr.indexOf(port) === index); // Remove duplicates
  
  for (const port of candidatePorts) {
    try {
      const testUrl = `http://localhost:${port}`;
      const response = await fetch(`${testUrl}/api/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(800), // Shorter timeout for faster discovery
        mode: 'cors' // Explicit CORS mode
      });
      
      if (response.ok) {
        console.log(`✅ Discovered API server at: ${testUrl}`);
        discoveredApiBaseUrl = testUrl;
        return testUrl;
      }
    } catch (error) {
      // Suppress all discovery errors to avoid log pollution
      // These are expected during normal port scanning
      if (port === candidatePorts[candidatePorts.length - 1]) {
        // Only log on the last attempt for debugging
        console.debug(`🔍 Port discovery completed, no server found on common ports`);
      }
    }
  }
  
  throw new Error('API server not found on any common ports');
}

/**
 * Get API base URL for web browser
 */
export const getApiBaseUrl = (): string => {
  // Use cached discovered URL or empty (will trigger discovery)
  return discoveredApiBaseUrl || '';
};

/**
 * Get API base URL with dynamic discovery (async version)
 */
export const getApiBaseUrlAsync = async (): Promise<string> => {
  // Use discovery for web browser
  return await discoverApiBaseUrl();
};

/**
 * Platform-specific configuration
 */
export interface PlatformConfig {
  readonly apiBaseUrl: string;
  readonly platform: Platform;
  readonly isDev: boolean;
  readonly supportsFileSystem: boolean;
  readonly supportsMenus: boolean;
}

/**
 * Get web browser configuration
 */
export const getPlatformConfig = (): PlatformConfig => {
  const platform = getPlatform();
  
  return {
    apiBaseUrl: getApiBaseUrl(),
    platform,
    isDev: typeof process !== 'undefined' ? process.env.NODE_ENV === 'development' : false,
    supportsFileSystem: platform === 'node',
    supportsMenus: false
  };
};

/**
 * Execute platform-specific code
 */
export const runOnPlatform = <T>(handlers: {
  web?: () => T;
  node?: () => T;
  electron?: () => T;
  default?: () => T;
}): T | undefined => {
  const platform = getPlatform();
  
  if (handlers[platform]) {
    return handlers[platform]!();
  }
  
  if (handlers.default) {
    return handlers.default();
  }
  
  return undefined;
};