# ReadLens Implementation Plan - Phase 3 & 4

**Focus:** Performance Optimization & Adaptive Learning
**Timeline:** 5-7 weeks
**Priority:** HIGH

---

## Phase 3: Performance Optimization (Weeks 1-3)

### Week 1: Profiling & Baseline

#### Day 1-2: Set Up Performance Testing

**Create performance test harness:**

```javascript
// tests/performance-test.js (new file)
class PerformanceTestSuite {
  constructor() {
    this.testSites = [
      { url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
        expectedWords: 3000, category: 'documentation' },
      { url: 'https://example.com',
        expectedWords: 500, category: 'simple' },
      // Add 20 more...
    ];
    this.results = [];
  }

  async runFullSuite() {
    console.log('🚀 Starting ReadLens Performance Test Suite\n');

    for (const site of this.testSites) {
      console.log(`Testing: ${site.url}`);
      const metrics = await this.testSite(site);
      this.results.push(metrics);
      this.displayResults(metrics);
    }

    this.generateReport();
  }

  async testSite(site) {
    // Navigate to site in test browser
    await this.navigateTo(site.url);

    // Measure transformation time
    const metrics = {
      url: site.url,
      category: site.category,
      wordCount: site.expectedWords,
      timing: {},
      memory: {},
      errors: []
    };

    // Measure each feature
    metrics.timing.spacing = await this.measureFeature('spacing');
    metrics.timing.bionic = await this.measureFeature('bionic');
    metrics.timing.dyslexia = await this.measureFeature('dyslexia');
    metrics.timing.total = Object.values(metrics.timing).reduce((a, b) => a + b, 0);

    // Measure memory
    metrics.memory.before = await this.measureMemory();
    await this.enableAllFeatures();
    metrics.memory.after = await this.measureMemory();
    metrics.memory.delta = metrics.memory.after - metrics.memory.before;

    return metrics;
  }

  generateReport() {
    // Create CSV report
    const csv = this.resultsToCSV(this.results);
    this.saveReport('performance-report.csv', csv);

    // Create summary
    const summary = this.calculateSummary(this.results);
    console.log('\n📊 Performance Summary:');
    console.log(`Average transformation time: ${summary.avgTime}ms`);
    console.log(`Memory overhead: ${summary.avgMemory}MB`);
    console.log(`Sites >100ms: ${summary.slowSites}/${this.testSites.length}`);
    console.log(`Failed sites: ${summary.failedSites}/${this.testSites.length}`);
  }
}

// Run tests
const suite = new PerformanceTestSuite();
suite.runFullSuite();
```

**Create benchmark script:**

```bash
# tests/benchmark.sh
#!/bin/bash

echo "Running ReadLens Performance Benchmarks..."

# Run performance tests
node tests/performance-test.js

# Generate flamegraph
chrome-profiler --url "http://example.com" --extension "./readlens" --output flamegraph.html

# Run memory leak detection
chrome-leak-detector --url "http://example.com" --extension "./readlens"

echo "Benchmarks complete. Check performance-report.csv"
```

#### Day 3-5: Identify Bottlenecks

**Profile with Chrome DevTools:**

1. Load extension in Chrome
2. Open DevTools → Performance tab
3. Record transformation on heavy page
4. Identify:
   - Long tasks (>50ms)
   - Forced reflows
   - Memory allocations
   - Expensive functions

**Expected bottlenecks:**
- `findTextNodes()` - TreeWalker on large DOMs
- `processTextNode()` - Creating StaticRanges for every word
- `segmentWords()` - Regex on long text
- MutationObserver - Too many mutations

**Document findings:**

```markdown
# Bottleneck Analysis

## Critical Issues (>50ms)
1. BionicProcessor.processTextNode() - 120ms on 5000 text nodes
   - Root cause: Creating StaticRanges synchronously
   - Solution: Batch processing, Web Worker

2. DOMAnalyzer.findTextNodes() - 80ms on complex pages
   - Root cause: TreeWalker iterating entire DOM
   - Solution: Use IntersectionObserver, limit depth

3. SpacingTransformer.injectStyles() - 35ms
   - Root cause: DOM mutation, style recalc
   - Solution: Cache styles, use CSS variables

## Memory Issues
1. Bionic highlights never released - 15MB memory leak
   - Solution: Clear highlights on navigation

2. MutationObserver accumulates - 8MB leak over time
   - Solution: Disconnect and reconnect periodically
```

---

### Week 2: Core Optimizations

#### Optimization 1: Web Worker for Bionic Processing

**Create Web Worker:**

