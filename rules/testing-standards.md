# Testing Standards

React component testing patterns and testing framework requirements for the SabiSQL project.

## Test Structure (See `testing-guidelines.md` for overall strategy)
- **Unit Tests**: Focus on business logic in `src/core/`
- **Integration Tests**: Test adapter implementations  
- **Component Tests**: Minimal UI binding verification with providers

## Testing Framework
- **Unit Testing**: Vitest for fast unit tests
- **Component Testing**: React Testing Library with Vitest
- **E2E Testing**: Playwright for integration tests

## Key Test Files
- `test/core/` - Business logic unit tests
- `test/ui/components/` - React component tests
- `test/integration/` - API integration tests

## React Component Testing Rules (CRITICAL)

**Always use test helpers for React component tests to prevent Context Provider errors:**

```typescript
// ✅ REQUIRED: Use Vitest and React Testing Library
import { render, screen } from '@testing-library/react';
import { test, expect } from 'vitest';

test('MyComponent should render correctly', () => {
  render(<MyComponent />);
  expect(screen.getByText('Expected text')).toBeInTheDocument();
});

// ✅ For components with theme context
import { ThemeProvider } from '../contexts/ThemeContext';

test('MyComponent with theme', () => {
  render(
    <ThemeProvider defaultTheme="light">
      <MyComponent />
    </ThemeProvider>
  );
  expect(screen.getByText('Expected text')).toBeInTheDocument();
});
```

## Context Provider Requirements
Components may use these contexts:
- `ThemeProvider` - For theme state
- `ConnectionProvider` - For database connections

**Testing with contexts:**
- Wrap components in appropriate providers when needed
- Use minimal provider setup for focused testing

## Business Logic Testing

```typescript
// ✅ Good: Service function unit test
import { test, expect } from 'vitest';

test('executeQuery should validate SQL input', async () => {
  const result = await executeQuery('SELECT * FROM users', connectionConfig);
  expect(result.success).toBe(true);
  expect(result.rows).toBeDefined();
});

// ✅ Good: Utility function test
test('formatSql should properly format SQL', async () => {
  const formatted = await formatSql('select*from users');
  expect(formatted).toContain('SELECT');
  expect(formatted).toContain('FROM users');
});

// ✅ Good: Component logic test
test('SqlEditor should handle query execution', async () => {
  const { getByRole } = render(<SqlEditor />);
  const executeButton = getByRole('button', { name: /execute/i });
  expect(executeButton).toBeInTheDocument();
});
```