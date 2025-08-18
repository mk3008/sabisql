# File Operation Safety Rules

Critical safety patterns for file system operations across all environments.

## Mandatory Error Handling

### All File Operations Must Be Wrapped
**Why**: File operations can fail for many reasons (permissions, disk space, network issues). Unhandled failures crash the application and provide no user feedback.
**How**: Wrap ALL fs operations in try-catch blocks with meaningful error handling
```typescript
// CORRECT: Async file operations
export async function saveWorkspace(path: string, data: WorkspaceData): Promise<SaveResult> {
  try {
    await fs.writeFile(path, JSON.stringify(data, null, 2), 'utf8');
    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: `Failed to save workspace: ${error.message}` 
    };
  }
}

// CORRECT: Sync file operations
export function loadConfig(configPath: string): Config | null {
  try {
    const content = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.warn(`Config not found at ${configPath}:`, error.message);
    return null;
  }
}
```

### Path Validation Before Operations
**Why**: Prevents directory traversal attacks and ensures operations stay within expected boundaries
**How**: Resolve and validate all paths before file operations
```typescript
import path from 'path';

export function validateWorkspacePath(filePath: string, workspaceRoot: string): boolean {
  const resolvedPath = path.resolve(filePath);
  const resolvedRoot = path.resolve(workspaceRoot);
  return resolvedPath.startsWith(resolvedRoot);
}

export async function safeWriteFile(filePath: string, content: string, workspaceRoot: string): Promise<WriteResult> {
  if (!validateWorkspacePath(filePath, workspaceRoot)) {
    return { success: false, error: 'Path is outside workspace boundary' };
  }
  
  try {
    await fs.writeFile(filePath, content, 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: `Write failed: ${error.message}` };
  }
}
```

## Directory Operations

### Create Directories Safely
**Why**: Directory creation can fail if parent directories don't exist or permissions are insufficient
**How**: Use recursive option and handle errors appropriately
```typescript
export async function ensureDirectory(dirPath: string): Promise<boolean> {
  try {
    await fs.mkdir(dirPath, { recursive: true });
    return true;
  } catch (error) {
    console.error(`Failed to create directory ${dirPath}:`, error.message);
    return false;
  }
}

export async function safeDirectoryOperation(dirPath: string, operation: () => Promise<void>): Promise<OperationResult> {
  try {
    await fs.access(dirPath);
    await operation();
    return { success: true };
  } catch (error) {
    if (error.code === 'ENOENT') {
      return { success: false, error: 'Directory does not exist' };
    }
    return { success: false, error: error.message };
  }
}
```

## Configuration File Handling

### Safe Config Loading with Defaults
**Why**: Configuration files may not exist, be corrupted, or have permission issues. Applications should handle gracefully with defaults.
**How**: Always provide fallback behavior for config loading
```typescript
export function loadConfigWithDefaults<T>(configPath: string, defaultConfig: T): T {
  try {
    const content = fs.readFileSync(configPath, 'utf8');
    const loadedConfig = JSON.parse(content);
    return { ...defaultConfig, ...loadedConfig };
  } catch (error) {
    console.info(`Using default config (${configPath} not readable):`, error.message);
    return defaultConfig;
  }
}

export async function saveConfigSafely<T>(configPath: string, config: T): Promise<SaveResult> {
  try {
    const dirPath = path.dirname(configPath);
    await fs.mkdir(dirPath, { recursive: true });
    await fs.writeFile(configPath, JSON.stringify(config, null, 2), 'utf8');
    return { success: true };
  } catch (error) {
    return { success: false, error: `Config save failed: ${error.message}` };
  }
}
```

## Quality Gates for File Operations

### Pre-commit File Safety Checks
**Why**: Prevents deployment of unsafe file operations that can crash in production
**How**: All file operations must pass these validation checks
- [ ] **Error Handling**: All fs operations wrapped in try-catch
- [ ] **Path Validation**: Paths resolved and validated before use
- [ ] **Graceful Degradation**: Fallback behavior for file operation failures
- [ ] **User Feedback**: Meaningful error messages for operation failures

### Forbidden Patterns
**Why**: These patterns lead to application crashes and poor user experience
**How**: Never use these patterns in any file operations
```typescript
// FORBIDDEN: Unsafe file operations
fs.readFileSync(path); // No error handling
fs.writeFileSync(path, data); // No error handling
await fs.access(path); // No error handling

// FORBIDDEN: Direct user input to file paths
const filePath = req.body.path; // No validation
fs.readFileSync(filePath); // Directory traversal vulnerability
```