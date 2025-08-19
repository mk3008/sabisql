# React Best Practices

Core React patterns for hooks and state.

## Hook Patterns

### useState Pattern
**Why**: Minimize state, derive values from existing state to reduce complexity
**How**: Store only essential state, calculate derived values in render

### useEffect Pattern  
**Why**: Cleanup prevents memory leaks and race conditions
**How**: Always return cleanup function for async operations

### Performance Hooks
**Why**: Prevent unnecessary re-renders and expensive recalculations
**How**: `useMemo` for calculations, `useCallback` for stable function references

## Functional Programming Core

### Use Function Components with Custom Hooks
**Why**: Hooks provide better composition and testing than classes
**How**: Extract logic into custom hooks, return only necessary values

### Pure State Updates  
**Why**: Predictable state changes prevent bugs and make debugging easier
**How**: Use `useReducer` for complex state, always return new objects

### Immutable Updates
**Why**: Prevents accidental mutations and enables React optimization
**How**: Use spread operator `[...array, newItem]` and object spread `{...obj, updates}`

### Function Composition
**Why**: Small, testable functions are easier to maintain and debug
**How**: Compose pure functions with `useMemo` for performance

### Component Structure
**Why**: Explicit prop types and function components improve maintainability
**How**: Define interface for props, use function components with TypeScript

## File Organization and Size Management

### Component File Size Limits  
**Why**: Large components are difficult for AI to process and edit effectively. Breaking down components enables better composition and parallel AI processing.
**How**: Keep React components under 300 lines (150 lines recommended)

### Refactoring Large Components
**Why**: Files >800 lines cause AI processing failures and development inefficiency
**How**: 
- Extract custom hooks for complex logic
- Split into smaller sub-components with clear responsibilities  
- Use composition patterns instead of large monolithic components
- Create separate files for types, constants, and utilities

### Component Composition Strategy
**Why**: Smaller, focused components are easier to maintain and test
**How**: Use component composition with prop drilling or context for data flow

## VSCode Icons Integration

### Mandatory VSCode Icons Usage
**Why**: Provides familiar VSCode-like experience for SQL editor users, ensuring consistency with developer expectations and brand alignment with Monaco Editor integration
**How**: 
```typescript
import { VscDatabase, VscTable, VscKey, VscSymbolField } from 'react-icons/vsc';

// Schema browser icons
const DatabaseIcon = () => <VscDatabase className="w-4 h-4" />;
const TableIcon = () => <VscTable className="w-4 h-4" />;
```

### Icon Selection Standards
**Why**: Consistent icon meaning across the application prevents user confusion and maintains professional appearance
**How**: Use VSCode icon mappings:
- **Database objects**: `VscDatabase`, `VscTable`, `VscKey` (primary keys), `VscSymbolField` (columns)
- **File operations**: `VscFile`, `VscSave`, `VscNewFile`, `VscRefresh`
- **Editor actions**: `VscPlay` (execute), `VscDebugStart` (debug), `VscSearch` (find)
- **Navigation**: `VscChevronRight`, `VscChevronDown`, `VscArrowLeft`, `VscClose`
- **Status indicators**: `VscCheck` (success), `VscError` (error), `VscWarning` (warning)

### Package Implementation
**Why**: react-icons/vsc provides optimized SVG components that match VSCode exactly and reduces bundle size compared to importing full icon libraries
**How**: Install and import from `react-icons/vsc` package only
```bash
npm install react-icons
```

### Icon Sizing and Styling
**Why**: Consistent sizing maintains visual hierarchy and accessibility standards
**How**: 
- **Default size**: `w-4 h-4` (16px) for inline icons
- **Button icons**: `w-5 h-5` (20px) for clickable elements  
- **Header icons**: `w-6 h-6` (24px) for section headers
- **Color inheritance**: Icons inherit text color via CSS, no hardcoded colors

### Accessibility Requirements
**Why**: Screen readers need semantic information about icon purpose
**How**: 
```typescript
<VscPlay 
  className="w-4 h-4" 
  aria-label="Execute SQL query"
  role="img"
/>
```

### Implementation Pattern
**Why**: Centralized icon components prevent inconsistencies and enable global styling updates
**How**: Create dedicated icon components with semantic naming:
```typescript
// src/ui/components/icons/DatabaseIcons.tsx
export const DatabaseIcon = ({ className = "w-4 h-4", ...props }) => (
  <VscDatabase className={className} aria-label="Database" role="img" {...props} />
);

export const ExecuteIcon = ({ className = "w-4 h-4", ...props }) => (
  <VscPlay className={className} aria-label="Execute query" role="img" {...props} />
);
```

## Key Rules
- **File size limits** - React components max 300 lines, recommended 150 lines
- **Prefer hooks over classes** - Use function components with hooks
- **Calculate derived state** - Don't store what can be computed
- **Immutable updates** - Create new objects instead of mutating
- **Pure functions** - Separate side effects from business logic
- **Cleanup effects** - Always cleanup subscriptions and async operations
- **VSCode Icons mandatory** - Use react-icons/vsc exclusively for consistent developer UX
- **Icon accessibility** - Include aria-label and role attributes for all icons
- **Centralized icon components** - Create semantic wrapper components for reusability