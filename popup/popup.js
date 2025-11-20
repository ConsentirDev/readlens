/**
 * ReadLens Popup Controller
 * Manages the extension popup UI and user interactions
 */

class PopupController {
  constructor() {
    this.config = null;
    this.currentTab = null;
  }

  async initialize() {
    try {
      // Load current configuration
      this.config = await this.loadConfiguration();

      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      this.currentTab = tab;

      // Render UI state
      this.renderUI();

      // Attach event listeners
      this.attachListeners();
    } catch (error) {
      console.error('Popup initialization error:', error);
      this.showError('Failed to initialize popup');
    }
  }

  async loadConfiguration() {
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
          colorOverlay: false
        },
        ruler: {
          enabled: false,
          mode: 'cursor',
          style: 'highlight',
          thickness: 3
        },
        focus: {
          enabled: false,
          intensity: 'medium'
        },
        theme: {
          enabled: false,
          currentTheme: 'system',
          autoSwitch: false
        }
      },
      disabledDomains: []
    };

    const stored = await chrome.storage.sync.get(defaults);
    return stored;
  }

  renderUI() {
    // Master toggle
    const masterToggle = document.getElementById('master-toggle');
    const statusText = document.getElementById('status-text');

    masterToggle.checked = this.config.enabled;
    statusText.textContent = this.config.enabled ? 'Enabled' : 'Disabled';

    // Feature toggles and controls
    for (const [feature, settings] of Object.entries(this.config.features)) {
      const toggle = document.querySelector(
        `.feature-toggle[data-feature="${feature}"]`
      );

      if (toggle) {
        toggle.checked = settings.enabled;
        this.updateFeatureControlsVisibility(feature, settings.enabled);
      }

      // Update control values
      const controls = document.querySelectorAll(
        `.feature-controls[data-feature="${feature}"] .slider-input,
         .feature-controls[data-feature="${feature}"] .select-input,
         .feature-controls[data-feature="${feature}"] .checkbox-input`
      );

      for (const control of controls) {
        const setting = control.dataset.setting;
        if (settings[setting] !== undefined) {
          if (control.type === 'range') {
            // Convert values to slider scale
            if (setting === 'letterSpacing' || setting === 'wordSpacing') {
              control.value = settings[setting] * 100;
            } else if (setting === 'lineHeight') {
              control.value = settings[setting] * 10;
            } else if (setting === 'intensity') {
              control.value = settings[setting] * 100;
            }
          } else if (control.type === 'checkbox') {
            control.checked = settings[setting];
          } else {
            control.value = settings[setting];
          }
          this.updateValueDisplay(control);
        }
      }
    }

    // Check if current domain is disabled
    if (this.currentTab && this.currentTab.url) {
      try {
        const url = new URL(this.currentTab.url);
        const hostname = url.hostname;
        const isDomainDisabled = this.config.disabledDomains.includes(hostname);
        const disableDomainBtn = document.getElementById('disable-domain-btn');
        disableDomainBtn.textContent = isDomainDisabled
          ? 'Enable on this site'
          : 'Disable on this site';
      } catch (e) {
        // Invalid URL (e.g., chrome:// pages)
        document.getElementById('disable-domain-btn').disabled = true;
      }
    }
  }

  attachListeners() {
    // Master toggle
    document.getElementById('master-toggle').addEventListener('change', (e) => {
      this.handleMasterToggle(e.target.checked);
    });

    // Feature toggles
    document.querySelectorAll('.feature-toggle').forEach(toggle => {
      toggle.addEventListener('change', (e) => {
        const feature = e.target.dataset.feature;
        this.handleFeatureToggle(feature, e.target.checked);
      });
    });

    // Range sliders
    document.querySelectorAll('.slider-input').forEach(slider => {
      slider.addEventListener('input', (e) => {
        this.updateValueDisplay(e.target);
      });

      slider.addEventListener('change', (e) => {
        this.handleSettingChange(e.target);
      });
    });

    // Select inputs
    document.querySelectorAll('.select-input').forEach(select => {
      select.addEventListener('change', (e) => {
        this.handleSettingChange(e.target);
      });
    });

    // Checkbox inputs
    document.querySelectorAll('.checkbox-input').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        this.handleSettingChange(e.target);
      });
    });

    // Buttons
    document.getElementById('speed-reader-btn').addEventListener('click', () => {
      this.launchSpeedReader();
    });

    document.getElementById('tts-btn').addEventListener('click', () => {
      this.launchTTS();
    });

    document.getElementById('options-btn').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });

    document.getElementById('disable-domain-btn').addEventListener('click', () => {
      this.handleDomainToggle();
    });
  }

  async handleMasterToggle(enabled) {
    this.config.enabled = enabled;
    await chrome.storage.sync.set({ enabled });

    document.getElementById('status-text').textContent =
      enabled ? 'Enabled' : 'Disabled';

    // Reload current tab to apply changes
    if (this.currentTab && this.currentTab.id) {
      chrome.tabs.reload(this.currentTab.id);
    }
  }

  async handleFeatureToggle(feature, enabled) {
    this.config.features[feature].enabled = enabled;
    await chrome.storage.sync.set({ features: this.config.features });

    this.updateFeatureControlsVisibility(feature, enabled);

    // Notify content script of change
    if (this.currentTab && this.currentTab.id) {
      try {
        await chrome.tabs.sendMessage(this.currentTab.id, {
          type: 'feature_toggle',
          feature,
          enabled
        });
      } catch (error) {
        console.log('Could not send message to content script:', error);
        // Content script might not be loaded yet
      }
    }
  }

  updateFeatureControlsVisibility(feature, enabled) {
    const controls = document.querySelector(
      `.feature-controls[data-feature="${feature}"]`
    );
    if (controls) {
      controls.style.display = enabled ? 'block' : 'none';
    }
  }

  updateValueDisplay(control) {
    const valueDisplay = control.parentElement.querySelector('.value-display');
    if (!valueDisplay) return;

    const setting = control.dataset.setting;
    let displayValue;

    if (control.type === 'range') {
      const value = parseInt(control.value);

      if (setting === 'letterSpacing' || setting === 'wordSpacing') {
        displayValue = (value / 100).toFixed(2) + 'em';
      } else if (setting === 'lineHeight') {
        displayValue = (value / 10).toFixed(1);
      } else if (setting === 'intensity') {
        displayValue = value + '%';
      } else {
        displayValue = value;
      }
    } else {
      displayValue = control.value;
    }

    valueDisplay.textContent = displayValue;
  }

  async handleSettingChange(control) {
    const feature = control.closest('.feature-controls').dataset.feature;
    const setting = control.dataset.setting;

    let value;
    if (control.type === 'range') {
      const rawValue = parseInt(control.value);

      if (setting === 'letterSpacing' || setting === 'wordSpacing') {
        value = rawValue / 100;
      } else if (setting === 'lineHeight') {
        value = rawValue / 10;
      } else if (setting === 'intensity') {
        value = rawValue / 100;
      } else {
        value = rawValue;
      }
    } else if (control.type === 'checkbox') {
      value = control.checked;
    } else {
      value = control.value;
    }

    this.config.features[feature][setting] = value;
    await chrome.storage.sync.set({ features: this.config.features });

    // Notify content script
    if (this.currentTab && this.currentTab.id) {
      try {
        await chrome.tabs.sendMessage(this.currentTab.id, {
          type: 'setting_change',
          feature,
          setting,
          value
        });
      } catch (error) {
        console.log('Could not send message to content script:', error);
      }
    }
  }

  async handleDomainToggle() {
    if (!this.currentTab || !this.currentTab.url) return;

    try {
      const url = new URL(this.currentTab.url);
      const hostname = url.hostname;
      const index = this.config.disabledDomains.indexOf(hostname);

      if (index === -1) {
        // Disable on this domain
        this.config.disabledDomains.push(hostname);
      } else {
        // Enable on this domain
        this.config.disabledDomains.splice(index, 1);
      }

      await chrome.storage.sync.set({
        disabledDomains: this.config.disabledDomains
      });

      // Reload tab to apply changes
      chrome.tabs.reload(this.currentTab.id);
    } catch (error) {
      console.error('Error toggling domain:', error);
    }
  }

  async launchSpeedReader() {
    if (!this.currentTab || !this.currentTab.id) return;

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'launch_speed_reader'
      });

      // Close popup
      window.close();
    } catch (error) {
      console.error('Error launching speed reader:', error);
      // Content script might not be loaded yet
    }
  }

  async launchTTS() {
    if (!this.currentTab || !this.currentTab.id) return;

    try {
      await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'launch_tts'
      });

      // Close popup
      window.close();
    } catch (error) {
      console.error('Error launching TTS:', error);
      // Content script might not be loaded yet
    }
  }

  showError(message) {
    // Simple error display
    const container = document.querySelector('.container');
    container.innerHTML = `
      <div style="padding: 20px; text-align: center; color: #ef4444;">
        <p>${message}</p>
      </div>
    `;
  }
}

// Initialize popup when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const popup = new PopupController();
    popup.initialize();
  });
} else {
  const popup = new PopupController();
  popup.initialize();
}
