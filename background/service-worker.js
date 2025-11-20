/**
 * ReadLens Background Service Worker
 * Handles extension lifecycle, context menus, and message passing
 */

class ReadLensBackground {
  constructor() {
    this.errorLog = [];
    this.performanceLog = [];
  }

  initialize() {
    console.log('ReadLens: Background service worker initialized');

    // Set up message handlers
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep channel open for async responses
    });

    // Handle installation/updates
    chrome.runtime.onInstalled.addListener((details) => {
      this.handleInstallation(details);
    });

    // Set up context menu
    this.setupContextMenu();

    // Initialize default settings on first install
    this.initializeDefaultSettings();

    // Handle keyboard commands
    chrome.commands.onCommand.addListener((command) => {
      this.handleCommand(command);
    });
  }

  async handleMessage(message, sender, sendResponse) {
    try {
      switch (message.type) {
        case 'error_report':
          this.logError(message.error, sender.tab);
          sendResponse({ success: true });
          break;

        case 'performance_report':
          this.logPerformance(message.data, sender.tab);
          sendResponse({ success: true });
          break;

        case 'request_config':
          const config = await chrome.storage.sync.get();
          sendResponse(config);
          break;

        case 'analytics_event':
          this.trackEvent(message.event, message.data);
          sendResponse({ success: true });
          break;

        default:
          console.warn('Unknown message type:', message.type);
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleInstallation(details) {
    if (details.reason === 'install') {
      console.log('ReadLens: First-time installation');

      // Initialize default settings
      await this.initializeDefaultSettings();

      // Open welcome/options page
      chrome.tabs.create({
        url: chrome.runtime.getURL('options/options.html?welcome=true')
      });

    } else if (details.reason === 'update') {
      const currentVersion = chrome.runtime.getManifest().version;
      console.log(`ReadLens: Updated to version ${currentVersion}`);

      // Migrate settings if needed
      await this.migrateSettings(details.previousVersion, currentVersion);
    }
  }

  async initializeDefaultSettings() {
    const defaults = {
      enabled: true,
      features: {
        bionic: {
          enabled: false,
          intensity: 0.5,
          method: 'bold'
        },
        spacing: {
          enabled: true,
          letterSpacing: 0.03,
          wordSpacing: 0.16,
          lineHeight: 1.5,
          paragraphSpacing: 1.2
        },
        dyslexia: {
          enabled: false,
          font: 'OpenDyslexic',
          fontSize: 16,
          lineHeight: 2.0,
          letterSpacing: 0.12,
          wordSpacing: 0.25,
          colorOverlay: false,
          overlayColor: '#FFF8DC',
          overlayOpacity: 0.2,
          lineMarkers: true,
          markerStyle: 'alternating'
        },
        ruler: {
          enabled: false,
          mode: 'cursor',
          style: 'highlight',
          thickness: 3,
          color: 'rgba(255, 255, 0, 0.3)',
          autoSpeed: 200
        },
        focus: {
          enabled: false,
          intensity: 'medium'
        }
      },
      disabledDomains: [],
      adaptive: {
        enabled: true,
        learningRate: 0.1
      },
      accessibility: {
        highContrast: false,
        reduceMotion: false
      }
    };

    // Only set if not already configured
    const existing = await chrome.storage.sync.get();
    if (Object.keys(existing).length === 0) {
      await chrome.storage.sync.set(defaults);
      console.log('ReadLens: Default settings initialized');
    }
  }

  setupContextMenu() {
    // Remove existing menus first
    chrome.contextMenus.removeAll(() => {
      // Add context menu items
      chrome.contextMenus.create({
        id: 'readlens-toggle',
        title: 'Toggle ReadLens',
        contexts: ['page']
      });

      chrome.contextMenus.create({
        id: 'readlens-disable-domain',
        title: 'Disable ReadLens on this site',
        contexts: ['page']
      });

      chrome.contextMenus.create({
        id: 'readlens-separator',
        type: 'separator',
        contexts: ['page']
      });

      chrome.contextMenus.create({
        id: 'readlens-bionic',
        title: 'Toggle Bionic Reading',
        contexts: ['page']
      });

      chrome.contextMenus.create({
        id: 'readlens-focus',
        title: 'Toggle Focus Mode',
        contexts: ['page']
      });
    });

    // Handle context menu clicks
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      this.handleContextMenuClick(info, tab);
    });
  }

  async handleContextMenuClick(info, tab) {
    try {
      if (info.menuItemId === 'readlens-toggle') {
        const config = await chrome.storage.sync.get(['enabled']);
        await chrome.storage.sync.set({ enabled: !config.enabled });
        chrome.tabs.reload(tab.id);

      } else if (info.menuItemId === 'readlens-disable-domain') {
        const url = new URL(tab.url);
        const hostname = url.hostname;

        const config = await chrome.storage.sync.get(['disabledDomains']);
        const disabledDomains = config.disabledDomains || [];

        const index = disabledDomains.indexOf(hostname);
        if (index === -1) {
          disabledDomains.push(hostname);
        } else {
          disabledDomains.splice(index, 1);
        }

        await chrome.storage.sync.set({ disabledDomains });
        chrome.tabs.reload(tab.id);

      } else if (info.menuItemId === 'readlens-bionic') {
        const config = await chrome.storage.sync.get(['features']);
        config.features.bionic.enabled = !config.features.bionic.enabled;
        await chrome.storage.sync.set({ features: config.features });
        chrome.tabs.reload(tab.id);

      } else if (info.menuItemId === 'readlens-focus') {
        const config = await chrome.storage.sync.get(['features']);
        config.features.focus.enabled = !config.features.focus.enabled;
        await chrome.storage.sync.set({ features: config.features });
        chrome.tabs.reload(tab.id);
      }
    } catch (error) {
      console.error('Error handling context menu click:', error);
    }
  }

  async handleCommand(command) {
    console.log('Command received:', command);

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (command === 'toggle-extension') {
        const config = await chrome.storage.sync.get(['enabled']);
        await chrome.storage.sync.set({ enabled: !config.enabled });
        chrome.tabs.reload(tab.id);

      } else if (command === 'toggle-bionic') {
        const config = await chrome.storage.sync.get(['features']);
        config.features.bionic.enabled = !config.features.bionic.enabled;
        await chrome.storage.sync.set({ features: config.features });
        chrome.tabs.reload(tab.id);
      }
    } catch (error) {
      console.error('Error handling command:', error);
    }
  }

  logError(error, tab) {
    const logEntry = {
      ...error,
      tabId: tab?.id,
      tabUrl: tab?.url,
      timestamp: Date.now()
    };

    this.errorLog.push(logEntry);

    // Keep only last 100 errors
    if (this.errorLog.length > 100) {
      this.errorLog.shift();
    }

    // Store in local storage for debugging
    chrome.storage.local.set({ errorLog: this.errorLog });

    console.error('ReadLens error reported:', logEntry);
  }

  logPerformance(data, tab) {
    const logEntry = {
      ...data,
      tabId: tab?.id,
      tabUrl: tab?.url,
      timestamp: Date.now()
    };

    this.performanceLog.push(logEntry);

    if (this.performanceLog.length > 100) {
      this.performanceLog.shift();
    }

    chrome.storage.local.set({ performanceLog: this.performanceLog });

    // Warn if performance is poor
    if (data.total && data.total > 100) {
      console.warn('ReadLens performance warning:', logEntry);
    }
  }

  trackEvent(event, data) {
    // Privacy-preserving analytics
    // No user-identifying information collected
    console.log('Analytics event:', event, data);

    // Future: Could integrate with privacy-respecting analytics service
    // For now, just local logging for development
  }

  async migrateSettings(oldVersion, newVersion) {
    console.log(`Migrating settings from ${oldVersion} to ${newVersion}`);

    // Handle breaking changes between versions
    // Example: if a setting was renamed or restructured

    // For now, just log - actual migrations will be added as needed
  }
}

// Initialize background service
const background = new ReadLensBackground();
background.initialize();
