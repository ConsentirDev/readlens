/**
 * Text Segmentation Utilities
 * Provides Unicode-aware text segmentation for word and sentence boundaries
 */

class TextSegmenter {
  constructor() {
    // Use Intl.Segmenter if available (modern browsers)
    this.wordSegmenter = this.createSegmenter('word');
    this.sentenceSegmenter = this.createSegmenter('sentence');
  }

  createSegmenter(granularity) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      try {
        return new Intl.Segmenter('en', { granularity });
      } catch (e) {
        console.warn('Intl.Segmenter not available, using fallback');
        return null;
      }
    }
    return null;
  }

  /**
   * Segment text into words with proper Unicode handling
   * @param {string} text - The text to segment
   * @returns {Array<{segment: string, index: number, isWordLike: boolean}>}
   */
  segmentWords(text) {
    if (this.wordSegmenter) {
      const segments = Array.from(this.wordSegmenter.segment(text));
      return segments.map(s => ({
        segment: s.segment,
        index: s.index,
        isWordLike: s.isWordLike
      }));
    }

    // Fallback: simple regex-based segmentation
    return this.fallbackWordSegmentation(text);
  }

  /**
   * Fallback word segmentation using regex
   * @param {string} text
   * @returns {Array<{segment: string, index: number, isWordLike: boolean}>}
   */
  fallbackWordSegmentation(text) {
    const words = [];
    // Match word characters including Unicode letters
    const regex = /[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const segment = match[0];
      const isWordLike = /[\p{L}\p{N}]/u.test(segment);

      words.push({
        segment,
        index: match.index,
        isWordLike
      });
    }

    return words;
  }

  /**
   * Get only word-like segments (filtering out spaces, punctuation)
   * @param {string} text
   * @returns {Array<{segment: string, index: number}>}
   */
  getWords(text) {
    const segments = this.segmentWords(text);
    return segments
      .filter(s => s.isWordLike)
      .map(s => ({ segment: s.segment, index: s.index }));
  }

  /**
   * Segment text into sentences
   * @param {string} text
   * @returns {Array<{segment: string, index: number}>}
   */
  segmentSentences(text) {
    if (this.sentenceSegmenter) {
      const segments = Array.from(this.sentenceSegmenter.segment(text));
      return segments.map(s => ({
        segment: s.segment,
        index: s.index
      }));
    }

    // Fallback: simple sentence segmentation
    return this.fallbackSentenceSegmentation(text);
  }

  /**
   * Fallback sentence segmentation
   * @param {string} text
   * @returns {Array<{segment: string, index: number}>}
   */
  fallbackSentenceSegmentation(text) {
    // Split on common sentence terminators
    const regex = /[.!?]+[\s\n]+/g;
    const sentences = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const endIndex = match.index + match[0].length;
      const segment = text.substring(lastIndex, endIndex);

      sentences.push({
        segment,
        index: lastIndex
      });

      lastIndex = endIndex;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      sentences.push({
        segment: text.substring(lastIndex),
        index: lastIndex
      });
    }

    return sentences;
  }

  /**
   * Check if a character is whitespace
   * @param {string} char
   * @returns {boolean}
   */
  isWhitespace(char) {
    return /\s/.test(char);
  }

  /**
   * Check if a character is punctuation
   * @param {string} char
   * @returns {boolean}
   */
  isPunctuation(char) {
    return /[\p{P}]/u.test(char);
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TextSegmenter;
}
