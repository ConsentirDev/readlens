/**
 * Performance Monitor
 * Tracks and reports performance metrics for ReadLens transformations
 */

class PerformanceMonitor {
  constructor() {
    this.marks = new Map();
    this.measures = [];
    this.enabled = true; // Can be disabled in production
  }

  /**
   * Start timing a named operation
   * @param {string} name - Name of the operation
   */
  start(name) {
    if (!this.enabled) return;
    this.marks.set(name, performance.now());
  }

  /**
   * End timing a named operation
   * @param {string} name - Name of the operation
   * @returns {number} Duration in milliseconds
   */
  end(name) {
    if (!this.enabled) return 0;

    const start = this.marks.get(name);
    if (!start) {
      console.warn(`Performance mark "${name}" not found`);
      return 0;
    }

    const duration = performance.now() - start;
    this.measures.push({ name, duration, timestamp: Date.now() });
    this.marks.delete(name);

    return duration;
  }

  /**
   * Get duration without ending the timer
   * @param {string} name
   * @returns {number} Current duration
   */
  getDuration(name) {
    const start = this.marks.get(name);
    if (!start) return 0;
    return performance.now() - start;
  }

  /**
   * Report performance metrics
   * Logs warnings if performance is poor and sends to background
   */
  report() {
    if (!this.enabled || this.measures.length === 0) return;

    const total = this.measures.find(m => m.name === 'total_transformation');

    // Log performance data
    const perfData = {
      total: total?.duration,
      breakdown: this.measures
        .filter(m => m.name !== 'total_transformation')
        .reduce((acc, m) => {
          acc[m.name] = parseFloat(m.duration.toFixed(2));
          return acc;
        }, {})
    };

    // Warn if slow
    if (total && total.duration > 100) {
      console.warn('ReadLens performance warning:', perfData);
    } else {
      console.log('ReadLens performance:', perfData);
    }

    // Send to background for logging
    try {
      chrome.runtime.sendMessage({
        type: 'performance_report',
        data: perfData
      });
    } catch (e) {
      // Extension context may be invalidated
    }

    // Clear old measures (keep last 10)
    if (this.measures.length > 10) {
      this.measures = this.measures.slice(-10);
    }
  }

  /**
   * Get all measures
   * @returns {Array<{name: string, duration: number, timestamp: number}>}
   */
  getMeasures() {
    return [...this.measures];
  }

  /**
   * Clear all measures
   */
  clear() {
    this.marks.clear();
    this.measures = [];
  }

  /**
   * Enable performance monitoring
   */
  enable() {
    this.enabled = true;
  }

  /**
   * Disable performance monitoring
   */
  disable() {
    this.enabled = false;
  }

  /**
   * Measure a function execution
   * @param {string} name - Name of the operation
   * @param {Function} fn - Function to measure
   * @returns {*} Result of the function
   */
  async measure(name, fn) {
    this.start(name);
    try {
      const result = await fn();
      return result;
    } finally {
      this.end(name);
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PerformanceMonitor;
}
