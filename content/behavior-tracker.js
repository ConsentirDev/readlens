/**
 * Behavior Tracker
 * Tracks user interactions and behavior for adaptive learning
 * Privacy-focused: all data stored locally, no external transmission
 */

class BehaviorTracker {
  constructor(config = {}) {
    this.enabled = config.enabled !== false; // Enabled by default
    this.maxEvents = config.maxEvents || 1000; // Max events to store
    this.sessionId = this.generateSessionId();

    // Event storage
    this.events = [];
    this.sessions = [];
    this.featureUsage = new Map();
    this.settingAdjustments = new Map();

    // Current session data
    this.sessionStart = Date.now();
    this.currentPage = {
      url: window.location.href,
      domain: window.location.hostname,
      visitStart: Date.now(),
      scrollDepth: 0,
      timeSpent: 0
    };

    // Feature state tracking
    this.activeFeatures = new Set();
    this.featureStartTimes = new Map();

    // Debouncing for storage persistence
    this.persistTimer = null;
    this.persistDelay = 2000; // Wait 2 seconds before persisting
    this.isDirty = false; // Track if data needs persisting

    console.log('ReadLens: BehaviorTracker initialized');
  }

  /**
   * Generate unique session ID
   * @returns {string}
   */
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Track a generic event
   * @param {string} eventType - Type of event
   * @param {Object} data - Event data
   */
  trackEvent(eventType, data = {}) {
    if (!this.enabled) return;

    const event = {
      id: this.generateEventId(),
      sessionId: this.sessionId,
      type: eventType,
      timestamp: Date.now(),
      url: window.location.href,
      domain: window.location.hostname,
      data
    };

    this.events.push(event);

    // Trim old events if exceeding max
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }

