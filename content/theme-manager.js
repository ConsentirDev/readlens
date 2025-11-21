/**
 * Theme Manager
 * Manages custom themes and dark mode for enhanced reading
 */

class ThemeManager {
  constructor(config = {}) {
    this.enabled = config.enabled !== false;
    this.currentTheme = config.theme || 'system';
    this.customThemes = config.customThemes || {};

    // Predefined themes
    this.presetThemes = {
      system: {
        name: 'System Default',
        description: 'Follow system color scheme',
        auto: true
      },
      light: {
        name: 'Light',
        description: 'Clean light theme',
        backgroundColor: '#ffffff',
        textColor: '#333333',
        linkColor: '#2196F3',
        headingColor: '#1a1a1a',
        borderColor: '#e0e0e0',
        codeBackground: '#f5f5f5',
        codeText: '#c7254e'
      },
      dark: {
        name: 'Dark',
        description: 'Easy on the eyes',
        backgroundColor: '#1e1e1e',
        textColor: '#e0e0e0',
        linkColor: '#64B5F6',
        headingColor: '#ffffff',
        borderColor: '#333333',
        codeBackground: '#2d2d2d',
        codeText: '#ff6b6b'
      },
      sepia: {
        name: 'Sepia',
        description: 'Warm, book-like reading',
        backgroundColor: '#f4ecd8',
        textColor: '#5b4636',
        linkColor: '#8b4513',
        headingColor: '#3d2f1f',
        borderColor: '#d4c4a8',
        codeBackground: '#ebe0c8',
        codeText: '#8b4513'
      },
      highContrast: {
        name: 'High Contrast',
        description: 'Maximum readability',
        backgroundColor: '#000000',
        textColor: '#ffffff',
        linkColor: '#00ff00',
        headingColor: '#ffff00',
        borderColor: '#ffffff',
        codeBackground: '#1a1a1a',
        codeText: '#00ffff'
      },
      night: {
        name: 'Night',
        description: 'Reduced blue light',
        backgroundColor: '#1a1611',
        textColor: '#d4c5b9',
        linkColor: '#d4a574',
        headingColor: '#f0e6d2',
        borderColor: '#3d352f',
        codeBackground: '#252119',
        codeText: '#d4a574'
      }
    };

    this.themeStylesheet = null;
    this.systemDarkModeQuery = null;
    this.systemThemeHandler = null;

    console.log('ReadLens: ThemeManager initialized');
  }

  /**
   * Initialize theme manager
   */
  initialize() {
    if (!this.enabled) return;

    // Create theme stylesheet
    this.createThemeStylesheet();

    // Set up system theme detection
    this.setupSystemThemeDetection();

    // Apply initial theme
    this.applyTheme(this.currentTheme);

    console.log('ReadLens: ThemeManager ready');
  }

  /**
   * Create stylesheet for theme styles
   */
  createThemeStylesheet() {
    this.themeStylesheet = document.createElement('style');
    this.themeStylesheet.id = 'readlens-theme-styles';
    document.head.appendChild(this.themeStylesheet);
  }

  /**
   * Set up system theme detection
   */
  setupSystemThemeDetection() {
    if (!window.matchMedia) return;

    this.systemDarkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');

    // Store event handler for proper cleanup
    this.systemThemeHandler = (e) => {
      if (this.currentTheme === 'system') {
        this.applySystemTheme();
      }
    };

    // Listen for system theme changes
    this.systemDarkModeQuery.addEventListener('change', this.systemThemeHandler);
  }

  /**
   * Apply a theme
   * @param {string} themeName - Name of theme to apply
   */
  applyTheme(themeName) {
    if (!this.enabled) return;

    this.currentTheme = themeName;

    // Handle system theme
    if (themeName === 'system') {
      this.applySystemTheme();
      return;
    }

    // Get theme config
    const theme = this.presetThemes[themeName] || this.customThemes[themeName];

    if (!theme) {
      console.warn(`ReadLens: Theme '${themeName}' not found`);
      return;
    }

    // Apply theme styles
    this.applyThemeStyles(theme);

    console.log(`ReadLens: Applied theme '${themeName}'`);
  }

  /**
   * Apply system theme based on OS preference
   */
  applySystemTheme() {
    const isDark = this.systemDarkModeQuery?.matches;
    const systemTheme = isDark ? 'dark' : 'light';

    this.applyThemeStyles(this.presetThemes[systemTheme]);

    console.log(`ReadLens: Applied system theme (${systemTheme})`);
  }

  /**
   * Apply theme styles to page
   * @param {Object} theme - Theme configuration
   */
  applyThemeStyles(theme) {
    if (!theme || theme.auto) return;

    const css = `
      /* ReadLens Theme Styles */
      .readlens-themed {
        background-color: ${theme.backgroundColor} !important;
        color: ${theme.textColor} !important;
      }

      .readlens-themed,
      .readlens-themed * {
        background-color: ${theme.backgroundColor} !important;
        color: ${theme.textColor} !important;
      }

      .readlens-themed a {
        color: ${theme.linkColor} !important;
      }

      .readlens-themed h1,
      .readlens-themed h2,
      .readlens-themed h3,
      .readlens-themed h4,
      .readlens-themed h5,
      .readlens-themed h6 {
        color: ${theme.headingColor} !important;
      }

      .readlens-themed hr,
      .readlens-themed border,
      .readlens-themed table,
      .readlens-themed th,
      .readlens-themed td {
        border-color: ${theme.borderColor} !important;
      }

      .readlens-themed code,
      .readlens-themed pre {
        background-color: ${theme.codeBackground} !important;
        color: ${theme.codeText} !important;
      }

      /* Preserve images */
      .readlens-themed img,
      .readlens-themed video,
      .readlens-themed svg {
        filter: none !important;
      }

      /* Smooth transitions */
      @media (prefers-reduced-motion: no-preference) {
        .readlens-themed,
        .readlens-themed * {
          transition: background-color 0.3s ease, color 0.3s ease;
        }
      }
    `;

    this.themeStylesheet.textContent = css;
  }

