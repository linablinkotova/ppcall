# Assets Directory

Place your application icon here.

## Required Files

- `icon.ico` - Windows icon file (256x256 recommended)
  - Used for the application icon
  - Used in the installer
  - Used in Windows taskbar and shortcuts

## Creating an Icon

1. Create a 256x256 pixel image (PNG format)
2. Convert to ICO format using:
   - Online tools: https://convertio.co/png-ico/ or https://icoconvert.com/
   - Windows: Use IcoFX or similar tools
   - Command line: Use ImageMagick or other tools

3. Save as `icon.ico` in this directory

## Optional Files

- `icon.png` - PNG version of the icon (for other platforms)
- `icon.icns` - macOS icon format (if building for macOS)

If no icon is provided, electron-builder will use a default Electron icon.

