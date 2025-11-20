/**
 * Content Simplifier
 * Simplifies complex text for improved readability using vocabulary replacement,
 * sentence structure analysis, and extractive summarization
 */

class ContentSimplifier {
  constructor(config = {}) {
    this.enabled = config.enabled !== false;
    this.simplificationLevel = config.level || 'moderate'; // 'light', 'moderate', 'aggressive'
    this.showOriginal = config.showOriginal !== false;

    // Complex to simple word mappings
    this.vocabulary = this.buildVocabularyMap();

    // Text metrics
    this.readingLevel = null;

    console.log('ReadLens: ContentSimplifier initialized');
  }

  /**
   * Build vocabulary replacement map (complex -> simple)
   * @returns {Map}
   */
  buildVocabularyMap() {
    const map = new Map();

    // Common complex words with simpler alternatives
    const replacements = {
      // Academic/formal words
      'utilize': 'use',
      'commence': 'begin',
      'terminate': 'end',
      'facilitate': 'help',
      'implement': 'do',
      'demonstrate': 'show',
      'indicate': 'show',
      'subsequent': 'next',
      'prior': 'before',
      'following': 'after',
      'aforementioned': 'mentioned',
      'henceforth': 'from now on',
      'heretofore': 'until now',
      'notwithstanding': 'despite',
      'consequently': 'so',
      'furthermore': 'also',
      'nevertheless': 'but',
      'therefore': 'so',
      'however': 'but',
      'additionally': 'also',
      'subsequently': 'later',
      'approximately': 'about',
      'sufficient': 'enough',
      'obtain': 'get',
      'purchase': 'buy',
      'attempt': 'try',
      'require': 'need',
      'assist': 'help',
      'proceed': 'go',
      'ascertain': 'find out',
      'endeavor': 'try',
      'comprehend': 'understand',
      'accomplish': 'do',
      'acquire': 'get',
      'adjacent': 'next to',
      'apparent': 'clear',
      'cease': 'stop',
      'component': 'part',
      'concur': 'agree',
      'construct': 'build',
      'contemplate': 'think about',
      'convene': 'meet',
      'depart': 'leave',
      'desire': 'want',
      'determine': 'decide',
      'diminish': 'reduce',
      'eliminate': 'remove',
      'encounter': 'meet',
      'endeavor': 'try',
      'enumerate': 'list',
      'equivalent': 'equal',
      'excessive': 'too much',
      'expedite': 'speed up',
      'finalize': 'finish',
      'fundamental': 'basic',
      'illustrate': 'show',
      'inquire': 'ask',
      'magnitude': 'size',
      'modify': 'change',
      'numerous': 'many',
      'optimal': 'best',
      'portion': 'part',
      'possess': 'have',
      'principal': 'main',
      'regarding': 'about',
      'remain': 'stay',
      'request': 'ask',
      'retain': 'keep',
      'submit': 'send',
      'transmit': 'send',
      'validate': 'confirm'
    };

    for (const [complex, simple] of Object.entries(replacements)) {
      map.set(complex.toLowerCase(), simple);
    }

    return map;
  }

  /**
   * Initialize simplifier
   */
  initialize() {
    if (!this.enabled) return;
    console.log('ReadLens: ContentSimplifier ready');
  }

  /**
   * Simplify text content
   * @param {string} text - Text to simplify
   * @returns {Object} Simplified content and metadata
   */
  simplify(text) {
    if (!text || text.trim().length === 0) {
      return {
        simplified: '',
        original: text,
        changes: 0,
        readingLevel: null
      };
    }

    // Calculate original reading level
    const originalLevel = this.calculateReadingLevel(text);

    // Split into sentences
    const sentences = this.splitIntoSentences(text);

    // Simplify each sentence
    let simplifiedSentences = sentences.map(sentence =>
      this.simplifySentence(sentence)
    );

    // Apply level-specific simplification
    if (this.simplificationLevel === 'aggressive') {
      simplifiedSentences = simplifiedSentences.map(sentence =>
        this.aggressiveSimplify(sentence)
      );
    }

    // Join sentences
    const simplified = simplifiedSentences.join(' ');

    // Calculate new reading level
    const newLevel = this.calculateReadingLevel(simplified);

    // Count changes
    const changes = this.countChanges(text, simplified);

    return {
      simplified,
      original: text,
      changes,
      originalLevel,
      newLevel,
      improvement: originalLevel - newLevel
    };
  }

