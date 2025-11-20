/**
 * Reading Ruler
 * Visual reading guide that follows cursor or auto-advances
 */

class ReadingRuler {
  constructor(config = {}) {
    this.mode = config.mode || 'cursor'; // cursor, auto, manual
    this.style = config.style || 'highlight'; // highlight, underline, mask
    this.thickness = config.thickness || 3; // lines to highlight
    this.color = config.color || 'rgba(255, 255, 0, 0.3)';
    this.autoSpeed = config.autoSpeed || 200; // words per minute

    this.ruler = null;
    this.currentLine = null;
    this.isEnabled = false;

    // Event handlers (bound to instance)
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);

    // Auto-advance state
    this.autoAdvanceInterval = null;
    this.currentLineIndex = 0;
    this.allLines = [];
  }

  /**
   * Enable the reading ruler
   */
  enable() {
    if (this.isEnabled) return;

    this.createRuler();

    switch (this.mode) {
      case 'cursor':
        this.enableCursorTracking();
        break;
      case 'auto':
        this.enableAutoAdvance();
        break;
      case 'manual':
        this.enableManualControl();
        break;
    }

    this.isEnabled = true;
    console.log('ReadLens: Reading Ruler enabled in', this.mode, 'mode');
  }

  /**
   * Disable the reading ruler
   */
  disable() {
    if (!this.isEnabled) return;

    // Remove event listeners
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('keydown', this.handleKeyDown);

    // Clear auto-advance
    if (this.autoAdvanceInterval) {
      clearInterval(this.autoAdvanceInterval);
      this.autoAdvanceInterval = null;
    }

    // Remove ruler element
    if (this.ruler) {
      this.ruler.remove();
      this.ruler = null;
    }

    this.isEnabled = false;
    console.log('ReadLens: Reading Ruler disabled');
  }

  /**
   * Create the ruler DOM element
   */
  createRuler() {
    if (this.ruler) {
      this.ruler.remove();
    }

    this.ruler = document.createElement('div');
    this.ruler.id = 'readlens-reading-ruler';

    if (this.style === 'highlight') {
      this.ruler.style.cssText = `
        position: absolute;
        left: 0;
        right: 0;
        height: auto;
        background-color: ${this.color};
        pointer-events: none;
        z-index: 999998;
        transition: top 0.15s ease, height 0.15s ease;
        mix-blend-mode: multiply;
        display: none;
      `;
    } else if (this.style === 'mask') {
      this.ruler.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        pointer-events: none;
        z-index: 999998;
        display: none;
        background: linear-gradient(
          to bottom,
          rgba(0,0,0,0.7) 0%,
          rgba(0,0,0,0.7) var(--ruler-top, 200px),
          transparent var(--ruler-top, 200px),
          transparent var(--ruler-bottom, 250px),
          rgba(0,0,0,0.7) var(--ruler-bottom, 250px),
          rgba(0,0,0,0.7) 100%
        );
      `;
    } else if (this.style === 'underline') {
      this.ruler.style.cssText = `
        position: absolute;
        left: 0;
        right: 0;
        height: 3px;
        background-color: ${this.color};
        pointer-events: none;
        z-index: 999998;
        transition: top 0.15s ease;
        display: none;
      `;
    }

    document.body.appendChild(this.ruler);
  }

  /**
   * Enable cursor tracking mode
   */
  enableCursorTracking() {
    document.addEventListener('mousemove', this.handleMouseMove);
  }

  /**
   * Handle mouse move event
   * @param {MouseEvent} e
   */
  handleMouseMove(e) {
    const element = this.findTextLineAtPoint(e.clientX, e.clientY);
    if (element) {
      this.positionRuler(element);
    }
  }

  /**
   * Find text line element at mouse position
   * @param {number} x
   * @param {number} y
   * @returns {HTMLElement|null}
   */
  findTextLineAtPoint(x, y) {
    const element = document.elementFromPoint(x, y);
    if (!element) return null;

    // Find closest text-containing block element
    let current = element;
    while (current && current !== document.body) {
      const text = current.textContent.trim();
      if (text.length > 20 && this.isTextBlock(current)) {
        return current;
      }
      current = current.parentElement;
    }

    return null;
  }

  /**
   * Check if element is a text block
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  isTextBlock(element) {
    const tag = element.tagName.toLowerCase();
    return ['p', 'div', 'li', 'span', 'td', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']
      .includes(tag);
  }

  /**
   * Position the ruler at an element
   * @param {HTMLElement} element
   */
  positionRuler(element) {
    if (!this.ruler) return;

    const rect = element.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(element);
    const lineHeight = parseFloat(computedStyle.lineHeight) || 20;
    const numLines = this.thickness;

    if (this.style === 'highlight' || this.style === 'underline') {
      const top = window.scrollY + rect.top;
      this.ruler.style.top = `${top}px`;

      if (this.style === 'highlight') {
        this.ruler.style.height = `${lineHeight * numLines}px`;
      }

      this.ruler.style.display = 'block';

    } else if (this.style === 'mask') {
      this.ruler.style.setProperty('--ruler-top', `${rect.top}px`);
      this.ruler.style.setProperty('--ruler-bottom',
        `${rect.top + lineHeight * numLines}px`);
      this.ruler.style.display = 'block';
    }

    this.currentLine = element;
  }

  /**
   * Enable auto-advance mode
   */
  enableAutoAdvance() {
    // Find all text lines
    this.allLines = this.findAllTextLines();
    this.currentLineIndex = 0;

    if (this.allLines.length === 0) {
      console.warn('ReadLens: No text lines found for auto-advance');
      return;
    }

    // Calculate scroll speed based on WPM
    const avgWordsPerLine = 12;
    const msPerLine = (60000 / this.autoSpeed) * avgWordsPerLine;

    // Start auto-advancing
    this.advance();

    this.autoAdvanceInterval = setInterval(() => {
      this.advance();
    }, msPerLine);
  }

  /**
   * Advance to next line
   */
  advance() {
    if (this.currentLineIndex >= this.allLines.length) {
      this.currentLineIndex = 0; // Loop back to start
    }

    const line = this.allLines[this.currentLineIndex];
    this.positionRuler(line);

    // Scroll line into view
    line.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });

    this.currentLineIndex++;
  }

  /**
   * Find all text lines in main content
   * @returns {Array<HTMLElement>}
   */
  findAllTextLines() {
    const analyzer = new DOMAnalyzer();
    const main = analyzer.identifyMainContent() || document.body;

    return Array.from(main.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6'))
      .filter(el => el.textContent.trim().length > 20);
  }

  /**
   * Enable manual control mode
   */
  enableManualControl() {
    this.allLines = this.findAllTextLines();
    this.currentLineIndex = 0;

    if (this.allLines.length === 0) {
      console.warn('ReadLens: No text lines found for manual mode');
      return;
    }

    // Position at first line
    if (this.allLines.length > 0) {
      this.positionRuler(this.allLines[0]);
    }

    // Add keyboard listener
    document.addEventListener('keydown', this.handleKeyDown);

    console.log('ReadLens: Manual mode enabled. Use Arrow Up/Down to navigate.');
  }

  /**
   * Handle keyboard input for manual mode
   * @param {KeyboardEvent} e
   */
  handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.currentLineIndex = Math.min(
        this.currentLineIndex + 1,
        this.allLines.length - 1
      );
      this.updateManualPosition();

    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.currentLineIndex = Math.max(this.currentLineIndex - 1, 0);
      this.updateManualPosition();
    }
  }

  /**
   * Update ruler position in manual mode
   */
  updateManualPosition() {
    if (this.currentLineIndex < 0 || this.currentLineIndex >= this.allLines.length) {
      return;
    }

    const line = this.allLines[this.currentLineIndex];
    this.positionRuler(line);

    // Scroll into view
    line.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
  }

  /**
   * Update configuration
   * @param {Object} config
   */
  updateConfig(config) {
    const wasEnabled = this.isEnabled;

    if (wasEnabled) {
      this.disable();
    }

    if (config.mode !== undefined) this.mode = config.mode;
    if (config.style !== undefined) this.style = config.style;
    if (config.thickness !== undefined) this.thickness = config.thickness;
    if (config.color !== undefined) this.color = config.color;
    if (config.autoSpeed !== undefined) this.autoSpeed = config.autoSpeed;

    if (wasEnabled) {
      this.enable();
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ReadingRuler;
}
