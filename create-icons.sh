#!/bin/bash
# Quick script to create placeholder icons
# These are simple colored squares for development

# Create assets/icons directory if it doesn't exist
mkdir -p assets/icons

# Create simple placeholder PNGs using ImageMagick (if available)
# If ImageMagick is not installed, the extension will load with default icons

if command -v convert &> /dev/null; then
    echo "Creating icons with ImageMagick..."

    # Create a gradient background
    convert -size 128x128 \
        gradient:'#4F46E5-#7C3AED' \
        -gravity center \
        -font Helvetica -pointsize 60 -fill white \
        -annotate +0+0 'RL' \
        assets/icons/icon-128.png

    # Resize to other sizes
    convert assets/icons/icon-128.png -resize 48x48 assets/icons/icon-48.png
    convert assets/icons/icon-128.png -resize 32x32 assets/icons/icon-32.png
    convert assets/icons/icon-128.png -resize 16x16 assets/icons/icon-16.png

    echo "Icons created successfully!"
else
    echo "ImageMagick not found. Extension will load with default icons."
    echo "To create custom icons, install ImageMagick and run this script again:"
    echo "  brew install imagemagick  # on macOS"
    echo "  sudo apt-get install imagemagick  # on Linux"
fi
