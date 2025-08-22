/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_BACKEND_PORT: string;
  readonly VITE_ENABLE_DEBUG: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Global app constants
declare const __APP_VERSION__: string;
declare const __APP_NAME__: string;
declare const __DEV__: boolean;

// Monaco Editor ESM imports
declare module 'monaco-editor/esm/vs/editor/editor.api' {
  export * from 'monaco-editor';
}

// Worker types
declare module '*?worker' {
  const workerConstructor: {
    new (): Worker;
  };
  export default workerConstructor;
}

declare module '*?worker&inline' {
  const workerConstructor: {
    new (): Worker;
  };
  export default workerConstructor;
}
// Electron API extension for cross-platform compatibility
interface ElectronAPI {
  isElectron?: boolean;
  getVersion?(): string;
  readFile?(filepath: string): Promise<string>;
  writeFile?(filepath: string, content: string): Promise<void>;
  showOpenDialog?(): Promise<{ canceled: boolean; filePaths: string[] }>;
  showSaveDialog?(): Promise<{ canceled: boolean; filePath: string }>;
}

// Extend Window interface to include electronAPI
declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
