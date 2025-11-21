/**
 * Speed Reader (RSVP - Rapid Serial Visual Presentation)
 * Displays words one at a time for faster reading with reduced eye movement
 */

class SpeedReader {
  constructor(config = {}) {
    this.enabled = config.enabled !== false;
    this.wpm = config.wpm || 300; // Words per minute
    this.position = config.position || 'center'; // center, top, bottom
    this.fontSize = config.fontSize || 48;
    this.highlightFocus = config.highlightFocus !== false; // Highlight optimal recognition point
    this.autoPlay = config.autoPlay || false;

    // State
    this.isPlaying = false;
    this.currentWordIndex = 0;
    this.words = [];
    this.intervalId = null;
    this.container = null;
    this.wordDisplay = null;
    this.controls = null;

    // Text processing
    this.sentences = [];
    this.pauseDurations = new Map(); // Word index -> pause duration in ms

    console.log('ReadLens: SpeedReader initialized');
  }

  /**
   * Initialize speed reader
   */
  initialize() {
    if (!this.enabled) return;

    this.createUI();
    console.log('ReadLens: SpeedReader ready');
  }

  /**
   * Ensure UI is created (even if disabled in config)
   * This allows explicit launching via popup button
   */
  ensureUI() {
    if (!this.container) {
      this.createUI();
    }
  }

  /**
   * Create speed reader UI
   */
  createUI() {
    // Main container
    this.container = document.createElement('div');
    this.container.id = 'readlens-speed-reader';
    this.container.className = `readlens-speed-reader readlens-speed-reader-${this.position}`;
    this.container.style.display = 'none';

    // Word display area
    const display = document.createElement('div');
    display.className = 'readlens-speed-reader-display';

    this.wordDisplay = document.createElement('div');
    this.wordDisplay.className = 'readlens-speed-reader-word';
    this.wordDisplay.style.fontSize = `${this.fontSize}px`;

    // Focus point indicator (vertical line)
    const focusPoint = document.createElement('div');
    focusPoint.className = 'readlens-speed-reader-focus-point';

    display.appendChild(focusPoint);
    display.appendChild(this.wordDisplay);

    // Progress bar
    const progressBar = document.createElement('div');
    progressBar.className = 'readlens-speed-reader-progress';
    const progressFill = document.createElement('div');
    progressFill.className = 'readlens-speed-reader-progress-fill';
    progressBar.appendChild(progressFill);

    // Controls
    this.controls = this.createControls();

    // Assemble
    this.container.appendChild(display);
    this.container.appendChild(progressBar);
    this.container.appendChild(this.controls);

    document.body.appendChild(this.container);

    // Add styles
    this.injectStyles();
  }

  /**
   * Create control buttons
   * @returns {HTMLElement}
   */
  createControls() {
    const controls = document.createElement('div');
    controls.className = 'readlens-speed-reader-controls';

    // Play/Pause button
    const playBtn = document.createElement('button');
    playBtn.className = 'readlens-speed-reader-btn readlens-speed-reader-play';
    playBtn.textContent = '▶';
    playBtn.title = 'Play (Space)';
    playBtn.addEventListener('click', () => this.togglePlayPause());

    // Restart button
    const restartBtn = document.createElement('button');
    restartBtn.className = 'readlens-speed-reader-btn';
    restartBtn.textContent = '⟲';
    restartBtn.title = 'Restart';
    restartBtn.addEventListener('click', () => this.restart());

    // Speed controls
    const speedDown = document.createElement('button');
    speedDown.className = 'readlens-speed-reader-btn';
    speedDown.textContent = '-';
    speedDown.title = 'Decrease speed';
    speedDown.addEventListener('click', () => this.adjustSpeed(-50));

    const speedDisplay = document.createElement('span');
    speedDisplay.className = 'readlens-speed-reader-speed';
    speedDisplay.textContent = `${this.wpm} WPM`;

    const speedUp = document.createElement('button');
    speedUp.className = 'readlens-speed-reader-btn';
    speedUp.textContent = '+';
    speedUp.title = 'Increase speed';
    speedUp.addEventListener('click', () => this.adjustSpeed(50));

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'readlens-speed-reader-btn readlens-speed-reader-close';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Close (Esc)';
    closeBtn.addEventListener('click', () => this.hide());

    controls.appendChild(restartBtn);
    controls.appendChild(playBtn);
    controls.appendChild(speedDown);
    controls.appendChild(speedDisplay);
    controls.appendChild(speedUp);
    controls.appendChild(closeBtn);

    return controls;
  }

