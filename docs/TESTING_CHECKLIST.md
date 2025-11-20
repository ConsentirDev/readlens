# ReadLens Phase 3 Testing Checklist

## Pre-Testing Setup

- [ ] Ensure you're on branch `phase-3/performance-optimization`
- [ ] Open Chrome browser
- [ ] Navigate to `chrome://extensions/`
- [ ] Enable "Developer mode" (top right toggle)
- [ ] Click "Load unpacked"
- [ ] Select the `/Users/jordan/readlens` directory
- [ ] Verify extension loads without errors

## 1. Basic Functionality Tests

### Extension Loading
- [ ] Extension icon appears in Chrome toolbar
- [ ] No errors in Chrome DevTools console
- [ ] Manifest v3 loads successfully

### Popup UI
- [ ] Click extension icon → popup opens
- [ ] All 5 feature toggles visible:
  - [ ] Spacing Enhancement
  - [ ] Bionic Reading
  - [ ] Dyslexia Mode
  - [ ] Reading Ruler
  - [ ] Focus Mode
- [ ] Sliders respond to interaction
- [ ] Toggle switches work

### Content Script Injection
- [ ] Open any webpage (e.g., wikipedia.org/wiki/JavaScript)
- [ ] Check DevTools console for "ReadLens: Initializing..." message
- [ ] Check for "ReadLens: Successfully initialized" message
- [ ] No error messages in console

## 2. Performance Optimization Tests

### Web Worker (Bionic Processing)
- [ ] Enable Bionic Reading in popup
- [ ] Check console for "ReadLens: Bionic Worker ready"
- [ ] Visible text shows bionic emphasis immediately
- [ ] DevTools Performance tab shows worker thread activity
- [ ] Main thread remains mostly idle
- [ ] No long tasks (>50ms) on main thread

### CSS Variables (Style Manager)
- [ ] Enable Spacing Enhancement
- [ ] Adjust letter spacing slider
- [ ] Observe **instant** visual feedback (no delay)
- [ ] Adjust word spacing slider → instant update
- [ ] Adjust line height slider → instant update
- [ ] Check DevTools Elements tab for CSS variables:
  - `--readlens-letter-spacing`
  - `--readlens-word-spacing`
  - `--readlens-line-height`

### Lazy Loading (IntersectionObserver)
- [ ] Open a long article (e.g., Wikipedia article with 50+ paragraphs)
- [ ] Enable Bionic Reading
- [ ] Observe visible text transforms immediately
- [ ] Scroll down slowly
- [ ] Check console for lazy loading messages
- [ ] Confirm off-screen content transforms as it becomes visible
- [ ] Performance remains smooth during scrolling

### Transform Caching
- [ ] Open any article
- [ ] Enable Bionic Reading
- [ ] Wait 5 seconds after page load
- [ ] Check console for "ReadLens Cache Statistics"
- [ ] Verify cache hit rate is reported
- [ ] Reload the page (same URL)
- [ ] Observe faster processing on second load
- [ ] Check cache stats again → hit rate should increase

### Task Scheduler (Priority Queue)
- [ ] Open a long article
- [ ] Enable Bionic Reading
- [ ] Check console for "ReadLens Task Scheduler Stats"
- [ ] Verify different priority levels are reported:
  - CRITICAL tasks (visible content)
  - HIGH tasks (lazy-loaded content)
- [ ] Confirm completed task count matches expectations
- [ ] No pending tasks left after processing completes

### Memory Management
- [ ] Enable all features
- [ ] Process a long article
- [ ] Open Chrome Task Manager (Shift+Esc)
- [ ] Note memory usage for the extension
- [ ] Disable all features
- [ ] Wait 10 seconds
- [ ] Check memory usage → should decrease
- [ ] Reload page multiple times
- [ ] Verify memory doesn't continuously grow (no leaks)

## 3. Feature-Specific Tests

### Spacing Enhancement
- [ ] Enable Spacing Enhancement
- [ ] Verify text has increased letter spacing
- [ ] Verify text has increased word spacing
- [ ] Verify text has increased line height
- [ ] Code blocks remain unaffected (normal spacing)
- [ ] Input fields remain unaffected
- [ ] Navigation menus remain unaffected

### Bionic Reading
- [ ] Enable Bionic Reading
- [ ] Verify first portion of words are bolded
- [ ] Short words (<3 letters) remain unbolded
- [ ] Long words have appropriate emphasis length
- [ ] Emphasis appears on all readable text
- [ ] Code blocks excluded from bionic formatting
- [ ] Adjust intensity slider → emphasis changes dynamically

### Dyslexia Mode
- [ ] Enable Dyslexia Mode
- [ ] Font changes to Comic Sans MS
- [ ] Text is larger (16pt)
- [ ] Line height increases to 2.0
- [ ] Background is white, text is black (high contrast)
- [ ] Lines have max-width of 70ch
- [ ] Code blocks use monospace font
- [ ] Input fields remain in system font

### Reading Ruler
- [ ] Enable Reading Ruler
- [ ] Verify ruler follows cursor
- [ ] Ruler highlights current line
- [ ] Switch to "Auto" mode → ruler moves with scroll
- [ ] Switch to "Manual" mode → ruler stays fixed
- [ ] Ruler doesn't interfere with clicking/selecting text

### Focus Mode
- [ ] Enable Focus Mode
- [ ] Peripheral content becomes dimmed/blurred
- [ ] Main content area remains clear
- [ ] Headers, footers, sidebars affected
- [ ] Central reading area unaffected
- [ ] Adjust intensity slider → effect strength changes

