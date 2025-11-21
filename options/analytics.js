/**
 * Analytics Dashboard
 * Displays user behavior tracking data and adaptive learning insights
 */

class AnalyticsDashboard {
  constructor() {
    this.data = null;

    this.init();
  }

  async init() {
    // Load data from storage
    await this.loadData();

    // Render dashboard
    this.render();

    // Set up event listeners
    this.setupEventListeners();
  }

  async loadData() {
    try {
      const stored = await chrome.storage.local.get([
        'readlens_events',
        'readlens_feature_usage',
        'readlens_setting_adjustments',
        'readlens_session'
      ]);

      // Validate and sanitize stored data
      this.data = {
        events: Array.isArray(stored.readlens_events) ? stored.readlens_events : [],
        featureUsage: this.isPlainObject(stored.readlens_feature_usage) ? stored.readlens_feature_usage : {},
        settingAdjustments: this.isPlainObject(stored.readlens_setting_adjustments) ? stored.readlens_setting_adjustments : {},
        session: this.isPlainObject(stored.readlens_session) ? stored.readlens_session : {}
      };

    } catch (error) {
      console.error('Failed to load analytics data:', error);
      this.data = {
        events: [],
        featureUsage: {},
        settingAdjustments: {},
        session: {}
      };
    }
  }

  /**
   * Check if value is a plain object (not null, array, or other type)
   * @param {*} value
   * @returns {boolean}
   */
  isPlainObject(value) {
    return value !== null &&
           typeof value === 'object' &&
           !Array.isArray(value) &&
           Object.prototype.toString.call(value) === '[object Object]';
  }

  render() {
    this.renderStats();
    this.renderFeatureUsage();
    this.renderLearnedPreferences();
    this.renderReadingPatterns();
    this.renderRecommendations();
  }

  renderStats() {
    const statsGrid = document.getElementById('statsGrid');

    // Calculate stats
    const totalEvents = this.data.events.length;
    const featuresUsed = Object.keys(this.data.featureUsage).length;
    const totalEnables = Object.values(this.data.featureUsage)
      .reduce((sum, f) => sum + (f.totalEnables || 0), 0);

    const settingsAdjusted = Object.keys(this.data.settingAdjustments).length;

    const stats = [
      {
        label: 'Total Events',
        value: totalEvents.toLocaleString(),
        detail: 'Tracked interactions'
      },
      {
        label: 'Features Used',
        value: featuresUsed,
        detail: 'Different features'
      },
      {
        label: 'Feature Activations',
        value: totalEnables,
        detail: 'Total toggles'
      },
      {
        label: 'Settings Adjusted',
        value: settingsAdjusted,
        detail: 'Personalized values'
      }
    ];

    statsGrid.innerHTML = stats.map(stat => `
      <div class="stat-card">
        <div class="stat-label">${stat.label}</div>
        <div class="stat-value">${stat.value}</div>
        <div class="stat-detail">${stat.detail}</div>
      </div>
    `).join('');
  }

  renderFeatureUsage() {
    const container = document.getElementById('featureUsage');

    if (Object.keys(this.data.featureUsage).length === 0) {
      return; // Keep empty state
    }

    const featureItems = Object.entries(this.data.featureUsage)
      .sort((a, b) => b[1].totalEnables - a[1].totalEnables)
      .map(([feature, stats]) => {
        const avgMinutes = ((stats.averageDuration || 0) / 60000).toFixed(1);
        const confidence = this.calculateUsageConfidence(stats);

        return `
          <div class="feature-item">
            <div style="flex: 1;">
              <div class="feature-name">${feature}</div>
              <div class="confidence-bar">
                <div class="confidence-fill" style="width: ${confidence * 100}%"></div>
              </div>
            </div>
            <div class="feature-stats">
              <span>${stats.totalEnables} uses</span>
              <span>${avgMinutes} min avg</span>
              <span class="badge badge-${this.getConfidenceBadge(confidence)}">${(confidence * 100).toFixed(0)}% confidence</span>
            </div>
          </div>
        `;
      }).join('');

    container.innerHTML = featureItems;
  }

