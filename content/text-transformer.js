/**
 * Text Transformer
 * Handles spacing, typography, and other text transformations via CSS
 */

class SpacingTransformer {
  constructor(config = {}) {
    this.letterSpacing = config.letterSpacing || 0.03; // em units
    this.wordSpacing = config.wordSpacing || 0.16; // em units
    this.lineHeight = config.lineHeight || 1.5;
    this.paragraphSpacing = config.paragraphSpacing || 1.2; // em

    this.styleId = 'readlens-spacing-styles';
  }

  /**
   * Inject spacing styles into the page
   */
  injectStyles() {
    let style = document.getElementById(this.styleId);

    if (!style) {
      style = document.createElement('style');
      style.id = this.styleId;
      document.head.appendChild(style);
    }

    // Build CSS with containment for performance
    style.textContent = `
      /* ReadLens Spacing Enhancement */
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
        letter-spacing: ${this.letterSpacing}em !important;
        word-spacing: ${this.wordSpacing}em !important;
        line-height: ${this.lineHeight} !important;
      }

      .readlens-enhanced p {
        margin-bottom: ${this.paragraphSpacing}em !important;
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
    `;
  }

  /**
   * Apply spacing transformation to content
   * @param {HTMLElement} rootElement - Element to apply transformation to
   */
  applyToContent(rootElement = document.body) {
    // Inject or update styles
    this.injectStyles();

    // Find main content area
    const analyzer = new DOMAnalyzer();
    const mainContent = analyzer.identifyMainContent();

    if (mainContent && mainContent !== document.body) {
      mainContent.classList.add('readlens-enhanced');
    } else {
      // Fallback: enhance body but try to avoid header/footer
      rootElement.classList.add('readlens-enhanced');
    }
  }

  /**
   * Remove spacing transformation
   */
  remove() {
    // Remove class from all elements
    const enhanced = document.querySelectorAll('.readlens-enhanced');
    enhanced.forEach(el => el.classList.remove('readlens-enhanced'));

    // Remove stylesheet
    const style = document.getElementById(this.styleId);
    if (style) {
      style.remove();
    }
  }

  /**
   * Update spacing settings
   * @param {Object} config - New configuration
   */
  updateSettings(config) {
    if (config.letterSpacing !== undefined) {
      this.letterSpacing = config.letterSpacing;
    }
    if (config.wordSpacing !== undefined) {
      this.wordSpacing = config.wordSpacing;
    }
    if (config.lineHeight !== undefined) {
      this.lineHeight = config.lineHeight;
    }
    if (config.paragraphSpacing !== undefined) {
      this.paragraphSpacing = config.paragraphSpacing;
    }

    // Re-inject styles with new values
    this.injectStyles();
  }
}

/**
 * Dyslexia Mode
 * Comprehensive transformations optimized for dyslexic readers
 */
class DyslexiaMode {
  constructor(config = {}) {
    this.config = {
      font: config.font || 'OpenDyslexic',
      fontSize: config.fontSize || 16,
      lineHeight: config.lineHeight || 2.0,
      letterSpacing: config.letterSpacing || 0.12,
      wordSpacing: config.wordSpacing || 0.25,
      colorOverlay: config.colorOverlay || false,
      overlayColor: config.overlayColor || '#FFF8DC',
      overlayOpacity: config.overlayOpacity || 0.2,
      lineMarkers: config.lineMarkers || true,
      markerStyle: config.markerStyle || 'alternating'
    };

    this.styleId = 'readlens-dyslexia-mode';
    this.overlayId = 'readlens-color-overlay';
  }

  /**
   * Enable dyslexia mode
   */
  async enable() {
    // Load font (if using web font - for now we'll use system fallbacks)
    // await this.loadFont();

    // Inject styles
    this.injectStyles();

    // Apply to main content
    const analyzer = new DOMAnalyzer();
    const main = analyzer.identifyMainContent();
    if (main) {
      main.classList.add('readlens-dyslexia-enhanced');
    }

    // Enable additional features
    if (this.config.lineMarkers) {
      this.enableLineMarkers();
    }

    if (this.config.colorOverlay) {
      this.applyColorOverlay();
    }
  }

