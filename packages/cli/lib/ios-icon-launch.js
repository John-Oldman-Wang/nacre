// iOS app icon and splash screen: the files with conventional names in the project root (icon.png,
// icon.icon, launch.png, launch.storyboard), plus launchScreen in nacre.config.json. Used by
// lib/ios.js.
'use strict';

const fs = require('fs');
const path = require('path');
const { fail, isPlainObject, copyDir } = require('./common.js');

// ---- App icon ----
//
// The icon uses a conventional file name, not an entry in nacre.config.json: icon.icon or icon.png
// in the project root (next to nacre.config.json).
//
//   icon.icon   icon file saved by Icon Composer (a directory containing icon.json and
//               layer images). Light, dark and tinted appearances are all in this one file
//   icon.png    a 1024x1024 image
//
// If both exist, icon.icon is used. **Not provided means no icon**: no error, no hint, no default
// image, and the home screen shows the system placeholder icon.
//
// Not in assets/, because that directory is copied whole into the app bundle for JS.

// The icon's name in the generated project. Either kind of file gets this name in the project, and
// the build setting points only to it
const ICON_NAME = 'AppIcon';
const ICON_SIZE = 1024;

// Find the project's icon and check that it is usable. null if not provided.
//
// **"Not provided" is not an error, "provided but unusable" is.** Without blocking the latter
// (observed in practice): a PNG of the wrong size fails the build with a message that does not
// reveal the cause, which is in another warning; an icon.icon written as a plain file builds fine
// and silently has no icon.
function findIcon(projectDir) {
  // The file name must match exactly. You cannot just ask "does icon.png exist": the macOS file
  // system is case-insensitive by default, so Icon.png would also say yes. So list the actual names
  // in the directory and compare
  const names = fs.readdirSync(projectDir);

  if (names.includes('icon.icon')) {
    const from = path.join(projectDir, 'icon.icon');
    const usage = 'It must be an icon saved by Icon Composer: a directory containing icon.json';
    if (!fs.statSync(from).isDirectory()) {
      fail('icon.icon is not a directory. ' + usage);
    }
    if (!fs.readdirSync(from).includes('icon.json')) {
      fail('icon.icon has no icon.json. ' + usage);
    }
    return { kind: 'composer', from };
  }

  if (names.includes('icon.png')) {
    const from = path.join(projectDir, 'icon.png');
    const usage = 'The app icon must be a ' + ICON_SIZE + '×' + ICON_SIZE + ' PNG';
    if (fs.statSync(from).isDirectory()) fail('icon.png is a directory. ' + usage);
    const size = pngSize(from);
    if (size === null) fail('icon.png is not a PNG file (bad file signature). ' + usage);
    if (size.width !== ICON_SIZE || size.height !== ICON_SIZE) {
      fail('icon.png is ' + size.width + '×' + size.height + '. ' + usage);
    }
    return { kind: 'png', from };
  }

  return null;
}

