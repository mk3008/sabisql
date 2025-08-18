# PostgreSQL SQL Editor Development TODO

## Project Overview
Transform the existing PGLite-based SQL Editor into a PostgreSQL-compatible npm package for local installation and usage.

## Core Requirements
- **Target**: Local npm package distribution (`npm install -g zosql-editor`)
- **Database**: PostgreSQL connection (replace PGLite)
- **Architecture**: Functional programming + Hexagonal architecture
- **Testing**: TDD + Playwright E2E automation
- **File Size**: Maximum 300 lines per file
- **Security**: Secure credential management (OS keyring integration)

## Phase 1: Project Restructuring

### 1.1 Code Migration
- [ ] Move current `src/` to `src_githubpages/` for reference
- [ ] Create new clean `src/` directory structure
- [ ] Preserve essential architecture patterns from existing codebase
- [ ] Remove PGlite-specific implementations

### 1.2 Package Structure Setup
```
zosql-editor/
├── bin/zosql-editor.js      # CLI entry point
├── src/
│   ├── cli/                 # CLI interface
│   ├── server/              # Express server
│   ├── core/                # Business logic (functional)
│   ├── adapters/            # PostgreSQL adapters
│   └── ui/                  # React frontend
├── dist/                    # Built application
└── package.json            # npm package configuration
```

## Phase 2: Core Infrastructure

### 2.1 PostgreSQL Connection Management
- [ ] Implement secure credential management (Phase 1: runtime input)
- [ ] Create PostgreSQL connection pool adapter
- [ ] Replace PGliteSqlExecutor with PostgreSqlExecutor
- [ ] Implement connection validation and error handling
- [ ] Add SSL/TLS support for production connections

### 2.2 CLI Interface
- [ ] Create CLI entry point with Commander.js
- [ ] Implement connection parameter parsing
- [ ] Add secure password prompt (hidden input)
- [ ] Configure Express server startup
- [ ] Add port configuration option

### 2.3 Security Implementation
- [ ] Implement secure password input (no echo)
- [ ] Create connection profile storage (password excluded)
- [ ] Add file permission management (600 for config files)
- [ ] Implement credential validation and sanitization
- [ ] Add error message sanitization

## Phase 3: Essential Features

### 3.1 SQL File Management
- [ ] Implement SQL file CRUD operations
- [ ] Create file system workspace management
- [ ] Add file persistence with proper permissions
- [ ] Implement auto-save functionality

### 3.2 Monaco Editor Integration
- [ ] Port Monaco Editor configuration from existing codebase
- [ ] Implement PostgreSQL syntax highlighting
- [ ] Add SQL auto-completion for PostgreSQL
- [ ] Configure keyboard shortcuts (Ctrl+Enter for execution)

### 3.3 SQL Processing
- [ ] Integrate rawsql-ts for SQL parsing and formatting
- [ ] Implement CTE handling with decompose/compose
- [ ] Add SQL syntax validation before execution
- [ ] Create SQL formatting with user preferences

### 3.4 Query Execution
- [ ] Implement PostgreSQL query execution via node-postgres
- [ ] Add query result display in tabular format
- [ ] Implement execution timeout and row limits
- [ ] Add query performance metrics display

## Phase 4: UI/UX Features

### 4.1 Theme System
- [ ] Implement light/dark mode toggle
- [ ] Create consistent theme variables
- [ ] Apply theme to Monaco Editor
- [ ] Persist theme preference

### 4.2 Query Results Interface
- [ ] Design responsive result grid component
- [ ] Add result export functionality (CSV, JSON)
- [ ] Implement result pagination for large datasets
- [ ] Add execution time and row count display

### 4.3 Error Handling UI
- [ ] Create user-friendly error display
- [ ] Implement connection status indicators
- [ ] Add query validation feedback
- [ ] Create progress indicators for long-running queries

## Phase 5: Testing Implementation

### 5.1 Unit Testing (TDD)
- [ ] Set up Jest testing framework
- [ ] Create test utilities for PostgreSQL mocking
- [ ] Implement core business logic tests
- [ ] Add adapter layer integration tests
- [ ] Achieve >80% code coverage

### 5.2 E2E Testing (Playwright)
- [ ] Set up Playwright for CLI testing
- [ ] Create test scenarios for connection flow
- [ ] Implement SQL execution testing
- [ ] Add file management operation tests
- [ ] Create regression test suite

## Phase 6: Package Preparation

### 6.1 Build Configuration
- [ ] Configure TypeScript compilation for package
- [ ] Set up webpack/vite for frontend bundling
- [ ] Create production build scripts
- [ ] Implement asset optimization

### 6.2 npm Package Setup
- [ ] Configure package.json for global installation
- [ ] Create executable bin scripts
- [ ] Add proper dependency management
- [ ] Implement version management

## Phase 7: Advanced Features (Future Scope)

### 7.1 Multiple Connection Management
- [ ] Implement connection profile management UI
- [ ] Add connection switching interface
- [ ] Create connection testing utilities
- [ ] Implement connection pool optimization

### 7.2 OS Keyring Integration (Phase 3)
- [ ] Integrate keytar library for credential storage
- [ ] Implement cross-platform keyring support
- [ ] Add credential migration utilities
- [ ] Create keyring management interface

## Future Extensibility Considerations

### MCP Server Integration Preparation
- [ ] Design modular architecture for MCP compatibility
- [ ] Create plugin-ready interfaces
- [ ] Implement standardized communication protocols
- [ ] Prepare for remote procedure call patterns

### Debug Mode Enhancement
- [ ] Design SQL file path parameter support
- [ ] Create debug configuration system
- [ ] Implement development mode features
- [ ] Add verbose logging capabilities

## Quality Gates

### Code Quality Requirements
- All files must be ≤300 lines
- Functional programming patterns enforced
- 100% TypeScript strict mode compliance
- ESLint + Prettier code formatting
- Security audit pass for credential handling

### Testing Requirements
- Unit test coverage >80%
- All E2E user flows tested
- Security vulnerability scanning
- Performance benchmarking for query execution
- Cross-platform compatibility testing

## Dependencies

### Core Dependencies
- `pg` (node-postgres) - PostgreSQL client
- `commander` - CLI argument parsing
- `express` - Local web server
- `keytar` - OS keyring integration
- `rawsql-ts` - SQL parsing and formatting

### Development Dependencies
- `jest` - Unit testing
- `playwright` - E2E testing
- `typescript` - Type safety
- `eslint` + `prettier` - Code quality
- `webpack`/`vite` - Build tooling

## Success Metrics
- Successful npm package installation and execution
- Secure PostgreSQL connection establishment
- Functional SQL editing and execution workflow
- Responsive UI with theme support
- Comprehensive test coverage
- Zero security vulnerabilities in credential handling