  /**
   * Simplify a single sentence
   * @param {string} sentence
   * @returns {string}
   */
  simplifySentence(sentence) {
    if (!sentence || sentence.trim().length === 0) {
      return sentence;
    }

    let simplified = sentence;

    // Replace complex words with simple alternatives
    const words = sentence.split(/\b/);
    const simplifiedWords = words.map(word => {
      const lowerWord = word.toLowerCase();
      const replacement = this.vocabulary.get(lowerWord);

      if (replacement) {
        // Preserve original capitalization
        if (word[0] === word[0].toUpperCase()) {
          return replacement.charAt(0).toUpperCase() + replacement.slice(1);
        }
        return replacement;
      }

      return word;
    });

    simplified = simplifiedWords.join('');

    // Remove unnecessary adverbs (words ending in -ly, with exceptions)
    const exceptions = ['only', 'early', 'daily', 'friendly', 'likely', 'lovely'];
    simplified = simplified.replace(/\b(\w+ly)\b/g, (match) => {
      if (exceptions.includes(match.toLowerCase())) {
        return match;
      }
      // Remove the word if it's an adverb
      return '';
    });

    // Clean up extra spaces
    simplified = simplified.replace(/\s+/g, ' ').trim();

    return simplified;
  }

  /**
   * Apply aggressive simplification
   * @param {string} sentence
   * @returns {string}
   */
  aggressiveSimplify(sentence) {
    let simplified = sentence;

    // Remove relative clauses (which, that, who...)
    simplified = simplified.replace(/,?\s+(which|that|who)\s+[^,]+,?/gi, '');

    // Remove parenthetical phrases
    simplified = simplified.replace(/\([^)]+\)/g, '');

    // Remove appositives (phrases between commas)
    const parts = simplified.split(',');
    if (parts.length > 2) {
      simplified = parts[0] + ',' + parts[parts.length - 1];
    }

    // Clean up
    simplified = simplified.replace(/\s+/g, ' ').trim();

