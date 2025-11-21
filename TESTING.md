# ReadLens Testing Guide

## Overview

This document outlines comprehensive testing procedures for all ReadLens features.

## Test Environment Setup

### Recommended Test Sites

1. **News Sites:**
   - https://example.com
   - https://www.bbc.com/news
   - https://www.theguardian.com

2. **Blogs:**
   - https://medium.com (various articles)
   - https://wordpress.com example blogs

3. **Documentation:**
   - https://developer.mozilla.org/en-US/
   - https://react.dev

4. **Complex Layouts:**
   - https://www.reddit.com (reddit comments)
   - https://stackoverflow.com (Q&A threads)

5. **Dynamic Content:**
   - Twitter/X timelines (infinite scroll)
   - News feeds with auto-loading content

## Feature Testing Checklist

### 1. Enhanced Spacing

**Test Steps:**
1. Load any article page
2. Open ReadLens popup
3. Ensure "Enhanced Spacing" is enabled (default)
4. Observe text spacing changes

**Expected Results:**
- ✅ Letter spacing increased
- ✅ Word spacing increased
- ✅ Line height increased
- ✅ Paragraph spacing increased
- ✅ Code blocks NOT affected
- ✅ Form inputs NOT affected
- ✅ Navigation menus NOT affected

**Adjust Settings:**
1. Move letter spacing slider
2. Move line height slider
3. Changes should apply immediately (or on next reload)

**Pass Criteria:**
- Text is more readable
- No layout breaks
- Interactive elements still work
- < 50ms transformation time (check console)

---

### 2. Bionic Reading

**Test Steps:**
1. Open ReadLens popup
2. Enable "Bionic Reading"
3. Set intensity to 50%
4. Reload the page

**Expected Results:**
- ✅ First half of words are bolded
- ✅ Short words (< 3 chars) not affected
- ✅ Code blocks NOT affected
- ✅ Buttons/inputs NOT affected

**Test Intensity Adjustment:**
1. Set intensity to 25% - less bolding
2. Set intensity to 75% - more bolding
3. Set intensity to 100% - maximum bolding

**Advanced Tests:**
1. Test with different languages (if applicable)
2. Test with very long words (compound words)
3. Test with numbers and mixed content

**Pass Criteria:**
- Bolding is consistent and readable
- No word fragments or broken text
- Performance < 100ms on typical articles
- Works with Custom Highlight API (or falls back to DOM)

---

### 3. Dyslexia Mode

**Test Steps:**
1. Enable "Dyslexia Mode" in popup
2. Reload the page

**Expected Results:**
- ✅ Font changed to Comic Sans (or OpenDyslexic if available)
- ✅ Font size increased
- ✅ Line height significantly increased (2.0)
- ✅ Letter and word spacing increased
- ✅ Text left-aligned (not justified)
- ✅ Line length limited to 70 characters
- ✅ High contrast (black on white)
- ✅ Alternating line backgrounds (if enabled)

**Test Features:**
1. Check line markers (subtle background stripes)
2. Color overlay option (if enabled)
3. Font stays readable and distinct

**Pass Criteria:**
- Extremely readable for dyslexic users
- No visual clutter
- Code blocks preserved in monospace
- Forms still functional

---

### 4. Reading Ruler

**Test Steps:**

#### Cursor Mode:
1. Enable "Reading Ruler" in popup
2. Set mode to "Follow Cursor"
3. Move mouse over text
4. Observe yellow highlight following cursor

**Expected Results:**
- ✅ Highlight appears on hovered text line
- ✅ Highlight moves smoothly with cursor
- ✅ Highlight doesn't block text readability
- ✅ Works on paragraphs, headings, lists

#### Auto-Advance Mode:
1. Set mode to "Auto-advance"
2. Set speed (default 200 WPM)
3. Observe automatic line progression

**Expected Results:**
- ✅ Highlight moves automatically
- ✅ Line scrolls into view smoothly
- ✅ Speed is adjustable
- ✅ Loops back to start when reaching end

#### Manual Mode:
1. Set mode to "Manual (Arrow Keys)"
2. Use Arrow Up/Down to navigate
3. Observe line-by-line navigation

**Expected Results:**
- ✅ Arrow Down moves to next line
- ✅ Arrow Up moves to previous line
- ✅ Lines scroll into view
- ✅ Cannot go beyond first/last line

**Pass Criteria:**
- Ruler is visible and helpful
- No performance impact
- Doesn't interfere with page interaction
- All three modes work correctly

---

### 5. Focus Mode

**Test Steps:**

#### Light Intensity:
1. Enable "Focus Mode"
2. Set intensity to "Light"
3. Observe dimming of distractions

**Expected Results:**
- ✅ Ads dimmed (opacity 30%)
- ✅ Sidebars dimmed
- ✅ Social widgets dimmed
- ✅ Main content NOT affected
- ✅ Navigation still visible

#### Medium Intensity:
1. Set intensity to "Medium"

**Expected Results:**
- ✅ Distractions hidden (visibility: hidden)
- ✅ Space preserved (no layout shift)
- ✅ Main content centered

#### Aggressive Intensity:
1. Set intensity to "Aggressive"