  calculateUsageConfidence(stats) {
    const enableFactor = Math.min(stats.totalEnables / 5, 1);
    const durationFactor = Math.min((stats.averageDuration || 0) / 60000 / 5, 1);
    const recencyFactor = this.getRecencyFactor(stats.lastUsed);

    return (enableFactor * 0.4 + durationFactor * 0.3 + recencyFactor * 0.3);
  }

  getRecencyFactor(timestamp) {
    if (!timestamp) return 0;

    const daysSince = (Date.now() - timestamp) / (1000 * 60 * 60 * 24);
    return Math.max(0, 1 - (daysSince / 7));
  }

  getConfidenceBadge(confidence) {
    if (confidence >= 0.7) return 'high';
    if (confidence >= 0.4) return 'medium';
    return 'low';
  }

  renderLearnedPreferences() {
    const container = document.getElementById('learnedPreferences');

    if (Object.keys(this.data.settingAdjustments).length === 0) {
      return; // Keep empty state
    }

    const preferenceItems = Object.entries(this.data.settingAdjustments)
      .filter(([_, data]) => data.preferredValue !== null)
      .map(([key, data]) => {
        const [feature, setting] = key.split('.');
        const confidence = this.calculateSettingConfidence(data);

        return `
          <div class="pattern-item">
            <div>
              <div style="font-weight: 500; margin-bottom: 4px;">${feature} › ${setting}</div>
              <div style="font-size: 12px; color: #999;">${data.adjustmentCount} adjustments</div>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 600; color: #2196F3;">${this.formatValue(data.preferredValue)}</div>
              <div style="font-size: 12px; color: #999;">${(confidence * 100).toFixed(0)}% confidence</div>
            </div>
          </div>
        `;
      }).join('');

    if (preferenceItems) {
      container.innerHTML = preferenceItems;
    }
  }

  calculateSettingConfidence(data) {
    const adjustmentFactor = Math.min(data.adjustmentCount / 10, 1);

    // Calculate consistency
    const values = data.values || [];
    let consistencyFactor = 1;

    if (values.length > 1) {
      const numericValues = values
        .map(v => v.value)
        .filter(v => typeof v === 'number');

      if (numericValues.length > 1) {
        const mean = numericValues.reduce((a, b) => a + b) / numericValues.length;
        const variance = numericValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / numericValues.length;
        const stdDev = Math.sqrt(variance);

        consistencyFactor = mean > 0 ? Math.max(0, 1 - (stdDev / mean)) : 1;
      }
    }

    // Recency
    const lastValue = values[values.length - 1];
    const recencyFactor = lastValue ? this.getRecencyFactor(lastValue.timestamp) : 0;

    return (adjustmentFactor * 0.4 + consistencyFactor * 0.4 + recencyFactor * 0.2);
  }

  formatValue(value) {
    if (typeof value === 'number') {
      return value.toFixed(2);
    }
    return String(value);
  }

  renderReadingPatterns() {
    const container = document.getElementById('readingPatterns');

    // Extract reading speed events
    const speedEvents = this.data.events.filter(e => e.type === 'reading_speed');
    const scrollEvents = this.data.events.filter(e => e.type === 'scroll_milestone');

    if (speedEvents.length === 0 && scrollEvents.length === 0) {
      return; // Keep empty state
    }

    let patterns = '';

    // Average reading speed
    if (speedEvents.length > 0) {
      const avgWpm = speedEvents.reduce((sum, e) => sum + (e.data.wpm || 0), 0) / speedEvents.length;
      const category = this.categorizeReadingSpeed(avgWpm);

      patterns += `
        <div class="pattern-item">
          <span class="pattern-label">Average Reading Speed</span>
          <span class="pattern-value">${Math.round(avgWpm)} WPM (${category})</span>
        </div>
      `;
    }

    // Scroll completion rate
    if (scrollEvents.length > 0) {
      const completions = scrollEvents.filter(e => e.data.depth >= 75).length;
      const rate = (completions / scrollEvents.length * 100).toFixed(0);

      patterns += `
        <div class="pattern-item">
          <span class="pattern-label">Article Completion Rate</span>
          <span class="pattern-value">${rate}%</span>
        </div>
      `;
    }

    // Session info
    if (this.data.session.duration) {
      const minutes = Math.round(this.data.session.duration / 60000);

      patterns += `
        <div class="pattern-item">
          <span class="pattern-label">Current Session Duration</span>
          <span class="pattern-value">${minutes} minutes</span>
        </div>
      `;
    }

    if (patterns) {
      container.innerHTML = patterns;
    }
  }

