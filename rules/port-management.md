# Port Management and Dynamic Port Discovery

## Overview

This project implements a sophisticated port management system that automatically discovers available ports to avoid conflicts in development and deployment environments.

## Architecture

### Dynamic Port Discovery System

The system consists of three key components:

1. **ConfigManager** (`src/core/config/app-config.ts`)
   - Singleton instance managing server configuration
   - Dynamically discovers available ports using `findAvailablePort()`
   - Caches discovered ports in `actualServerPort` property
   - Provides both sync and async access to configuration

2. **API Discovery Endpoint** (`/api/config/server-info`)
   - Exposes current server configuration to frontend
   - Returns actual port, host, and base URL
   - Enables frontend to discover backend dynamically

3. **Frontend Port Discovery** (`src/core/platform/index.ts`)
   - `discoverApiBaseUrl()` function tries common ports
   - Caches discovered API base URL
   - Falls back gracefully if discovery fails

## Port Discovery Flow

```
1. Server starts → ConfigManager.getServerConfigAsync()
2. Check if configured port is available
3. If occupied, find next available port using findAvailablePort()
4. Cache actual port in private ConfigManager.actualServerPort
5. Start server on discovered port

Frontend:
6. API utility calls discoverApiBaseUrl()
7. Try candidate ports defined in candidatePorts array
8. Test each with GET /api/health (1s timeout)
9. Cache first successful URL
10. Use cached URL for all subsequent API calls
```

## Key Functions

### Backend

```typescript
// Find available port starting from given port
findAvailablePort(startPort: number, maxAttempts: number): Promise<number>

// Check if specific port is available
isPortAvailable(port: number): Promise<boolean>

// Get server config with actual discovered port
ConfigManager.getServerConfigAsync(): Promise<{port, host, workspacePath}>
```

### Frontend

```typescript
// Discover actual API server URL by trying common ports
discoverApiBaseUrl(): Promise<string>

// Get cached API base URL or fallback
getApiBaseUrl(): string
```

## Configuration Priority

1. **Environment Variables**: `SABISQL_SERVER_PORT`
2. **User Config File**: `sabisql.config.json`
3. **Project Config**: `config/local.json`
4. **Default Config**: `config/default.json`
5. **Dynamic Discovery**: If configured port unavailable

## Best Practices

### DO
- ✅ Use `ConfigManager.getServerConfigAsync()` for accurate port info
- ✅ Cache discovered ports to avoid repeated discovery
- ✅ Implement graceful fallbacks for port discovery failures
- ✅ Use API endpoints for frontend-backend port coordination
- ✅ Test port availability before binding

### DON'T
- ❌ Hardcode ports in frontend code
- ❌ Use environment variables for dynamic port values
- ❌ Write discovered ports back to config files
- ❌ Assume configured port equals actual port
- ❌ Skip port availability checks

## Error Handling

- **Port Discovery Failure**: Falls back to configured port
- **Frontend Discovery Timeout**: 1-second timeout per port
- **API Unavailable**: Graceful degradation with fallback URLs
- **Configuration Missing**: Uses sensible defaults

## Development vs Production

### Development
- Multiple developers can run simultaneously (auto port discovery)
- No port conflicts between different project instances
- Easy debugging with port discovery logs

### Production
- Can use fixed ports with environment variables
- Port discovery provides backup if fixed port unavailable
- Health checks enable load balancer port detection

## Debugging

Enable port discovery debugging:
```bash
# Server logs show port discovery process
✅ Using configured port: 3013
⚠️  Configured port 3013 is in use, finding alternative...
✅ Using available port: 3014

# Frontend logs show discovery process
✅ Discovered API server at: http://localhost:3014
```

## Related Files

- `src/core/config/app-config.ts` - ConfigManager and port discovery
- `src/server/index.ts` - Server startup and config endpoint
- `src/core/platform/index.ts` - Frontend port discovery
- `src/ui/utils/api.ts` - API utility with dynamic URL resolution
- `sabisql.config.json` - User configuration file

## Migration Notes

When updating existing code:
1. Replace hardcoded port references with `getApiBaseUrl()`
2. Use `discoverApiBaseUrl()` for initialization
3. Remove fixed port assumptions
4. Update tests to handle dynamic ports