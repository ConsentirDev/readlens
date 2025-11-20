# Contributing to ReadLens

Thank you for your interest in contributing to ReadLens! This document provides guidelines and instructions for contributing.

## Code of Conduct

- Be respectful and inclusive
- Focus on constructive feedback
- Help make ReadLens accessible to everyone

## Getting Started

### 1. Fork and Clone

```bash
git fork https://github.com/yourusername/readlens
git clone https://github.com/your-username/readlens.git
cd readlens
```

### 2. Set Up Development Environment

1. Install Chrome (or Chromium-based browser)
2. Load the extension in developer mode (see [INSTALL.md](INSTALL.md))
3. Make your changes
4. Test thoroughly

### 3. Development Workflow

```bash
# Create a feature branch
git checkout -b feature/your-feature-name

# Make your changes
# ...

# Commit your changes
git commit -m "feat: add your feature description"

# Push to your fork
git push origin feature/your-feature-name

# Create a Pull Request on GitHub
```

## Project Structure

```
readlens/
├── manifest.json          # Extension manifest
├── background/            # Background service worker
│   └── service-worker.js
├── content/              # Content scripts (run on web pages)
│   ├── content-script.js      # Main orchestrator
│   ├── dom-analyzer.js        # Content identification
│   ├── text-transformer.js    # Spacing, dyslexia mode
│   ├── reading-ruler.js       # Reading guide
│   ├── focus-mode.js          # Distraction reducer
│   ├── observer-manager.js    # Dynamic content handling
│   └── performance-monitor.js # Performance tracking
├── lib/                  # Shared libraries
│   ├── text-segmenter.js     # Word/sentence segmentation
│   └── bionic-processor.js   # Bionic reading logic
├── popup/                # Extension popup
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── options/              # Settings page
│   ├── options.html
│   ├── options.css
│   └── options.js
└── assets/               # Icons and fonts
```

## Coding Standards

### JavaScript Style

- Use ES6+ features (classes, arrow functions, async/await)
- Use meaningful variable and function names
- Add JSDoc comments for public methods
- Keep functions under 50 lines when possible
- Prefer composition over inheritance

### Example:

```javascript
/**
 * Process text and apply transformations
 * @param {string} text - The text to process
 * @returns {Array<Object>} Processed segments
 */
processText(text) {
  // Implementation
}
```

### Naming Conventions

- Classes: PascalCase (`BionicProcessor`)
- Functions/methods: camelCase (`processTextNode`)
- Constants: UPPER_SNAKE_CASE (`DEFAULT_INTENSITY`)
- Private methods: prefix with `_` (`_internalMethod`)
- CSS classes: kebab-case (`readlens-enhanced`)

### Error Handling

Always use try/catch for async operations:

```javascript
async loadConfiguration() {
  try {
    const config = await chrome.storage.sync.get(defaults);
    return config;
  } catch (error) {
    console.error('Error loading configuration:', error);
    return defaults;
  }
}
```

## Commit Message Guidelines

Follow conventional commits:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `perf:` - Performance improvements
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

### Examples:

```
feat: add reading ruler auto-advance mode
fix: bionic reading not applying to dynamic content
docs: update installation instructions
perf: optimize text segmentation for large documents
```

## Testing Requirements

Before submitting a PR:

1. **Test Manually:**
   - Load extension in Chrome
   - Test on at least 3 different websites
   - Verify all features still work
   - Check console for errors

2. **Performance:**
   - Check performance metrics in console
   - Ensure transformation < 100ms on typical pages
   - No memory leaks

3. **Browser Compatibility:**
   - Test on Chrome (latest)
   - Test on Edge (if possible)

4. **Documentation:**
   - Update README if adding features
   - Update TESTING.md with new test cases
   - Add JSDoc comments to new code

## Pull Request Process

1. **Before Creating PR:**
   - Ensure code follows style guidelines
   - Test thoroughly
   - Update documentation
   - No console errors

2. **PR Description Should Include:**
   - What changes were made
   - Why these changes were needed
   - How to test the changes
   - Screenshots (if UI changes)
   - Related issues (if any)

3. **PR Review:**
   - Maintainers will review your PR
   - Address any feedback
   - Once approved, PR will be merged

## Feature Requests

Have an idea for a new feature?

1. Check existing issues first
2. Create a new issue with:
   - Clear description of the feature
   - Use case / problem it solves
   - Proposed implementation (optional)
3. Wait for feedback before implementing

## Bug Reports

Found a bug?

1. Check if it's already reported
2. Create a new issue with:
   - Browser and ReadLens version
   - URL where bug occurs
   - Steps to reproduce
   - Expected vs actual behavior
   - Console errors (if any)
   - Screenshots (if applicable)

## Areas That Need Help

### High Priority

- [ ] Comprehensive testing on diverse websites
- [ ] Performance optimization for large documents
- [ ] Additional language support
- [ ] Accessibility improvements

### Medium Priority

- [ ] Adaptive learning engine
- [ ] Custom user themes
- [ ] Import/export settings
- [ ] Better icon design

### Low Priority

- [ ] Firefox port
- [ ] Safari port
- [ ] Mobile browser support

## Development Tips

### Debugging

1. **Content Script:**
   - Open DevTools on the page
   - Look for "ReadLens:" messages
   - Access `window.readLens` for debugging

2. **Background Service Worker:**
   - Go to `chrome://extensions`
   - Click "service worker" under ReadLens
   - View background logs

3. **Popup:**
   - Right-click popup → Inspect
   - DevTools opens for popup

### Performance Profiling

```javascript
// Check performance metrics
window.readLens.performanceMonitor.getMeasures()

// Start a custom measurement
window.readLens.performanceMonitor.start('my-operation')
// ... do work ...
window.readLens.performanceMonitor.end('my-operation')
```

### Testing Storage

```javascript
// View current config
chrome.storage.sync.get(null, (data) => console.log(data))

// Clear storage (for testing)
chrome.storage.sync.clear()
```

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

- Open an issue for general questions
- Tag maintainers for urgent matters
- Check existing docs first

---

Thank you for contributing to ReadLens! Together we're making the web more readable for everyone.
