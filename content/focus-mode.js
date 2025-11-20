/**
 * Focus Mode (Distraction Reducer)
 * Dims or removes distracting elements to improve focus on main content
 */

class DistractionReducer {
  constructor() {
    this.distractorSelectors = [
      // Ads
      'iframe[src*="doubleclick"]',
      'iframe[src*="googlesyndication"]',
      '[id*="ad-"]',
      '[id*="ads-"]',
      '[class*="advertisement"]',
      '[class*="ad-banner"]',
      '[class*="ad-container"]',
      '[class*="sponsored"]',
      '[data-ad]',
      '[data-advertisement]',

      // Popups & overlays
      '[class*="modal"]',
      '[class*="popup"]',
      '[class*="overlay"]',
      '[role="dialog"]:not([aria-label*="cookie"])', // Keep cookie notices visible

      // Social media widgets
      '[class*="social-share"]',
      '[class*="share-buttons"]',
      '[class*="facebook-"]',
      '[class*="twitter-"]',
      '[class*="fb-"]',
      '.fb-like',
      '.twitter-timeline',

      // Sidebars (be careful - some have TOCs)
      'aside:not(:has(nav)):not(:has([class*="toc"])):not(:has([class*="table-of-contents"]))',
      '[class*="sidebar"]:not(:has([class*="toc"])):not(:has([class*="navigation"]))',

      // Related content that can be distracting
      '[class*="recommended"]',
      '[class*="related-posts"]',
      '[class*="you-may-like"]',

      // Comments sections (optional)
      '[class*="comments"]',
      '[id*="comments"]',
      '#disqus_thread'
    ];

    this.isEnabled = false;
    this.intensity = 'medium';
    this.hiddenElements = [];
    this.styleId = 'readlens-focus-mode';
  }

  /**
   * Enable focus mode
   * @param {string} intensity - 'light', 'medium', or 'aggressive'
   */
  async enableFocusMode(intensity = 'medium') {
    if (this.isEnabled) {
      this.disableFocusMode();
    }

    this.intensity = intensity;
    this.hiddenElements = [];

    // Find distracting elements
    const elements = this.findDistractors();

    console.log(`ReadLens: Found ${elements.length} potential distractors`);

    // Apply based on intensity
    switch (intensity) {
      case 'light':
        this.applyLightDimming(elements);
        break;

      case 'medium':
        this.applyMediumHiding(elements);
        break;

      case 'aggressive':
        this.applyAggressiveRemoval(elements);
        break;
    }

    // Expand main content
    this.expandMainContent();

    this.isEnabled = true;
    console.log(`ReadLens: Focus mode enabled (${intensity})`);
  }

  /**
   * Disable focus mode and restore elements
   */
  disableFocusMode() {
    if (!this.isEnabled) return;

    // Restore hidden elements
    for (const element of this.hiddenElements) {
      if (element.dataset.readlensOriginalDisplay) {
        element.style.display = element.dataset.readlensOriginalDisplay;
        delete element.dataset.readlensOriginalDisplay;
      }

      if (element.dataset.readlensOriginalVisibility) {
        element.style.visibility = element.dataset.readlensOriginalVisibility;
        delete element.dataset.readlensOriginalVisibility;
      }

      if (element.dataset.readlensOriginalOpacity) {
        element.style.opacity = element.dataset.readlensOriginalOpacity;
        delete element.dataset.readlensOriginalOpacity;
      }

      element.style.pointerEvents = '';
    }

    // Remove styles
    const style = document.getElementById(this.styleId);
    if (style) {
      style.remove();
    }

    this.hiddenElements = [];
    this.isEnabled = false;

    console.log('ReadLens: Focus mode disabled');
  }

  /**
   * Find distracting elements
   * @returns {Array<HTMLElement>}
   */
  findDistractors() {
    const selector = this.distractorSelectors.join(', ');
    const elements = document.querySelectorAll(selector);

    // Filter out false positives
    return Array.from(elements).filter(el => {
      // Don't hide if it's part of main content
      if (this.isPartOfMainContent(el)) {
        return false;
      }

      // Don't hide navigation (user needs it)
      if (el.closest('nav') || el.closest('[role="navigation"]')) {
        return false;
      }

      // Don't hide if user has interacted with it
      if (el.dataset.userInteracted === 'true') {
        return false;
      }

      // Don't hide essential cookie notices
      const text = el.textContent.toLowerCase();
      if (text.includes('cookie') && text.includes('accept')) {
        return false;
      }

      return true;
    });
  }

  /**
   * Check if element is part of main content
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  isPartOfMainContent(element) {
    const mainContent = document.querySelector('main, article, [role="main"]');
    if (!mainContent) return false;

    return mainContent.contains(element);
  }

  /**
   * Apply light dimming (just reduce opacity)
   * @param {Array<HTMLElement>} elements
   */
  applyLightDimming(elements) {
    for (const el of elements) {
      el.dataset.readlensOriginalOpacity = el.style.opacity || '1';
      el.style.opacity = '0.3';
      el.style.pointerEvents = 'none';
      this.hiddenElements.push(el);
    }
  }

  /**
   * Apply medium hiding (collapse but leave space)
   * @param {Array<HTMLElement>} elements
   */
  applyMediumHiding(elements) {
    for (const el of elements) {
      el.dataset.readlensOriginalVisibility = el.style.visibility || 'visible';
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
      this.hiddenElements.push(el);
    }
  }

  /**
   * Apply aggressive removal (remove from layout)
   * @param {Array<HTMLElement>} elements
   */
  applyAggressiveRemoval(elements) {
    for (const el of elements) {
      el.dataset.readlensOriginalDisplay = el.style.display || '';
      el.style.display = 'none';
      this.hiddenElements.push(el);
    }
  }

  /**
   * Expand main content to fill available space
   */
  expandMainContent() {
    let style = document.getElementById(this.styleId);

    if (!style) {
      style = document.createElement('style');
      style.id = this.styleId;
      document.head.appendChild(style);
    }

    style.textContent = `
      /* ReadLens Focus Mode */
      main,
      article,
      [role="main"] {
        max-width: 900px !important;
        margin-left: auto !important;
        margin-right: auto !important;
        padding: 20px !important;
      }

      /* Ensure content is readable */
      main *,
      article *,
      [role="main"] * {
        max-width: 100% !important;
      }

      /* Hide fixed/sticky elements that might be distracting */
      ${this.intensity === 'aggressive' ? `
        .sticky,
        .fixed,
        [style*="position: fixed"],
        [style*="position: sticky"] {
          display: none !important;
        }
      ` : ''}
    `;
  }

  /**
   * Update intensity and re-apply
   * @param {string} intensity
   */
  updateIntensity(intensity) {
    if (this.isEnabled) {
      this.disableFocusMode();
      this.enableFocusMode(intensity);
    } else {
      this.intensity = intensity;
    }
  }

  /**
   * Mark element as user-interacted to prevent hiding
   * @param {HTMLElement} element
   */
  markAsInteracted(element) {
    element.dataset.userInteracted = 'true';
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DistractionReducer;
}
