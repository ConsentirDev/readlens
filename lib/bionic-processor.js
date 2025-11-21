/**
 * Bionic Reading Processor
 * Emphasizes the beginning portions of words to guide eye movement
 */

class BionicProcessor {
  constructor(config = {}) {
    this.intensity = config.intensity || 0.5; // 0-1, how much of word to emphasize
    this.method = config.method || 'bold'; // bold, color, underline
    this.segmenter = new TextSegmenter();

    // Minimum word length to apply bionic reading
    this.minWordLength = 3;
  }

  /**
   * Process a text node and return highlight ranges for bionic emphasis
   * @param {Text} node - The text node to process
   * @returns {Array<StaticRange>} - Array of ranges to highlight
   */
  processTextNode(node) {
    const text = node.textContent;
    if (!text || text.trim().length === 0) {
      return [];
    }

    const words = this.segmenter.getWords(text);
    const ranges = [];

    for (const word of words) {
      const emphasizeLength = this.calculateEmphasisLength(word.segment);

      if (emphasizeLength > 0) {
        try {
          const range = new StaticRange({
            startContainer: node,
            startOffset: word.index,
            endContainer: node,
            endOffset: word.index + emphasizeLength
          });
          ranges.push(range);
        } catch (e) {
          // StaticRange creation failed, skip this word
          console.warn('Failed to create range for word:', word.segment, e);
        }
      }
    }

    return ranges;
  }

  /**
   * Calculate how many characters to emphasize based on word length
   * @param {string} word - The word to analyze
   * @returns {number} - Number of characters to emphasize
   */
  calculateEmphasisLength(word) {
    const length = word.length;

    // Don't emphasize very short words
    if (length < this.minWordLength) {
      return 0;
    }

    // Calculate emphasis based on intensity
    let emphasisLength = Math.ceil(length * this.intensity);

    // Apply heuristics for better readability
    if (length <= 4) {
      // Short words: emphasize first 1-2 characters
      emphasisLength = Math.min(2, emphasisLength);
    } else if (length <= 8) {
      // Medium words: use intensity calculation
      emphasisLength = Math.ceil(length * this.intensity);
    } else {
      // Long words: cap at reasonable length
      emphasisLength = Math.min(
        Math.ceil(length * this.intensity),
        Math.ceil(length * 0.6) // Never more than 60%
      );
    }

    // Ensure at least 1 character is emphasized for eligible words
    return Math.max(1, Math.min(emphasisLength, length));
  }

  /**
   * Process text and return an array of segments with emphasis markers
   * Useful for DOM manipulation approach (alternative to Custom Highlight API)
   * @param {string} text
   * @returns {Array<{text: string, emphasized: boolean}>}
   */
  processTextToSegments(text) {
    const segments = [];
    const words = this.segmenter.segmentWords(text);

    for (const wordInfo of words) {
      if (!wordInfo.isWordLike) {
        // Non-word segment (space, punctuation)
        segments.push({
          text: wordInfo.segment,
          emphasized: false
        });
        continue;
      }

      const word = wordInfo.segment;
      const emphasisLength = this.calculateEmphasisLength(word);

      if (emphasisLength > 0 && emphasisLength < word.length) {
        // Split word into emphasized and non-emphasized parts
        segments.push({
          text: word.substring(0, emphasisLength),
          emphasized: true
        });
        segments.push({
          text: word.substring(emphasisLength),
          emphasized: false
        });
      } else if (emphasisLength === word.length) {
        // Entire word emphasized (shouldn't happen often)
        segments.push({
          text: word,
          emphasized: true
        });
      } else {
        // Word too short to emphasize
        segments.push({
          text: word,
          emphasized: false
        });
      }
    }

    return segments;
  }

  /**
   * Apply bionic reading using DOM manipulation (creates spans)
   * Note: This is less performant than Custom Highlight API but more compatible
   * @param {HTMLElement} element - The element to process
   */
  applyBionicDOM(element) {
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip script, style, code, pre
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;

          const skipTags = ['SCRIPT', 'STYLE', 'CODE', 'PRE', 'INPUT',
                          'TEXTAREA', 'BUTTON'];
          if (skipTags.includes(parent.tagName)) {
            return NodeFilter.FILTER_REJECT;
          }

          // Skip empty text
          if (!node.textContent.trim()) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const nodesToProcess = [];
    let node;
    while (node = walker.nextNode()) {
      nodesToProcess.push(node);
    }

    // Process nodes
    for (const textNode of nodesToProcess) {
      this.replaceBionicNode(textNode);
    }
  }

