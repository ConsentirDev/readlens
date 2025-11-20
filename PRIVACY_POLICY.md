# Privacy Policy for ReadLens

**Last updated: November 20, 2025**

## Introduction

ReadLens ("we", "our", or "the extension") is committed to protecting your privacy. This privacy policy explains how ReadLens handles data when you use our Chrome extension.

## Data Collection

ReadLens collects and stores the following data **locally on your device only**:

### Automatically Collected Data

1. **Feature Usage Statistics**
   - Which features you enable/disable
   - Duration each feature is active
   - Frequency of feature usage

2. **Setting Preferences**
   - Spacing values (letter, word, line spacing)
   - Theme selections
   - Speed reader WPM settings
   - Text-to-speech voice preferences

3. **Reading Behavior Patterns** (if Adaptive Learning is enabled)
   - Scroll depth on pages
   - Reading speed estimates
   - Feature adjustment patterns
   - Time of day usage patterns

4. **Performance Metrics**
   - Cache hit rates
   - Processing times
   - Memory usage statistics
   - Error logs (local only)

### Data NOT Collected

ReadLens does **NOT** collect:
- Browsing history
- URLs visited
- Page content
- Personal information
- Search queries
- Personally identifiable information (PII)
- Account credentials
- Payment information

## Data Usage

All collected data is used exclusively for:

1. **Adaptive Learning** - Improving your personalized reading experience by learning your preferences
2. **Performance Analytics** - Showing you insights about your usage in the Analytics dashboard
3. **Settings Synchronization** - Syncing your preferences across devices (only if Chrome Sync is enabled)
4. **Feature Improvement** - Optimizing feature behavior based on your usage patterns

## Data Storage

### Local Storage
- **Location**: Chrome's local storage on your device
- **Content**: Behavior data, analytics, cached transforms
- **Size Limit**: Maximum 10MB
- **Retention**: Persistent until you clear the data

### Sync Storage
- **Location**: Chrome's sync storage (synced across your signed-in devices)
- **Content**: User preferences and feature settings only
- **Size Limit**: Maximum 100KB
- **Controlled By**: Chrome sync settings (can be disabled)

### Important Notes
- **No External Servers**: ReadLens does NOT transmit any data to external servers
- **No Cloud Storage**: All data stays on your devices
- **No Third-Party Access**: Your data is never shared with third parties

## Data Sharing

ReadLens does **NOT**:
- Share data with third parties
- Sell your data
- Transmit data to external servers
- Use analytics or tracking services (like Google Analytics)
- Collect or share personally identifiable information
- Access your browsing history beyond the current page

## User Control

You have full control over your data:

### View Your Data
- Open the Analytics dashboard from Settings
- View all collected statistics and learned preferences
- See what data has been stored

### Export Your Data
- Click "Export Data" in the Analytics dashboard
- Download a JSON file with all your data
- Use this for backup or analysis

### Clear Your Data
- Click "Clear All Data" in the Analytics dashboard
- Immediately deletes all stored behavior data
- Settings and preferences are preserved (unless also cleared)

### Disable Data Collection
- Toggle "Adaptive Learning" off in Settings
- Stops all behavior tracking immediately
- Previously collected data remains until manually cleared

## Permissions Explained

ReadLens requires these Chrome permissions:

### storage
**Why**: Save your preferences and learned behavior locally
**Access**: Only to Chrome's storage APIs (local and sync)
**Data**: Settings, preferences, usage statistics

### activeTab
**Why**: Access current page content for reading enhancements
**Access**: Only the page you're currently viewing
**Limitation**: Only when extension is active on that page

### contextMenus
**Why**: Add right-click menu options (future feature)
**Access**: Browser context menus only
**Usage**: Planned for quick actions like "Read Selection"

### scripting
**Why**: Inject reading enhancement scripts into pages
**Access**: Execute content scripts on pages
**Scope**: Only to apply reading transformations

### host_permissions (all_urls)
**Why**: Apply reading enhancements to any website
**Access**: Content of pages you visit
**Usage**: Read and transform text for readability
**Limitation**: Only when extension is enabled

## Security

ReadLens implements security best practices:

- **Content Security Policy**: Strict CSP prevents unauthorized code execution
- **No Remote Code**: All code is bundled with the extension
- **Input Sanitization**: All user input is validated and sanitized
- **No External Requests**: Zero network requests to external servers
- **Secure Storage**: Uses Chrome's secure storage APIs

## Third-Party Services

ReadLens uses the following browser-provided APIs:

- **Web Speech API**: For text-to-speech (provided by your browser/OS)
- **Chrome Storage API**: For local and sync storage
- **Chrome Extension APIs**: For extension functionality

These are browser-native APIs and do not transmit data externally.

## Children's Privacy

ReadLens does not knowingly collect data from children under 13. If you believe a child has used ReadLens, please contact us to request data deletion.

## International Users

ReadLens stores all data locally on your device. No data is transferred internationally or stored in any specific jurisdiction.

## Changes to This Policy

We may update this privacy policy from time to time. When we do:

1. The "Last updated" date at the top will be changed
2. Significant changes will be communicated via the extension
3. Continued use of ReadLens constitutes acceptance of the updated policy

We encourage you to review this policy periodically.

## Data Retention

- **Active Usage**: Data is retained while you use ReadLens
- **Extension Uninstall**: All data is automatically removed when you uninstall
- **Manual Deletion**: You can clear data anytime via Analytics dashboard
- **No Cloud Retention**: No data is retained on external servers (because none is sent)

## Your Rights

Depending on your location, you may have rights under data protection laws:

- **Right to Access**: View all data via Analytics dashboard
- **Right to Deletion**: Clear data anytime
- **Right to Export**: Download your data as JSON
- **Right to Opt-Out**: Disable adaptive learning

## Contact Us

If you have questions about this privacy policy or ReadLens's data practices:

- **Email**: privacy@readlens.example.com
- **GitHub Issues**: [https://github.com/yourusername/readlens/issues](https://github.com/yourusername/readlens/issues)

## Compliance

ReadLens is designed to comply with:

- **GDPR** (General Data Protection Regulation)
- **CCPA** (California Consumer Privacy Act)
- **Chrome Web Store Policies**
- **Browser Extension Privacy Guidelines**

## Transparency

ReadLens is committed to transparency:

- **Open Source**: All code is publicly available for review
- **No Hidden Data Collection**: This policy fully discloses all data handling
- **User Control**: You have complete control over your data
- **Local-First**: All processing happens on your device

---

## Summary

**In simple terms:**

✅ ReadLens stores your preferences and usage patterns **only on your device**

✅ **No data is sent to external servers** - everything stays local

✅ You can view, export, and delete your data **anytime**

✅ Adaptive learning can be **disabled** if you prefer

✅ We take your privacy **seriously** and give you full control

---

**Thank you for trusting ReadLens with your reading experience!**
