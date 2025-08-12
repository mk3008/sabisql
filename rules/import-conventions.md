# Import Conventions

Import/export standards for TypeScript.

## ES6 Module Requirements
### Always Use ES6 Import Syntax
**Why**: ES6 modules provide TypeScript type safety, better tree shaking, and static analysis capabilities compared to CommonJS require()
**How**: Use `import` statements for all static imports and never use `require()`
```typescript
// ✅ Correct - Static ES6 import
import { CteComposer } from '../../utils/cte-composer';
import type { SqlModel } from '@core/entities/sql-model';

// ❌ Forbidden - CommonJS require
const { CteComposer } = require('../../utils/cte-composer');
```

### Dynamic vs Static Import Decision Guide
**When to use static imports (default)**:
- Small utilities and helper functions
- Core business logic classes
- Frequently used components
- Type definitions and interfaces

**When to use dynamic imports (rare)**:
- Large libraries (>500KB) like Monaco Editor, PGlite
- Conditional features (admin panels, optional features)
- Route-based code splitting
- Heavy computation libraries used rarely

```typescript
// ✅ Static import for small utilities (PREFERRED)
import { CteComposer } from '../../utils/cte-composer';
import { formatDate } from './utils';

// ✅ Dynamic import ONLY for large libraries
const { PGlite } = await import('@electric-sql/pglite'); // ~2MB library
const monaco = await import('monaco-editor'); // ~5MB library

// ❌ AVOID: Dynamic import for small utilities
const { CteComposer } = await import('../../utils/cte-composer'); // Wrong!
```

## Import Rules
- Static imports only (no dynamic imports for GitHub Pages)
- Order: Node.js built-ins → External libraries → Internal modules (@aliases) → Relative imports

```typescript
// Import order example
import fs from 'fs';                                    // Node.js
import { SelectQueryParser } from 'rawsql-ts';         // External
import { User } from '@core/entities/user';            // Internal (@alias)
import { formatDate } from './utils';                  // Relative
```

## Path Aliases
Use configured aliases, avoid deep relative paths:
```typescript
// Good: Use @aliases
import { Workspace } from '@core/entities/workspace';

// Bad: Deep relative paths
import { Workspace } from '../../../core/entities/workspace';
```

## Additional Patterns
```typescript
// Type-only imports
import type { User } from '@core/entities/user';

// Named imports for tree shaking
import { useState, useEffect } from 'react';

// Hexagonal architecture: Adapters/UI can import Core, but Core never imports Adapters/UI
// Good: import { User } from '@core/entities/user';
// Bad: import { DatabaseConnection } from '@adapters/database'; // in core files

// Barrel exports for clean imports
// index.ts: export { User } from './user';
// Usage: import { User, Workspace } from '@core/entities';

// Bundle optimization: Import specific functions
import { format } from 'date-fns'; // Good
import * as dateFns from 'date-fns'; // Bad
```