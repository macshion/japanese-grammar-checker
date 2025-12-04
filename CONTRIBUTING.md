# Contributing to Japanese Grammar Checker

Thank you for your interest in contributing! This guide will help you understand the project structure and development workflow.

## Project Structure

### Active Development Directories

- **`js/`** - Main source code (⚠️ **Edit these files**)
  - `modules/` - Feature modules
  - `utils/` - Utility functions
  - `background.js` - Background service worker
  - `content.js` - Content script
  - `sidebar.js` - Sidebar entry point

- **`css/`** - Stylesheets
- **`tests/`** - Unit tests

### Build Output (Do NOT Edit)

- **`dist/`** - Build output directory
  - `dist/prod/` - Production build output
  - `dist/dev/` - Development build output

### Legacy/Archived Code

- **`src/`** - ⚠️ **OLD VERSION - Do not modify**
  - This directory contains legacy code from v1.0.0
  - It is kept for reference only
  - All active development happens in `js/`

## Development Workflow

### 1. Setup

```bash
# Clone and install
git clone https://github.com/macshion/japanese-grammar-checker.git
cd japanese-grammar-checker
npm install

# Configure environment
cp .env.example .env
```

### 2. Make Changes

Edit files in the `js/` directory:

```bash
# Example: Edit grammar checking logic
code js/modules/grammar.js

# Example: Add a new utility function
code js/utils/yourUtility.js
```

### 3. Test Your Changes

```bash
# Run tests
npm test

# Run specific test file
npm test -- tests/modules/grammar.test.js

# Lint code
npm run lint
```

### 4. Build and Test in Browser

```bash
# Build development version
npm run build:dev

# Load dist/dev/ in Chrome as unpacked extension
# chrome://extensions/ -> Load unpacked -> select dist/dev/
```

### 5. Submit Pull Request

```bash
git checkout -b feature/your-feature-name
git add .
git commit -m "feat: description of your changes"
git push origin feature/your-feature-name
```

## Coding Standards

### JavaScript

- Use ES6+ module syntax
- Follow existing code style
- Add JSDoc comments for public functions
- Handle errors gracefully

### Testing

- Add tests for new features in `tests/`
- Ensure all tests pass before submitting PR
- Aim for >60% code coverage

### Commit Messages

Follow conventional commits:

```
feat: add new feature
fix: bug fix
docs: documentation changes
test: add or update tests
refactor: code refactoring
style: formatting changes
chore: build/tooling changes
```

## Common Mistakes to Avoid

❌ **DON'T** edit files in `src/` directory (legacy code)  
✅ **DO** edit files in `js/` directory

❌ **DON'T** commit `dist/` directory  
✅ **DO** let the build process generate them

❌ **DON'T** commit `.env` with API keys  
✅ **DO** use `.env.example` as template

❌ **DON'T** modify compressed/minified code  
✅ **DO** edit source files and rebuild

## Getting Help

- Open an issue for bugs or feature requests
- Check existing issues before creating new ones
- Be respectful and constructive in discussions

Thank you for contributing! 🎉
