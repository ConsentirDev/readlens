# ReadLens Quick Start

Get ReadLens running in 2 minutes!

## Step 1: Load Extension in Chrome

1. Open Google Chrome
2. Go to `chrome://extensions`
3. Enable **"Developer mode"** (toggle in top right corner)
4. Click **"Load unpacked"**
5. Navigate to and select: `/Users/jordan/readlens`
6. You should see **ReadLens** in your extensions list

✅ **Success:** You'll see a default extension icon in your Chrome toolbar (puzzle piece icon)

## Step 2: Test the Extension

### Test Enhanced Spacing (Enabled by Default)

1. Visit any article page: https://example.com
2. Notice the text spacing is slightly increased
3. Text should be more readable!

### Test Bionic Reading

1. Click the ReadLens icon in Chrome toolbar
2. Toggle **"Bionic Reading"** ON
3. Set intensity to 50%
4. Reload the page
5. You should see the first part of words **bolded**

### Test Reading Ruler

1. Open ReadLens popup
2. Toggle **"Reading Ruler"** ON
3. Set mode to "Follow Cursor"
4. Move your mouse over text
5. You should see a **yellow highlight** following your cursor

### Test Focus Mode

1. Visit a website with ads/sidebars (like a news site)
2. Open ReadLens popup
3. Toggle **"Focus Mode"** ON
4. Set intensity to "Medium"
5. Reload the page
6. Distractions should be hidden!

### Test Dyslexia Mode

1. Open ReadLens popup
2. Toggle **"Dyslexia Mode"** ON
3. Reload the page
4. Text should use Comic Sans font with increased spacing

## Step 3: Adjust Settings

1. Open ReadLens popup
2. Use sliders to adjust:
   - **Letter spacing**
   - **Line height**
   - **Bionic intensity**
3. Changes apply immediately (or on reload)

## Step 4: Check Console (Optional)

1. Press `F12` to open Chrome DevTools
2. Look for "ReadLens:" messages
3. Check performance metrics

Example output:
```
ReadLens: Initializing...
ReadLens: Main content identified: ARTICLE
ReadLens: Applied 234 bionic highlights
ReadLens: Performance: {total: 45.23ms}
```

## Troubleshooting

### Extension doesn't appear

- Make sure Developer mode is ON
- Try clicking "Load unpacked" again
- Check for errors at `chrome://extensions`

### Features don't work

1. Check if extension is enabled in popup
2. Reload the page after enabling features
3. Check browser console (F12) for errors
4. Some websites may have conflicting CSS

### Popup doesn't open

- Try refreshing the extensions page
- Reload the extension (click refresh icon)
- Check for manifest errors

## Quick Commands

- **Toggle Extension:** `Cmd+Shift+R` (Mac) or `Ctrl+Shift+R` (Windows/Linux)
- **Toggle Bionic:** `Cmd+Shift+B` (Mac) or `Ctrl+Shift+B` (Windows/Linux)
- **Open DevTools:** `F12` or `Cmd+Option+I` (Mac)

## Test Sites

Try these sites for testing:

- **Simple:** https://example.com
- **News:** Any news article on major news sites
- **Docs:** https://developer.mozilla.org
- **Blog:** Medium.com articles

## Known Working Features ✅

- ✅ Enhanced Spacing
- ✅ Bionic Reading (with Custom Highlight API)
- ✅ Dyslexia Mode
- ✅ Reading Ruler (3 modes)
- ✅ Focus Mode (distraction reducer)
- ✅ Dynamic content support
- ✅ Real-time setting updates

## Next Steps

- Read [INSTALL.md](INSTALL.md) for detailed installation
- Read [TESTING.md](TESTING.md) for comprehensive testing guide
- Report bugs by creating an issue

## Need Help?

Check the console (F12) for error messages and include them when reporting issues!

---

**Enjoy better reading!** 📖✨
