# File Size Limits for AI-Driven Development

Essential file size constraints optimized for AI tools and development efficiency.

## Core Principle
**Why**: AI tools have limited context windows and processing capabilities. Large files cause AI failures in reading, editing, and understanding code. Multiple smaller files can be processed in parallel for better efficiency.

## File Size Limits

### React Components (Critical)
**Why**: Components >300 lines are too complex for AI to refactor effectively, causing editing failures and incomplete modifications
**How**: 
- Maximum: 300 lines
- Recommended: 150 lines  
- Immediate refactoring required: >800 lines (AI processing breaks down)

### TypeScript Files (General)
**Why**: Large TypeScript files create cognitive overhead for both AI and developers, making precise edits difficult
**How**:
- Recommended: 300 lines
- Maximum: 500 lines
- Hard limit: 800 lines (requires immediate attention)

### Exception Cases
**Why**: Some file types legitimately need larger sizes for comprehensive coverage
**How**: 
- Test files: No strict limits for comprehensive test coverage
- Configuration files: May exceed limits for complete setup
- Generated files: Follow generator constraints

## Refactoring Strategies

### Component Decomposition
**Why**: Breaking large components into focused pieces improves maintainability and AI processing
**How**:
- Extract custom hooks for complex state logic
- Create sub-components with single responsibilities
- Use composition patterns instead of inheritance
- Separate types, constants, and utilities into dedicated files

### Service and Logic Separation  
**Why**: Business logic mixed with presentation code creates oversized files
**How**:
- Move business logic to service functions
- Extract utilities to separate modules
- Use dependency injection for testable code
- Create focused domain modules

### Progressive Refactoring
**Why**: Large files should be broken down systematically to avoid introducing bugs
**How**:
- Start with utility extraction (easiest wins)
- Move constants and types to separate files
- Extract reusable logic into hooks or services
- Split UI into logical sub-components
- Test after each extraction step

## AI Processing Optimization

### Parallel Processing Benefits
**Why**: Multiple smaller files enable AI to work on different parts simultaneously
**How**: Structure code in 100-300 line modules that can be independently processed

### Context Window Efficiency
**Why**: Large files consume entire AI context windows, leaving no room for related files
**How**: Keep files small enough that AI can load multiple related files for comprehensive understanding

### Edit Precision
**Why**: Large files make it difficult for AI to perform precise edits without affecting unrelated code
**How**: Smaller files enable surgical modifications with reduced side effects

## Monitoring and Enforcement

### Quality Gate Integration
**Why**: File size limits should be automatically enforced during development
**How**: Integrate with qa-analyzer for automated checking (see `rules/quality-gates.md`)

### Development Workflow
**Why**: Developers need clear guidance on when files are getting too large
**How**: 
- Warning at 250 lines for components, 400 lines for general files
- Blocking at 300 lines for components, 500 lines for general files
- Immediate action required at 800+ lines

## Success Metrics
- Component files averaging 100-200 lines
- General TypeScript files under 300 lines  
- No files exceeding 800 lines in main codebase
- Improved AI editing success rate (target: 90%+ first-attempt success)