**Expected Results:**
- ✅ Distractions removed (display: none)
- ✅ Layout reflows to fill space
- ✅ Main content expanded
- ✅ Sticky/fixed elements removed

**Pass Criteria:**
- Correctly identifies main content
- Doesn't hide essential elements (navigation, forms)
- Doesn't break functionality
- Main content remains readable

---

## Integration Testing

### Test Multiple Features Together

1. **Spacing + Bionic:**
   - Enable both
   - Verify spacing applies AND bionic bolding works
   - No conflicts

2. **Dyslexia + Focus:**
   - Enable both
   - Dyslexia font + focused content
   - Verify distraction removal doesn't break dyslexia mode

3. **Ruler + Spacing:**
   - Enable both
   - Ruler should work with increased spacing
   - Line detection accurate

4. **All Features:**
   - Enable all features
   - Check performance (< 200ms total)
   - Verify no conflicts

---

## Dynamic Content Testing

### Test MutationObserver

1. Visit a site with infinite scroll (Twitter, Reddit)
2. Enable features
3. Scroll to load new content
4. Verify transformations apply to new content

**Expected Results:**
- ✅ New content gets enhanced spacing
- ✅ New content gets bionic reading
- ✅ No duplicate transformations
- ✅ Performance doesn't degrade

---

## Performance Testing

### Benchmark Tests

1. **Small Article (500 words):**
   - Expected: < 30ms total transformation
   - Check console for performance metrics

2. **Medium Article (2000 words):**
   - Expected: < 50ms total transformation

3. **Long Article (5000+ words):**
   - Expected: < 100ms total transformation
   - Bionic reading may take longer (acceptable up to 150ms)

4. **Complex Layout:**
   - Sites with heavy JS, ads, widgets
   - Expected: < 200ms total transformation

### Performance Checklist

- ✅ No visible lag when page loads
- ✅ Scrolling remains smooth (60fps)
- ✅ Memory usage < 50MB
- ✅ CPU usage < 5% during reading
- ✅ No console errors

---

## Browser Compatibility

### Chrome/Chromium
- ✅ Chrome 90+
- ✅ Edge 90+
- ✅ Brave latest

### Features Requiring Modern Browser
- Custom Highlight API (for bionic reading)
  - Fallback to DOM manipulation if unavailable
- Intl.Segmenter (for word segmentation)
  - Fallback to regex if unavailable

---

## Edge Cases & Error Handling

### Test Error Conditions

1. **Empty Page:**
   - No main content found
   - Should not crash
   - Should log warning

2. **PDF Pages:**
   - Extension should not activate
   - No errors

3. **Special Pages:**
   - chrome:// pages - should not run
   - about: pages - should not run
   - Extension pages - should not run

4. **Disabled Domains:**
   - Add site to disabled list
   - Reload page
   - Verify no transformations apply

---

## Accessibility Testing

### Screen Reader Testing

1. Enable NVDA/JAWS/VoiceOver
2. Navigate page with ReadLens enabled
3. Verify screen reader can read content
4. No broken announcements

### Keyboard Navigation

1. Navigate page with Tab key
2. All interactive elements reachable
3. Focus indicators visible
4. No keyboard traps

### High Contrast Mode

1. Enable OS high contrast mode
2. ReadLens should respect user preference
3. Don't override high contrast colors

---

## Storage & Settings Testing

### Settings Persistence

1. Configure all features with custom settings
2. Close browser completely
3. Reopen browser
4. Verify settings persisted

### Sync Across Devices

1. Configure settings on Device A
2. Sign in to Chrome on Device B
3. Verify settings sync (Chrome Sync must be enabled)

### Reset to Defaults

1. Go to Options page
2. Click "Reset to Defaults"
3. Verify all settings reset
4. No errors

---

## Regression Testing

After any code changes, run this quick regression suite:

1. ✅ Extension loads without errors
2. ✅ Popup opens and shows all features
3. ✅ Default spacing applies to new page
4. ✅ Toggle each feature on/off successfully
5. ✅ Settings persist across reload
6. ✅ Performance metrics within acceptable range
7. ✅ No console errors on 5 different websites

---

## Bug Reporting Template

When filing a bug:

```
**Browser:** Chrome 120
**ReadLens Version:** 1.0.0
**URL:** https://example.com
**Features Enabled:** Spacing, Bionic Reading
**Steps to Reproduce:**
1. ...
2. ...
3. ...

**Expected:** ...
**Actual:** ...

**Console Errors:** (paste here)
**Screenshots:** (attach)
```

---

## Automated Testing (Future)

Future test automation opportunities:

- Unit tests for text segmentation
- Unit tests for bionic calculation
- Integration tests with Puppeteer
- Visual regression tests
- Performance benchmarks

---

## Test Sign-Off

Before marking testing complete:

- [ ] All 5 core features tested individually
- [ ] Integration tests passed
- [ ] Performance benchmarks met
- [ ] No console errors on 10+ different websites
- [ ] Settings persistence verified
- [ ] Accessibility requirements met
- [ ] Edge cases handled gracefully

---

**Last Updated:** 2025
**Tested By:** [Your Name]
**Test Environment:** Chrome 120.0, macOS/Windows/Linux
