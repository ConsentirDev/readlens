# ReadLens Installation Guide

## Prerequisites

- Google Chrome (or Chromium-based browser like Edge, Brave)
- Git (to clone the repository)

## Installation Steps

### 1. Clone the Repository

```bash
git clone <repository-url>
cd readlens
```

### 2. Load the Extension in Chrome

**Note:** Custom icons are not required. The extension will work without them (Chrome will use default icons).

1. Open Google Chrome
2. Navigate to `chrome://extensions`
3. Enable "Developer mode" (toggle in the top right)
4. Click "Load unpacked"
5. Select the `readlens` folder (at `/Users/jordan/readlens`)
6. The extension should now appear in your extensions list with a default puzzle piece icon

### 3. Verify Installation

- You should see the ReadLens icon in your Chrome toolbar
- Click the icon to open the popup
- Navigate to `chrome://extensions` and ensure ReadLens shows no errors

### 4. (Optional) Add Custom Icons

If you want custom icons instead of the default Chrome extension icon:

1. Install ImageMagick: `brew install imagemagick` (macOS) or `sudo apt-get install imagemagick` (Linux)
2. Run `./create-icons.sh` to generate PNG icons
3. Update `manifest.json` to reference the icons (see git history for icon configuration)
4. Reload the extension in `chrome://extensions`

## First-Time Setup

1. Click the ReadLens icon in the toolbar
2. The popup will show all available features
3. By default, **Enhanced Spacing** is enabled
4. Toggle other features as desired:
   - Bionic Reading
   - Dyslexia Mode
   - Reading Ruler
   - Focus Mode

## Testing the Extension

Visit any article or blog post (try these):
- https://example.com (basic test)
- Any news article
- Wikipedia articles
- Medium.com blog posts
- Technical documentation

Toggle features on/off to see the effects immediately.

## Keyboard Shortcuts

- `Ctrl+Shift+R` (Windows/Linux) or `Cmd+Shift+R` (Mac) - Toggle ReadLens on/off
- `Ctrl+Shift+B` (Windows/Linux) or `Cmd+Shift+B` (Mac) - Toggle Bionic Reading

## Troubleshooting

### Extension Doesn't Load

**Error:** "Manifest file is missing or unreadable"
- Ensure `manifest.json` exists in the root directory
- Check that all referenced files in the manifest exist

**Error:** "Could not load icon"
- This is cosmetic - the extension will work without custom icons
- Run `./create-icons.sh` if you have ImageMagick installed

### Extension Loads But Doesn't Work

1. Open Chrome DevTools Console (F12)
2. Look for ReadLens errors
3. Check the extension's background service worker:
   - Go to `chrome://extensions`
   - Click "service worker" under ReadLens
   - Check for errors

### Features Don't Seem to Apply

1. Ensure the feature is enabled in the popup
2. Reload the page after enabling features
3. Some websites may have specific styling that conflicts
4. Try disabling and re-enabling the extension

### Performance Issues

1. Open DevTools Console
2. Look for "ReadLens performance warning" messages
3. Disable the most expensive features (Bionic Reading is most intensive)
4. Report issues with specific websites

## Uninstallation

1. Go to `chrome://extensions`
2. Find ReadLens
3. Click "Remove"
4. Confirm removal

All settings and data will be removed from Chrome storage.

## Development Mode

When running in development mode:

1. Check console for ReadLens debug messages
2. Performance metrics are logged for each transformation
3. Access the orchestrator via `window.readLens` in console

### Useful Console Commands

```javascript
// Check if ReadLens is active
window.readLens.isActive

// View current configuration
window.readLens.config

// View performance metrics
window.readLens.performanceMonitor.getMeasures()

// Manually trigger transformation
await window.readLens.run()
```

## Next Steps

- Read [TESTING.md](TESTING.md) for comprehensive feature testing
- Check [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines
- Report issues on GitHub

---

For more information, visit the [GitHub repository](https://github.com/yourusername/readlens)
