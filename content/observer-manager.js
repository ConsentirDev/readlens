/**
 * Observer Manager
 * Handles MutationObserver for dynamic content changes
 */

class ObserverManager {
  constructor(callback) {
    this.callback = callback;
    this.observer = null;
    this.observerTimeout = null;
    this.debounceDelay = 300; // ms
  }

  /**
   * Start observing an element for changes
   * @param {HTMLElement} element - Element to observe
   */
  observe(element) {
    if (!element) {
      console.warn('ObserverManager: No element provided');
      return;
    }

    // Disconnect existing observer
    this.disconnect();

    // Create new observer
    this.observer = new MutationObserver((mutations) => {
      this.handleMutations(mutations);
    });

    // Start observing
    this.observer.observe(element, {
      childList: true,        // Watch for added/removed children
      subtree: true,          // Watch entire subtree
      characterData: false,   // Don't watch text changes (too noisy)
      attributes: false       // Don't watch attribute changes
    });

    console.log('ReadLens: Observer started');
  }

  /**
   * Handle mutation events
   * @param {Array<MutationRecord>} mutations
   */
  handleMutations(mutations) {
    // Check if mutations are significant
    const significantChanges = this.filterSignificantMutations(mutations);

    if (significantChanges.length === 0) {
      return;
    }

    // Debounce the callback
    clearTimeout(this.observerTimeout);
    this.observerTimeout = setTimeout(() => {
      this.callback(significantChanges);
    }, this.debounceDelay);
  }

  /**
   * Filter out insignificant mutations
   * @param {Array<MutationRecord>} mutations
   * @returns {Array<MutationRecord>}
   */
  filterSignificantMutations(mutations) {
    return mutations.filter(mutation => {
      // Only process childList mutations
      if (mutation.type !== 'childList') {
        return false;
      }

      // Must have added nodes
      if (mutation.addedNodes.length === 0) {
        return false;
      }

      // Filter out script/style additions
      const hasContentNodes = Array.from(mutation.addedNodes).some(node => {
        if (node.nodeType !== Node.ELEMENT_NODE) {
          return false;
        }

        const tag = node.tagName.toLowerCase();
        return !['script', 'style', 'link', 'meta'].includes(tag);
      });

      return hasContentNodes;
    });
  }

  /**
   * Get added elements from mutations
   * @param {Array<MutationRecord>} mutations
   * @returns {Array<HTMLElement>}
   */
  getAddedElements(mutations) {
    const elements = [];

    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          elements.push(node);
        }
      }
    }

    return elements;
  }

  /**
   * Disconnect the observer
   */
  disconnect() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    clearTimeout(this.observerTimeout);
  }

  /**
   * Pause observations temporarily
   */
  pause() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  /**
   * Resume observations
   * @param {HTMLElement} element - Element to re-observe
   */
  resume(element) {
    if (this.observer && element) {
      this.observer.observe(element, {
        childList: true,
        subtree: true,
        characterData: false,
        attributes: false
      });
    }
  }

  /**
   * Set debounce delay
   * @param {number} delay - Delay in milliseconds
   */
  setDebounceDelay(delay) {
    this.debounceDelay = delay;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ObserverManager;
}