  /**
   * Inject dyslexia-friendly styles
   */
  injectStyles() {
    let style = document.getElementById(this.styleId);

    if (!style) {
      style = document.createElement('style');
      style.id = this.styleId;
      document.head.appendChild(style);
    }

    style.textContent = `
      /* ReadLens Dyslexia Mode */
      .readlens-dyslexia-enhanced * {
        font-family: 'Comic Sans MS', 'OpenDyslexic', sans-serif !important;
        font-size: ${this.config.fontSize}pt !important;
        line-height: ${this.config.lineHeight} !important;
        letter-spacing: ${this.config.letterSpacing}em !important;
        word-spacing: ${this.config.wordSpacing}em !important;
      }

      /* Preserve code blocks */
      .readlens-dyslexia-enhanced code,
      .readlens-dyslexia-enhanced pre {
        font-family: 'Courier New', monospace !important;
        letter-spacing: normal !important;
      }

      /* High contrast */
      .readlens-dyslexia-enhanced {
        color: #000 !important;
        background-color: #fff !important;
      }

      /* Left-align (avoid justified text) */
      .readlens-dyslexia-enhanced p,
      .readlens-dyslexia-enhanced div {
        text-align: left !important;
      }

      /* Limit line length */
      .readlens-dyslexia-enhanced p,
      .readlens-dyslexia-enhanced div {
        max-width: 70ch !important;
      }

      /* Preserve interactive elements */
      .readlens-dyslexia-enhanced input,
      .readlens-dyslexia-enhanced textarea,
      .readlens-dyslexia-enhanced button {
        font-family: -apple-system, system-ui, sans-serif !important;
        font-size: 14px !important;
      }
    `;
  }

  /**
   * Enable line markers for easier tracking
   */
  enableLineMarkers() {
    const markerId = 'readlens-line-markers';
    let style = document.getElementById(markerId);

    if (!style) {
      style = document.createElement('style');
      style.id = markerId;
      document.head.appendChild(style);
    }

    if (this.config.markerStyle === 'alternating') {
      style.textContent = `
        .readlens-dyslexia-enhanced p,
        .readlens-dyslexia-enhanced li {
          background: linear-gradient(
            to bottom,
            transparent 0%,
            transparent calc(${this.config.lineHeight}em - 1px),
            rgba(0, 0, 0, 0.03) calc(${this.config.lineHeight}em - 1px),
            rgba(0, 0, 0, 0.03) ${this.config.lineHeight}em
          );
          background-size: 100% calc(${this.config.lineHeight}em * 2);
        }
      `;
    }
  }

  /**
   * Apply color overlay to reduce visual stress
   */
  applyColorOverlay() {
    let overlay = document.getElementById(this.overlayId);

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = this.overlayId;
      document.body.appendChild(overlay);
    }

    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background-color: ${this.config.overlayColor};
      opacity: ${this.config.overlayOpacity};
      pointer-events: none;
      z-index: 999999;
      mix-blend-mode: multiply;
    `;
  }

  /**
   * Disable dyslexia mode
   */
  disable() {
    // Remove classes
    const enhanced = document.querySelectorAll('.readlens-dyslexia-enhanced');
    enhanced.forEach(el => el.classList.remove('readlens-dyslexia-enhanced'));

    // Remove styles
    const styles = [
      this.styleId,
      'readlens-line-markers'
    ];

    styles.forEach(id => {
      const style = document.getElementById(id);
      if (style) style.remove();
    });

    // Remove overlay
    const overlay = document.getElementById(this.overlayId);
    if (overlay) overlay.remove();
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SpacingTransformer, DyslexiaMode };
}