```javascript
// lib/bionic-worker-thread.js (new file)
// This runs in a separate thread

importScripts('text-segmenter.js');

const segmenter = new TextSegmenter();

self.onmessage = function(e) {
  const { texts, intensity } = e.data;
  const results = [];

  for (const text of texts) {
    const words = segmenter.getWords(text);
    const emphasized = [];

    for (const word of words) {
      const emphasisLength = Math.ceil(word.segment.length * intensity);
      emphasized.push({
        index: word.index,
        length: emphasisLength
      });
    }

    results.push(emphasized);
  }

  self.postMessage({ results });
};
```

**Update BionicProcessor to use worker:**

```javascript
// lib/bionic-processor.js
class BionicProcessor {
  constructor(config = {}) {
    this.intensity = config.intensity || 0.5;
    this.worker = new Worker(chrome.runtime.getURL('lib/bionic-worker-thread.js'));
    this.pendingRequests = new Map();
    this.requestId = 0;

    this.worker.onmessage = (e) => {
      const { requestId, results } = e.data;
      const resolve = this.pendingRequests.get(requestId);
      if (resolve) {
        resolve(results);
        this.pendingRequests.delete(requestId);
      }
    };
  }

  async processTextNodesAsync(textNodes) {
    const texts = textNodes.map(node => node.textContent);
    const requestId = this.requestId++;

    return new Promise((resolve) => {
      this.pendingRequests.set(requestId, resolve);
      this.worker.postMessage({
        requestId,
        texts,
        intensity: this.intensity
      });
    });
  }

  // Convert worker results to StaticRanges on main thread
  createRangesFromResults(textNodes, results) {
    const ranges = [];

    for (let i = 0; i < textNodes.length; i++) {
      const node = textNodes[i];
      const emphasized = results[i];

      for (const { index, length } of emphasized) {
        try {
          const range = new StaticRange({
            startContainer: node,
            startOffset: index,
            endContainer: node,
            endOffset: index + length
          });
          ranges.push(range);
        } catch (e) {
          // Skip invalid ranges
        }
      }
    }

    return ranges;
  }
}
```

**Expected improvement:** 120ms → 40ms (65% faster)

#### Optimization 2: IntersectionObserver for Lazy Processing

**Update content-script.js:**

```javascript
class ReadLensOrchestrator {
  applyBionicReading(mainContent) {
    const textNodes = this.findTextNodes(mainContent);

    // Create intersection observer
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleNodes = entries
          .filter(entry => entry.isIntersecting)
          .map(entry => entry.target.__textNodes)
          .flat();

        this.processBionicBatchAsync(visibleNodes);
      },
      {
        rootMargin: '500px' // Process slightly before visible
      }
    );

    // Group text nodes by parent element
    const grouped = this.groupByParent(textNodes);

    for (const [parent, nodes] of grouped) {
      parent.__textNodes = nodes;
      observer.observe(parent);
    }

    this.bionicObserver = observer;
  }

  groupByParent(textNodes) {
    const groups = new Map();

    for (const node of textNodes) {
      const parent = node.parentElement;
      if (!groups.has(parent)) {
        groups.set(parent, []);
      }
      groups.get(parent).push(node);
    }

    return groups;
  }

  async processBionicBatchAsync(textNodes) {
    if (textNodes.length === 0) return;

    // Process in worker
    const results = await this.processors.bionic.processTextNodesAsync(textNodes);

    // Create ranges on main thread
    const ranges = this.processors.bionic.createRangesFromResults(textNodes, results);

    // Apply highlights
    this.applyBionicHighlights(ranges);
  }
}
```

**Expected improvement:** Only processes visible content, 80% reduction in initial work

#### Optimization 3: Batch DOM Operations

**Optimize style injection:**

```javascript
class StyleManager {
  constructor() {
    this.styles = new Map();
    this.cssVariables = new Map();
    this.masterStylesheet = null;
  }

  initialize() {
    // Create single stylesheet for all ReadLens styles
    this.masterStylesheet = document.createElement('style');
    this.masterStylesheet.id = 'readlens-master-styles';
    document.head.appendChild(this.masterStylesheet);

    // Initialize CSS variables for dynamic updates
    document.documentElement.style.setProperty('--readlens-letter-spacing', '0.03em');
    document.documentElement.style.setProperty('--readlens-word-spacing', '0.16em');
    document.documentElement.style.setProperty('--readlens-line-height', '1.5');
  }

  updateSpacing(letterSpacing, wordSpacing, lineHeight) {
    // Update CSS variables (no DOM mutation, just style recalc)
    document.documentElement.style.setProperty('--readlens-letter-spacing', `${letterSpacing}em`);
    document.documentElement.style.setProperty('--readlens-word-spacing', `${wordSpacing}em`);
    document.documentElement.style.setProperty('--readlens-line-height', lineHeight);
  }

  getStyles() {
    return `
      .readlens-enhanced {
        contain: layout style;
        letter-spacing: var(--readlens-letter-spacing);
        word-spacing: var(--readlens-word-spacing);
        line-height: var(--readlens-line-height);
      }
    `;
  }
}
```