    // Schedule debounced persist
    this.schedulePersist();
  }

  /**
   * Generate unique event ID
   * @returns {string}
   */
  generateEventId() {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
  }

  /**
   * Track feature enable/disable
   * @param {string} feature - Feature name
   * @param {boolean} enabled - Whether feature was enabled
   */
  trackFeatureToggle(feature, enabled) {
    const event = {
      feature,
      enabled,
      timestamp: Date.now()
    };

    this.trackEvent('feature_toggle', event);

    // Update active features set
    if (enabled) {
      this.activeFeatures.add(feature);
      this.featureStartTimes.set(feature, Date.now());

      // Track usage statistics
      if (!this.featureUsage.has(feature)) {
        this.featureUsage.set(feature, {
          totalEnables: 0,
          totalDuration: 0,
          averageDuration: 0,
          lastUsed: Date.now()
        });
      }

      const usage = this.featureUsage.get(feature);
      usage.totalEnables++;
      usage.lastUsed = Date.now();

    } else {
      this.activeFeatures.delete(feature);

      // Calculate duration if feature was tracked
      if (this.featureStartTimes.has(feature)) {
        const startTime = this.featureStartTimes.get(feature);
        const duration = Date.now() - startTime;

        const usage = this.featureUsage.get(feature);
        usage.totalDuration += duration;
        usage.averageDuration = usage.totalDuration / usage.totalEnables;

        this.featureStartTimes.delete(feature);
      }
    }
  }

  /**
   * Track setting adjustment
   * @param {string} feature - Feature name
   * @param {string} setting - Setting name
   * @param {*} value - New value
   * @param {*} oldValue - Previous value
   */
  trackSettingAdjustment(feature, setting, value, oldValue) {
    const event = {
      feature,
      setting,
      value,
      oldValue,
      timestamp: Date.now()
    };

    this.trackEvent('setting_adjustment', event);

    // Track adjustment history
    const key = `${feature}.${setting}`;
    if (!this.settingAdjustments.has(key)) {
      this.settingAdjustments.set(key, {
        adjustmentCount: 0,
        values: [],
        averageValue: null,
        preferredValue: null
      });
    }

    const adjustmentData = this.settingAdjustments.get(key);
    adjustmentData.adjustmentCount++;
    adjustmentData.values.push({ value, timestamp: Date.now() });

    // Keep only last 50 values
    if (adjustmentData.values.length > 50) {
      adjustmentData.values = adjustmentData.values.slice(-50);
    }

    // Calculate average (for numeric values)
    if (typeof value === 'number') {
      const sum = adjustmentData.values.reduce((acc, v) => acc + (typeof v.value === 'number' ? v.value : 0), 0);
      adjustmentData.averageValue = sum / adjustmentData.values.length;

      // Determine preferred value (most frequent)
      const valueCounts = {};
      adjustmentData.values.forEach(v => {
        const val = v.value.toString();
        valueCounts[val] = (valueCounts[val] || 0) + 1;
      });

      adjustmentData.preferredValue = parseFloat(
        Object.keys(valueCounts).reduce((a, b) => valueCounts[a] > valueCounts[b] ? a : b)
      );
    }
  }

  /**
   * Track page interaction
   * @param {string} interactionType - Type of interaction (scroll, click, etc.)
   * @param {Object} data - Interaction data
   */
  trackInteraction(interactionType, data = {}) {
    this.trackEvent('interaction', {
      type: interactionType,
      ...data
    });
  }

  /**
   * Track scroll depth
   * @param {number} depth - Scroll depth percentage (0-100)
   */
  trackScrollDepth(depth) {
    if (depth > this.currentPage.scrollDepth) {
      this.currentPage.scrollDepth = depth;

      // Track milestone events (25%, 50%, 75%, 100%)
      const milestones = [25, 50, 75, 100];
      for (const milestone of milestones) {
        if (depth >= milestone && this.currentPage.scrollDepth < milestone) {
          this.trackEvent('scroll_milestone', {
            depth: milestone,
            timeToReach: Date.now() - this.currentPage.visitStart
          });
        }
      }
    }
  }

  /**
   * Track reading speed (words per minute)
   * @param {number} wordsRead - Number of words read
   * @param {number} timeSpentMs - Time spent in milliseconds
   */
  trackReadingSpeed(wordsRead, timeSpentMs) {
    const wpm = (wordsRead / (timeSpentMs / 60000)).toFixed(0);

    this.trackEvent('reading_speed', {
      wordsRead,
      timeSpentMs,
      wpm: parseInt(wpm)
    });
  }

  /**
   * Track performance metrics
   * @param {string} metric - Metric name
   * @param {number} value - Metric value
   */
  trackPerformance(metric, value) {
    this.trackEvent('performance', {
      metric,
      value,
      timestamp: Date.now()
    });
  }

  /**
   * Get feature usage statistics
   * @param {string} feature - Feature name (optional)
   * @returns {Object|Map} Usage statistics
   */
  getFeatureUsage(feature = null) {
    if (feature) {
      return this.featureUsage.get(feature) || null;
    }
    return this.featureUsage;
  }

  /**
   * Get setting adjustment history
   * @param {string} feature - Feature name
   * @param {string} setting - Setting name
   * @returns {Object} Adjustment history
   */
  getSettingHistory(feature, setting) {
    const key = `${feature}.${setting}`;
    return this.settingAdjustments.get(key) || null;
  }

  /**
   * Get preferred setting value
   * @param {string} feature - Feature name
   * @param {string} setting - Setting name
   * @returns {*} Preferred value or null
   */
  getPreferredSetting(feature, setting) {
    const history = this.getSettingHistory(feature, setting);
    return history?.preferredValue || history?.averageValue || null;
  }

  /**
   * Get events by type
   * @param {string} eventType - Event type
   * @param {number} limit - Max number of events to return
   * @returns {Array} Events
   */
  getEventsByType(eventType, limit = 100) {
    return this.events
      .filter(e => e.type === eventType)
      .slice(-limit);
  }

  /**
   * Get session summary
   * @returns {Object} Session summary
   */
  getSessionSummary() {
    const sessionDuration = Date.now() - this.sessionStart;

    return {
      sessionId: this.sessionId,
      duration: sessionDuration,
      eventsRecorded: this.events.length,
      activeFeatures: Array.from(this.activeFeatures),
      featuresUsed: this.featureUsage.size,
      pagesVisited: new Set(this.events.map(e => e.domain)).size,
      averageScrollDepth: this.currentPage.scrollDepth
    };
  }

  /**
   * Get analytics data for display
   * @returns {Object} Analytics data
   */
  getAnalytics() {
    const featureStats = {};

    this.featureUsage.forEach((stats, feature) => {
      featureStats[feature] = {
        ...stats,
        averageDurationMinutes: (stats.averageDuration / 60000).toFixed(1)
      };
    });

    const settingStats = {};
    this.settingAdjustments.forEach((data, key) => {
      settingStats[key] = {
        adjustments: data.adjustmentCount,
        preferredValue: data.preferredValue,
        averageValue: data.averageValue
      };
    });

    return {
      session: this.getSessionSummary(),
      features: featureStats,
      settings: settingStats,
      eventTypes: this.getEventTypeCounts()
    };
  }

  /**
   * Get count of events by type
   * @returns {Object} Event type counts
   */
  getEventTypeCounts() {
    const counts = {};

    this.events.forEach(event => {
      counts[event.type] = (counts[event.type] || 0) + 1;
    });

    return counts;
  }

  /**
   * Schedule a debounced persist operation
   */
  schedulePersist() {
    this.isDirty = true;

    // Clear existing timer
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
    }

    // Schedule new persist
    this.persistTimer = setTimeout(() => {
      this.persistEvents();
    }, this.persistDelay);
  }

  /**
   * Persist events to Chrome storage
   */
  async persistEvents() {
    if (!this.isDirty) return;

    try {
      // Store recent events only (last 100)
      const recentEvents = this.events.slice(-100);

      // Convert Maps to objects for storage
      const featureUsageObj = {};
      this.featureUsage.forEach((value, key) => {
        featureUsageObj[key] = value;
      });

      const settingAdjustmentsObj = {};
      this.settingAdjustments.forEach((value, key) => {
        settingAdjustmentsObj[key] = value;
      });

      await chrome.storage.local.set({
        'readlens_events': recentEvents,
        'readlens_feature_usage': featureUsageObj,
        'readlens_setting_adjustments': settingAdjustmentsObj,
        'readlens_session': this.getSessionSummary()
      });

      this.isDirty = false;

    } catch (error) {
      console.warn('ReadLens: Failed to persist tracking data:', error);
    }
  }

  /**
   * Load persisted data from Chrome storage
   */
  async loadPersistedData() {
    try {
      const data = await chrome.storage.local.get([
        'readlens_events',
        'readlens_feature_usage',
        'readlens_setting_adjustments'
      ]);

      if (data.readlens_events) {
        this.events = data.readlens_events;
      }

      if (data.readlens_feature_usage) {
        this.featureUsage = new Map(Object.entries(data.readlens_feature_usage));
      }

      if (data.readlens_setting_adjustments) {
        this.settingAdjustments = new Map(Object.entries(data.readlens_setting_adjustments));
      }

      console.log('ReadLens: Loaded persisted tracking data');

    } catch (error) {
      console.warn('ReadLens: Failed to load tracking data:', error);
    }
  }

  /**
   * Clear all tracking data
   */
  async clearData() {
    this.events = [];
    this.featureUsage.clear();
    this.settingAdjustments.clear();

    try {
      await chrome.storage.local.remove([
        'readlens_events',
        'readlens_feature_usage',
        'readlens_setting_adjustments',
        'readlens_session'
      ]);

      console.log('ReadLens: Tracking data cleared');
    } catch (error) {
      console.warn('ReadLens: Failed to clear tracking data:', error);
    }
  }

  /**
   * Export tracking data
   * @returns {Object} Exported data
   */
  exportData() {
    return {
      sessionId: this.sessionId,
      events: this.events,
      featureUsage: Object.fromEntries(this.featureUsage),
      settingAdjustments: Object.fromEntries(this.settingAdjustments),
      analytics: this.getAnalytics()
    };
  }

  /**
   * Enable tracking
   */
  enable() {
    this.enabled = true;
    console.log('ReadLens: Behavior tracking enabled');
  }

  /**
   * Disable tracking
   */
  disable() {
    this.enabled = false;
    console.log('ReadLens: Behavior tracking disabled');
  }

  /**
   * Destroy tracker
   */
  destroy() {
    // End any active feature sessions
    this.activeFeatures.forEach(feature => {
      this.trackFeatureToggle(feature, false);
    });

    // Clear any pending persist timer
    if (this.persistTimer) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }

    // Persist final state immediately
    this.isDirty = true;
    this.persistEvents();

    this.enabled = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BehaviorTracker;
}
