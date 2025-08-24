# Security Standards

Security requirements and forbidden patterns.

## Core Principles
- Defense in depth, never trust user input
- Validate at multiple layers, fail securely
- Use TypeScript's type system as first defense

## Forbidden Patterns
```typescript
// Never: eval(), Function constructor, setTimeout with strings
eval('code'); new Function('return true'); setTimeout('alert("XSS")', 1000);

// Never: any type - use unknown with type guards
function processData(data: unknown): string {
  if (isValidData(data)) return data.someProperty;
  throw new Error('Invalid data');
}

// Never: Dynamic imports with user input
const module = await import(userInput); // FORBIDDEN

// Safe: Static imports only
import { specificModule } from './modules/known-module';
```

## Input Validation & Storage
```typescript
// Validate user inputs with type guards
function validateEmail(email: unknown): string {
  if (typeof email !== 'string') throw new ValidationError('Email must be string');
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) throw new ValidationError('Invalid email format');
  return email;
}

// Sanitize HTML content
const sanitizeHtml = (content: string) => content
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

// Safe localStorage with validation
function getStoredData<T>(key: string, validator: (data: unknown) => T): T | null {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return null;
    return validator(JSON.parse(stored));
  } catch (error) {
    localStorage.removeItem(key);
    return null;
  }
}
```

## SQL Security & Environment
```typescript
// PostgreSQL: Use parameterized queries
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// ✅ Safe: Parameterized query
const result = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);

// ❌ Dangerous: String concatenation
const unsafeQuery = `SELECT * FROM users WHERE id = ${userId}`;

// No hardcoded secrets
const API_URL = process.env.API_URL || 'http://localhost:3013';
// Note: CLI application - secure credential management required

// Secure error messages - generic for users, detailed for logs
function authenticateUser(credentials: LoginCredentials): User {
  try {
    return performAuthentication(credentials);
  } catch (error) {
    console.error('Auth failed:', error); // Log details
    throw new Error('Invalid credentials'); // Generic message
  }
}
```