    return simplified;
  }

  /**
   * Split text into sentences
   * @param {string} text
   * @returns {Array<string>}
   */
  splitIntoSentences(text) {
    // Simple sentence splitter (handles common cases)
    return text
      .replace(/([.!?])\s+/g, '$1|')
      .split('|')
      .filter(s => s.trim().length > 0);
  }

  /**
   * Calculate reading level using Flesch-Kincaid grade level
   * @param {string} text
   * @returns {number} Grade level
   */
  calculateReadingLevel(text) {
    if (!text || text.trim().length === 0) {
      return 0;
    }

    const sentences = this.splitIntoSentences(text);
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const syllables = words.reduce((sum, word) => sum + this.countSyllables(word), 0);

    if (sentences.length === 0 || words.length === 0) {
      return 0;
    }

    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    // Flesch-Kincaid Grade Level formula
    const gradeLevel = (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59;

    return Math.max(0, Math.round(gradeLevel * 10) / 10);
  }

  /**
   * Count syllables in a word
   * @param {string} word
   * @returns {number}
   */
  countSyllables(word) {
    word = word.toLowerCase().replace(/[^a-z]/g, '');

    if (word.length <= 3) {
      return 1;
    }

    // Count vowel groups
    const vowels = word.match(/[aeiouy]+/g);
    let count = vowels ? vowels.length : 1;

    // Adjust for silent e
    if (word.endsWith('e')) {
      count--;
    }

    // Ensure at least 1 syllable
    return Math.max(1, count);
  }

  /**
   * Count number of changes made
   * @param {string} original
   * @param {string} simplified
   * @returns {number}
   */
  countChanges(original, simplified) {
    const originalWords = original.toLowerCase().split(/\s+/);
    const simplifiedWords = simplified.toLowerCase().split(/\s+/);

    let changes = 0;

    for (let i = 0; i < Math.min(originalWords.length, simplifiedWords.length); i++) {
      if (originalWords[i] !== simplifiedWords[i]) {
        changes++;
      }
    }

    // Count added/removed words
    changes += Math.abs(originalWords.length - simplifiedWords.length);

    return changes;
  }

  /**
   * Generate summary from text (extractive summarization)
   * @param {string} text
   * @param {number} maxSentences - Maximum sentences in summary
   * @returns {string}
   */
  summarize(text, maxSentences = 3) {
    const sentences = this.splitIntoSentences(text);

    if (sentences.length <= maxSentences) {
      return text;
    }

    // Score sentences by importance
    const scoredSentences = sentences.map((sentence, index) => {
      let score = 0;

      // Prefer earlier sentences
      score += (sentences.length - index) * 2;

      // Prefer longer sentences (more information)
      score += sentence.split(/\s+/).length;

      // Prefer sentences with numbers/data
      if (/\d+/.test(sentence)) {
        score += 5;
      }

      // Prefer sentences with key indicator words
      const keyWords = ['important', 'significant', 'main', 'primary', 'key', 'essential', 'critical', 'major'];
      keyWords.forEach(word => {
        if (sentence.toLowerCase().includes(word)) {
          score += 3;
        }
      });

      return { sentence, score, index };
    });

    // Sort by score and take top N
    const topSentences = scoredSentences
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSentences)
      .sort((a, b) => a.index - b.index) // Restore original order
      .map(item => item.sentence);

    return topSentences.join(' ');
  }

  /**
   * Apply simplification to DOM element
   * @param {HTMLElement} element
   */
  applyToElement(element) {
    if (!element) return;

    const originalText = element.innerText || element.textContent;
    const result = this.simplify(originalText);

    // Store original if needed
    if (this.showOriginal) {
      element.setAttribute('data-readlens-original', originalText);
      element.setAttribute('data-readlens-simplified', 'true');
    }

    // Apply simplified text
    element.textContent = result.simplified;

    // Add reading level indicator
    if (result.newLevel !== null) {
      element.setAttribute('data-readlens-level', result.newLevel.toFixed(1));
    }

    console.log(`ReadLens: Simplified content (Grade ${result.originalLevel} → ${result.newLevel}, ${result.changes} changes)`);
  }

  /**
   * Restore original content
   * @param {HTMLElement} element
   */
  restore(element) {
    if (!element) return;

    const original = element.getAttribute('data-readlens-original');
    if (original) {
      element.textContent = original;
      element.removeAttribute('data-readlens-original');
      element.removeAttribute('data-readlens-simplified');
      element.removeAttribute('data-readlens-level');
    }
  }

  /**
   * Set simplification level
   * @param {string} level - 'light', 'moderate', or 'aggressive'
   */
  setLevel(level) {
    if (['light', 'moderate', 'aggressive'].includes(level)) {
      this.simplificationLevel = level;
    }
  }

  /**
   * Get configuration
   * @returns {Object}
   */
  getConfig() {
    return {
      enabled: this.enabled,
      level: this.simplificationLevel,
      showOriginal: this.showOriginal
    };
  }

  /**
   * Update configuration
   * @param {Object} config
   */
  updateConfig(config) {
    if (config.enabled !== undefined) this.enabled = config.enabled;
    if (config.level !== undefined) this.setLevel(config.level);
    if (config.showOriginal !== undefined) this.showOriginal = config.showOriginal;
  }

  /**
   * Enable simplifier
   */
  enable() {
    this.enabled = true;
  }

  /**
   * Disable simplifier
   */
  disable() {
    this.enabled = false;
  }

  /**
   * Destroy simplifier
   */
  destroy() {
    this.enabled = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ContentSimplifier;
}