**Expected improvement:** Instant updates without DOM mutations

#### Optimization 4: Memory Management

**Fix memory leaks:**

```javascript
class ReadLensOrchestrator {
  destroy() {
    // Clean up bionic highlights
    if (this.bionicHighlight && CSS.highlights) {
      this.bionicHighlight.clear();
      CSS.highlights.delete('bionic-emphasis');
    }

    // Disconnect observers
    if (this.observer) {
      this.observer.disconnect();
    }

    if (this.bionicObserver) {
      this.bionicObserver.disconnect();
    }

    // Terminate worker
    if (this.processors.bionic?.worker) {
      this.processors.bionic.worker.terminate();
    }

    // Clear references
    this.processors = null;
    this.mainContent = null;
  }

  // Auto-cleanup on navigation
  setupNavigationCleanup() {
    window.addEventListener('beforeunload', () => {
      this.destroy();
    });

    // For SPAs, use Navigation API or listen to history
    window.addEventListener('popstate', () => {
      this.destroy();
      this.initialize();
    });
  }
}
```

**Expected improvement:** 0 memory leaks, stable memory usage

---

### Week 3: Advanced Optimizations

#### Optimization 5: Caching & Memoization

**Cache processed results:**

```javascript
// lib/transform-cache.js (new file)
class TransformCache {
  constructor(maxSize = 100) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.hits = 0;
    this.misses = 0;
  }

  getCacheKey(url, feature, settings) {
    return `${url}:${feature}:${JSON.stringify(settings)}`;
  }

  get(url, feature, settings) {
    const key = this.getCacheKey(url, feature, settings);
    if (this.cache.has(key)) {
      this.hits++;
      return this.cache.get(key);
    }
    this.misses++;
    return null;
  }

  set(url, feature, settings, data) {
    const key = this.getCacheKey(url, feature, settings);

    // LRU eviction
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  clear() {
    this.cache.clear();
  }

  getStats() {
    return {
      size: this.cache.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: this.hits / (this.hits + this.misses)
    };
  }
}

// Use in content script
const cache = new TransformCache();

// Check cache before processing
const cached = cache.get(window.location.href, 'bionic', config);
if (cached) {
  applyBionicHighlights(cached.data);
} else {
  const ranges = await processBionicReading(mainContent);
  cache.set(window.location.href, 'bionic', config, ranges);
  applyBionicHighlights(ranges);
}
```

**Expected improvement:** Near-instant on repeated visits

#### Optimization 6: Progressive Enhancement

**Implement priority queue:**

```javascript
class TransformQueue {
  constructor() {
    this.queue = {
      critical: [], // Visible content
      high: [],     // Just off-screen
      normal: [],   // Further down
      low: []       // Far off-screen
    };
    this.processing = false;
  }

  add(task, priority = 'normal') {
    this.queue[priority].push(task);
    this.processNext();
  }

  async processNext() {
    if (this.processing) return;

    this.processing = true;

    // Process in priority order
    const priorities = ['critical', 'high', 'normal', 'low'];

    for (const priority of priorities) {
      while (this.queue[priority].length > 0) {
        const task = this.queue[priority].shift();

        // Yield to browser for smooth performance
        if (priority !== 'critical') {
          await this.yieldToMain();
        }

        await task();
      }
    }

    this.processing = false;
  }

  yieldToMain() {
    return new Promise(resolve => {
      if ('scheduler' in window && 'yield' in window.scheduler) {
        window.scheduler.yield().then(resolve);
      } else {
        setTimeout(resolve, 0);
      }
    });
  }
}

// Usage
const queue = new TransformQueue();

// Critical: visible content
queue.add(() => processBionicReading(visibleNodes), 'critical');

// High priority: about to be visible
queue.add(() => processBionicReading(nearbyNodes), 'high');

// Normal: everything else
queue.add(() => processBionicReading(distantNodes), 'normal');
```

**Expected improvement:** Perceived performance instant, total work distributed

---

## Phase 4: Adaptive Learning (Weeks 4-7)

### Week 4: Reading Pattern Tracking

