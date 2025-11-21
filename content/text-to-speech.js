/**
 * Text-to-Speech Engine
 * Uses Web Speech API to read text aloud with customizable voice and controls
 */

class TextToSpeech {
  constructor(config = {}) {
    this.enabled = config.enabled !== false;
    this.rate = config.rate || 1.0; // 0.1 - 10
    this.pitch = config.pitch || 1.0; // 0 - 2
    this.volume = config.volume || 1.0; // 0 - 1
    this.voice = config.voice || null;
    this.highlightCurrent = config.highlightCurrent !== false;

    // Web Speech API
    this.synthesis = window.speechSynthesis;
    this.utterance = null;
    this.voices = [];

    // State
    this.isPlaying = false;
    this.isPaused = false;
    this.currentText = '';
    this.currentWordIndex = 0;
    this.words = [];

    // UI elements
    this.container = null;
    this.controls = null;

    // Load available voices
    this.loadVoices();

    console.log('ReadLens: TextToSpeech initialized');
  }

  /**
   * Load available voices
   */
  loadVoices() {
    this.voices = this.synthesis.getVoices();

    // Chrome loads voices asynchronously
    if (this.voices.length === 0) {
      this.synthesis.addEventListener('voiceschanged', () => {
        this.voices = this.synthesis.getVoices();
        console.log(`ReadLens: Loaded ${this.voices.length} voices`);
      });
    }
  }

  /**
   * Initialize TTS
   */
  initialize() {
    if (!this.enabled) return;

    this.createUI();
    console.log('ReadLens: TextToSpeech ready');
  }

  /**
   * Ensure UI is created (even if disabled in config)
   * This allows explicit launching via popup button
   */
  ensureUI() {
    if (!this.container) {
      this.createUI();
    }
  }

  /**
   * Create TTS UI controls
   */
  createUI() {
    // Main container
    this.container = document.createElement('div');
    this.container.id = 'readlens-tts';
    this.container.className = 'readlens-tts';
    this.container.style.display = 'none';

    // Title
    const title = document.createElement('div');
    title.className = 'readlens-tts-title';
    title.textContent = '🔊 Text-to-Speech';

    // Controls
    this.controls = this.createControls();

    // Assemble
    this.container.appendChild(title);
    this.container.appendChild(this.controls);

    document.body.appendChild(this.container);

    // Add styles
    this.injectStyles();
  }

  /**
   * Create control buttons
   * @returns {HTMLElement}
   */
  createControls() {
    const controls = document.createElement('div');
    controls.className = 'readlens-tts-controls';

    // Play button
    const playBtn = document.createElement('button');
    playBtn.className = 'readlens-tts-btn readlens-tts-play';
    playBtn.textContent = '▶';
    playBtn.title = 'Play';
    playBtn.addEventListener('click', () => this.togglePlayPause());

    // Stop button
    const stopBtn = document.createElement('button');
    stopBtn.className = 'readlens-tts-btn';
    stopBtn.textContent = '⏹';
    stopBtn.title = 'Stop';
    stopBtn.addEventListener('click', () => this.stop());

    // Speed control
    const speedContainer = document.createElement('div');
    speedContainer.className = 'readlens-tts-control-group';

    const speedLabel = document.createElement('label');
    speedLabel.textContent = 'Speed';

    const speedSlider = document.createElement('input');
    speedSlider.type = 'range';
    speedSlider.min = '0.5';
    speedSlider.max = '2';
    speedSlider.step = '0.1';
    speedSlider.value = this.rate;
    speedSlider.className = 'readlens-tts-slider';
    speedSlider.addEventListener('input', (e) => {
      this.rate = parseFloat(e.target.value);
      speedValue.textContent = `${this.rate.toFixed(1)}x`;
    });

    const speedValue = document.createElement('span');
    speedValue.className = 'readlens-tts-value';
    speedValue.textContent = `${this.rate.toFixed(1)}x`;

    speedContainer.appendChild(speedLabel);
    speedContainer.appendChild(speedSlider);
    speedContainer.appendChild(speedValue);

    // Volume control
    const volumeContainer = document.createElement('div');
    volumeContainer.className = 'readlens-tts-control-group';

    const volumeLabel = document.createElement('label');
    volumeLabel.textContent = 'Volume';

    const volumeSlider = document.createElement('input');
    volumeSlider.type = 'range';
    volumeSlider.min = '0';
    volumeSlider.max = '1';
    volumeSlider.step = '0.1';
    volumeSlider.value = this.volume;
    volumeSlider.className = 'readlens-tts-slider';
    volumeSlider.addEventListener('input', (e) => {
      this.volume = parseFloat(e.target.value);
      volumeValue.textContent = `${Math.round(this.volume * 100)}%`;
    });

    const volumeValue = document.createElement('span');
    volumeValue.className = 'readlens-tts-value';
    volumeValue.textContent = `${Math.round(this.volume * 100)}%`;

    volumeContainer.appendChild(volumeLabel);
    volumeContainer.appendChild(volumeSlider);
    volumeContainer.appendChild(volumeValue);

    // Voice selection
    const voiceContainer = document.createElement('div');
    voiceContainer.className = 'readlens-tts-control-group';

    const voiceLabel = document.createElement('label');
    voiceLabel.textContent = 'Voice';

    const voiceSelect = document.createElement('select');
    voiceSelect.className = 'readlens-tts-select';
    this.populateVoiceSelect(voiceSelect);
    voiceSelect.addEventListener('change', (e) => {
      this.voice = this.voices[e.target.selectedIndex];
    });

    voiceContainer.appendChild(voiceLabel);
    voiceContainer.appendChild(voiceSelect);

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'readlens-tts-btn readlens-tts-close';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Close';
    closeBtn.addEventListener('click', () => this.hide());

    // Assemble
    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'readlens-tts-button-group';
    buttonGroup.appendChild(playBtn);
    buttonGroup.appendChild(stopBtn);
    buttonGroup.appendChild(closeBtn);

    controls.appendChild(buttonGroup);
    controls.appendChild(speedContainer);
    controls.appendChild(volumeContainer);
    controls.appendChild(voiceContainer);

    return controls;
  }