// Width and height of a PNG, null if not a PNG. A PNG starts with an 8-byte signature, immediately
// followed by the first chunk, which is always IHDR, starting with width and height as two 32-bit
// integers
function pngSize(file) {
  const head = Buffer.alloc(24);
  const fd = fs.openSync(file, 'r');
  const read = fs.readSync(fd, head, 0, 24, 0);
  fs.closeSync(fd);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (read < 24 || !head.subarray(0, 8).equals(signature) ||
      head.toString('latin1', 12, 16) !== 'IHDR') {
    return null;
  }
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

// Write the icon into the generated project (App/ was just laid down fresh; the previous icon is
// gone).
//
// icon.icon is copied whole as App/AppIcon.icon: XcodeGen recognizes the extension and puts it in
// the resources phase, and Xcode compiles it into the app's resource bundle. icon.png has no such
// path and has to be wrapped as an icon set in an asset catalog: a single image, no appearance
// variants
function writeIcon(icon, appDir) {
  if (icon === null) return;
  if (icon.kind === 'composer') {
    copyDir(icon.from, path.join(appDir, ICON_NAME + '.icon'));
    return;
  }
  const set = catalogEntry(appDir, ICON_NAME + '.appiconset', {
    images: [{ filename: 'icon.png', idiom: 'universal', platform: 'ios',
               size: ICON_SIZE + 'x' + ICON_SIZE }],
  });
  fs.copyFileSync(icon.from, path.join(set, 'icon.png'));
}

// Add an entry to the generated project's asset catalog (App/Assets.xcassets) and return its
// directory. The catalog itself is created only when needed: the icon (icon.png) and the splash
// screen (color, image) may both put things in it; with neither, the project has no asset catalog
const CATALOG_INFO = { author: 'xcode', version: 1 };
function catalogEntry(appDir, name, contents) {
  const catalog = path.join(appDir, 'Assets.xcassets');
  const entry = path.join(catalog, name);
  fs.mkdirSync(entry, { recursive: true });
  const json = (value) => JSON.stringify(value, null, 2) + '\n';
  fs.writeFileSync(path.join(catalog, 'Contents.json'), json({ info: CATALOG_INFO }));
  fs.writeFileSync(path.join(entry, 'Contents.json'), json({ ...contents, info: CATALOG_INFO }));
  return entry;
}

// ---- Splash screen ----
//
// The splash screen is what the system shows from app launch until the first frame is drawn. It is
// a background color plus a centered image, each optional:
//
//   color  launchScreen at the top level of nacre.config.json: one color ("#0A84FF"), or
//          per appearance { "light": "#FFFFFF", "dark": "#000000" }
//   image  launch.png in the project root, treated as 3x (360x360 pixels shows as 120x120 points),
//          the same image for light and dark
//
// Only a color gives a solid background; only an image puts it on the system background (white in
// light, black in dark); neither gives a blank screen. "Not given" is not an error and gives no
// hint.
//
// There is one more way out: put launch.storyboard in the project root and it is used as is,
// ignoring the two above (the same idea as icon.icon taking precedence over icon.png).
//
// For color plus image we write a storyboard rather than using the UILaunchScreen dictionary in
// Info.plist: that dictionary does not scale the image, and an image larger than the screen is
// simply cropped (observed in practice); a storyboard can do "show the image at its size, and scale
// it down proportionally when it does not fit".

// Names of these things in the generated project. Users never see them and should not depend on
// them
const LAUNCH_STORYBOARD = 'LaunchScreen';
const LAUNCH_COLOR = 'LaunchBackground';
const LAUNCH_IMAGE = 'LaunchLogo';
const LAUNCH_IMAGE_SCALE = 3;
// Measured (iPhone Air simulator): above a certain image size the system draws no splash screen and
// the whole screen is black. 2400x2400 (5.76 megapixels) works, 2600x2600 and 1300x5200 (6.76
// megapixels) do not; the aspect ratio does not matter, only the pixel count. The limit sits inside
// the range measured as fine, with a margin
const LAUNCH_IMAGE_MAX_PIXELS = 4000000;

// A color value: # plus 6 or 3 hex digits, case-insensitive. Returns [red, green, blue], 0–255;
// returns null if not recognized. The runtime's colors also accept 4 and 8 digits (with alpha) and
// color names, but these aren't accepted here: there is nothing behind the launch screen's
// background to show through, and the system's semantic color needn't be written (it is what you
// get without a background color)
function parseLaunchColor(value) {
  if (typeof value !== 'string' || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return null;
  const hex = value.length === 4 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1);
  return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

// The background color from the config. Returns { light, dark }, where dark being null means both
// appearances use the same color; returns null if not set.
//
// A value that can't be recognized also returns null and is treated as not set, without an error:
// the result of a mistake is visible on screen (the background is the system default), so
// generation doesn't block it. Only two forms are recognized: one color value, or an object whose
// light and dark are both color values (extra keys are ignored)
function readLaunchColor(config) {
  const value = config.launchScreen;
  if (typeof value === 'string') {
    const light = parseLaunchColor(value);
    return light === null ? null : { light, dark: null };
  }
  if (!isPlainObject(value)) return null;
  const light = parseLaunchColor(value.light);
  const dark = parseLaunchColor(value.dark);
  return light === null || dark === null ? null : { light, dark };
}

// Find the project's splash screen. null if nothing given.
//   { kind: 'storyboard', from }       the user's own launch.storyboard
//   { kind: 'generated', color, image } color and image, at least one of them
// Same as the icon: file names compared exactly; "not provided" is not an error, "provided but
// unusable" is
function findLaunchScreen(projectDir, config) {
  const names = fs.readdirSync(projectDir);

  if (names.includes('launch.storyboard')) {
    const from = path.join(projectDir, 'launch.storyboard');
    if (fs.statSync(from).isDirectory()) {
      fail('launch.storyboard is a directory. It must be a launch screen storyboard file');
    }
    return { kind: 'storyboard', from };
  }

  let image = null;
  if (names.includes('launch.png')) {
    const from = path.join(projectDir, 'launch.png');
    const usage = 'The launch screen image must be a PNG';
    if (fs.statSync(from).isDirectory()) fail('launch.png is a directory. ' + usage);
    const size = pngSize(from);
    if (size === null) fail('launch.png is not a PNG file (bad file signature). ' + usage);
    if (size.width * size.height > LAUNCH_IMAGE_MAX_PIXELS) {
      fail('launch.png is ' + size.width + '×' + size.height + ', more than ' +
           LAUNCH_IMAGE_MAX_PIXELS + ' pixels. When the image is too large the system draws no launch ' +
           'screen and the whole screen is black. It is shown at ' + LAUNCH_IMAGE_SCALE +
           'x (360×360 pixels is 120×120 points), so it does not need to be this large');
    }
    image = { from, ...size };
  }

  const color = readLaunchColor(config);
  return color === null && image === null ? null : { kind: 'generated', color, image };
}

// Write the splash screen into the generated project. Both paths end up as
// App/LaunchScreen.storyboard, which UILaunchStoryboardName in Info.plist points to
function writeLaunchScreen(launch, appDir) {
  if (launch === null) return;
  const to = path.join(appDir, LAUNCH_STORYBOARD + '.storyboard');
  if (launch.kind === 'storyboard') {
    fs.copyFileSync(launch.from, to);
    return;
  }
  const { color, image } = launch;
  if (color !== null) {
    // The color becomes a color set in the asset catalog: a color hard-coded in a storyboard does
    // not follow light/dark mode, but a color set referenced by name does
    const entry = (rgb) => ({
      idiom: 'universal',
      color: {
        'color-space': 'srgb',
        components: {
          red: hexByte(rgb[0]), green: hexByte(rgb[1]), blue: hexByte(rgb[2]), alpha: '1.000',
        },
      },
    });
    const colors = [entry(color.light)];
    if (color.dark !== null) {
      colors.push({ ...entry(color.dark),
                    appearances: [{ appearance: 'luminosity', value: 'dark' }] });
    }
    catalogEntry(appDir, LAUNCH_COLOR + '.colorset', { colors });
  }
  if (image !== null) {
    // Only the 3x entry: the pixel size divided by 3 is the size in points
    const set = catalogEntry(appDir, LAUNCH_IMAGE + '.imageset', {
      images: [{ filename: 'launch.png', idiom: 'universal', scale: LAUNCH_IMAGE_SCALE + 'x' }],
    });
    fs.copyFileSync(image.from, path.join(set, 'launch.png'));
  }
  fs.writeFileSync(to, launchStoryboard(color !== null, image));
}

const hexByte = (value) => '0x' + value.toString(16).toUpperCase().padStart(2, '0');

// The splash screen storyboard: one page, a background color, possibly an image.
//
// Four constraints on the image: centered horizontally and vertically, width and height no larger
// than the screen. The image's own size (its pixel size divided by 3) is a lower-priority
// requirement, used when it fits; when it does not, the two "no larger than" constraints win first,
// and scaleAspectFit scales it down proportionally inside the frame, so it is neither cropped nor
// distorted (observed in practice). Small images are not enlarged: the constraints are only upper
// bounds
function launchStoryboard(hasColor, image) {
  const background = hasColor
    ? `<color key="backgroundColor" name="${LAUNCH_COLOR}"/>`
    : '<color key="backgroundColor" systemColor="systemBackgroundColor"/>';
  const colorResource = hasColor
    ? `        <namedColor name="${LAUNCH_COLOR}">
            <color red="1" green="1" blue="1" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>
        </namedColor>`
    : `        <systemColor name="systemBackgroundColor">
            <color white="1" alpha="1" colorSpace="custom" customColorSpace="genericGamma22GrayColorSpace"/>
        </systemColor>`;
  let subviews = '';
  let constraints = '';
  let imageResource = '';
  if (image !== null) {
    const points = (pixels) => Math.round(pixels / LAUNCH_IMAGE_SCALE);
    subviews = `
                        <subviews>
                            <imageView clipsSubviews="YES" userInteractionEnabled="NO" contentMode="scaleAspectFit" image="${LAUNCH_IMAGE}" translatesAutoresizingMaskIntoConstraints="NO" id="logo"/>
                        </subviews>`;
    constraints = `
                        <constraints>
                            <constraint firstItem="logo" firstAttribute="centerX" secondItem="root" secondAttribute="centerX" id="logo-center-x"/>
                            <constraint firstItem="logo" firstAttribute="centerY" secondItem="root" secondAttribute="centerY" id="logo-center-y"/>
                            <constraint firstItem="logo" firstAttribute="width" relation="lessThanOrEqual" secondItem="root" secondAttribute="width" id="logo-max-width"/>
                            <constraint firstItem="logo" firstAttribute="height" relation="lessThanOrEqual" secondItem="root" secondAttribute="height" id="logo-max-height"/>
                        </constraints>`;
    imageResource = `        <image name="${LAUNCH_IMAGE}" width="${points(image.width)}" height="${points(image.height)}"/>
`;
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Generated by nacre. Do not edit: the next generate overwrites it. -->
<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" version="3.0" toolsVersion="23504" targetRuntime="iOS.CocoaTouch" propertyAccessControl="none" useAutolayout="YES" launchScreen="YES" useTraitCollections="YES" useSafeAreas="YES" colorMatched="YES" initialViewController="launch">
    <dependencies>
        <plugIn identifier="com.apple.InterfaceBuilder.IBCocoaTouchPlugin" version="23506"/>
        <capability name="Named colors" minToolsVersion="9.0"/>
        <capability name="System colors in document resources" minToolsVersion="11.0"/>
        <capability name="documents saved in the Xcode 8 format" minToolsVersion="8.0"/>
    </dependencies>
    <scenes>
        <scene sceneID="launch-scene">
            <objects>
                <viewController id="launch" sceneMemberID="viewController">
                    <view key="view" contentMode="scaleToFill" id="root">
                        <rect key="frame" x="0.0" y="0.0" width="393" height="852"/>
                        <autoresizingMask key="autoresizingMask" widthSizable="YES" heightSizable="YES"/>${subviews}
                        ${background}${constraints}
                    </view>
                </viewController>
                <placeholder placeholderIdentifier="IBFirstResponder" id="first-responder" sceneMemberID="firstResponder"/>
            </objects>
        </scene>
    </scenes>
    <resources>
${imageResource}${colorResource}
    </resources>
</document>
`;
}

module.exports = { ICON_NAME, LAUNCH_STORYBOARD, findIcon, writeIcon, findLaunchScreen, writeLaunchScreen };
