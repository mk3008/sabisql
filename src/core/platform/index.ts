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

/**
 * Get platform-specific API base URL
 */
export const getApiBaseUrl = (): string => {
  if (isElectron()) {
    // In Electron, use the embedded server
    const windowObj = getWindowObject();
    const electronAPI = windowObj?.electronAPI;
    const port = electronAPI?.serverPort || 3013;
    return `http://localhost:${port}`;
  }
  
  // In web, use relative URLs (handled by Vite proxy in dev, same origin in prod)
  return '';
};

/**
 * Get platform-specific API base URL (async version for dynamic port)
 */
export const getApiBaseUrlAsync = async (): Promise<string> => {
  if (isElectron()) {
    // In Electron, try to get the actual server port dynamically
    const windowObj = getWindowObject();
    const electronAPI = windowObj?.electronAPI;
    
    if (electronAPI?.getServerPort) {
      try {
        const port = await electronAPI.getServerPort();
        return `http://localhost:${port}`;
      } catch (error) {
        console.warn('Failed to get dynamic server port, using default:', error);
        const port = electronAPI?.serverPort || 3013;
        return `http://localhost:${port}`;
      }
    }
    
    const port = electronAPI?.serverPort || 3013;
    return `http://localhost:${port}`;
  }
  
  // In web, use relative URLs (handled by Vite proxy in dev, same origin in prod)
  return '';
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
 * Get platform-specific configuration
 */
export const getPlatformConfig = (): PlatformConfig => {
  const platform = getPlatform();
  const windowObj = getWindowObject();
  const electronAPI = windowObj?.electronAPI;
  
  return {
    apiBaseUrl: getApiBaseUrl(),
    platform,
    isDev: platform === 'electron' ? 
           electronAPI?.isDev ?? false : 
           (typeof process !== 'undefined' ? process.env.NODE_ENV === 'development' : false),
    supportsFileSystem: platform === 'electron' || platform === 'node',
    supportsMenus: platform === 'electron'
  };
};

/**
 * Execute platform-specific code
 */
export const runOnPlatform = <T>(handlers: {
  electron?: () => T;
  web?: () => T;
  node?: () => T;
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