  /**
   * Populate voice selection dropdown
   * @param {HTMLSelectElement} select
   */
  populateVoiceSelect(select) {
    // Wait for voices if not loaded
    if (this.voices.length === 0) {
      setTimeout(() => this.populateVoiceSelect(select), 100);
      return;
    }

    select.innerHTML = '';

    this.voices.forEach((voice, index) => {
      const option = document.createElement('option');
      option.textContent = `${voice.name} (${voice.lang})`;
      option.value = index;

      // Select default voice
      if (voice.default) {
        option.selected = true;
        this.voice = voice;
      }

      select.appendChild(option);
    });
  }

  /**
   * Inject CSS styles
   */
  injectStyles() {
    if (document.getElementById('readlens-tts-styles')) return;

    const style = document.createElement('style');
    style.id = 'readlens-tts-styles';
    style.textContent = `
      .readlens-tts {
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 2147483646;
        background: rgba(0, 0, 0, 0.95);
        padding: 16px;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
        min-width: 320px;
        max-width: 400px;
      }

      .readlens-tts-title {
        color: #ffffff;
        font-size: 14px;
        font-weight: 600;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }

      .readlens-tts-controls {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .readlens-tts-button-group {
        display: flex;
        gap: 8px;
        align-items: center;
      }

      .readlens-tts-btn {
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #ffffff;
        padding: 8px 14px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        transition: all 0.2s;
        user-select: none;
      }

      .readlens-tts-btn:hover {
        background: rgba(255, 255, 255, 0.2);
        border-color: rgba(255, 255, 255, 0.3);
      }

      .readlens-tts-btn:active {
        transform: scale(0.95);
      }

      .readlens-tts-play {
        flex: 1;
      }

      .readlens-tts-close {
        margin-left: auto;
      }

      .readlens-tts-control-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .readlens-tts-control-group label {
        color: rgba(255, 255, 255, 0.7);
        font-size: 12px;
        font-weight: 500;
      }

      .readlens-tts-slider {
        width: 100%;
        height: 4px;
        border-radius: 2px;
        background: rgba(255, 255, 255, 0.2);
        outline: none;
        -webkit-appearance: none;
        appearance: none;
      }

      .readlens-tts-slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #ffffff;
        cursor: pointer;
        transition: all 0.2s;
      }

      .readlens-tts-slider::-webkit-slider-thumb:hover {
        transform: scale(1.2);
      }

      .readlens-tts-slider::-moz-range-thumb {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #ffffff;
        cursor: pointer;
        border: none;
        transition: all 0.2s;
      }

      .readlens-tts-slider::-moz-range-thumb:hover {
        transform: scale(1.2);
      }

      .readlens-tts-value {
        color: #ffffff;
        font-size: 12px;
        font-weight: 600;
        text-align: right;
      }

      .readlens-tts-select {
        width: 100%;
        padding: 8px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 6px;
        color: #ffffff;
        font-size: 12px;
        cursor: pointer;
        outline: none;
      }

      .readlens-tts-select option {
        background: #1a1a1a;
        color: #ffffff;
      }

      .readlens-tts-highlight {
        background-color: #fef3c7 !important;
        color: #92400e !important;
        border-radius: 2px;
        padding: 2px 0;
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Speak text
   * @param {string} text - Text to speak
   */
  speak(text) {
    if (!text || text.trim().length === 0) {
      console.warn('ReadLens: No text to speak');
      return;
    }

    // Stop any current speech
    this.stop();

    this.currentText = text;
    this.words = text.split(/\s+/);
    this.currentWordIndex = 0;

    // Create utterance
    this.utterance = new SpeechSynthesisUtterance(text);
    this.utterance.rate = this.rate;
    this.utterance.pitch = this.pitch;
    this.utterance.volume = this.volume;

    if (this.voice) {
      this.utterance.voice = this.voice;
    }

    // Event listeners
    this.utterance.onstart = () => {
      this.isPlaying = true;
      this.isPaused = false;
      this.updatePlayButton();
      console.log('ReadLens: TTS started');
    };

    this.utterance.onend = () => {
      this.isPlaying = false;
      this.isPaused = false;
      this.updatePlayButton();
      console.log('ReadLens: TTS finished');
    };

    this.utterance.onerror = (event) => {
      console.error('ReadLens: TTS error:', event.error);
      this.isPlaying = false;
      this.isPaused = false;
      this.updatePlayButton();
    };

    this.utterance.onpause = () => {
      this.isPaused = true;
      this.updatePlayButton();
    };

    this.utterance.onresume = () => {
      this.isPaused = false;
      this.updatePlayButton();
    };

    // Word boundary tracking (for highlighting)
    this.utterance.onboundary = (event) => {
      if (event.name === 'word') {
        this.currentWordIndex++;
      }
    };

    // Start speaking
    this.synthesis.speak(this.utterance);
  }

  /**
   * Pause speech
   */
  pause() {
    if (this.isPlaying && !this.isPaused) {
      this.synthesis.pause();
      this.isPaused = true;
      this.updatePlayButton();
    }
  }

  /**
   * Resume speech
   */
  resume() {
    if (this.isPlaying && this.isPaused) {
      this.synthesis.resume();
      this.isPaused = false;
      this.updatePlayButton();
    }
  }

  /**
   * Stop speech
   */
  stop() {
    this.synthesis.cancel();
    this.isPlaying = false;
    this.isPaused = false;
    this.currentWordIndex = 0;
    this.updatePlayButton();
  }

  /**
   * Toggle play/pause
   */
  togglePlayPause() {
    if (!this.isPlaying) {
      // Start speaking with current text or request new text
      if (this.currentText) {
        this.speak(this.currentText);
      } else {
        console.warn('ReadLens: No text loaded for TTS');
      }
    } else if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
  }

  /**
   * Update play button icon
   */
  updatePlayButton() {
    const playBtn = this.controls?.querySelector('.readlens-tts-play');
    if (playBtn) {
      if (this.isPlaying && !this.isPaused) {
        playBtn.textContent = '⏸';
        playBtn.title = 'Pause';
      } else {
        playBtn.textContent = '▶';
        playBtn.title = 'Play';
      }
    }
  }

  /**
   * Set speech rate
   * @param {number} rate - 0.1 to 10
   */
  setRate(rate) {
    this.rate = Math.max(0.1, Math.min(10, rate));
    if (this.utterance) {
      this.utterance.rate = this.rate;
    }
  }

  /**
   * Set volume
   * @param {number} volume - 0 to 1
   */
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.utterance) {
      this.utterance.volume = this.volume;
    }
  }

  /**
   * Set voice
   * @param {SpeechSynthesisVoice} voice
   */
  setVoice(voice) {
    this.voice = voice;
    if (this.utterance) {
      this.utterance.voice = voice;
    }
  }

  /**
   * Get available voices
   * @returns {Array<SpeechSynthesisVoice>}
   */
  getVoices() {
    return this.voices;
  }

  /**
   * Show TTS controls with text
   * @param {string} text - Text to speak
   */
  show(text = null) {
    // Ensure UI exists (even if TTS was disabled in config)
    this.ensureUI();

    if (!this.container) {
      console.error('ReadLens: Failed to create TTS container');
      return;
    }

    if (text) {
      this.currentText = text;
    }

    this.container.style.display = 'block';
  }

  /**
   * Hide TTS controls
   */
  hide() {
    this.stop();

    if (this.container) {
      this.container.style.display = 'none';
    }
  }

  /**
   * Get configuration
   * @returns {Object}
   */
  getConfig() {
    return {
      rate: this.rate,
      pitch: this.pitch,
      volume: this.volume,
      voice: this.voice?.name || null,
      highlightCurrent: this.highlightCurrent
    };
  }

  /**
   * Update configuration
   * @param {Object} config
   */
  updateConfig(config) {
    if (config.rate !== undefined) this.setRate(config.rate);
    if (config.pitch !== undefined) this.pitch = config.pitch;
    if (config.volume !== undefined) this.setVolume(config.volume);
    if (config.highlightCurrent !== undefined) this.highlightCurrent = config.highlightCurrent;

    if (config.voice !== undefined) {
      const voice = this.voices.find(v => v.name === config.voice);
      if (voice) this.setVoice(voice);
    }
  }

  /**
   * Enable TTS
   */
  enable() {
    this.enabled = true;
    if (!this.container) {
      this.initialize();
    }
  }

  /**
   * Disable TTS
   */
  disable() {
    this.enabled = false;
    this.stop();

    if (this.container) {
      this.hide();
    }
  }

  /**
   * Destroy TTS
   */
  destroy() {
    this.stop();

    if (this.container && this.container.parentNode) {
      this.container.remove();
    }

    const styles = document.getElementById('readlens-tts-styles');
    if (styles && styles.parentNode) {
      styles.remove();
    }

    this.enabled = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TextToSpeech;
}
