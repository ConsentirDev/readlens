/**
 * Adaptive Learning Engine
 * Learns from user behavior and automatically optimizes settings
 * Uses behavior tracking data to make intelligent adjustments
 */

class AdaptiveEngine {
  constructor(behaviorTracker, config = {}) {
    this.tracker = behaviorTracker;
    this.enabled = config.enabled !== false;
    this.learningRate = config.learningRate || 0.1; // How quickly to adapt (0-1)
    this.confidenceThreshold = config.confidenceThreshold || 0.7; // Min confidence for auto-adjustment

    // Learning state
    this.userProfile = {
      preferredFeatures: new Set(),
      optimalSettings: new Map(),
      readingPatterns: {},
      confidenceScores: new Map()
    };

    // Adaptation rules
    this.adaptationRules = [];
    this.initializeAdaptationRules();

    console.log('ReadLens: AdaptiveEngine initialized');
  }

  /**
   * Initialize adaptation rules
   */
  initializeAdaptationRules() {
    // Rule: If user consistently uses bionic reading, increase intensity
    this.addRule({
      name: 'bionic_intensity_optimization',
      condition: () => {
        const usage = this.tracker.getFeatureUsage('bionic');
        return usage && usage.totalEnables > 5 && usage.averageDuration > 60000; // 1 min avg
      },
      action: () => {
        const history = this.tracker.getSettingHistory('bionic', 'intensity');
        if (history && history.preferredValue) {
          return {
            feature: 'bionic',
            setting: 'intensity',
            value: history.preferredValue,
            confidence: this.calculateConfidence('bionic', 'intensity')
          };
        }
        return null;
      }
    });

    // Rule: If user frequently adjusts spacing, learn optimal values
    this.addRule({
      name: 'spacing_optimization',
      condition: () => {
        const history = this.tracker.getSettingHistory('spacing', 'letterSpacing');
        return history && history.adjustmentCount > 3;
      },
      action: () => {
        const settings = ['letterSpacing', 'wordSpacing', 'lineHeight'];
        const recommendations = {};

        for (const setting of settings) {
          const history = this.tracker.getSettingHistory('spacing', setting);
          if (history && history.preferredValue) {
            recommendations[setting] = {
              value: history.preferredValue,
              confidence: this.calculateConfidence('spacing', setting)
            };
          }
        }

        return recommendations;
      }
    });

    // Rule: Detect reading speed and suggest appropriate features
    this.addRule({
      name: 'reading_speed_adaptation',
      condition: () => {
        const speedEvents = this.tracker.getEventsByType('reading_speed', 10);
        return speedEvents.length >= 3;
      },
      action: () => {
        const speedEvents = this.tracker.getEventsByType('reading_speed', 10);
        const avgWpm = speedEvents.reduce((sum, e) => sum + e.data.wpm, 0) / speedEvents.length;

        // Suggest bionic reading for slower readers (<250 wpm)
        if (avgWpm < 250) {
          return {
            suggestion: 'bionic',
            reason: 'Your reading speed suggests bionic reading may help',
            confidence: 0.8
          };
        }

        return null;
      }
    });

    // Rule: If user rarely scrolls past 50%, suggest focus mode
    this.addRule({
      name: 'engagement_based_focus',
      condition: () => {
        const scrollEvents = this.tracker.getEventsByType('scroll_milestone', 20);
        const reachedEnd = scrollEvents.filter(e => e.data.depth >= 75).length;
        return scrollEvents.length > 5 && reachedEnd < scrollEvents.length * 0.3;
      },
      action: () => {
        return {
          suggestion: 'focus',
          reason: 'Focus mode may help you complete articles',
          confidence: 0.7
        };
      }
    });

    // Rule: Time of day preferences
    this.addRule({
      name: 'time_based_preferences',
      condition: () => {
        return true; // Always check
      },
      action: () => {
        const hour = new Date().getHours();

        // Evening/night reading (6 PM - 6 AM) - suggest dyslexia mode (softer fonts)
        if (hour >= 18 || hour < 6) {
          return {
            suggestion: 'dyslexia',
            reason: 'Dyslexia mode may be easier on your eyes in the evening',
            confidence: 0.6
          };
        }

        return null;
      }
    });
  }

  /**
   * Add an adaptation rule
   * @param {Object} rule - Rule object with name, condition, action
   */
  addRule(rule) {
    if (!rule.name || !rule.condition || !rule.action) {
      console.warn('ReadLens: Invalid adaptation rule');
      return;
    }

    this.adaptationRules.push(rule);
  }

