# Development Environment Rules

## Essential Commands

### Package Development & CLI
- `npm run dev` - Start local development server
- `npm run build` - Build for npm package distribution
- `npm run start` - Start CLI application locally
- `npm run package` - Prepare package for npm publish

### Testing & Quality
- `npm run test` / `test:run` / `test:ui` - Testing options (Vitest + Playwright)
- `npm run test:e2e` - Playwright E2E tests for CLI interface
- `npm run lint` / `lint:fix` - ESLint checks
- `tsc --noEmit` - Type checking only

### Quality Gates (matches CI)
- `npm run ci:essential` - TypeScript + ESLint
- `npm run ci:check` - Essential + Tests
- `npm run ci:full` - Check + Build + E2E
- `npm run quality` / `quality:fix` - Development workflow

## npm Package Configuration

### Package Structure
```
sabisql/
├── dist/cli.js              # CLI entry point
├── dist/                    # Built application
├── src/                     # Source files
└── package.json             # npm package config
```

### CLI Development
- **Entry Point**: `dist/cli.js`
- **Server**: Hono server for local web interface
- **Port**: Dynamic port discovery (default 3013)

### Environment Config
- **Connection Config**: Local configuration files (PostgreSQL connections)
- **App Config**: `sabisql.config.json` (application settings)
- **Security**: Secure credential handling

### Path Aliases  
- `@/` → `./src/`, `@core/` → `./src/core/`, `@adapters/` → `./src/adapters/`
- `@ui/` → `./src/ui/`, `@shared/` → `./src/shared/`
- `@cli/` → `./src/cli/`, `@server/` → `./src/server/`

### Local Development Setup
```bash
# Install dependencies
npm install

# Install CLI globally (development)
npm link

# Run CLI locally
sabisql

# Development server (without CLI)
npm run dev
```

### Logging System
- **Console**: Development logging to console
- **Control**: Environment variables for log levels
- **Security**: Never log passwords or connection strings

### Key Technologies
- **rawsql-ts** + **PostgreSQL**: SQL processing → See `rules/sql-processing-rules.md`
- **node-postgres (pg)**: PostgreSQL connection management
- **Monaco Editor**: SQL editing → See `rules/monaco-editor-rules.md` (overview with specialized sub-files)  
- **Hono**: HTTP server framework for API
- **React**: Frontend UI framework
- **Vite**: Build tool and development server

### Security Requirements
- **Credential Storage**: Secure connection management
- **File Permissions**: Config files with appropriate permissions
- **SSL/TLS**: Required for production PostgreSQL connections
- **Input Validation**: All connection parameters validated → See `rules/postgresql-security-rules.md`