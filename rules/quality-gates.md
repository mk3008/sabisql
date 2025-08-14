# Quality Gates

Quality standards before commit/merge.

## Core Requirements
```bash
# All must pass before commit
tsc --noEmit              # TypeScript errors: 0
npm run lint              # ESLint errors: 0  
npm run test:run          # All tests passing
npm run build             # Build succeeds
```

## Standards

### File Size Limits (AI-Optimized)
**Why**: Large files are inefficient for AI tools to process and edit. AI performs best with focused, manageable file sizes that enable parallel processing and precise modifications.
- **React Components**: 300 lines maximum, 150 lines recommended
- **General TypeScript**: 300 lines recommended, 500 lines maximum  
- **Critical**: Files >800 lines require immediate refactoring (AI processing breaks down)
- **Exceptions**: Test files may exceed limits for comprehensive coverage

### Quality Standards
- TypeScript: Strict mode, zero errors (see `rules/common-typescript-patterns.md` for type safety patterns)
- ESLint: `@typescript-eslint/no-explicit-any: error`, `@typescript-eslint/ban-ts-comment: error`, `no-unused-vars: error`, `eqeqeq: always`

## Test & Build Standards
- Coverage: Core logic 90%+, ViewModels 85%+, utilities 80%+
- Build: <500KB main bundle, <2MB total, no warnings  
- Security: No secrets, eval(), regular `npm audit`

## Pre-commit Checklist
```bash
tsc --noEmit && npm run lint && npm run test:run && npm run build
```

## Code Review Requirements
- [ ] TypeScript/ESLint/tests pass, file size limits, naming conventions
- [ ] Business logic tested, no security vulnerabilities, performance assessed