  /**
   * Inject CSS styles
   */
  injectStyles() {
    if (document.getElementById('readlens-speed-reader-styles')) return;

    const style = document.createElement('style');
    style.id = 'readlens-speed-reader-styles';
    style.textContent = `
      .readlens-speed-reader {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        z-index: 2147483647;
        background: rgba(0, 0, 0, 0.95);
        padding: 40px;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
        min-width: 600px;
        max-width: 800px;
      }

      .readlens-speed-reader-top {
        top: 50px;
      }

      .readlens-speed-reader-center {
        top: 50%;
        transform: translate(-50%, -50%);
      }

      .readlens-speed-reader-bottom {
        bottom: 50px;
      }

      .readlens-speed-reader-display {
        position: relative;
        min-height: 120px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 20px;
      }

      .readlens-speed-reader-word {
        color: #ffffff;
        font-weight: 600;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        text-align: center;
        line-height: 1.2;
        letter-spacing: 0.02em;
        user-select: none;
      }

      .readlens-speed-reader-word .focus-char {
        color: #ef4444;
        font-weight: 700;
      }

      .readlens-speed-reader-focus-point {
        position: absolute;
        left: 50%;
        top: 0;
        bottom: 0;
        width: 2px;
        background: rgba(239, 68, 68, 0.3);
        transform: translateX(-50%);
        pointer-events: none;
      }

      .readlens-speed-reader-progress {
        width: 100%;
        height: 4px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 2px;
        overflow: hidden;
        margin-bottom: 20px;
      }

      .readlens-speed-reader-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #3b82f6, #8b5cf6);
        width: 0%;
        transition: width 0.1s linear;
      }

      .readlens-speed-reader-controls {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
      }

      .readlens-speed-reader-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #ffffff;
        padding: 10px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
        font-weight: 600;
        transition: all 0.2s;
        user-select: none;
      }

      .readlens-speed-reader-btn:hover {
        background: rgba(255, 255, 255, 0.2);
        border-color: rgba(255, 255, 255, 0.3);
      }

      .readlens-speed-reader-btn:active {
        transform: scale(0.95);
      }

      .readlens-speed-reader-play {
        padding: 10px 20px;
        font-size: 18px;
      }

      .readlens-speed-reader-close {
        margin-left: auto;
      }

      .readlens-speed-reader-speed {
        color: #ffffff;
        font-size: 14px;
        font-weight: 600;
        min-width: 80px;
        text-align: center;
      }

      @media (prefers-reduced-motion: reduce) {
        .readlens-speed-reader-progress-fill {
          transition: none;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Load text content for speed reading
   * @param {string} text - Text to read
   */
  loadText(text) {
    if (!text || text.trim().length === 0) {
      console.warn('ReadLens: No text provided for speed reading');
      return false;
    }

    // Process text into words
    this.processText(text);

    // Reset state
    this.currentWordIndex = 0;
    this.isPlaying = false;
    this.updatePlayButton();
    this.updateProgress();

    // Display first word
    if (this.words.length > 0) {
      this.displayWord(0);
    }

    return true;
  }

  /**
   * Process text into words with smart pausing
   * @param {string} text
   */
  processText(text) {
    // Clean and normalize text
    const cleaned = text
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ')
      .trim();

    // Split into words
    this.words = cleaned.split(/\s+/);

    // Identify pause points (punctuation)
    this.pauseDurations.clear();

    this.words.forEach((word, index) => {
      // Check for sentence endings
      if (/[.!?]$/.test(word)) {
        this.pauseDurations.set(index, 500); // 500ms pause
      }
      // Check for commas, semicolons
      else if (/[,;:]$/.test(word)) {
        this.pauseDurations.set(index, 250); // 250ms pause
      }
      // Check for dashes, parentheses
      else if (/[-—()[\]{}]/.test(word)) {
        this.pauseDurations.set(index, 150); // 150ms pause
      }
    });
  }

  /**
   * Display a word with focus point highlighting
   * @param {number} index - Word index
   */
  displayWord(index) {
    if (index >= this.words.length) {
      this.finish();
      return;
    }

    const word = this.words[index];

    if (this.highlightFocus) {
      // Calculate optimal recognition point (ORP)
      // For most words, it's slightly left of center
      const focusIndex = this.calculateFocusPoint(word);

      // Split word at focus point and highlight
      const before = this.escapeHtml(word.substring(0, focusIndex));
      const focus = this.escapeHtml(word.charAt(focusIndex));
      const after = this.escapeHtml(word.substring(focusIndex + 1));

      this.wordDisplay.innerHTML = `${before}<span class="focus-char">${focus}</span>${after}`;
    } else {
      this.wordDisplay.textContent = word;
    }

    this.currentWordIndex = index;
    this.updateProgress();
  }

  /**
   * Escape HTML entities to prevent XSS
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Calculate optimal recognition point for a word
   * @param {string} word
   * @returns {number} Character index
   */
  calculateFocusPoint(word) {
    const length = word.length;

    // Formula for ORP: varies by word length
    if (length === 1) return 0;
    if (length === 2) return 0;
    if (length === 3) return 1;
    if (length === 4) return 1;
    if (length === 5) return 2;
    if (length <= 9) return 2;
    if (length <= 13) return 3;
    return 4;
  }

  /**
   * Start/resume reading
   */
  play() {
    if (this.words.length === 0) {
      console.warn('ReadLens: No text loaded');
      return;
    }

    // If at end, restart
    if (this.currentWordIndex >= this.words.length) {
      this.restart();
      return;
    }

    this.isPlaying = true;
    this.updatePlayButton();
    this.scheduleNextWord();
  }

  /**
   * Pause reading
   */
  pause() {
    this.isPlaying = false;
    this.updatePlayButton();

    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }
  }

  /**
   * Toggle play/pause
   */
  togglePlayPause() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  /**
   * Schedule next word display
   */
  scheduleNextWord() {
    if (!this.isPlaying) return;

    // Calculate delay for current word
    const baseDelay = (60 / this.wpm) * 1000; // Convert WPM to ms per word
    const pauseDelay = this.pauseDurations.get(this.currentWordIndex) || 0;
    const totalDelay = baseDelay + pauseDelay;

    // Display next word after delay
    this.intervalId = setTimeout(() => {
      const nextIndex = this.currentWordIndex + 1;

      if (nextIndex < this.words.length) {
        this.displayWord(nextIndex);
        this.scheduleNextWord();
      } else {
        this.finish();
      }
    }, totalDelay);
  }

  /**
   * Restart from beginning
   */
  restart() {
    this.pause();
    this.currentWordIndex = 0;
    this.displayWord(0);
    this.updateProgress();
  }

  /**
   * Finish reading
   */
  finish() {
    this.pause();
    this.wordDisplay.innerHTML = '<span style="opacity: 0.6;">Finished!</span>';
  }

  /**
   * Update play button icon
   */
  updatePlayButton() {
    if (!this.controls) return;

    const playBtn = this.controls.querySelector('.readlens-speed-reader-play');
    if (playBtn) {
      playBtn.textContent = this.isPlaying ? '⏸' : '▶';
      playBtn.title = this.isPlaying ? 'Pause (Space)' : 'Play (Space)';
    }
  }

  /**
   * Update progress bar
   */
  updateProgress() {
    if (!this.container) return;

    const progressFill = this.container.querySelector('.readlens-speed-reader-progress-fill');
    if (progressFill && this.words.length > 0) {
      const progress = (this.currentWordIndex / this.words.length) * 100;
      progressFill.style.width = `${progress}%`;
    }
  }

  /**
   * Adjust reading speed
   * @param {number} delta - WPM change
   */
  adjustSpeed(delta) {
    this.wpm = Math.max(100, Math.min(1000, this.wpm + delta));

    if (this.controls) {
      const speedDisplay = this.controls.querySelector('.readlens-speed-reader-speed');
      if (speedDisplay) {
        speedDisplay.textContent = `${this.wpm} WPM`;
      }
    }

    console.log(`ReadLens: Speed adjusted to ${this.wpm} WPM`);
  }

  /**
   * Set reading speed
   * @param {number} wpm - Words per minute
   */
  setSpeed(wpm) {
    this.wpm = Math.max(100, Math.min(1000, wpm));

    if (this.controls) {
      const speedDisplay = this.controls.querySelector('.readlens-speed-reader-speed');
      if (speedDisplay) {
        speedDisplay.textContent = `${this.wpm} WPM`;
      }
    }
  }

  /**
   * Set position
   * @param {string} position - 'top', 'center', or 'bottom'
   */
  setPosition(position) {
    if (!this.container) return;

    this.container.className = `readlens-speed-reader readlens-speed-reader-${position}`;
    this.position = position;
  }

  /**
   * Set font size
   * @param {number} size - Font size in pixels
   */
  setFontSize(size) {
    this.fontSize = Math.max(24, Math.min(96, size));

    if (this.wordDisplay) {
      this.wordDisplay.style.fontSize = `${this.fontSize}px`;
    }
  }

  /**
   * Show speed reader with text
   * @param {string} text - Text to read
   */
  show(text = null) {
    // Ensure UI exists (even if speed reader was disabled in config)
    this.ensureUI();

    if (!this.container) {
      console.error('ReadLens: Failed to create speed reader container');
      return;
    }

    if (text) {
      this.loadText(text);
    }

    this.container.style.display = 'block';
    this.setupKeyboardControls();

    if (this.autoPlay && this.words.length > 0) {
      this.play();
    }
  }

  /**
   * Hide speed reader
   */
  hide() {
    this.pause();

    if (this.container) {
      this.container.style.display = 'none';
    }

    this.removeKeyboardControls();
  }

  /**
   * Setup keyboard controls
   */
  setupKeyboardControls() {
    this.keyHandler = (e) => {
      // Only handle if speed reader is visible
      if (this.container.style.display === 'none') return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.togglePlayPause();
          break;
        case 'Escape':
          e.preventDefault();
          this.hide();
          break;
        case 'ArrowUp':
          e.preventDefault();
          this.adjustSpeed(50);
          break;
        case 'ArrowDown':
          e.preventDefault();
          this.adjustSpeed(-50);
          break;
        case 'KeyR':
          e.preventDefault();
          this.restart();
          break;
      }
    };

    document.addEventListener('keydown', this.keyHandler);
  }

  /**
   * Remove keyboard controls
   */
  removeKeyboardControls() {
    if (this.keyHandler) {
      document.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
  }

  /**
   * Get configuration
   * @returns {Object}
   */
  getConfig() {
    return {
      wpm: this.wpm,
      position: this.position,
      fontSize: this.fontSize,
      highlightFocus: this.highlightFocus,
      autoPlay: this.autoPlay
    };
  }

  /**
   * Update configuration
   * @param {Object} config
   */
  updateConfig(config) {
    if (config.wpm !== undefined) this.setSpeed(config.wpm);
    if (config.position !== undefined) this.setPosition(config.position);
    if (config.fontSize !== undefined) this.setFontSize(config.fontSize);
    if (config.highlightFocus !== undefined) this.highlightFocus = config.highlightFocus;
    if (config.autoPlay !== undefined) this.autoPlay = config.autoPlay;
  }

  /**
   * Enable speed reader
   */
  enable() {
    this.enabled = true;
    if (!this.container) {
      this.initialize();
    }
  }

  /**
   * Disable speed reader
   */
  disable() {
    this.enabled = false;

    if (this.container) {
      this.hide();
    }
  }

  /**
   * Destroy speed reader
   */
  destroy() {
    this.pause();
    this.removeKeyboardControls();

    if (this.container && this.container.parentNode) {
      this.container.remove();
    }

    const styles = document.getElementById('readlens-speed-reader-styles');
    if (styles && styles.parentNode) {
      styles.remove();
    }

    this.enabled = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SpeedReader;
}
