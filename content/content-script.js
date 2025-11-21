/**
 * ReadLens Main Content Script
 * Orchestrates all transformations and manages the extension lifecycle
 */

class ReadLensOrchestrator {
  constructor() {
    this.processors = {
      bionic: null,
      spacing: null,
      dyslexia: null,
      ruler: null,
      focus: null
    };

    this.config = null;
    this.observer = null;
    this.lazyLoader = null;
    this.cacheManager = null;
    this.taskScheduler = null;
    this.behaviorTracker = null;
    this.adaptiveEngine = null;
    this.themeManager = null;
    this.speedReader = null;
    this.textToSpeech = null;
    this.isActive = false;
    this.performanceMonitor = new PerformanceMonitor();
    this.analyzer = new DOMAnalyzer();
    this.mainContent = null;
    this.styleManager = null;

    // Bionic reading highlights
    this.bionicHighlight = null;
  }

  /**
   * Initialize ReadLens
   */
  async initialize() {
    try {
      console.log('ReadLens: Initializing...');

      // Load configuration
      this.config = await this.loadConfiguration();

      // Check if extension is enabled globally
      if (!this.config.enabled) {
        console.log('ReadLens: Extension is disabled globally');
        return;
      }

      // Check if disabled for this domain
      if (this.isDisabledForDomain()) {
        console.log('ReadLens: Disabled for', window.location.hostname);
        return;
      }

      // Initialize StyleManager first (provides CSS variable infrastructure)
      this.styleManager = new StyleManager();
      this.styleManager.initialize();

      // Initialize CacheManager for transform result caching
      this.cacheManager = new CacheManager({
        maxCacheSize: 1000,
        ttl: 300000 // 5 minutes
      });

      // Initialize TaskScheduler for priority-based task execution
      this.taskScheduler = new TaskScheduler({
        maxIdleDeadline: 50,
        idleTimeout: 2000
      });

      // Initialize LazyLoader for progressive content loading
      this.lazyLoader = new LazyLoader({
        rootMargin: '500px', // Load content 500px before viewport
        threshold: 0.01
      });
      this.lazyLoader.initialize();

      // Initialize BehaviorTracker for adaptive learning
      this.behaviorTracker = new BehaviorTracker({
        enabled: this.config.adaptive?.enabled || false,
        maxEvents: 1000
      });
      await this.behaviorTracker.loadPersistedData();

      // Initialize AdaptiveEngine
      this.adaptiveEngine = new AdaptiveEngine(this.behaviorTracker, {
        enabled: this.config.adaptive?.enabled || false,
        learningRate: this.config.adaptive?.learningRate || 0.1
      });

      // Learn from past behavior and apply learned settings
      if (this.config.adaptive?.enabled) {
        this.adaptiveEngine.learn();
        const learnedSettings = this.adaptiveEngine.applyLearnedSettings();

        // Merge learned settings with config (learned settings take precedence if confidence is high)
        this.mergeLearnedSettings(learnedSettings);
      }

      // Initialize processors based on enabled features
      await this.initializeProcessors();

      // Wait for DOM to be ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.run());
      } else {
        this.run();
      }

      // Listen for configuration changes
      this.setupMessageListener();

    } catch (error) {
      console.error('ReadLens initialization error:', error);
      this.reportError(error);
    }
  }

  /**
   * Load configuration from storage
   * @returns {Promise<Object>}
   */
  async loadConfiguration() {
    const defaults = {
      enabled: true,
      features: {
        bionic: { enabled: false, intensity: 0.5, method: 'bold' },
        spacing: {
          enabled: true,
          letterSpacing: 0.03,
          wordSpacing: 0.16,
          lineHeight: 1.5,
          paragraphSpacing: 1.2
        },
        dyslexia: { enabled: false },
        ruler: { enabled: false, mode: 'cursor' },
        focus: { enabled: false, intensity: 'medium' },
        theme: { enabled: false, currentTheme: 'system', autoSwitch: false },
        speedReader: {
          enabled: false,
          wpm: 300,
          position: 'center',
          fontSize: 48,
          highlightFocus: true,
          autoPlay: false
        },
        textToSpeech: {
          enabled: false,
          rate: 1.0,
          pitch: 1.0,
          volume: 1.0,
          voice: null,
          highlightCurrent: true
        }
      },
      disabledDomains: [],
      adaptive: { enabled: true, learningRate: 0.1 }
    };

    try {
      const stored = await chrome.storage.sync.get(defaults);
      return stored;
    } catch (error) {
      console.error('Error loading configuration:', error);
      return defaults;
    }
  }

  /**
   * Check if extension is disabled for current domain
   * @returns {boolean}
   */
  isDisabledForDomain() {
    const hostname = window.location.hostname;
    return this.config.disabledDomains?.includes(hostname) || false;
  }

  /**
   * Merge learned settings into config
   * @param {Object} learnedSettings - Settings learned by adaptive engine
   */
  mergeLearnedSettings(learnedSettings) {
    for (const [feature, settings] of Object.entries(learnedSettings)) {
      if (!this.config.features[feature]) {
        this.config.features[feature] = {};
      }

      for (const [setting, value] of Object.entries(settings)) {
        this.config.features[feature][setting] = value;
      }
    }
  }

  /**
   * Initialize processors based on enabled features
   */
  async initializeProcessors() {
    const { features } = this.config;

    // Theme Manager (initialize early - affects overall page appearance)
    if (features.theme?.enabled) {
      this.themeManager = new ThemeManager({
        enabled: true,
        theme: features.theme.currentTheme || 'system'
      });
      this.themeManager.initialize();

      // Enable auto-switch if configured
      if (features.theme.autoSwitch) {
        this.themeManager.enableAutoSwitch();
      }
    }

    // Bionic Reading
    if (features.bionic?.enabled) {
      this.processors.bionic = new BionicProcessor(features.bionic);
    }

    // Spacing (pass styleManager for CSS variable updates)
    if (features.spacing?.enabled) {
      this.processors.spacing = new SpacingTransformer(features.spacing, this.styleManager);
    }

    // Dyslexia Mode (pass styleManager for CSS variable updates)
    if (features.dyslexia?.enabled) {
      this.processors.dyslexia = new DyslexiaMode(features.dyslexia, this.styleManager);
    }

    // Reading Ruler
    if (features.ruler?.enabled) {
      this.processors.ruler = new ReadingRuler(features.ruler);
    }

    // Focus Mode
    if (features.focus?.enabled) {
      this.processors.focus = new DistractionReducer();
    }

    // Speed Reader (always initialize - triggered on demand)
    if (!this.speedReader) {
      this.speedReader = new SpeedReader(features.speedReader || {});
      this.speedReader.initialize();
    } else {
      this.speedReader.updateConfig(features.speedReader || {});
    }

    // Text-to-Speech (always initialize - triggered on demand)
    if (!this.textToSpeech) {
      this.textToSpeech = new TextToSpeech(features.textToSpeech || {});
      this.textToSpeech.initialize();
    } else {
      this.textToSpeech.updateConfig(features.textToSpeech || {});
    }
  }

  /**
   * Run the main transformation pipeline
   */
  async run() {
    this.performanceMonitor.start('total_transformation');

    try {
      // Phase 1: Identify main content
      this.performanceMonitor.start('content_identification');
      this.mainContent = this.analyzer.identifyMainContent();
      this.performanceMonitor.end('content_identification');

      if (!this.mainContent) {
        console.log('ReadLens: No main content identified');
        return;
      }

      console.log('ReadLens: Main content identified:', this.mainContent.tagName);

      // Phase 2: Apply transformations in priority order
      await this.applyTransformations(this.mainContent);

      // Phase 3: Set up dynamic content observer
      this.setupMutationObserver(this.mainContent);

      // Phase 4: Initialize adaptive learning (if enabled)
      if (this.config.adaptive?.enabled) {
        // Will be implemented in later phase
        console.log('ReadLens: Adaptive learning pending implementation');
      }

      this.isActive = true;
      console.log('ReadLens: Successfully initialized');

      // Log stats after a delay (once lazy loading and task processing have had time to work)
      setTimeout(() => {
        if (this.cacheManager) {
          this.cacheManager.logStats();
        }
        if (this.taskScheduler) {
          this.taskScheduler.logStats();
        }
      }, 5000);

    } catch (error) {
      console.error('ReadLens run error:', error);
      this.reportError(error);
    } finally {
      this.performanceMonitor.end('total_transformation');
      this.performanceMonitor.report();
    }
  }

  /**
   * Apply all enabled transformations
   * @param {HTMLElement} mainContent
   */
  async applyTransformations(mainContent) {
    // 0. Theme (CSS-only, affects overall page appearance)
    if (this.themeManager) {
      this.performanceMonitor.start('theme');
      this.themeManager.applyToContent(mainContent);
      this.performanceMonitor.end('theme');
    }

    // 1. Spacing (CSS-only, instant)
    if (this.processors.spacing) {
      this.performanceMonitor.start('spacing');
      this.processors.spacing.applyToContent(mainContent);
      this.performanceMonitor.end('spacing');
    }

    // 2. Dyslexia mode (font loading + CSS)
    if (this.processors.dyslexia) {
      this.performanceMonitor.start('dyslexia');
      await this.processors.dyslexia.enable();
      this.performanceMonitor.end('dyslexia');
    }

    // 3. Bionic reading (DOM analysis + highlight creation)
    if (this.processors.bionic) {
      this.performanceMonitor.start('bionic');
      await this.applyBionicReading(mainContent);
      this.performanceMonitor.end('bionic');
    }

    // 4. Focus mode
    if (this.processors.focus) {
      this.performanceMonitor.start('focus');
      await this.processors.focus.enableFocusMode(this.config.features.focus.intensity);
      this.performanceMonitor.end('focus');
    }

    // 5. Reading ruler
    if (this.processors.ruler) {
      this.performanceMonitor.start('ruler');
      this.processors.ruler.enable();
      this.performanceMonitor.end('ruler');
    }
  }

  /**
   * Apply bionic reading transformation
   * @param {HTMLElement} mainContent
   */
  async applyBionicReading(mainContent) {
    // Find all text nodes
    const textNodes = this.findTextNodes(mainContent);

    if (textNodes.length === 0) {
      console.log('ReadLens: No text nodes found for bionic reading');
      return;
    }

    console.log(`ReadLens: Processing ${textNodes.length} text nodes`);

    // Initialize worker
    this.processors.bionic.initializeWorker();

    // Separate nodes by visibility using LazyLoader
    const nodesByParent = this.groupTextNodesByParent(textNodes);
    const { visible: visibleParents, invisible: invisibleParents } =
      this.lazyLoader.categorizeElements(Array.from(nodesByParent.keys()));

    // Process visible content with CRITICAL priority (immediate)
    const visibleNodes = visibleParents.flatMap(parent => nodesByParent.get(parent));
    if (visibleNodes.length > 0) {
      this.taskScheduler.addTask(
        async () => {
          const visibleRanges = await this.processBionicBatchAsync(visibleNodes);
          this.applyBionicHighlights(visibleRanges);
        },
        this.taskScheduler.PRIORITY.CRITICAL,
        { type: 'bionic', location: 'visible', nodes: visibleNodes.length }
      );
    }

    // Queue invisible content for lazy loading with NORMAL/LOW priority
    for (const parent of invisibleParents) {
      const nodes = nodesByParent.get(parent);

      // Use LazyLoader to detect when parent becomes visible
      this.lazyLoader.observe(parent, async () => {
        // When it becomes visible, add as HIGH priority task
        this.taskScheduler.addTask(
          async () => {
            const ranges = await this.processBionicBatchAsync(nodes);
            this.applyBionicHighlights(ranges);
          },
          this.taskScheduler.PRIORITY.HIGH,
          { type: 'bionic', location: 'lazy-loaded', nodes: nodes.length }
        );
      });
    }
  }

  /**
   * Find all text nodes suitable for transformation
   * @param {HTMLElement} root
   * @returns {Array<Text>}
   */
  findTextNodes(root) {
    const textNodes = [];
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip empty nodes
          if (!node.textContent.trim()) {
            return NodeFilter.FILTER_REJECT;
          }

          const parent = node.parentElement;
          if (!parent) {
            return NodeFilter.FILTER_REJECT;
          }

          // Skip unwanted elements
          if (this.analyzer.shouldExclude(parent)) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node);
    }

    return textNodes;
  }

  /**
   * Group text nodes by their parent elements for efficient lazy loading
   * @param {Array<Text>} textNodes
   * @returns {Map<HTMLElement, Array<Text>>}
   */
  groupTextNodesByParent(textNodes) {
    const nodesByParent = new Map();

    for (const node of textNodes) {
      const parent = node.parentElement;
      if (!parent) continue;

      if (!nodesByParent.has(parent)) {
        nodesByParent.set(parent, []);
      }

      nodesByParent.get(parent).push(node);
    }

    return nodesByParent;
  }

  /**
   * Process a batch of text nodes for bionic reading (sync - kept for fallback)
   * @param {Array<Text>} textNodes
   * @returns {Array<StaticRange>}
   */
  processBionicBatch(textNodes) {
    const allRanges = [];

    for (const node of textNodes) {
      try {
        const ranges = this.processors.bionic.processTextNode(node);
        allRanges.push(...ranges);
      } catch (error) {
        console.warn('Error processing text node:', error);
      }
    }

    return allRanges;
  }

  /**
   * Process a batch of text nodes asynchronously using Web Worker
   * @param {Array<Text>} textNodes
   * @returns {Promise<Array<StaticRange>>}
   */
  async processBionicBatchAsync(textNodes) {
    if (textNodes.length === 0) return [];

    try {
      // Check cache first
      const uncachedNodes = [];
      const allResults = [];

      for (let i = 0; i < textNodes.length; i++) {
        const node = textNodes[i];
        const text = node.textContent;

        // Try to get from cache by text content
        const cached = this.cacheManager.getBionicResultsByText(text);

        if (cached) {
          // Use cached result
          allResults[i] = cached;
        } else {
          // Need to process this node
          uncachedNodes.push({ node, index: i });
        }
      }

      // Process uncached nodes if any
      if (uncachedNodes.length > 0) {
        const nodesToProcess = uncachedNodes.map(item => item.node);
        const freshResults = await this.processors.bionic.processTextNodesAsync(nodesToProcess);

        // Store in cache and merge with cached results
        for (let i = 0; i < uncachedNodes.length; i++) {
          const { node, index } = uncachedNodes[i];
          const result = freshResults[i];

          // Cache by text content for reuse
          this.cacheManager.setBionicResultsByText(node.textContent, result);

          // Cache by node reference
          this.cacheManager.setBionicResults(node, result);

          allResults[index] = result;
        }
      }

      // Create ranges from all results (cached + fresh)
      const ranges = this.processors.bionic.createRangesFromResults(textNodes, allResults);

      return ranges;
    } catch (error) {
      console.warn('Error in async bionic processing, falling back to sync:', error);
      return this.processBionicBatch(textNodes);
    }
  }

  /**
   * Apply bionic highlights using Custom Highlight API
   * @param {Array<StaticRange>} ranges
   */
  applyBionicHighlights(ranges) {
    if (ranges.length === 0) return;

    try {
      // Check if Custom Highlight API is supported
      if (typeof CSS === 'undefined' || !CSS.highlights) {
        console.warn('Custom Highlight API not supported, using fallback');
        this.applyBionicFallback();
        return;
      }

      // Create or update highlight
      if (!this.bionicHighlight) {
        this.bionicHighlight = new Highlight();
        CSS.highlights.set('bionic-emphasis', this.bionicHighlight);
      } else {
        // Clear old ranges to prevent memory leak
        this.bionicHighlight.clear();
      }

      // Add new ranges to highlight
      for (const range of ranges) {
        this.bionicHighlight.add(range);
      }

      console.log(`ReadLens: Applied ${ranges.length} bionic highlights`);

    } catch (error) {
      console.error('Error applying bionic highlights:', error);
      this.applyBionicFallback();
    }
  }

  /**
   * Fallback bionic reading using DOM manipulation
   */
  applyBionicFallback() {
    if (this.mainContent && this.processors.bionic) {
      this.processors.bionic.applyBionicDOM(this.mainContent);
    }
  }

  /**
   * Set up MutationObserver for dynamic content
   * @param {HTMLElement} mainContent
   */
  setupMutationObserver(mainContent) {
    this.observer = new ObserverManager((mutations) => {
      this.handleDynamicContent(mutations);
    });

    this.observer.observe(mainContent);
  }

  /**
   * Handle dynamically added content
   * @param {Array<MutationRecord>} mutations
   */
  handleDynamicContent(mutations) {
    console.log('ReadLens: Detected content changes, re-applying transformations');

    const addedElements = this.observer.getAddedElements(mutations);

    for (const element of addedElements) {
      // Re-apply transformations to new content
      if (this.processors.spacing) {
        // Spacing is already applied via class, just ensure class exists
        if (element.classList) {
          element.classList.add('readlens-enhanced');
        }
      }

      if (this.processors.bionic) {
        // Re-apply bionic reading to new nodes
        const textNodes = this.findTextNodes(element);
        const ranges = this.processBionicBatch(textNodes);
        this.applyBionicHighlights(ranges);
      }
    }
  }

  /**
   * Set up message listener for popup/background communication
   */
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      // Handle async operations and ensure response is sent
      this.handleMessage(message, sender, sendResponse).catch(error => {
        console.error('Error in message handler:', error);
        sendResponse({ success: false, error: error.message });
      });
      return true; // Keep channel open for async response
    });
  }

  /**
   * Handle messages from popup or background
   * @param {Object} message
   * @param {Object} sender
   * @param {Function} sendResponse
   * @returns {Promise<void>}
   */
  async handleMessage(message, sender, sendResponse) {
    try {
      // Validate message
      if (!message || !message.type) {
        sendResponse({ success: false, error: 'Invalid message format' });
        return;
      }

      switch (message.type) {
        case 'feature_toggle':
          await this.handleFeatureToggle(message.feature, message.enabled);
          sendResponse({ success: true });
          break;

        case 'setting_change':
          await this.handleSettingChange(message.feature, message.setting, message.value);
          sendResponse({ success: true });
          break;

        case 'reload_config':
          await this.reloadConfiguration();
          sendResponse({ success: true });
          break;

        case 'launch_speed_reader':
          this.launchSpeedReader(message.text);
          sendResponse({ success: true });
          break;

        case 'launch_tts':
          this.launchTextToSpeech(message.text);
          sendResponse({ success: true });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown message type' });
          break;
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  /**
   * Handle feature toggle from popup
   * @param {string} feature
   * @param {boolean} enabled
   */
  async handleFeatureToggle(feature, enabled) {
    console.log(`ReadLens: Toggling ${feature} to ${enabled}`);

    // Track feature toggle behavior
    if (this.behaviorTracker) {
      this.behaviorTracker.trackFeatureToggle(feature, enabled);
    }

    this.config.features[feature].enabled = enabled;

    // Re-initialize and re-apply
    await this.initializeProcessors();

    if (this.mainContent) {
      await this.applyTransformations(this.mainContent);
    }
  }

  /**
   * Handle setting change from popup
   * @param {string} feature
   * @param {string} setting
   * @param {*} value
   */
  async handleSettingChange(feature, setting, value) {
    console.log(`ReadLens: Changing ${feature}.${setting} to ${value}`);

    const oldValue = this.config.features[feature][setting];

    // Track setting adjustment
    if (this.behaviorTracker) {
      this.behaviorTracker.trackSettingAdjustment(feature, setting, value, oldValue);
    }

    this.config.features[feature][setting] = value;

    // Handle theme changes
    if (feature === 'theme') {
      if (this.themeManager) {
        if (setting === 'currentTheme') {
          this.themeManager.setTheme(value);
        } else if (setting === 'autoSwitch') {
          this.themeManager.enableAutoSwitch(value);
        }
      }
      return;
    }

    // Update processor
    if (this.processors[feature]) {
      if (feature === 'spacing') {
        this.processors[feature].updateSettings({ [setting]: value });
      } else if (feature === 'bionic' && setting === 'intensity') {
        this.processors[feature].setIntensity(value);
        // Re-apply bionic reading
        if (this.mainContent) {
          await this.applyBionicReading(this.mainContent);
        }
      }
    }
  }

  /**
   * Launch speed reader with text
   * @param {string} text - Optional text to read (uses selected text or main content if not provided)
   */
  launchSpeedReader(text = null) {
    if (!this.speedReader) {
      console.warn('ReadLens: Speed reader not initialized');
      return;
    }

    let textToRead = text;

    // If no text provided, try to get selected text
    if (!textToRead) {
      const selection = window.getSelection();
      if (selection && selection.toString().trim().length > 0) {
        textToRead = selection.toString().trim();
      }
    }

    // If still no text, extract from main content
    if (!textToRead && this.mainContent) {
      textToRead = this.mainContent.innerText || this.mainContent.textContent;
    }

    // Fallback to entire body
    if (!textToRead) {
      textToRead = document.body.innerText || document.body.textContent;
    }

    if (!textToRead || textToRead.trim().length === 0) {
      console.warn('ReadLens: No text available for speed reading');
      return;
    }

    // Launch speed reader
    this.speedReader.show(textToRead);
    console.log('ReadLens: Speed reader launched with', textToRead.split(/\s+/).length, 'words');
  }

  /**
   * Launch text-to-speech with text
   * @param {string} text - Optional text to speak (uses selected text or main content if not provided)
   */
  launchTextToSpeech(text = null) {
    if (!this.textToSpeech) {
      console.warn('ReadLens: Text-to-Speech not initialized');
      return;
    }

    let textToSpeak = text;

    // If no text provided, try to get selected text
    if (!textToSpeak) {
      const selection = window.getSelection();
      if (selection && selection.toString().trim().length > 0) {
        textToSpeak = selection.toString().trim();
      }
    }

    // If still no text, extract from main content
    if (!textToSpeak && this.mainContent) {
      textToSpeak = this.mainContent.innerText || this.mainContent.textContent;
    }

    // Fallback to entire body
    if (!textToSpeak) {
      textToSpeak = document.body.innerText || document.body.textContent;
    }

    if (!textToSpeak || textToSpeak.trim().length === 0) {
      console.warn('ReadLens: No text available for TTS');
      return;
    }

    // Launch TTS
    this.textToSpeech.show(textToSpeak);
    console.log('ReadLens: Text-to-Speech launched with', textToSpeak.split(/\s+/).length, 'words');
  }

  /**
   * Reload configuration and re-apply transformations
   */
  async reloadConfiguration() {
    this.config = await this.loadConfiguration();
    await this.initializeProcessors();

    if (this.mainContent) {
      await this.applyTransformations(this.mainContent);
    }
  }

  /**
   * Report error to background service
   * @param {Error} error
   */
  reportError(error) {
    try {
      chrome.runtime.sendMessage({
        type: 'error_report',
        error: {
          message: error.message,
          stack: error.stack,
          url: window.location.href,
          timestamp: Date.now()
        }
      });
    } catch (e) {
      console.error('Failed to report error:', e);
    }
  }

  /**
   * Clean up resources
   */
  destroy() {
    // Disconnect observers
    if (this.observer) {
      this.observer.disconnect();
    }

    // Destroy LazyLoader (disconnect IntersectionObserver)
    if (this.lazyLoader) {
      this.lazyLoader.destroy();
      this.lazyLoader = null;
    }

    // Log stats and destroy managers
    if (this.cacheManager) {
      this.cacheManager.logStats();
      this.cacheManager.destroy();
      this.cacheManager = null;
    }

    if (this.taskScheduler) {
      this.taskScheduler.logStats();
      this.taskScheduler.destroy();
      this.taskScheduler = null;
    }

    // Destroy adaptive learning components
    if (this.behaviorTracker) {
      this.behaviorTracker.destroy();
      this.behaviorTracker = null;
    }

    if (this.adaptiveEngine) {
      this.adaptiveEngine.destroy();
      this.adaptiveEngine = null;
    }

    // Clear bionic highlights
    if (this.bionicHighlight && CSS.highlights) {
      this.bionicHighlight.clear();
      CSS.highlights.delete('bionic-emphasis');
    }

    // Terminate worker
    if (this.processors.bionic?.worker) {
      this.processors.bionic.terminateWorker();
    }

    // Destroy StyleManager (removes stylesheets and CSS variables)
    if (this.styleManager) {
      this.styleManager.destroy();
      this.styleManager = null;
    }

    // Clear processor references
    this.processors = {};
    this.mainContent = null;

    this.isActive = false;
  }
}

// Initialize ReadLens when script loads
(function() {
  const readLens = new ReadLensOrchestrator();
  readLens.initialize();

  // Make available globally for debugging
  window.readLens = readLens;
})();