  /**
   * Apply theme to content
   * @param {HTMLElement} element - Element to theme
   */
  applyToContent(element = document.body) {
    if (!this.enabled) return;

    // Find main content
    const mainContent = element.querySelector('article, main, [role="main"], .content') || element;

    mainContent.classList.add('readlens-themed');
  }

  /**
   * Remove theme from content
   */
  removeTheme() {
    const themed = document.querySelectorAll('.readlens-themed');
    themed.forEach(el => el.classList.remove('readlens-themed'));
  }

  /**
   * Create custom theme
   * @param {string} name - Theme name
   * @param {Object} config - Theme configuration
   */
  createCustomTheme(name, config) {
    this.customThemes[name] = {
      ...config,
      name: config.name || name,
      description: config.description || 'Custom theme',
      custom: true
    };

    console.log(`ReadLens: Created custom theme '${name}'`);
  }

  /**
   * Get all available themes
   * @returns {Object} All themes
   */
  getAllThemes() {
    return {
      ...this.presetThemes,
      ...this.customThemes
    };
  }

  /**
   * Get current theme
   * @returns {Object} Current theme config
   */
  getCurrentTheme() {
    if (this.currentTheme === 'system') {
      const isDark = this.systemDarkModeQuery?.matches;
      return this.presetThemes[isDark ? 'dark' : 'light'];
    }

    return this.presetThemes[this.currentTheme] || this.customThemes[this.currentTheme];
  }

  /**
   * Set theme
   * @param {string} themeName - Theme to set
   */
  setTheme(themeName) {
    this.applyTheme(themeName);
  }

  /**
   * Toggle between light and dark
   */
  toggleDarkMode() {
    const currentTheme = this.getCurrentTheme();

    // Determine if currently in dark mode
    const isDark = currentTheme === this.presetThemes.dark ||
                   currentTheme === this.presetThemes.night ||
                   currentTheme === this.presetThemes.highContrast;

    // Toggle
    this.applyTheme(isDark ? 'light' : 'dark');
  }

  /**
   * Auto-switch theme based on time of day
   * @param {boolean} enable - Enable auto-switching
   */
  enableAutoSwitch(enable = true) {
    if (enable) {
      // Check time and apply appropriate theme
      const hour = new Date().getHours();

      // Night mode: 8 PM - 6 AM
      if (hour >= 20 || hour < 6) {
        this.applyTheme('night');
      }
      // Evening: 6 PM - 8 PM
      else if (hour >= 18) {
        this.applyTheme('sepia');
      }
      // Day: 6 AM - 6 PM
      else {
        this.applyTheme('light');
      }

      console.log('ReadLens: Auto-switch enabled');
    }
  }

  /**
   * Get theme recommendations based on time/system
   * @returns {string} Recommended theme name
   */
  getRecommendedTheme() {
    const hour = new Date().getHours();

    // Check system preference first
    if (this.systemDarkModeQuery?.matches) {
      return 'dark';
    }

    // Time-based recommendation
    if (hour >= 20 || hour < 6) {
      return 'night';
    } else if (hour >= 18) {
      return 'sepia';
    }

    return 'light';
  }

  /**
   * Export theme configuration
   * @returns {Object} Theme config
   */
  exportConfig() {
    return {
      enabled: this.enabled,
      currentTheme: this.currentTheme,
      customThemes: this.customThemes
    };
  }

  /**
   * Import theme configuration
   * @param {Object} config - Theme config to import
   */
  importConfig(config) {
    if (config.enabled !== undefined) {
      this.enabled = config.enabled;
    }

    if (config.currentTheme) {
      this.currentTheme = config.currentTheme;
    }

    if (config.customThemes) {
      this.customThemes = { ...this.customThemes, ...config.customThemes };
    }

    // Re-apply current theme
    this.applyTheme(this.currentTheme);
  }

  /**
   * Enable theme manager
   */
  enable() {
    this.enabled = true;
    this.applyTheme(this.currentTheme);
    console.log('ReadLens: Theme manager enabled');
  }

  /**
   * Disable theme manager
   */
  disable() {
    this.enabled = false;
    this.removeTheme();
    console.log('ReadLens: Theme manager disabled');
  }

  /**
   * Destroy theme manager
   */
  destroy() {
    this.removeTheme();

    if (this.themeStylesheet && this.themeStylesheet.parentNode) {
      this.themeStylesheet.remove();
    }

    if (this.systemDarkModeQuery && this.systemThemeHandler) {
      this.systemDarkModeQuery.removeEventListener('change', this.systemThemeHandler);
    }

    this.systemThemeHandler = null;
    this.systemDarkModeQuery = null;
    this.enabled = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ThemeManager;
}