  /**
   * Replace a text node with bionic-formatted HTML
   * @param {Text} textNode
   */
  replaceBionicNode(textNode) {
    const segments = this.processTextToSegments(textNode.textContent);

    // Create document fragment
    const fragment = document.createDocumentFragment();

    for (const segment of segments) {
      if (segment.emphasized) {
        const span = document.createElement('span');
        span.className = 'readlens-bionic-emphasis';
        span.textContent = segment.text;
        fragment.appendChild(span);
      } else {
        fragment.appendChild(document.createTextNode(segment.text));
      }
    }

    // Replace the original text node
    textNode.parentNode.replaceChild(fragment, textNode);
  }

  /**
   * Initialize Web Worker for background processing
   */
  initializeWorker() {
    if (this.worker) return; // Already initialized

    try {
      const workerUrl = chrome.runtime.getURL('lib/bionic-worker-thread.js');
      this.worker = new Worker(workerUrl);
      this.pendingRequests = new Map();
      this.requestId = 0;
      this.workerReady = false;

      // Create Promise that resolves when worker is ready
      this.workerReadyPromise = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Worker initialization timeout'));
        }, 2000);

        this.worker.onmessage = (e) => {
          const { type, requestId, results, success, error } = e.data;

          if (type === 'ready') {
            clearTimeout(timeout);
            this.workerReady = true;
            console.log('ReadLens: Bionic Worker ready');
            resolve();
            return;
          }

          const pendingResolve = this.pendingRequests.get(requestId);
          if (pendingResolve) {
            if (success) {
              pendingResolve(results);
            } else {
              console.error('Worker error:', error);
              pendingResolve([]); // Return empty on error
            }
            this.pendingRequests.delete(requestId);
          }
        };

        this.worker.onerror = (error) => {
          console.error('ReadLens: Worker error:', error);
          clearTimeout(timeout);
          this.workerReady = false;
          reject(error);
        };
      });

    } catch (error) {
      console.warn('ReadLens: Could not initialize worker, using sync processing:', error);
      this.worker = null;
      this.workerReadyPromise = Promise.reject(error);
    }
  }

  /**
   * Process text nodes asynchronously using Web Worker
   * @param {Array<Text>} textNodes - Array of text nodes to process
   * @returns {Promise<Array<Object>>} - Array of emphasis data for each node
   */
  async processTextNodesAsync(textNodes) {
    if (!this.worker) {
      this.initializeWorker();

      // Fallback to sync if worker not available
      if (!this.worker) {
        return this.processTextNodesSync(textNodes);
      }
    }

    // Wait for worker to be ready
    if (!this.workerReady) {
      try {
        await this.workerReadyPromise;
      } catch (error) {
        console.warn('ReadLens: Worker initialization failed, using sync processing:', error);
        return this.processTextNodesSync(textNodes);
      }
    }

    const texts = textNodes.map(node => node.textContent);
    const requestId = this.requestId++;

    return new Promise((resolve) => {
      this.pendingRequests.set(requestId, resolve);

      this.worker.postMessage({
        requestId,
        texts,
        intensity: this.intensity
      });

      // Timeout fallback after 5 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(requestId)) {
          console.warn('ReadLens: Worker timeout, using sync fallback');
          this.pendingRequests.delete(requestId);
          resolve(this.processTextNodesSync(textNodes));
        }
      }, 5000);
    });
  }

  /**
   * Synchronous processing fallback
   * @param {Array<Text>} textNodes
   * @returns {Array<Object>}
   */
  processTextNodesSync(textNodes) {
    const results = [];

    for (const node of textNodes) {
      const text = node.textContent;
      const words = this.segmenter.getWords(text);
      const emphasized = [];

      for (const word of words) {
        const emphasisLength = this.calculateEmphasisLength(word.segment);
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
   * Convert worker results to StaticRanges on main thread
   * @param {Array<Text>} textNodes - Original text nodes
   * @param {Array<Object>} results - Results from worker
   * @returns {Array<StaticRange>} - Array of ranges to highlight
   */
  createRangesFromResults(textNodes, results) {
    const ranges = [];

    for (let i = 0; i < textNodes.length; i++) {
      const node = textNodes[i];
      const emphasized = results[i];

      if (!emphasized) continue;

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

  /**
   * Terminate worker (cleanup)
   */
  terminateWorker() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.workerReady = false;
      this.pendingRequests.clear();
    }
  }

  /**
   * Update intensity setting
   * @param {number} intensity - New intensity value (0-1)
   */
  setIntensity(intensity) {
    this.intensity = Math.max(0, Math.min(1, intensity));
  }

  /**
   * Update method setting
   * @param {string} method - New method (bold, color, underline)
   */
  setMethod(method) {
    this.method = method;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BionicProcessor;
}