#### Implementation: Scroll Velocity Tracking

```javascript
// content/adaptive-engine.js (new file)
class AdaptiveEngine {
  constructor() {
    this.scrollEvents = [];
    this.focusEvents = [];
    this.readingSessions = [];
    this.currentSession = null;
  }

  startSession() {
    this.currentSession = {
      startTime: Date.now(),
      url: window.location.href,
      scrollEvents: [],
      dwellTimes: [],
      reReads: 0,
      wordsRead: 0,
      features: this.getCurrentFeatures()
    };

    this.trackScrolling();
    this.trackFocus();
    this.trackReReading();
  }

  trackScrolling() {
    let lastScrollY = window.scrollY;
    let lastScrollTime = Date.now();

    window.addEventListener('scroll', this.throttle(() => {
      const now = Date.now();
      const scrollY = window.scrollY;
      const deltaY = scrollY - lastScrollY;
      const deltaT = now - lastScrollTime;

      // Calculate velocity (pixels per second)
      const velocity = Math.abs(deltaY) / (deltaT / 1000);

      this.currentSession.scrollEvents.push({
        timestamp: now,
        position: scrollY,
        velocity,
        direction: deltaY > 0 ? 'down' : 'up'
      });

      lastScrollY = scrollY;
      lastScrollTime = now;

      // Analyze in real-time
      this.analyzeScrollPattern();
    }, 100));
  }

  analyzeScrollPattern() {
    const recent = this.currentSession.scrollEvents.slice(-10);

    // Calculate average velocity
    const avgVelocity = recent.reduce((sum, e) => sum + e.velocity, 0) / recent.length;

    // Detect patterns
    if (avgVelocity < 50) {
      this.onSlowReading();
    } else if (avgVelocity > 500) {
      this.onSkimming();
    }

    // Detect re-reading (scrolling back up significantly)
    const backwardsScrolls = recent.filter(e => e.direction === 'up');
    if (backwardsScrolls.length > 5) {
      this.onReReading();
    }
  }

  trackFocus() {
    let focusStart = Date.now();

    window.addEventListener('blur', () => {
      const dwellTime = Date.now() - focusStart;
      this.currentSession.dwellTimes.push(dwellTime);
    });

    window.addEventListener('focus', () => {
      focusStart = Date.now();
    });
  }

  trackReReading() {
    let lastPosition = 0;

    setInterval(() => {
      const currentPosition = window.scrollY;

      // If scrolled back significantly, consider it re-reading
      if (currentPosition < lastPosition - 200) {
        this.currentSession.reReads++;
      }

      lastPosition = currentPosition;
    }, 2000);
  }

  onSlowReading() {
    console.log('🐌 Slow reading detected');

    // Store pattern
    this.recordPattern('slow_reading', {
      avgVelocity: this.getAvgVelocity(),
      currentSettings: this.getCurrentFeatures()
    });

    // Suggest increased spacing after 3 occurrences
    this.considerSuggestion('increase_spacing');
  }

  onSkimming() {
    console.log('⚡ Skimming detected');
    this.recordPattern('skimming');

    // Maybe suggest focus mode or reading ruler
    this.considerSuggestion('enable_ruler');
  }

  onReReading() {
    console.log('🔄 Re-reading detected');
    this.recordPattern('re_reading');

    // Suggest bionic reading for comprehension
    this.considerSuggestion('enable_bionic');
  }

  async recordPattern(pattern, data = {}) {
    const storage = await chrome.storage.local.get(['patterns']);
    const patterns = storage.patterns || {};

    const domain = new URL(window.location.href).hostname;

    if (!patterns[domain]) {
      patterns[domain] = {};
    }

    if (!patterns[domain][pattern]) {
      patterns[domain][pattern] = [];
    }

    patterns[domain][pattern].push({
      timestamp: Date.now(),
      ...data
    });

    await chrome.storage.local.set({ patterns });
  }

  async considerSuggestion(suggestionType) {
    const storage = await chrome.storage.local.get(['suggestions']);
    const suggestions = storage.suggestions || {};

    const domain = new URL(window.location.href).hostname;

    if (!suggestions[domain]) {
      suggestions[domain] = {};
    }

    if (!suggestions[domain][suggestionType]) {
      suggestions[domain][suggestionType] = 0;
    }

    suggestions[domain][suggestionType]++;

    // Show suggestion after 3 occurrences
    if (suggestions[domain][suggestionType] === 3) {
      this.showSuggestion(suggestionType);
    }

    await chrome.storage.local.set({ suggestions });
  }

  showSuggestion(suggestionType) {
    const suggestions = {
      increase_spacing: {
        title: 'Reading slowly?',
        message: 'Try increasing letter spacing to improve readability',
        action: 'Increase Spacing',
        setting: { letterSpacing: 0.05 }
      },
      enable_bionic: {
        title: 'Having trouble following?',
        message: 'Bionic reading can help with comprehension',
        action: 'Enable Bionic Reading',
        setting: { bionic: { enabled: true } }
      },
      enable_ruler: {
        title: 'Skimming too fast?',
        message: 'Reading ruler can help you focus',
        action: 'Enable Reading Ruler',
        setting: { ruler: { enabled: true, mode: 'cursor' } }
      }
    };

    const suggestion = suggestions[suggestionType];
    this.displaySuggestionUI(suggestion);
  }

  displaySuggestionUI(suggestion) {
    // Create non-intrusive toast notification
    const toast = document.createElement('div');
    toast.id = 'readlens-suggestion';
    toast.innerHTML = `
      <div style="
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: white;
        border: 2px solid #4F46E5;
        border-radius: 8px;
        padding: 16px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 320px;
        z-index: 999999;
        font-family: system-ui, sans-serif;
      ">
        <h3 style="margin: 0 0 8px 0; color: #4F46E5; font-size: 16px;">
          ${suggestion.title}
        </h3>
        <p style="margin: 0 0 12px 0; color: #374151; font-size: 14px;">
          ${suggestion.message}
        </p>
        <div style="display: flex; gap: 8px;">
          <button id="readlens-suggestion-apply" style="
            flex: 1;
            background: #4F46E5;
            color: white;
            border: none;
            border-radius: 4px;
            padding: 8px 12px;
            cursor: pointer;
            font-size: 14px;
          ">
            ${suggestion.action}
          </button>
          <button id="readlens-suggestion-dismiss" style="
            background: white;
            color: #6b7280;
            border: 1px solid #d1d5db;
            border-radius: 4px;
            padding: 8px 12px;
            cursor: pointer;
            font-size: 14px;
          ">
            Dismiss
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(toast);

    // Handle actions
    document.getElementById('readlens-suggestion-apply').onclick = () => {
      this.applySuggestion(suggestion.setting);
      toast.remove();
    };

    document.getElementById('readlens-suggestion-dismiss').onclick = () => {
      toast.remove();
    };

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 10000);
  }

  async applySuggestion(setting) {
    // Apply suggested setting
    const current = await chrome.storage.sync.get(['features']);

    // Merge suggestion into current settings
    const updated = { ...current.features, ...setting };

    await chrome.storage.sync.set({ features: updated });

    // Reload page to apply
    window.location.reload();
  }

  throttle(func, wait) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), wait);
    };
  }
}

