# ReadLens

**Adaptive Web Reading Enhancement Extension**

ReadLens is a Chrome extension that applies real-time, AI-powered transformations to web content to enhance readability based on user preferences and adaptive learning.

## Features

- **Bionic Reading**: Emphasizes word beginnings to guide eye movement
- **Enhanced Spacing**: Adjusts letter-spacing, word-spacing, and line-height
- **Dyslexia Mode**: Research-backed modifications including OpenDyslexic font
- **Reading Ruler**: Virtual reading guide with multiple modes
- **Focus Mode**: Reduces distractions by dimming or removing non-essential content
- **Adaptive Learning**: Learns from your reading patterns to optimize settings

## Core Principles

- **Privacy-First**: All processing happens locally, no data leaves your device
- **Performance-First**: Sub-50ms transformation on typical articles
- **Non-Destructive**: Never breaks forms, buttons, or interactive elements
- **Zero-Config**: Works immediately with sensible defaults

## Installation (Development)

1. Clone this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable "Developer mode" (top right)
4. Click "Load unpacked"
5. Select the `readlens` folder

## Development

```bash
# Project structure
readlens/
├── manifest.json           # Extension manifest
├── background/            # Background service worker
├── content/              # Content scripts
├── popup/                # Extension popup UI
├── options/              # Settings page
├── lib/                  # Shared libraries
└── assets/               # Icons and fonts
```

## Technology Stack

- Chrome Extension Manifest V3
- Custom Highlight API (CSS Custom Highlights)
- MutationObserver API
- Chrome Storage Sync API
- IntersectionObserver (lazy processing)

## License

MIT License - Open Source

## Contributing

Contributions welcome! This is an open-source project built for accessibility and enhanced reading experiences.

## Roadmap

- [x] Phase 1: MVP Core (Spacing + Basic Bionic Reading) ✅
- [x] Phase 2: Advanced Features (Dyslexia, Ruler, Focus) ✅
- [ ] Phase 3: Performance Optimization
- [ ] Phase 4: Adaptive Learning
- [ ] Phase 5: Testing & Polish
- [ ] Phase 6: Chrome Web Store Launch

## Current Status

**Version:** 1.0.0-alpha
**Status:** Core features implemented, ready for testing

### Completed Features ✅

- ✅ Enhanced Spacing (letter-spacing, word-spacing, line-height)
- ✅ Bionic Reading (word emphasis with Custom Highlight API)
- ✅ Dyslexia Mode (OpenDyslexic font, high contrast, line markers)
- ✅ Reading Ruler (cursor-follow, auto-advance, manual modes)
- ✅ Focus Mode (distraction reduction with 3 intensity levels)
- ✅ Main content identification (smart algorithm)
- ✅ Dynamic content support (MutationObserver)
- ✅ Performance monitoring
- ✅ Extension popup UI
- ✅ Options/settings page
- ✅ Storage and sync
- ✅ Keyboard shortcuts

### In Progress 🚧

- Performance optimization
- Adaptive learning engine
- Comprehensive testing

### Pending 📋

- Custom icons (optional - requires ImageMagick)
- Chrome Web Store assets
- Privacy policy
- User analytics (opt-in)

---

Built with ❤️ for better web reading
