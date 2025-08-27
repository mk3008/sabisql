# React VSCode Icons Integration

Comprehensive patterns for VSCode icon integration in React components for consistency with Monaco Editor.

## Core Requirements

### Mandatory VSCode Icons Usage
**Why**: Provides familiar VSCode-like experience for SQL editor users, ensuring consistency with developer expectations and brand alignment with Monaco Editor integration
**How**: 
```typescript
import { VscDatabase, VscTable, VscKey, VscSymbolField } from 'react-icons/vsc';

// Schema browser icons
const DatabaseIcon = () => <VscDatabase className="w-4 h-4" />;
const TableIcon = () => <VscTable className="w-4 h-4" />;
```

### Package Implementation
**Why**: react-icons/vsc provides optimized SVG components that match VSCode exactly and reduces bundle size compared to importing full icon libraries
**How**: Install and import from `react-icons/vsc` package only
```bash
npm install react-icons
```

## Icon Selection Standards

### Standard Icon Mappings
**Why**: Consistent icon meaning across the application prevents user confusion and maintains professional appearance
**How**: Use VSCode icon mappings:
- **Database objects**: `VscDatabase`, `VscTable`, `VscKey` (primary keys), `VscSymbolField` (columns)
- **File operations**: `VscFile`, `VscSave`, `VscNewFile`, `VscRefresh`
- **Editor actions**: `VscPlay` (execute), `VscDebugStart` (debug), `VscSearch` (find)
- **Navigation**: `VscChevronRight`, `VscChevronDown`, `VscArrowLeft`, `VscClose`
- **Status indicators**: `VscCheck` (success), `VscError` (error), `VscWarning` (warning)

### Icon Sizing and Styling
**Why**: Consistent sizing maintains visual hierarchy and accessibility standards
**How**: 
- **Default size**: `w-4 h-4` (16px) for inline icons
- **Button icons**: `w-5 h-5` (20px) for clickable elements  
- **Header icons**: `w-6 h-6` (24px) for section headers
- **Color inheritance**: Icons inherit text color via CSS, no hardcoded colors

## Implementation Patterns

### Centralized Icon Components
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

## Key Rules
- **VSCode Icons mandatory** - Use react-icons/vsc exclusively for consistent developer UX
- **Icon accessibility** - Include aria-label and role attributes for all icons
- **Centralized icon components** - Create semantic wrapper components for reusability
- **Consistent sizing** - Follow established sizing hierarchy (16px/20px/24px)
- **Color inheritance** - Let icons inherit text color, avoid hardcoded colors