// Initialize in content script
const adaptiveEngine = new AdaptiveEngine();
adaptiveEngine.startSession();
```

---

### Week 5-6: Per-Domain Learning

**Implementation coming in separate document...**

---

### Week 7: Analytics Dashboard

**Implementation coming in separate document...**

---

## Testing Strategy for Phase 3

### Automated Tests

```javascript
// tests/performance.test.js
describe('Performance', () => {
  test('bionic reading completes in <50ms on 1000 words', async () => {
    const start = performance.now();
    await applyBionicReading(mockContent1000Words);
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(50);
  });

  test('memory usage stays below 30MB', async () => {
    const before = performance.memory.usedJSHeapSize;
    await applyAllFeatures();
    const after = performance.memory.usedJSHeapSize;
    const delta = (after - before) / 1024 / 1024; // Convert to MB

    expect(delta).toBeLessThan(30);
  });

  test('no memory leaks on repeated application', async () => {
    const measurements = [];

    for (let i = 0; i < 10; i++) {
      await applyAllFeatures();
      cleanupFeatures();
      measurements.push(performance.memory.usedJSHeapSize);
    }

    // Memory should not grow continuously
    const trend = calculateTrend(measurements);
    expect(trend).toBeLessThan(1.1); // <10% growth
  });
});
```

---

## Success Criteria

### Phase 3 Complete When:
- ✅ 95% of sites transform in <50ms
- ✅ Memory usage <30MB
- ✅ No memory leaks detected
- ✅ 60fps scrolling maintained
- ✅ All tests passing

### Phase 4 Complete When:
- ✅ Adaptive engine tracking all metrics
- ✅ Suggestions shown appropriately
- ✅ Per-domain learning functional
- ✅ 40%+ users engage with suggestions
- ✅ Reading patterns improve over time

---

**Next:** Continue with detailed implementation for weeks 5-7...
