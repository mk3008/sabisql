# SabiSQL

**PostgreSQL Query Editor and Database Management CLI Tool**

## Overview

SabiSQL is a PostgreSQL query editor and database management tool distributed as an npm CLI package. It provides a web-based interface for SQL development with real PostgreSQL connections, supporting file-based SQL workspace management and query execution.

## Features

- **PostgreSQL Query Editor**: Web-based SQL editor with syntax highlighting and auto-completion
- **Database Connection Management**: Secure PostgreSQL connection handling with credential management
- **File-based SQL Workspace**: Organize and manage SQL queries in files with version control
- **Query Results Display**: Tabular results view with export capabilities (CSV, JSON)
- **Real-time Query Execution**: Execute SQL against live PostgreSQL databases
- **SQL Formatting**: Automatic SQL formatting with unified code style

## Installation and Usage

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0  
- PostgreSQL server >= 12.0.0

### Installation

```bash
# Global installation
npm install -g sabisql

# Start SabiSQL
sabisql
```

### Basic Usage

1. **Launch SabiSQL**: Run `sabisql` command to start the web interface
2. **Database Connection**: Configure PostgreSQL connection in the left sidebar
3. **SQL File Management**: Organize SQL queries in the file system
4. **Query Execution**: Edit SQL in the editor and execute with the Execute button
5. **Results Review**: View query results in the bottom panel, export to CSV/JSON formats

## Development Environment Setup

```bash
# Clone repository
git clone <repository-url>
cd sabisql

# Install dependencies
npm install

# Start development server (both frontend and backend)
npm run dev

# Separate development (run in different terminals)
npm run dev:backend  # Backend server
npm run dev:frontend # Frontend development server
```

### Quality Checks

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Run tests
npm run test

# E2E tests
npm run test:e2e

# Build
npm run build
```

## Third-Party Libraries and Licenses

### Main Dependencies

- **[Hono](https://github.com/honojs/hono)**: Fast HTTP server framework (MIT License)
- **[@hono/node-server](https://github.com/honojs/node-server)**: Hono Node.js adapter (MIT License)
- **[rawsql-ts](https://github.com/hurui200320/rawsql-ts)**: SQL parsing engine (MIT License)
- **[pg](https://github.com/brianc/node-postgres)**: PostgreSQL Node.js client (MIT License)
- **[Monaco Editor](https://github.com/microsoft/monaco-editor)**: Advanced code editor (MIT License)
- **[React](https://github.com/facebook/react)**: UI library (MIT License)
- **[Commander.js](https://github.com/tj/commander.js)**: CLI framework (MIT License)
- **[keytar](https://github.com/atom/node-keytar)**: OS keyring integration (MIT License)

### Development & Testing Dependencies

- **[TypeScript](https://github.com/microsoft/TypeScript)**: Type-safe JavaScript (Apache License 2.0)
- **[Vite](https://github.com/vitejs/vite)**: Build tool (MIT License)
- **[Vitest](https://github.com/vitest-dev/vitest)**: Testing framework (MIT License)
- **[Playwright](https://github.com/microsoft/playwright)**: E2E testing framework (Apache License 2.0)
- **[ESLint](https://github.com/eslint/eslint)**: JavaScript/TypeScript linter (MIT License)

**Detailed License Terms**: For complete license terms of each library, please refer to [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md).

## License

MIT License - See [LICENSE](./LICENSE) file for details.

## Development & Contributing

This project is built with TypeScript + React + Vite + Hono. For contributors, please check the following:

- Pre-implementation quality checks: `npm run ci:essential`
- Pre-commit hooks: Automatic linting and testing with Husky
- Architecture: Functional architecture with clean separation of concerns