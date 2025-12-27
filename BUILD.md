# Building PPCall for Windows

This guide explains how to build a Windows executable from the Electron app.

## Prerequisites

1. **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
2. **npm** (comes with Node.js)
3. **Windows 10/11** (for building Windows executables)

## Step-by-Step Build Instructions

### 1. Install Dependencies

First, make sure all dependencies are installed:

```bash
npm install
```

### 2. Build for Windows

Run the build command:

```bash
npm run build:win
```

Or use the general build command:

```bash
npm run build
```

### 3. Find Your Built Application

After the build completes, you'll find the installer and portable version in the `dist` folder:

- **NSIS Installer**: `dist/PPCall Setup X.X.X.exe` - Full installer with setup wizard
- **Portable**: `dist/PPCall X.X.X.exe` - Standalone executable (no installation needed)

## Build Options

### Build Only Installer
```bash
npm run build:win
```

### Build Portable Version Only
You can modify `package.json` to change the target, or use:
```bash
npx electron-builder --win portable
```

### Build for Specific Architecture
```bash
npx electron-builder --win --x64    # 64-bit only
npx electron-builder --win --ia32    # 32-bit only
```

## What Gets Built

The build process creates:

1. **NSIS Installer** - A Windows installer that:
   - Creates Start Menu shortcuts
   - Creates Desktop shortcut
   - Allows custom installation directory
   - Can be uninstalled via Windows Settings

2. **Portable Executable** - A standalone `.exe` file that:
   - Runs without installation
   - Can be copied to any location
   - No admin rights required

## App Icon

The build expects an icon at `assets/icon.ico`. If you don't have one:

1. Create a 256x256 PNG image
2. Convert it to `.ico` format using an online converter or tool
3. Place it at `assets/icon.ico`

If no icon is provided, electron-builder will use a default icon.

## Troubleshooting

### Build Fails with "Cannot find module"
- Make sure you've run `npm install` first
- Try deleting `node_modules` and `package-lock.json`, then run `npm install` again

### Build is Slow
- This is normal for the first build
- Subsequent builds are faster due to caching

### Large File Size
- Electron apps are typically 100-200MB
- This includes Chromium and Node.js runtime
- Consider using `electron-builder` compression options if needed

### Antivirus False Positives
- Some antivirus software may flag Electron apps
- This is a known issue with Electron apps
- You may need to sign the executable (requires code signing certificate)

## Distribution

Once built, you can:

1. **Share the installer** - Users run `PPCall Setup X.X.X.exe` to install
2. **Share the portable** - Users can run `PPCall X.X.X.exe` directly
3. **Upload to a file host** - Share via cloud storage, GitHub Releases, etc.

## Advanced: Code Signing (Optional)

For production distribution, you may want to sign your executable:

1. Obtain a code signing certificate
2. Add to `package.json`:
```json
"win": {
  "certificateFile": "path/to/certificate.pfx",
  "certificatePassword": "password"
}
```

## Notes

- The built app includes all dependencies
- Users don't need Node.js installed to run the built app
- The signaling server code is included but users need to run it separately (or you can bundle it as a separate executable)