## 4. Cross-Feature Integration Tests

### Multiple Features Enabled
- [ ] Enable Spacing + Bionic Reading
- [ ] Both work simultaneously
- [ ] No conflicts or visual glitches
- [ ] Enable all 5 features at once
- [ ] Extension remains stable
- [ ] Performance remains acceptable

### Toggle Interaction
- [ ] Enable a feature
- [ ] Disable it
- [ ] Re-enable it
- [ ] Verify clean state restoration
- [ ] No leftover styles or artifacts

### Dynamic Content
- [ ] Visit a site with infinite scroll (e.g., Twitter, Reddit)
- [ ] Enable Bionic Reading
- [ ] Scroll to load new content
- [ ] Verify new content gets transformed
- [ ] MutationObserver catches changes
- [ ] No performance degradation

## 5. Edge Cases & Error Handling

### Empty Pages
- [ ] Visit a mostly empty page
- [ ] Enable all features
- [ ] Verify no errors in console
- [ ] Extension handles gracefully

### Heavy Pages
- [ ] Visit an extremely long article (1000+ paragraphs)
- [ ] Enable Bionic Reading
- [ ] Verify initial load is fast (<500ms for visible content)
- [ ] Scroll through entire page
- [ ] Verify smooth performance throughout
- [ ] Check memory usage stays reasonable

### Disabled Domains
- [ ] Add current domain to disabled list (via options page)
- [ ] Refresh page
- [ ] Verify extension doesn't run
- [ ] Console shows "ReadLens: Disabled for [domain]"
- [ ] Remove from disabled list
- [ ] Refresh → extension runs normally

### Worker Failure Fallback
- [ ] Simulate worker failure (modify worker code to throw error)
- [ ] Enable Bionic Reading
- [ ] Verify fallback to synchronous processing
- [ ] Console shows fallback message
- [ ] Bionic reading still works (slower but functional)

### CSS Highlight API Unavailable
- [ ] Test in a browser without Custom Highlight API support
- [ ] Verify fallback to DOM manipulation
- [ ] Bionic reading still works via spans
- [ ] Console shows appropriate fallback message

## 6. Performance Benchmarks

### Time to First Paint
- [ ] Open DevTools → Performance tab
- [ ] Start recording
- [ ] Load a test article
- [ ] Enable Bionic Reading
- [ ] Stop recording
- [ ] Measure time from enable to first visible emphasis
- [ ] Target: <100ms for visible content

### Scrolling Frame Rate
- [ ] Enable Bionic Reading on a long article
- [ ] Open DevTools → Performance tab
- [ ] Start recording
- [ ] Scroll continuously for 5 seconds
- [ ] Stop recording
- [ ] Check frame rate in the timeline
- [ ] Target: Consistent 60 FPS, no dropped frames

### Cache Hit Rate
- [ ] Process 10 different articles
- [ ] Check cache statistics in console
- [ ] Verify hit rate is 30-60% on average
- [ ] Articles with repeated phrases show higher hit rates

### Task Completion Time
- [ ] Process a 500-paragraph article
- [ ] Check task scheduler statistics
- [ ] Verify all tasks complete within 5 seconds
- [ ] CRITICAL tasks complete first (<100ms)

## 7. Automated Performance Tests

### Run Test Suite
- [ ] Open `tests/performance-test.html` in Chrome
- [ ] Click "Run All Tests"
- [ ] Wait for completion
- [ ] Verify all metrics show "good" or "warning" ratings
- [ ] No "bad" ratings present
- [ ] Screenshot results for documentation

### Specific Test Validation
- [ ] Worker Performance Test
  - Verify 50-70% improvement over sync
- [ ] Cache Performance Test
  - Verify 2x+ speedup on warm cache
- [ ] Lazy Loading Test
  - Verify 70-90% initial load reduction
- [ ] Task Scheduler Test
  - Verify all priority levels work correctly
- [ ] Memory Test (Chrome only)
  - Verify memory increase < 10MB
  - Verify memory leak < 1MB

## 8. Browser Compatibility

### Chrome (Primary Target)
- [ ] All features work
- [ ] Performance optimizations active
- [ ] No console errors

### Edge (Chromium-based)
- [ ] Extension loads
- [ ] Core features work
- [ ] Performance similar to Chrome

### Brave
- [ ] Extension loads
- [ ] Core features work
- [ ] Shield settings don't interfere

## 9. Regression Tests

Ensure nothing from Phase 1-2 is broken:

- [ ] Popup UI still works correctly
- [ ] Options page accessible and functional
- [ ] Background service worker responds to messages
- [ ] Keyboard shortcuts work (Ctrl+Shift+R, Ctrl+Shift+B)
- [ ] Context menus appear on right-click
- [ ] Settings persist across browser restarts
- [ ] Chrome storage sync works

## 10. Final Validation

- [ ] No errors in Chrome DevTools console
- [ ] No errors in background service worker console
- [ ] Extension icon shows correct state
- [ ] All features can be toggled on/off
- [ ] Performance is noticeably better than Phase 2
- [ ] Memory usage is stable over time
- [ ] User experience is smooth and responsive

## Sign-Off

**Tested by:** ___________________________

**Date:** ___________________________

**Branch:** phase-3/performance-optimization

**Build:** ___________________________

**Issues found:** ___________________________

**Status:** [ ] Pass [ ] Fail (with notes)

---

## Notes

Use this section to document any issues, unexpected behavior, or suggestions for improvement discovered during testing.

