/**
 * Text Transformer
 * Handles spacing, typography, and other text transformations via CSS
 */

class SpacingTransformer {
  constructor(config = {}, styleManager = null) {
    this.letterSpacing = config.letterSpacing || 0.03; // em units
    this.wordSpacing = config.wordSpacing || 0.16; // em units
    this.lineHeight = config.lineHeight || 1.5;
    this.paragraphSpacing = config.paragraphSpacing || 1.2; // em

    this.styleManager = styleManager;

    // Initialize CSS variables if styleManager is available
    if (this.styleManager) {
      this.updateCSSVariables();
    }
  }

  /**
   * Update CSS variables via StyleManager
   */
  updateCSSVariables() {
    if (!this.styleManager) return;

    this.styleManager.updateVariables({
      letterSpacing: this.letterSpacing,
      wordSpacing: this.wordSpacing,
      lineHeight: this.lineHeight,
      paragraphSpacing: this.paragraphSpacing
    });
  }

  /**
   * Apply spacing transformation to content
   * @param {HTMLElement} rootElement - Element to apply transformation to
   */
  applyToContent(rootElement = document.body) {
    // Update CSS variables (instant, no DOM mutation)
    this.updateCSSVariables();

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

    // Update CSS variables (instant, no DOM mutation)
    this.updateCSSVariables();
  }
}

/**
 * Dyslexia Mode
 * Comprehensive transformations optimized for dyslexic readers
 */
class DyslexiaMode {
  constructor(config = {}, styleManager = null) {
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

    this.styleManager = styleManager;
    this.styleId = 'readlens-dyslexia-mode';
    this.overlayId = 'readlens-color-overlay';
  }

  /**
   * Update CSS variables via StyleManager
   */
  updateCSSVariables() {
    if (!this.styleManager) return;

    this.styleManager.updateVariables({
      dyslexiaFontSize: `${this.config.fontSize}pt`,
      dyslexiaLineHeight: this.config.lineHeight,
      dyslexiaLetterSpacing: this.config.letterSpacing,
      dyslexiaWordSpacing: this.config.wordSpacing
    });
  }

  /**
   * Enable dyslexia mode
   */
  async enable() {
    // Update CSS variables (instant, no DOM mutation)
    this.updateCSSVariables();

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

    // Remove line markers style (if exists)
    const lineMarkersStyle = document.getElementById('readlens-line-markers');
    if (lineMarkersStyle) lineMarkersStyle.remove();

    // Remove overlay
    const overlay = document.getElementById(this.overlayId);
    if (overlay) overlay.remove();
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SpacingTransformer, DyslexiaMode };
}
