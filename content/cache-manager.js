/**
 * Cache Manager
 * Caches transformation results to avoid reprocessing
 * Uses WeakMap for automatic garbage collection
 */

class CacheManager {
  constructor(config = {}) {
    this.maxCacheSize = config.maxCacheSize || 1000;
    this.ttl = config.ttl || 300000; // 5 minutes default TTL

    // Use WeakMaps for DOM elements (auto garbage collected)
    this.textNodeCache = new WeakMap(); // Text node -> processing results
    this.elementCache = new WeakMap(); // Element -> analysis results

    // Use regular Maps for text content (with LRU eviction)
    this.textContentCache = new Map(); // text hash -> bionic results
    this.cacheTimestamps = new Map(); // key -> timestamp

    this.hits = 0;
    this.misses = 0;
    this.enabled = true;
  }

  /**
   * Generate hash for text content
   * @param {string} text
   * @returns {string}
   */
  hashText(text) {
    // Simple hash function for text content
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36);
  }

  /**
   * Check if cache entry is expired
   * @param {string} key
   * @returns {boolean}
   */
  isExpired(key) {
    const timestamp = this.cacheTimestamps.get(key);
    if (!timestamp) return true;

    return (Date.now() - timestamp) > this.ttl;
  }

  /**
   * Evict oldest entries if cache is too large (LRU)
   */
  evictOldest() {
    if (this.textContentCache.size <= this.maxCacheSize) return;

    // Find oldest entry
    let oldestKey = null;
    let oldestTime = Infinity;

    for (const [key, timestamp] of this.cacheTimestamps.entries()) {
      if (timestamp < oldestTime) {
        oldestTime = timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.textContentCache.delete(oldestKey);
      this.cacheTimestamps.delete(oldestKey);
    }
  }

  /**
   * Store bionic processing results for a text node
   * @param {Text} node - Text node
   * @param {Array} results - Processing results
   */
  setBionicResults(node, results) {
    if (!this.enabled) return;

    this.textNodeCache.set(node, {
      type: 'bionic',
      results,
      timestamp: Date.now()
    });
  }

  /**
   * Get cached bionic results for a text node
   * @param {Text} node
   * @returns {Array|null}
   */
  getBionicResults(node) {
    if (!this.enabled) return null;

    const cached = this.textNodeCache.get(node);

    if (cached && cached.type === 'bionic') {
      this.hits++;
      return cached.results;
    }

    this.misses++;
    return null;
  }

  /**
   * Store bionic results by text content (for reuse across similar text)
   * @param {string} text
   * @param {Array} results
   */
  setBionicResultsByText(text, results) {
    if (!this.enabled) return;

    const hash = this.hashText(text);

    this.textContentCache.set(hash, results);
    this.cacheTimestamps.set(hash, Date.now());

    // Evict if cache is too large
    this.evictOldest();
  }

  /**
   * Get cached bionic results by text content
   * @param {string} text
   * @returns {Array|null}
   */
  getBionicResultsByText(text) {
    if (!this.enabled) return null;

    const hash = this.hashText(text);

    if (this.isExpired(hash)) {
      this.textContentCache.delete(hash);
      this.cacheTimestamps.delete(hash);
      this.misses++;
      return null;
    }

    const results = this.textContentCache.get(hash);

    if (results) {
      this.hits++;
      // Update timestamp (LRU)
      this.cacheTimestamps.set(hash, Date.now());
      return results;
    }

    this.misses++;
    return null;
  }

  /**
   * Store DOM analysis results for an element
   * @param {HTMLElement} element
   * @param {Object} analysis
   */
  setElementAnalysis(element, analysis) {
    if (!this.enabled) return;

    this.elementCache.set(element, {
      analysis,
      timestamp: Date.now()
    });
  }

  /**
   * Get cached DOM analysis results for an element
   * @param {HTMLElement} element
   * @returns {Object|null}
   */
  getElementAnalysis(element) {
    if (!this.enabled) return null;

    const cached = this.elementCache.get(element);

    if (cached) {
      // Check if expired
      if ((Date.now() - cached.timestamp) > this.ttl) {
        this.elementCache.delete(element);
        this.misses++;
        return null;
      }

      this.hits++;
      return cached.analysis;
    }

    this.misses++;
    return null;
  }

  /**
   * Invalidate cache for a specific element
   * @param {HTMLElement} element
   */
  invalidateElement(element) {
    this.elementCache.delete(element);
  }

  /**
   * Invalidate cache for a text node
   * @param {Text} node
   */
  invalidateTextNode(node) {
    this.textNodeCache.delete(node);
  }

  /**
   * Clear all text content cache
   */
  clearTextContentCache() {
    this.textContentCache.clear();
    this.cacheTimestamps.clear();
  }

  /**
   * Clear all caches
   */
  clearAll() {
    // WeakMaps will be garbage collected automatically
    this.textContentCache.clear();
    this.cacheTimestamps.clear();

    this.hits = 0;
    this.misses = 0;

    console.log('ReadLens: Cache cleared');
  }

  /**
   * Get cache statistics
   * @returns {Object}
   */
  getStats() {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? (this.hits / total * 100).toFixed(2) : 0;

    return {
      hits: this.hits,
      misses: this.misses,
      total,
      hitRate: `${hitRate}%`,
      textContentCacheSize: this.textContentCache.size,
      enabled: this.enabled
    };
  }

  /**
   * Log cache statistics
   */
  logStats() {
    const stats = this.getStats();
    console.log('ReadLens Cache Statistics:', stats);
  }

  /**
   * Enable cache
   */
  enable() {
    this.enabled = true;
    console.log('ReadLens: Cache enabled');
  }

  /**
   * Disable cache
   */
  disable() {
    this.enabled = false;
    console.log('ReadLens: Cache disabled');
  }

  /**
   * Destroy cache manager
   */
  destroy() {
    this.clearAll();
    this.enabled = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheManager;
}