  /**
   * Calculate confidence score for a setting
   * @param {string} feature - Feature name
   * @param {string} setting - Setting name
   * @returns {number} Confidence score (0-1)
   */
  calculateConfidence(feature, setting) {
    const history = this.tracker.getSettingHistory(feature, setting);

    if (!history) return 0;

    // Factors that increase confidence:
    // 1. Number of adjustments (more = higher confidence)
    // 2. Consistency of values (less variance = higher confidence)
    // 3. Recent usage (more recent = higher confidence)

    const adjustmentFactor = Math.min(history.adjustmentCount / 10, 1);

    // Calculate variance for numeric values
    let consistencyFactor = 1;
    if (history.values.length > 1) {
      const values = history.values.map(v => v.value).filter(v => typeof v === 'number');

      if (values.length > 1) {
        const mean = values.reduce((a, b) => a + b) / values.length;
        const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);

        // Lower standard deviation = higher consistency
        // Protect against division by zero
        if (mean !== 0) {
          consistencyFactor = Math.max(0, 1 - (stdDev / Math.abs(mean)));
        } else {
          // If mean is 0, base consistency only on variance
          consistencyFactor = Math.max(0, 1 - stdDev);
        }
      }
    }

    // Recency factor (last adjustment within 7 days)
    const lastValue = history.values[history.values.length - 1];
    const daysSinceLastAdjustment = (Date.now() - lastValue.timestamp) / (1000 * 60 * 60 * 24);
    const recencyFactor = Math.max(0, 1 - (daysSinceLastAdjustment / 7));

    // Weighted average
    const confidence = (
      adjustmentFactor * 0.4 +
      consistencyFactor * 0.4 +
      recencyFactor * 0.2
    );

