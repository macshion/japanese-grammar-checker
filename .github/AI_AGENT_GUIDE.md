# AI Agent Development Guide

> **Last Updated**: 2025-12-04  
> **Project**: Japanese Grammar Checker Chrome Extension  
> **Purpose**: Quick reference guide for AI agents working on this project

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack & Architecture](#tech-stack--architecture)
3. [Project Structure](#project-structure)
4. [Key Modules & Components](#key-modules--components)
5. [Development Workflow](#development-workflow)
6. [Code Conventions](#code-conventions)
7. [Testing](#testing)
8. [Common Tasks](#common-tasks)
9. [Important Notes](#important-notes)

---

## 🎯 Project Overview

**Type**: Chrome Extension (Manifest V3)  
**Main Features**:
- Japanese grammar checking with AI-powered corrections
- Multi-language translation
- AI chat for Japanese language questions
- History management with export/import

**Core Technologies**:
- Vanilla JavaScript (ES6+ modules)
- Vite (build tool)
- Chrome Extension API (Manifest V3)
- OpenAI API (gpt-4o-mini)

---

## 🏗️ Tech Stack & Architecture

### Frontend
- **JavaScript**: ES6+ modules, no framework
- **CSS**: Custom CSS with Tailwind (minimal usage)
- **Build**: Vite 6.x with custom configuration
- **Testing**: Jest with jsdom

### Extension Architecture
```
┌─────────────────┐
│  Background.js  │  Service Worker (persistent background)
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼────┐  ┌▼────────┐
│Content │  │ Sidebar │  Main UI (sidebar panel)
│Script  │  │         │
└───┬────┘  └─┬───────┘
    │         │
    └────┬────┘
         │
    ┌────▼─────┐
    │  Modules │  Grammar, Translation, AI Chat, History
    └──────────┘
```

### Key Design Patterns
- **Module Pattern**: Each feature is a self-contained ES6 class
- **Dependency Injection**: Modal instances passed to modules
- **Service Layer**: StorageService, ApiService for shared functionality
- **Event-Driven**: Chrome message passing for cross-context communication

---

## 📁 Project Structure

```
japanese-grammar-checker/
├── .github/                    # GitHub configurations & AI guides
│   └── AI_AGENT_GUIDE.md      # This file
│
├── js/                         # 📌 Main source code directory
│   ├── components/             # Reusable UI components
│   │   └── Modal.js           # Generic modal component
│   │
│   ├── modules/                # Feature modules
│   │   ├── grammar.js         # Grammar checking (GrammarChecker class)
│   │   ├── translation.js     # Translation feature (Translator class)
│   │   ├── aiChat.js          # AI chat interface (AiChat class)
│   │   ├── history.js         # History management (History class)
│   │   ├── historyModal.js    # History-specific modals (HistoryModal class)
│   │   └── tabManager.js      # Tab switching logic (TabManager class)
│   │
│   ├── utils/                  # Shared utilities
│   │   ├── api.js             # OpenAI API service (ApiService class)
│   │   ├── storage.js         # Chrome storage wrapper (StorageService class)
│   │   ├── config.js          # Configuration constants
│   │   └── settings.js        # Settings management (SettingsManager class)
│   │
│   ├── background.js           # Background service worker
│   ├── content.js             # Content script (text selection)
│   └── sidebar.js             # Sidebar entry point (Sidebar class)
│
├── css/
│   └── sidebar.css            # Main stylesheet (includes modal styles)
│
├── tests/                      # Jest tests
│   ├── modules/               # Module tests
│   ├── utils/                 # Utility tests
│   └── setup.js               # Test configuration
│
├── dist/                       # 🔨 Build output (gitignored)
│   ├── dev/                   # Development build
│   └── prod/                  # Production build
│
├── __IGNORE__/                 # Development notes (gitignored)
│   └── TODO.md                # Future feature ideas
│
├── manifest.json              # Base manifest (development)
├── manifest.prod.json         # Production manifest
├── config.js                  # Build configuration
├── vite.config.extension.js   # Vite build config
├── package.json               # Dependencies & scripts
└── README.md                  # User documentation
```

---

## 🧩 Key Modules & Components

### 1. Modal System (Recently Implemented)

**Location**: `js/components/Modal.js`, `js/modules/historyModal.js`

**Purpose**: Replace native `alert()` with custom modals

**Architecture**:
```javascript
Modal (base class)
  ↓
HistoryModal (specialized)
  ├── showOriginalText()
  ├── showExplanation()
  ├── showFullResponse()
  └── showLimitWarning() → Promise<'cancel'|'export'|'continue'>
```

**Key Features**:
- Lazy DOM creation (created on first use)
- ESC key support (properly managed listeners)
- CSS transitions with `visibility` (not `display: none`)
- Toast notifications
- Promise-based confirmation dialogs

**CSS Classes**:
- `.modal-overlay` - Full-screen backdrop
- `.modal-hidden` - Hidden state (visibility + pointer-events)
- `.modal-show` - Visible state with animations
- `.modal-container` - Modal content wrapper

### 2. History System

**Location**: `js/modules/history.js`

**Key Methods**:
```javascript
class History {
  constructor(historyModal)
  
  // Core functionality
  addHistoryWithWarning(item) → Promise<boolean>
  updateHistoryList()
  exportHistory()
  importHistory()
  
  // 200-item limit logic
  // - Shows warning at 200 items
  // - Repeats every 50 items (200, 250, 300...)
  // - Uses localStorage to track warnings
}
```

**Configuration**:
```javascript
// js/utils/config.js
HISTORY_CONFIG = {
  MAX_ITEMS: 200,
  WARNING_INTERVAL: 50,
  TYPES: { GRAMMAR: 'grammar', ... }
}
```

### 3. Grammar Checker

**Location**: `js/modules/grammar.js`

**Flow**:
```
User Input → API Request → Parse Response → Display + Save History
```

**Integration**:
```javascript
class GrammarChecker {
  constructor(history) {
    this.history = history; // History instance
  }
  
  async checkGrammar(text) {
    // ... API call ...
    await this.history.addHistoryWithWarning({
      type: 'grammar',
      originalText,
      correctedText,
      explanation,
      fullResponse
    });
  }
}
```

### 4. Storage Service

**Location**: `js/utils/storage.js`

**Key Points**:
- Wraps Chrome Storage API with Promises
- Environment-aware keys (dev_* prefix in development)
- Max 200 history items (automatic truncation)

### 5. API Service

**Location**: `js/utils/api.js`

**Features**:
- OpenAI API integration
- 60-second timeout
- Streaming support (for chat)
- Error handling

---

## 🔧 Development Workflow

### Build Commands

```bash
# Development build (with extension key for stable ID)
npm run build:dev
→ Output: dist/dev/

# Production build
npm run build:prod
→ Output: dist/prod/

# Build both
npm run build:all

# Clean and rebuild
npm run clean:build
```

### Environment Setup

**Development Mode**:
- Automatically set via `BUILD_ENV=development`
- Uses `dev_` prefix for storage keys
- Includes extension key in manifest
- Shows `[開発版]` label in UI

**Production Mode**:
- Uses `manifest.prod.json`
- No storage prefix
- No extension key (variable ID)

### Testing in Chrome

1. Build: `npm run build:dev`
2. Open: `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select: `dist/dev/` folder
6. Reload extension after each build

---

## 📐 Code Conventions

### Module Structure

```javascript
// 1. Imports
import { ServiceClass } from '../utils/service.js';
import { CONFIG } from '../utils/config.js';

// 2. Class Definition
export class FeatureModule {
  constructor(dependencies) {
    this.dependency = dependencies;
    this.initializeElements();
    this.initializeEventListeners();
  }
  
  // 3. Initialization
  initializeElements() { /* DOM references */ }
  initializeEventListeners() { /* Event bindings */ }
  
  // 4. Public API
  async publicMethod() { /* ... */ }
  
  // 5. Private helpers (no formal private fields)
  helperMethod() { /* ... */ }
}
```

### Naming Conventions

- **Files**: camelCase (`grammar.js`, `tabManager.js`)
- **Classes**: PascalCase (`GrammarChecker`, `StorageService`)
- **Methods**: camelCase (`checkGrammar()`, `updateHistoryList()`)
- **Constants**: UPPER_SNAKE_CASE (`API_CONFIG`, `MAX_ITEMS`)
- **DOM IDs**: camelCase (`grammarInput`, `historyList`)
- **CSS Classes**: kebab-case (`modal-overlay`, `history-item`)

### Event Listeners

Always use arrow functions to preserve `this` context:

```javascript
button.addEventListener('click', () => {
  this.handleClick(); // ✅ Correct
});

// NOT:
button.addEventListener('click', this.handleClick); // ❌ Loses context
```

### Async/Await

Prefer async/await over Promise chains:

```javascript
// ✅ Good
async loadData() {
  try {
    const data = await this.api.fetch();
    this.processData(data);
  } catch (error) {
    console.error('Error:', error);
  }
}

// ❌ Avoid
loadData() {
  this.api.fetch()
    .then(data => this.processData(data))
    .catch(error => console.error(error));
}
```

---

## 🧪 Testing

### Run Tests

```bash
npm test                  # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report
```

### Test Structure

```javascript
// tests/modules/example.test.js
import { describe, it, expect, beforeEach } from '@jest/globals';
import { Module } from '../../js/modules/module.js';

describe('Module', () => {
  let module;
  
  beforeEach(() => {
    // Setup
    document.body.innerHTML = '<div id="test"></div>';
    module = new Module();
  });
  
  it('should do something', () => {
    expect(module.method()).toBe(expected);
  });
});
```

### Testing Chrome APIs

Use mocks in `tests/setup.js`:

```javascript
global.chrome = {
  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn()
    }
  }
};
```

---

## 🔨 Common Tasks

### Adding a New Feature Module

1. **Create module file**: `js/modules/newFeature.js`
```javascript
export class NewFeature {
  constructor(dependencies) {
    this.initializeElements();
    this.initializeEventListeners();
  }
  
  initializeElements() {
    this.element = document.getElementById('featureElement');
  }
  
  initializeEventListeners() {
    this.element.addEventListener('click', () => this.handleClick());
  }
  
  handleClick() {
    // Implementation
  }
}
```

2. **Import in sidebar.js**:
```javascript
import { NewFeature } from './modules/newFeature.js';

// In Sidebar class:
initializeModules() {
  this.newFeature = new NewFeature(dependencies);
}
```

3. **Add UI in sidebar.html**
4. **Add styles in css/sidebar.css**
5. **Write tests in tests/modules/newFeature.test.js**

### Adding a Configuration

Edit `js/utils/config.js`:

```javascript
export const NEW_CONFIG = {
  OPTION_1: 'value1',
  OPTION_2: 'value2'
};
```

### Adding a Message Constant

Edit `js/utils/config.js`:

```javascript
export const MESSAGES = {
  // ... existing messages ...
  NEW_MESSAGE: '新しいメッセージ'
};
```

### Modifying Storage Schema

1. Update `StorageService` methods in `js/utils/storage.js`
2. Consider migration logic for existing users
3. Update tests

### Creating a New Modal Type

Extend `HistoryModal` or create similar class:

```javascript
import { Modal } from '../components/Modal.js';

export class CustomModal {
  constructor() {
    this.modal = new Modal();
  }
  
  showCustomDialog(content) {
    const buttons = [
      {
        text: 'OK',
        className: 'modal-btn modal-btn-primary',
        onClick: () => this.modal.close()
      }
    ];
    
    this.modal.show('Title', content, buttons);
  }
}
```

---

## ⚠️ Important Notes

### Do's ✅

- **Always use ES6 modules** (`import`/`export`)
- **Pass dependencies via constructors** (dependency injection)
- **Use `async/await`** for asynchronous operations
- **Clean up event listeners** in destroy/cleanup methods
- **Use `requestAnimationFrame`** for DOM animations
- **Check `this.isOpen` state** before modal operations
- **Use `modal-hidden` class** (not `hidden`) for modals
- **Test in both dev and prod builds** before release
- **Update this guide** when making architectural changes

### Don'ts ❌

- **Don't use `display: none`** for modal hiding (breaks transitions)
- **Don't add global event listeners** without cleanup
- **Don't create DOM elements** in constructors (lazy create)
- **Don't use `alert()`/`confirm()`** (use custom modals)
- **Don't modify `dist/` files** directly (auto-generated)
- **Don't commit sensitive data** (API keys, tokens)
- **Don't use jQuery** or other frameworks
- **Don't bypass ESLint** warnings without good reason

### Known Limitations

- **History**: Only supports grammar type (translation/chat history removed)
- **Storage**: 200-item hard limit (automatic truncation)
- **API**: 60-second timeout (configurable in `API_CONFIG`)
- **Browser**: Chrome only (Manifest V3)
- **Offline**: Requires internet for API calls

### Recent Changes (2025-12-04)

1. **Modal System Implementation**
   - Created `Modal.js` base component
   - Created `HistoryModal.js` for history-specific modals
   - Replaced all `alert()` calls with custom modals
   - Fixed modal closing with `visibility` instead of `display`

2. **History Limit Warning**
   - Added 200-item limit check
   - Shows warning dialog with 3 options
   - Repeats every 50 items
   - Uses localStorage for warning tracking

3. **Build Configuration**
   - Development build includes extension key
   - Stable extension ID across rebuilds
   - Environment-aware storage keys

### Future Improvements (See `__IGNORE__/TODO.md`)

- Search/filter in history
- Batch operations (select multiple, delete)
- History categories/tags
- Export formats (CSV, Markdown)
- Keyboard shortcuts
- Dark mode
- Settings persistence
- And more...

---

## 📞 Quick Reference

### File Locations

| What | Where |
|------|-------|
| Add new feature | `js/modules/newFeature.js` |
| Add UI component | `js/components/NewComponent.js` |
| Add utility | `js/utils/newUtil.js` |
| Add styles | `css/sidebar.css` |
| Add constants | `js/utils/config.js` |
| Add tests | `tests/modules/newFeature.test.js` |
| Build config | `vite.config.extension.js` |

### Key Constants

```javascript
// Storage
STORAGE_CONFIG.MAX_HISTORY_ITEMS = 200

// History
HISTORY_CONFIG.MAX_ITEMS = 200
HISTORY_CONFIG.WARNING_INTERVAL = 50

// API
API_CONFIG.TIMEOUT = 60000
API_CONFIG.MAX_INPUT_LENGTH = 10000
```

### Build Outputs

```
dist/dev/     → Development (with extension key)
dist/prod/    → Production (no key, variable ID)
```

---

## 🎓 Learning Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [Vite Guide](https://vitejs.dev/guide/)
- [Jest Documentation](https://jestjs.io/docs/getting-started)

---

**Happy Coding! 🚀**
