# Development Environment Rules

## Essential Commands

### Package Development & CLI
- `npm run dev` - Start local development server
- `npm run build` - Build for npm package distribution
- `npm run start` - Start CLI application locally
- `npm run package` - Prepare package for npm publish

### Testing & Quality
- `npm run test` / `test:run` / `test:ui` - Testing options (Jest + Playwright)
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
zosql-editor/
├── bin/zosql-editor.js      # CLI entry point
├── dist/                    # Built application
├── lib/                     # Core library files
└── package.json             # npm package config
```

### CLI Development
- **Entry Point**: `bin/zosql-editor.js`
- **Server**: Express server for local web interface
- **Port**: Default 3000, configurable via `--port` flag

### Environment Config
- **Connection Config**: `~/.zosql/connections.json` (PostgreSQL connections)
- **App Config**: `~/.zosql/config.json` (application settings)
- **Security**: Use OS keyring for password storage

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
zosql-editor --host localhost --port 5432 --database mydb

# Development server (without CLI)
npm run dev
```

### Logging System
- **Files**: `~/.zosql/logs/debug.log`, `~/.zosql/logs/error.log`, `~/.zosql/logs/query.log`
- **Control**: CLI flags `--verbose`, `--quiet`, `--log-level`
- **Security**: Never log passwords or connection strings

### Key Technologies
- **rawsql-ts** + **PostgreSQL**: SQL processing → See `rules/sql-processing-rules.md`
- **node-postgres (pg)**: PostgreSQL connection management
- **Monaco Editor**: SQL editing → See `rules/monaco-editor-rules.md` (overview with specialized sub-files)  
- **Express**: Local web server for UI
- **Commander.js**: CLI argument parsing
- **keytar**: OS keyring integration for secure credentials

### Security Requirements
- **Credential Storage**: OS keyring (keytar) or runtime input only
- **File Permissions**: Config files must be 600 (owner read/write only)
- **SSL/TLS**: Required for production PostgreSQL connections
- **Input Validation**: All connection parameters validated → See `rules/postgresql-security-rules.md`

### Legacy Reference
- **GitHub Pages Version**: Preserved in `src_githubpages/` for reference
- **PGlite Implementation**: Available for studying browser-based SQL execution patterns