    return Math.min(confidence, 1);
  }

  /**
   * Learn from current behavior data
   */
  learn() {
    if (!this.enabled) return;

    console.log('ReadLens: Learning from user behavior...');

    // Update preferred features based on usage
    this.updatePreferredFeatures();

    // Learn optimal settings
    this.learnOptimalSettings();

    // Update user profile
    this.updateUserProfile();

    // Store confidence scores
    this.updateConfidenceScores();

    console.log('ReadLens: Learning complete');
  }

  /**
   * Update preferred features based on usage
   */
  updatePreferredFeatures() {
    const featureUsage = this.tracker.getFeatureUsage();

    featureUsage.forEach((stats, feature) => {
      // Consider a feature "preferred" if:
      // 1. Used more than 3 times
      // 2. Average duration > 30 seconds
      // 3. Used recently (within last 7 days)

      const daysSinceLastUse = (Date.now() - stats.lastUsed) / (1000 * 60 * 60 * 24);

      if (stats.totalEnables >= 3 &&
          stats.averageDuration > 30000 &&
          daysSinceLastUse < 7) {
        this.userProfile.preferredFeatures.add(feature);
      } else if (daysSinceLastUse > 14) {
        // Remove if not used in 14 days
        this.userProfile.preferredFeatures.delete(feature);
      }
    });
  }

  /**
   * Learn optimal settings for each feature
   */
  learnOptimalSettings() {
    const features = ['bionic', 'spacing', 'dyslexia', 'ruler', 'focus'];

    for (const feature of features) {
      // Get all settings for this feature
      const settings = this.getFeatureSettings(feature);

      for (const setting of settings) {
        const preferred = this.tracker.getPreferredSetting(feature, setting);
        const confidence = this.calculateConfidence(feature, setting);

        if (preferred !== null && confidence >= this.confidenceThreshold) {
          this.userProfile.optimalSettings.set(`${feature}.${setting}`, {
            value: preferred,
            confidence
          });
        }
      }
    }
  }

  /**
   * Get settings for a feature
   * @param {string} feature - Feature name
   * @returns {Array<string>} Setting names
   */
  getFeatureSettings(feature) {
    const settingsMap = {
      bionic: ['intensity'],
      spacing: ['letterSpacing', 'wordSpacing', 'lineHeight', 'paragraphSpacing'],
      dyslexia: ['fontSize', 'lineHeight'],
      ruler: ['mode'],
      focus: ['intensity']
    };

    return settingsMap[feature] || [];
  }

  /**
   * Update user reading profile
   */
  updateUserProfile() {
    // Analyze reading speed
    const speedEvents = this.tracker.getEventsByType('reading_speed', 20);

    if (speedEvents.length > 0) {
      const speeds = speedEvents.map(e => e.data.wpm);
      const avgSpeed = speeds.reduce((a, b) => a + b) / speeds.length;

      this.userProfile.readingPatterns.averageWpm = Math.round(avgSpeed);
      this.userProfile.readingPatterns.speedCategory = this.categorizeReadingSpeed(avgSpeed);
    }

    // Analyze scroll behavior
    const scrollEvents = this.tracker.getEventsByType('scroll_milestone');

    if (scrollEvents.length > 0) {
      const completionRate = scrollEvents.filter(e => e.data.depth >= 75).length / scrollEvents.length;
      this.userProfile.readingPatterns.completionRate = completionRate;
    }

    // Analyze time of day preferences
    const events = this.tracker.events;
    const hourCounts = {};

    events.forEach(event => {
      const hour = new Date(event.timestamp).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });

    const mostActiveHour = Object.keys(hourCounts).reduce((a, b) =>
      hourCounts[a] > hourCounts[b] ? a : b, 0
    );

    this.userProfile.readingPatterns.mostActiveHour = parseInt(mostActiveHour);
  }

  /**
   * Categorize reading speed
   * @param {number} wpm - Words per minute
   * @returns {string} Category
   */
  categorizeReadingSpeed(wpm) {
    if (wpm < 200) return 'slow';
    if (wpm < 300) return 'average';
    if (wpm < 400) return 'fast';
    return 'very_fast';
  }

  /**
   * Update confidence scores for all learned settings
   */
  updateConfidenceScores() {
    this.userProfile.optimalSettings.forEach((data, key) => {
      const [feature, setting] = key.split('.');
      const confidence = this.calculateConfidence(feature, setting);

      this.userProfile.confidenceScores.set(key, confidence);
    });
  }

  /**
   * Get recommendations based on learned behavior
   * @returns {Array<Object>} Recommendations
   */
  getRecommendations() {
    const recommendations = [];

    // Run all adaptation rules
    for (const rule of this.adaptationRules) {
      try {
        if (rule.condition()) {
          const result = rule.action();

          if (result) {
            recommendations.push({
              rule: rule.name,
              ...result
            });
          }
        }
      } catch (error) {
        console.warn(`ReadLens: Error in adaptation rule ${rule.name}:`, error);
      }
    }

    return recommendations;
  }

  /**
   * Get adaptive suggestions for initial setup
   * @returns {Object} Suggested configuration
   */
  getSuggestedConfig() {
    const config = {
      features: {},
      settings: {},
      confidence: {}
    };

    // Suggest enabling preferred features
    this.userProfile.preferredFeatures.forEach(feature => {
      config.features[feature] = { enabled: true };
    });

    // Suggest optimal settings
    this.userProfile.optimalSettings.forEach((data, key) => {
      const [feature, setting] = key.split('.');

      if (!config.settings[feature]) {
        config.settings[feature] = {};
      }

      config.settings[feature][setting] = data.value;
      config.confidence[key] = data.confidence;
    });

    return config;
  }

  /**
   * Apply learned settings (if confidence is high enough)
   * @returns {Object} Applied settings
   */
  applyLearnedSettings() {
    if (!this.enabled) return {};

    const appliedSettings = {};

    this.userProfile.optimalSettings.forEach((data, key) => {
      if (data.confidence >= this.confidenceThreshold) {
        const [feature, setting] = key.split('.');

        if (!appliedSettings[feature]) {
          appliedSettings[feature] = {};
        }

        appliedSettings[feature][setting] = data.value;

        console.log(`ReadLens: Auto-applied ${feature}.${setting} = ${data.value} (confidence: ${(data.confidence * 100).toFixed(0)}%)`);
      }
    });

    return appliedSettings;
  }

  /**
   * Get user profile summary
   * @returns {Object} Profile summary
   */
  getProfile() {
    return {
      preferredFeatures: Array.from(this.userProfile.preferredFeatures),
      optimalSettings: Object.fromEntries(this.userProfile.optimalSettings),
      readingPatterns: this.userProfile.readingPatterns,
      confidenceScores: Object.fromEntries(this.userProfile.confidenceScores),
      recommendations: this.getRecommendations()
    };
  }

  /**
   * Export learning data
   * @returns {Object} Exported data
   */
  exportLearningData() {
    return {
      userProfile: {
        preferredFeatures: Array.from(this.userProfile.preferredFeatures),
        optimalSettings: Object.fromEntries(this.userProfile.optimalSettings),
        readingPatterns: this.userProfile.readingPatterns,
        confidenceScores: Object.fromEntries(this.userProfile.confidenceScores)
      },
      adaptationRules: this.adaptationRules.map(r => r.name),
      learningRate: this.learningRate,
      confidenceThreshold: this.confidenceThreshold
    };
  }

  /**
   * Reset learning data
   */
  reset() {
    this.userProfile = {
      preferredFeatures: new Set(),
      optimalSettings: new Map(),
      readingPatterns: {},
      confidenceScores: new Map()
    };

    console.log('ReadLens: Learning data reset');
  }

  /**
   * Enable adaptive learning
   */
  enable() {
    this.enabled = true;
    console.log('ReadLens: Adaptive learning enabled');
  }

  /**
   * Disable adaptive learning
   */
  disable() {
    this.enabled = false;
    console.log('ReadLens: Adaptive learning disabled');
  }

  /**
   * Destroy adaptive engine
   */
  destroy() {
    this.enabled = false;
    this.adaptationRules = [];
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AdaptiveEngine;
}
