# Icons

The `icon.svg` file contains the base icon design.

## TODO: Generate PNG files

Before loading the extension in Chrome, convert the SVG to PNG files:

```bash
# Using ImageMagick or similar tool
convert -background none icon.svg -resize 16x16 icon-16.png
convert -background none icon.svg -resize 32x32 icon-32.png
convert -background none icon.svg -resize 48x48 icon-48.png
convert -background none icon.svg -resize 128x128 icon-128.png
```

Or use an online SVG to PNG converter.

For now, you can create simple colored squares as placeholders for development.
