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

- [x] Phase 1: MVP Core (Spacing + Basic Bionic Reading)
- [ ] Phase 2: Advanced Features (Dyslexia, Ruler, Focus)
- [ ] Phase 3: Performance Optimization
- [ ] Phase 4: Adaptive Learning
- [ ] Phase 5: Testing & Polish
- [ ] Phase 6: Chrome Web Store Launch

---

Built with ❤️ for better web reading
