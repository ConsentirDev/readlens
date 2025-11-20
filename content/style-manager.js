/**
 * Style Manager
 * Centralized CSS management using CSS variables for performance
 */

class StyleManager {
  constructor() {
    this.masterStylesheet = null;
    this.cssVariables = {
      letterSpacing: '0.03em',
      wordSpacing: '0.16em',
      lineHeight: '1.5',
      paragraphSpacing: '1.2em',
      // Dyslexia mode
      dyslexiaFontSize: '16pt',
      dyslexiaLineHeight: '2.0',
      dyslexiaLetterSpacing: '0.12em',
      dyslexiaWordSpacing: '0.25em'
    };
    this.isInitialized = false;
  }

  /**
   * Initialize the style manager (call once)
   */
  initialize() {
    if (this.isInitialized) return;

    // Create master stylesheet
    this.createMasterStylesheet();

    // Set initial CSS variables
    this.applyVariables();

    this.isInitialized = true;
    console.log('ReadLens: StyleManager initialized');
  }

  /**
   * Create the master stylesheet with all ReadLens styles
   */
  createMasterStylesheet() {
    this.masterStylesheet = document.createElement('style');
    this.masterStylesheet.id = 'readlens-master-styles';

    // Define all styles using CSS variables
    this.masterStylesheet.textContent = `
      /* ReadLens Master Styles */

      /* Base enhanced styles */
      .readlens-enhanced {
        contain: layout style;
      }

      .readlens-enhanced p,
      .readlens-enhanced div,
      .readlens-enhanced span,
      .readlens-enhanced li,
      .readlens-enhanced td,
      .readlens-enhanced th,
      .readlens-enhanced h1,
      .readlens-enhanced h2,
      .readlens-enhanced h3,
      .readlens-enhanced h4,
      .readlens-enhanced h5,
      .readlens-enhanced h6 {
        letter-spacing: var(--readlens-letter-spacing, 0.03em) !important;
        word-spacing: var(--readlens-word-spacing, 0.16em) !important;
        line-height: var(--readlens-line-height, 1.5) !important;
      }

      .readlens-enhanced p {
        margin-bottom: var(--readlens-paragraph-spacing, 1.2em) !important;
      }

      /* Preserve specific elements */
      .readlens-enhanced code,
      .readlens-enhanced pre,
      .readlens-enhanced input,
      .readlens-enhanced textarea,
      .readlens-enhanced button,
      .readlens-enhanced select,
      .readlens-enhanced [contenteditable="true"] {
        letter-spacing: normal !important;
        word-spacing: normal !important;
        line-height: normal !important;
      }

      /* Don't affect navigation */
      .readlens-enhanced nav,
      .readlens-enhanced [role="navigation"],
      .readlens-enhanced .navigation,
      .readlens-enhanced .menu {
        letter-spacing: normal !important;
        word-spacing: normal !important;
      }

      /* Dyslexia mode enhancements */
      .readlens-dyslexia-enhanced * {
        font-family: 'Comic Sans MS', 'OpenDyslexic', sans-serif !important;
        font-size: var(--readlens-dyslexia-font-size, 16pt) !important;
        line-height: var(--readlens-dyslexia-line-height, 2.0) !important;
        letter-spacing: var(--readlens-dyslexia-letter-spacing, 0.12em) !important;
        word-spacing: var(--readlens-dyslexia-word-spacing, 0.25em) !important;
      }

      .readlens-dyslexia-enhanced code,
      .readlens-dyslexia-enhanced pre {
        font-family: 'Courier New', monospace !important;
        letter-spacing: normal !important;
      }

      .readlens-dyslexia-enhanced {
        color: #000 !important;
        background-color: #fff !important;
      }

      .readlens-dyslexia-enhanced p,
      .readlens-dyslexia-enhanced div {
        text-align: left !important;
        max-width: 70ch !important;
      }

      .readlens-dyslexia-enhanced input,
      .readlens-dyslexia-enhanced textarea,
      .readlens-dyslexia-enhanced button {
        font-family: -apple-system, system-ui, sans-serif !important;
        font-size: 14px !important;
      }

      /* Bionic reading emphasis */
      ::highlight(bionic-emphasis) {
        font-weight: 700;
        color: inherit;
        background-color: transparent;
      }

      .readlens-bionic-emphasis {
        font-weight: 700;
      }

      /* Smooth transitions (respect user preference) */
      @media (prefers-reduced-motion: no-preference) {
        .readlens-enhanced,
        .readlens-dyslexia-enhanced {
          transition: letter-spacing 0.2s ease,
                      word-spacing 0.2s ease,
                      line-height 0.2s ease;
        }
      }
    `;

    document.head.appendChild(this.masterStylesheet);
  }

  /**
   * Apply CSS variables to document root
   */
  applyVariables() {
    const root = document.documentElement;

    for (const [name, value] of Object.entries(this.cssVariables)) {
      const cssVarName = this.toCSSVarName(name);
      root.style.setProperty(cssVarName, value);
    }
  }

  /**
   * Convert camelCase to CSS variable name
   * @param {string} name - camelCase name
   * @returns {string} - CSS variable name (--readlens-letter-spacing)
   */
  toCSSVarName(name) {
    const kebab = name.replace(/([A-Z])/g, '-$1').toLowerCase();
    return `--readlens-${kebab}`;
  }

  /**
   * Update a CSS variable (instant, no DOM mutation)
   * @param {string} name - Variable name (camelCase)
   * @param {string|number} value - New value
   */
  updateVariable(name, value) {
    // Normalize value
    let normalizedValue = value;
    if (typeof value === 'number') {
      // Assume em unit for spacing values
      normalizedValue = `${value}em`;
    }

    this.cssVariables[name] = normalizedValue;

    const cssVarName = this.toCSSVarName(name);
    document.documentElement.style.setProperty(cssVarName, normalizedValue);

    console.log(`ReadLens: Updated ${cssVarName} = ${normalizedValue}`);
  }

  /**
   * Update multiple CSS variables at once
   * @param {Object} updates - Key-value pairs of variables to update
   */
  updateVariables(updates) {
    for (const [name, value] of Object.entries(updates)) {
      this.updateVariable(name, value);
    }
  }

  /**
   * Get current value of a CSS variable
   * @param {string} name - Variable name
   * @returns {string} - Current value
   */
  getVariable(name) {
    return this.cssVariables[name];
  }

  /**
   * Reset all variables to defaults
   */
  resetToDefaults() {
    const defaults = {
      letterSpacing: '0.03em',
      wordSpacing: '0.16em',
      lineHeight: '1.5',
      paragraphSpacing: '1.2em',
      dyslexiaFontSize: '16pt',
      dyslexiaLineHeight: '2.0',
      dyslexiaLetterSpacing: '0.12em',
      dyslexiaWordSpacing: '0.25em'
    };

    this.updateVariables(defaults);
  }

  /**
   * Remove all ReadLens styles
   */
  destroy() {
    if (this.masterStylesheet && this.masterStylesheet.parentNode) {
      this.masterStylesheet.remove();
    }

    // Remove CSS variables
    const root = document.documentElement;
    for (const name of Object.keys(this.cssVariables)) {
      const cssVarName = this.toCSSVarName(name);
      root.style.removeProperty(cssVarName);
    }

    this.isInitialized = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StyleManager;
}
