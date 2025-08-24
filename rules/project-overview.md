# Project Overview - SabiSQL

Overview of the SabiSQL project, goals, and technical stack.

## Project Description

**SabiSQL** is a PostgreSQL query editor and database management tool. Distributed as an npm CLI package that provides a web-based interface for SQL development with real PostgreSQL connections.

### Key Features
- **PostgreSQL Query Editor**: Web-based SQL editor with syntax highlighting
- **Database Connection Management**: Secure PostgreSQL connection handling
- **File-based SQL Workspace**: Organize SQL queries in files
- **Query Results Display**: Tabular results with export capabilities
- **Real-time Query Execution**: Execute SQL against live PostgreSQL databases

### Target Users
- SQL developers working with PostgreSQL
- Database administrators managing SQL queries
- Teams collaborating on SQL development

## Technical Stack

### Core Technologies
- **Frontend**: React 18+ with TypeScript
- **Backend**: Hono server with Node.js
- **Build Tool**: Vite
- **Database**: PostgreSQL with pg client
- **SQL Parser**: rawsql-ts
- **Editor**: Monaco Editor
- **Testing**: Vitest + React Testing Library

### Distribution
- **Platform**: npm package
- **Type**: CLI application with web interface
- **Installation**: `npm install -g sabisql`
- **Architecture**: Client-server with PostgreSQL backend

## Development Environment

### Prerequisites
```bash
# Required
node >= 18.0.0
npm >= 9.0.0
postgresql >= 12.0.0  # PostgreSQL server

# Recommended
git >= 2.30.0
VS Code with TypeScript extension
```

### Setup
```bash
# Clone and install
git clone <repository>
cd sabisql
npm install

# Development
npm run dev          # Start both frontend and backend
npm run test         # Run tests
npm run build        # Build for production

# Installation (after build)
npm install -g .     # Install CLI locally
sabisql              # Start the application
```

## Architecture Overview

### Functional Architecture
- **Server Layer**: Hono HTTP server with PostgreSQL integration
- **Core Layer**: Business logic and data processing services
- **UI Layer**: React functional components with hooks
- **Shared Layer**: Common utilities and types

### Key Constraints
- **PostgreSQL dependency**: Requires PostgreSQL server
- **CLI deployment**: Distributed via npm package
- **Local network**: Web interface runs on localhost
- **Node.js runtime**: Requires Node.js environment