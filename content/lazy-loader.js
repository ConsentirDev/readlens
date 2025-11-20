/**
 * Lazy Loader
 * Uses IntersectionObserver to progressively apply transformations
 * Only processes content that's visible or near the viewport
 */

class LazyLoader {
  constructor(config = {}) {
    this.rootMargin = config.rootMargin || '500px'; // Load content 500px before it enters viewport
    this.threshold = config.threshold || 0.01; // Trigger when 1% visible

    this.observer = null;
    this.pendingElements = new Map(); // Map<Element, TransformFunction>
    this.processedElements = new WeakSet(); // Track what's been processed

    this.isInitialized = false;
  }

  /**
   * Initialize the IntersectionObserver
   */
  initialize() {
    if (this.isInitialized) return;

    this.observer = new IntersectionObserver(
      (entries) => this.handleIntersection(entries),
      {
        rootMargin: this.rootMargin,
        threshold: this.threshold
      }
    );

    this.isInitialized = true;
    console.log('ReadLens: LazyLoader initialized');
  }

  /**
   * Handle intersection events
   * @param {Array<IntersectionObserverEntry>} entries
   */
  handleIntersection(entries) {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const element = entry.target;

        // Get the transform function for this element
        const transformFn = this.pendingElements.get(element);

        if (transformFn && !this.processedElements.has(element)) {
          // Apply transformation
          try {
            transformFn(element);
            this.processedElements.add(element);
          } catch (error) {
            console.warn('ReadLens: Error applying lazy transformation:', error);
          }

          // Stop observing this element
          this.observer.unobserve(element);
          this.pendingElements.delete(element);
        }
      }
    }
  }

  /**
   * Queue an element for lazy transformation
   * @param {HTMLElement} element - Element to observe
   * @param {Function} transformFn - Function to apply when element becomes visible
   */
  observe(element, transformFn) {
    if (!this.isInitialized) {
      this.initialize();
    }

    if (!element || !transformFn) {
      console.warn('ReadLens: Invalid element or transform function');
      return;
    }

    // Check if already processed
    if (this.processedElements.has(element)) {
      return;
    }

    // Store transform function
    this.pendingElements.set(element, transformFn);

    // Start observing
    this.observer.observe(element);
  }

  /**
   * Queue multiple elements for lazy transformation
   * @param {Array<HTMLElement>} elements - Elements to observe
   * @param {Function} transformFn - Function to apply to each element
   */
  observeMany(elements, transformFn) {
    for (const element of elements) {
      this.observe(element, transformFn);
    }
  }

  /**
   * Stop observing an element
   * @param {HTMLElement} element
   */
  unobserve(element) {
    if (this.observer) {
      this.observer.unobserve(element);
    }
    this.pendingElements.delete(element);
  }

  /**
   * Check if an element is currently in or near the viewport
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  isNearViewport(element) {
    const rect = element.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const margin = parseInt(this.rootMargin);

    return (
      rect.top < viewportHeight + margin &&
      rect.bottom > -margin
    );
  }

  /**
   * Separate elements into visible and invisible groups
   * @param {Array<HTMLElement>} elements
   * @returns {Object} {visible: Array, invisible: Array}
   */
  categorizeElements(elements) {
    const visible = [];
    const invisible = [];

    for (const element of elements) {
      if (this.isNearViewport(element)) {
        visible.push(element);
      } else {
        invisible.push(element);
      }
    }

    return { visible, invisible };
  }

  /**
   * Mark an element as processed (won't be transformed again)
   * @param {HTMLElement} element
   */
  markProcessed(element) {
    this.processedElements.add(element);
  }

  /**
   * Check if an element has been processed
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  isProcessed(element) {
    return this.processedElements.has(element);
  }

  /**
   * Clear all pending elements
   */
  clearPending() {
    this.pendingElements.clear();
  }

  /**
   * Get count of pending elements
   * @returns {number}
   */
  getPendingCount() {
    return this.pendingElements.size;
  }

  /**
   * Disconnect and clean up
   */
  destroy() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    this.pendingElements.clear();
    this.isInitialized = false;

    console.log('ReadLens: LazyLoader destroyed');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = LazyLoader;
}
