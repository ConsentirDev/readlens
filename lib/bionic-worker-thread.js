/**
 * Bionic Reading Web Worker
 * Processes text segmentation in a background thread to avoid blocking main thread
 */

// Import text segmenter (note: in worker context, we need to reimplement or pass data)
class TextSegmenter {
  constructor() {
    this.wordSegmenter = this.createSegmenter('word');
  }

  createSegmenter(granularity) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      try {
        return new Intl.Segmenter('en', { granularity });
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  segmentWords(text) {
    if (this.wordSegmenter) {
      const segments = Array.from(this.wordSegmenter.segment(text));
      return segments.map(s => ({
        segment: s.segment,
        index: s.index,
        isWordLike: s.isWordLike
      }));
    }
    return this.fallbackWordSegmentation(text);
  }

  fallbackWordSegmentation(text) {
    const words = [];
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

  getWords(text) {
    const segments = this.segmentWords(text);
    return segments
      .filter(s => s.isWordLike)
      .map(s => ({ segment: s.segment, index: s.index }));
  }
}

// Worker instance
const segmenter = new TextSegmenter();

/**
 * Calculate emphasis length for a word
 */
function calculateEmphasisLength(word, intensity) {
  const length = word.length;

  if (length < 3) {
    return 0;
  }

  let emphasisLength = Math.ceil(length * intensity);

  if (length <= 4) {
    emphasisLength = Math.min(2, emphasisLength);
  } else if (length <= 8) {
    emphasisLength = Math.ceil(length * intensity);
  } else {
    emphasisLength = Math.min(
      Math.ceil(length * intensity),
      Math.ceil(length * 0.6)
    );
  }

  return Math.max(1, Math.min(emphasisLength, length));
}

/**
 * Process a batch of text strings
 */
function processBatch(texts, intensity) {
  const results = [];

  for (const text of texts) {
    const words = segmenter.getWords(text);
    const emphasized = [];

    for (const word of words) {
      const emphasisLength = calculateEmphasisLength(word.segment, intensity);

      if (emphasisLength > 0) {
        emphasized.push({
          index: word.index,
          length: emphasisLength
        });
      }
    }

    results.push(emphasized);
  }

  return results;
}

/**
 * Worker message handler
 */
self.onmessage = function(event) {
  const { requestId, texts, intensity } = event.data;

  try {
    const results = processBatch(texts, intensity);

    self.postMessage({
      requestId,
      results,
      success: true
    });
  } catch (error) {
    self.postMessage({
      requestId,
      error: error.message,
      success: false
    });
  }
};

// Signal that worker is ready
self.postMessage({ type: 'ready' });
