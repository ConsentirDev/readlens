/**
 * DOM Analyzer
 * Identifies main content areas in web pages for transformation
 */

class DOMAnalyzer {
  constructor() {
    // Semantic indicators for main content
    this.contentIndicators = [
      'content', 'post', 'article', 'entry', 'main',
      'primary', 'text', 'body', 'story'
    ];

    // Elements to avoid
    this.avoidSelectors = [
      'nav', 'header', 'footer', 'aside',
      '[role="navigation"]', '[role="banner"]',
      '[role="complementary"]', '[role="contentinfo"]',
      '.sidebar', '.navigation', '.menu',
      '.header', '.footer', '.ad', '.advertisement'
    ];
  }

  /**
   * Identify the main content area of the page
   * Uses multiple strategies with fallback
   * @returns {HTMLElement|null}
   */
  identifyMainContent() {
    const strategies = [
      () => this.findBySemanticTag(),
      () => this.findByRole(),
      () => this.findByContentDensity(),
      () => this.findBySemanticSignals(),
      () => document.body // Ultimate fallback
    ];

    for (const strategy of strategies) {
      const result = strategy();
      if (result && this.validateMainContent(result)) {
        console.log('ReadLens: Main content identified via', strategy.name);
        return result;
      }
    }

    return document.body;
  }

  /**
   * Find main content by semantic HTML5 tags
   * @returns {HTMLElement|null}
   */
  findBySemanticTag() {
    // Prefer <main> and <article>
    return document.querySelector('main') || document.querySelector('article');
  }

  /**
   * Find main content by ARIA role
   * @returns {HTMLElement|null}
   */
  findByRole() {
    return document.querySelector('[role="main"]');
  }

  /**
   * Find main content by analyzing content density
   * Finds the element with the highest ratio of text to HTML
   * @returns {HTMLElement|null}
   */
  findByContentDensity() {
    const candidates = document.querySelectorAll('div, section, article');
    let best = null;
    let bestScore = 0;

    for (const candidate of candidates) {
      // Skip if in avoid list
      if (this.isAvoidElement(candidate)) continue;

      const textLength = this.getTextLength(candidate);
      const htmlLength = candidate.innerHTML.length;

      // Must have substantial content
      if (textLength < 500) continue;

      // Calculate density score
      const density = textLength / (htmlLength || 1);

      // Must have reasonable density (not too sparse)
      if (density < 0.25) continue;

      // Score combines text length and density
      // Prefer larger content with good density
      const score = textLength * Math.sqrt(density);

      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }

    return best;
  }

  /**
   * Find main content by class/id semantic signals
   * @returns {HTMLElement|null}
   */
  findBySemanticSignals() {
    for (const indicator of this.contentIndicators) {
      // Try class names
      const byClass = document.querySelector(`[class*="${indicator}"]`);
      if (byClass && this.validateMainContent(byClass)) {
        return byClass;
      }

      // Try IDs
      const byId = document.querySelector(`[id*="${indicator}"]`);
      if (byId && this.validateMainContent(byId)) {
        return byId;
      }
    }

    return null;
  }

  /**
   * Validate that an element is suitable as main content
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  validateMainContent(element) {
    if (!element) return false;

    // Must have enough text
    const textLength = this.getTextLength(element);
    if (textLength < 300) return false;

    // Should not be navigation/header/footer
    const tag = element.tagName.toLowerCase();
    if (['nav', 'header', 'footer', 'aside'].includes(tag)) {
      return false;
    }

    // Should not be in avoid list
    if (this.isAvoidElement(element)) {
      return false;
    }

    return true;
  }

  /**
   * Check if element should be avoided
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  isAvoidElement(element) {
    for (const selector of this.avoidSelectors) {
      if (element.matches(selector)) {
        return true;
      }
      // Check if element is inside an avoid element
      if (element.closest(selector)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get total text length of an element (excluding scripts/styles)
   * @param {HTMLElement} element
   * @returns {number}
   */
  getTextLength(element) {
    // Clone to avoid modifying original
    const clone = element.cloneNode(true);

    // Remove script and style tags
    const scriptsAndStyles = clone.querySelectorAll('script, style');
    scriptsAndStyles.forEach(el => el.remove());

    return clone.textContent.trim().length;
  }

  /**
   * Find all text-heavy blocks suitable for transformation
   * @param {HTMLElement} root
   * @param {number} minLength - Minimum text length
   * @returns {Array<HTMLElement>}
   */
  findTextBlocks(root, minLength = 100) {
    const blocks = [];
    const candidates = root.querySelectorAll('p, div, li, td, th, span, h1, h2, h3, h4, h5, h6');

    for (const element of candidates) {
      // Skip avoid elements
      if (this.isAvoidElement(element)) continue;

      // Check text length
      const textLength = element.textContent.trim().length;
      if (textLength < minLength) continue;

      // Skip if mostly child elements (not direct text)
      const hasSubstantialDirectText = this.hasSubstantialDirectText(element);
      if (!hasSubstantialDirectText) continue;

      blocks.push(element);
    }

    return blocks;
  }

  /**
   * Check if element has substantial direct text (not just in children)
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  hasSubstantialDirectText(element) {
    let directTextLength = 0;

    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        directTextLength += node.textContent.trim().length;
      }
    }

    // At least 20% of content should be direct text
    const totalLength = element.textContent.trim().length;
    return directTextLength / totalLength > 0.2;
  }

  /**
   * Find all paragraphs and headings in an element
   * @param {HTMLElement} root
   * @returns {Array<HTMLElement>}
   */
  findReadableElements(root) {
    return Array.from(
      root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')
    ).filter(el => {
      // Filter out empty or very short elements
      return el.textContent.trim().length > 20;
    });
  }

  /**
   * Check if element should be excluded from transformation
   * @param {HTMLElement} element
   * @returns {boolean}
   */
  shouldExclude(element) {
    const tag = element.tagName.toLowerCase();

    // Interactive elements
    const interactiveTags = [
      'input', 'textarea', 'button', 'select',
      'code', 'pre', 'script', 'style'
    ];

    if (interactiveTags.includes(tag)) {
      return true;
    }

    // Elements with contenteditable
    if (element.isContentEditable) {
      return true;
    }

    // Check for special classes that might indicate functionality
    const classList = element.className;
    if (typeof classList === 'string') {
      const excludePatterns = ['editor', 'input', 'form', 'code'];
      for (const pattern of excludePatterns) {
        if (classList.includes(pattern)) {
          return true;
        }
      }
    }

    return false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DOMAnalyzer;
}
