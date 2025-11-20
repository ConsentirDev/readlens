/**
 * ReadLens Options Page Controller
 */

class OptionsController {
  constructor() {
    this.config = null;
  }

  async initialize() {
    // Check if this is the welcome page
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('welcome') === 'true') {
      document.getElementById('welcome-section').style.display = 'block';
    }

    // Set version number
    const manifest = chrome.runtime.getManifest();
    document.getElementById('version').textContent = manifest.version;

    // Load configuration
    await this.loadConfiguration();

    // Render UI
    this.renderUI();

    // Attach event listeners
    this.attachListeners();
  }

  async loadConfiguration() {
    const defaults = {
      enabled: true,
      features: {
        bionic: { enabled: false, intensity: 0.5, method: 'bold' },
        spacing: {
          enabled: true,
          letterSpacing: 0.03,
          wordSpacing: 0.16,
          lineHeight: 1.5,
          paragraphSpacing: 1.2
        },
        dyslexia: { enabled: false },
        ruler: { enabled: false, mode: 'cursor' },
        focus: { enabled: false, intensity: 'medium' }
      },
      disabledDomains: [],
      adaptive: {
        enabled: true,
        learningRate: 0.1
      },
      analytics: {
        enabled: false
      }
    };

    this.config = await chrome.storage.sync.get(defaults);
  }

  renderUI() {
    // General settings
    document.getElementById('enabled-checkbox').checked = this.config.enabled;
    document.getElementById('adaptive-checkbox').checked =
      this.config.adaptive?.enabled ?? true;

    // Analytics
    document.getElementById('analytics-checkbox').checked =
      this.config.analytics?.enabled ?? false;

    // Disabled domains
    const domainsTextarea = document.getElementById('disabled-domains');
    domainsTextarea.value = (this.config.disabledDomains || []).join('\n');
  }

  attachListeners() {
    // Save button
    document.getElementById('save-btn').addEventListener('click', () => {
      this.saveSettings();
    });

    // Reset button
    document.getElementById('reset-btn').addEventListener('click', () => {
      if (confirm('Are you sure you want to reset all settings to defaults?')) {
        this.resetSettings();
      }
    });
  }

  async saveSettings() {
    try {
      // Collect settings from UI
      this.config.enabled = document.getElementById('enabled-checkbox').checked;

      if (!this.config.adaptive) {
        this.config.adaptive = {};
      }
      this.config.adaptive.enabled = document.getElementById('adaptive-checkbox').checked;

      if (!this.config.analytics) {
        this.config.analytics = {};
      }
      this.config.analytics.enabled = document.getElementById('analytics-checkbox').checked;

      // Parse disabled domains
      const domainsText = document.getElementById('disabled-domains').value;
      this.config.disabledDomains = domainsText
        .split('\n')
        .map(d => d.trim())
        .filter(d => d.length > 0);

      // Save to storage
      await chrome.storage.sync.set(this.config);

      // Show success message
      this.showSaveStatus('Settings saved successfully!', false);

      // Reload all tabs to apply changes
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.url && !tab.url.startsWith('chrome://')) {
          chrome.tabs.reload(tab.id).catch(() => {
            // Ignore errors for tabs we can't reload
          });
        }
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      this.showSaveStatus('Error saving settings', true);
    }
  }

  async resetSettings() {
    try {
      // Clear all settings
      await chrome.storage.sync.clear();

      // Reload configuration (will load defaults)
      await this.loadConfiguration();

      // Re-render UI
      this.renderUI();

      // Show success message
      this.showSaveStatus('Settings reset to defaults', false);
    } catch (error) {
      console.error('Error resetting settings:', error);
      this.showSaveStatus('Error resetting settings', true);
    }
  }

  showSaveStatus(message, isError) {
    const statusEl = document.getElementById('save-status');
    statusEl.textContent = message;
    statusEl.classList.toggle('error', isError);
    statusEl.classList.add('show');

    setTimeout(() => {
      statusEl.classList.remove('show');
    }, 3000);
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const options = new OptionsController();
    options.initialize();
  });
} else {
  const options = new OptionsController();
  options.initialize();
}