  categorizeReadingSpeed(wpm) {
    if (wpm < 200) return 'slow';
    if (wpm < 300) return 'average';
    if (wpm < 400) return 'fast';
    return 'very fast';
  }

  renderRecommendations() {
    const container = document.getElementById('recommendations');

    // Generate recommendations based on data
    const recommendations = [];

    // Check if bionic reading might help slow readers
    const speedEvents = this.data.events.filter(e => e.type === 'reading_speed');
    if (speedEvents.length >= 3) {
      const avgWpm = speedEvents.reduce((sum, e) => sum + e.data.wpm, 0) / speedEvents.length;

      if (avgWpm < 250 && !this.data.featureUsage.bionic) {
        recommendations.push({
          title: 'Try Bionic Reading',
          reason: 'Your reading speed suggests bionic reading may help improve comprehension',
          confidence: 0.8
        });
      }
    }

    // Check engagement and suggest focus mode
    const scrollEvents = this.data.events.filter(e => e.type === 'scroll_milestone');
    if (scrollEvents.length > 5) {
      const completions = scrollEvents.filter(e => e.data.depth >= 75).length;
      const rate = completions / scrollEvents.length;

      if (rate < 0.3 && !this.data.featureUsage.focus) {
        recommendations.push({
          title: 'Enable Focus Mode',
          reason: 'Focus mode may help you complete more articles by reducing distractions',
          confidence: 0.7
        });
      }
    }

    // Time-based recommendations
    const hour = new Date().getHours();
    if ((hour >= 18 || hour < 6) && !this.data.featureUsage.dyslexia) {
      recommendations.push({
        title: 'Try Dyslexia Mode for Evening Reading',
        reason: 'The larger, clearer fonts may be easier on your eyes at night',
        confidence: 0.6
      });
    }

    if (recommendations.length === 0) {
      return; // Keep empty state
    }

    const recommendationCards = recommendations.map(rec => `
      <div class="recommendation-card">
        <div class="recommendation-title">${rec.title}</div>
        <div class="recommendation-reason">${rec.reason}</div>
        <div class="recommendation-confidence">Confidence: ${(rec.confidence * 100).toFixed(0)}%</div>
      </div>
    `).join('');

    container.innerHTML = recommendationCards;
  }

  setupEventListeners() {
    document.getElementById('refreshBtn').addEventListener('click', () => this.refresh());
    document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
    document.getElementById('clearBtn').addEventListener('click', () => this.clearData());
  }

  async refresh() {
    await this.loadData();
    this.render();
  }

  exportData() {
    const exportData = {
      exported: new Date().toISOString(),
      ...this.data
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `readlens-analytics-${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
  }

  async clearData() {
    if (!confirm('Are you sure you want to clear all analytics data? This cannot be undone.')) {
      return;
    }

    try {
      await chrome.storage.local.remove([
        'readlens_events',
        'readlens_feature_usage',
        'readlens_setting_adjustments',
        'readlens_session'
      ]);

      alert('Analytics data cleared successfully!');
      await this.refresh();

    } catch (error) {
      console.error('Failed to clear data:', error);
      alert('Failed to clear data. Please try again.');
    }
  }
}

// Initialize dashboard
new AnalyticsDashboard();
