#!/usr/bin/env node
// @nacrejs/cli: generate the ios/ directory of a Nacre project.
//
//   nacre generate <project dir> [options]
//
//     --runtime=framework   reference the prebuilt Nacre.xcframework (the default, what users do)
//     --runtime=source      reference the runtime's Xcode project as a subproject (for our own
//                           development; one changed line of C++ takes effect on rebuild)
//     --runtime-path=<dir>  where the runtime source is in source mode; defaults to <repo>/ios
//
// **This package contains only the command, nothing that goes into ios/.** The runtime, the host
// shell and the manifest are in the @nacrejs/ios the project installs itself
// (<project>/node_modules/@nacrejs/ios), and the command looks there, the same way it finds
// capability packages. That way the command belongs to no platform, and the platform's files travel
// with the platform package, at the same version as the runtime.
//
// The manifest (nacre-ios.json) is the contract between the two packages, and it carries a format
// version, manifestVersion. When the manifest format changes, this number goes up; the command
// stops when it meets a version it doesn't know, rather than guessing.
//
// The generated ios/ **can be deleted entirely and regenerated** (Expo calls this CNG). So it
// shouldn't be edited by hand, and it isn't checked in.
'use strict';

const fs = require('fs');
const path = require('path');

// Manifest format versions this command understands
const MANIFEST_VERSION = 1;

// Where the project's installed @nacrejs/ios is, and its manifest. loadPlatform fills them in at
// the start of generate; the functions below are only called after that
let IOS_PKG = null;
let MANIFEST = null;

function fail(message) {
  console.error('nacre: ' + message);
  process.exit(1);
}

// Finds the @nacrejs/ios the project installed and reads its manifest. Read-only; writes nothing
function loadPlatform(projectDir) {
  const dir = path.join(projectDir, 'node_modules', '@nacrejs', 'ios');
  const manifestPath = path.join(dir, 'nacre-ios.json');
  if (!fs.existsSync(manifestPath)) {
    fail('@nacrejs/ios is not installed in ' + projectDir +
         '. It holds the runtime and the app shell this command puts into ios/. Run: npm install @nacrejs/ios');
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.manifestVersion !== MANIFEST_VERSION) {
    fail('the installed @nacrejs/ios uses manifest version ' +
         (manifest.manifestVersion === undefined ? '(none)' : JSON.stringify(manifest.manifestVersion)) +
         ', but this @nacrejs/cli reads manifest version ' + MANIFEST_VERSION +
         '. Update @nacrejs/cli and @nacrejs/ios so that they match');
  }
  IOS_PKG = dir;
  MANIFEST = manifest;
}

// Swift module name: only letters, digits and underscores, not starting with a digit. **Must not be
// the same as the runtime's module name (Nacre)**: then import Nacre in the app would import
// itself, and Swift reports cannot find 'NacreRuntime' in scope.
function moduleNameFor(name) {
  let id = name.replace(/[^A-Za-z0-9_]/g, '');
  if (id === '' || /^[0-9]/.test(id)) id = 'App' + id;
  return id === MANIFEST.moduleName ? id + 'App' : id;
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

// A scalar in a piece of YAML. Values in the manifest are all strings or arrays of strings
function yamlValue(value) {
  if (Array.isArray(value)) {
    return '[' + value.map((item) => JSON.stringify(String(item))).join(', ') + ']';
  }
  return JSON.stringify(String(value));
}

function settingsBlock(settings, indent) {
  return Object.entries(settings)
    .filter(([key]) => key !== '//')
    .map(([key, value]) => indent + key + ': ' + yamlValue(value))
    .join('\n');
}

// Which capability packages the project installed.
//
// **Installing is declaring**: whichever capability package the project's package.json depends on,
// the generated project embeds that framework; for ones not installed, the build has no trace of it
// and the corresponding JS property does not exist. There is no separate "capability list" to write
// again; that would allow the state "installed but forgot to list".
//
// **Only direct dependencies count.** A library that itself depends on a capability package should
// not make the apps using it quietly embed an extra framework: that would be choosing for the user
// (it may bring a privacy declaration, a usage text). To use it, install it yourself, the same
// convention as npm's peerDependencies.
//
// A package is a capability package if the nacre-ios.json at its root has capability.
function findCapabilities(projectDir) {
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) return [];
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const names = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
  const found = [];
  // Sorted: the order of adding to the project is the same every time, so the generated project.yml
  // is stable
  for (const name of names.sort()) {
    const dir = path.join(projectDir, 'node_modules', name);
    // Listed as a dependency but not installed: there is no way to know whether it is a capability
    // package. Skipping it would mean "installed but not wired in", with no error, so stop right
    // here
    if (!fs.existsSync(dir)) fail('dependency ' + name + ' is not installed. Run npm install in the project first');
    const manifestPath = path.join(dir, 'nacre-ios.json');
    if (!fs.existsSync(manifestPath)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!manifest.capability) continue;
    // The xcframework is required. Only packages in the runtime repository have a target (it is a
    // target name in the runtime project); third-party packages have none, and use their prebuilt
    // framework even when referencing source
    if (typeof manifest.xcframework !== 'string' || manifest.xcframework === '') {
      fail(name + ': nacre-ios.json must have "xcframework", the file name of the prebuilt framework in the package');
    }
    if (manifest.target !== undefined &&
        (typeof manifest.target !== 'string' || manifest.target === '')) {
      fail(name + ': "target" in nacre-ios.json must be a target name in the runtime project; third-party packages leave it out');
    }
    // Capability packages depend on the interface the core gives them (NacreExtension.h and the
    // built-in scripts' ctx). If the two versions drift apart, things only break in odd ways at run
    // time, so block it here
    const need = manifest.requires && manifest.requires.runtimeVersion;
    if (need && need !== MANIFEST.runtimeVersion) {
      fail(name + ' needs runtime ' + need + ', but the installed @nacrejs/ios is ' + MANIFEST.runtimeVersion);
    }
    // What this package needs the project to write: which Info.plist keys (usage text shown to the
    // user), which entitlements. It only says which keys are needed; the content is up to the
    // project: usage text is a sentence for the end user, and the package cannot write it for them
    const requires = manifest.requires || {};
    for (const slot of ['infoPlist', 'entitlements']) {
      const keys = requires[slot];
      if (keys !== undefined &&
          !(Array.isArray(keys) && keys.every((key) => typeof key === 'string' && key !== ''))) {
        fail(name + ': requires.' + slot + ' in nacre-ios.json must be a list of keys');
      }
    }
    const realDir = fs.realpathSync(dir);
    found.push({ package: name, dir: realDir,
                 target: manifest.target, xcframework: manifest.xcframework,
                 infoPlist: requires.infoPlist || [], entitlements: requires.entitlements || [],
                 vendored: readVendoredFrameworks(name, realDir, manifest.vendoredFrameworks),
                 systemFrameworks: readSystemFrameworks(name, manifest.systemFrameworks) });
  }
  // After being copied into ios/ they are all at the same level, so file names must not clash
  const owners = new Map([[MANIFEST.xcframework, '@nacrejs/ios']]);
  for (const cap of found) {
    for (const file of [cap.xcframework, ...cap.vendored.map((v) => v.file)]) {
      if (owners.has(file)) {
        fail(cap.package + ' and ' + owners.get(file) + ' both ship ' + file +
             ': frameworks embedded in the app cannot share a name');
      }
      owners.set(file, cap.package);
    }
  }
  return found;
}

// Third-party prebuilt frameworks a package ships with (vendoredFrameworks in the manifest).
//
// A native module often wraps someone else's SDK, which is itself an .xcframework. It must be
// embedded in the app together with the module's framework: the module's binary records "I need to
// load it", and if the app lacks it it crashes at launch. Written as paths relative to the package
// directory.
//
// **Only dynamic ones are accepted.** A static library is not something to embed in the app: it
// should be linked in when the module's own framework is built, after which the package no longer
// needs to ship it. Embedding a static framework in the app gets it rejected when installing on a
// device
function readVendoredFrameworks(name, dir, list) {
  if (list === undefined) return [];
  const where = name + ': vendoredFrameworks in nacre-ios.json';
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string' && item !== '')) {
    fail(where + ' must be a list of paths to .xcframework directories inside the package, e.g. ["vendor/RiskSDK.xcframework"]');
  }
  return list.map((item) => {
    if (!item.endsWith('.xcframework')) {
      fail(where + ': ' + item + ' is not an .xcframework. Only .xcframework is accepted' +
           ' (a bare .framework does not say whether it is for devices or the simulator)');
    }
    const full = path.resolve(dir, item);
    if (path.isAbsolute(item) || path.relative(dir, full).startsWith('..')) {
      fail(where + ': ' + item + ' points outside the package. Use a relative path inside the package directory');
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) {
      fail(where + ': ' + item + ' does not exist (or is not a directory): ' + full);
    }
    if (isStaticXcframework(full)) {
      fail(where + ': ' + item + ' contains a static library. Link static libraries into your own ' +
           'framework when you build it; list only dynamic frameworks that must be embedded in the app here');
    }
    return { from: full, file: path.basename(item) };
  });
}

// Whether an xcframework is a static library: a slice contains a .a, or the binary in the
// .framework is an archive (the file starts with !<arch>)
function isStaticXcframework(dir) {
  for (const slice of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!slice.isDirectory()) continue;
    for (const entry of fs.readdirSync(path.join(dir, slice.name), { withFileTypes: true })) {
      if (entry.name.endsWith('.a')) return true;
      if (!entry.isDirectory() || !entry.name.endsWith('.framework')) continue;
      const binary = path.join(dir, slice.name, entry.name, path.basename(entry.name, '.framework'));
      if (!fs.existsSync(binary) || !fs.statSync(binary).isFile()) continue;
      const head = Buffer.alloc(8);
      const fd = fs.openSync(binary, 'r');
      fs.readSync(fd, head, 0, 8, 0);
      fs.closeSync(fd);
      if (head.toString('latin1') === '!<arch>\n') return true;
    }
  }
  return false;
}

// System frameworks and libraries a package needs the app to link (systemFrameworks in the
// manifest).
//
// System frameworks a dynamic framework uses itself are recorded in its binary and need not be
// listed. What needs listing is the kind third-party SDK integration docs describe as "add these
// frameworks to your project": the SDK looks up classes by name at run time (NSClassFromString) or
// weak-links them, and that system framework is only loaded if someone links it
function readSystemFrameworks(name, list) {
  if (list === undefined) return [];
  const where = name + ': systemFrameworks in nacre-ios.json';
  if (!Array.isArray(list) || !list.every((item) => typeof item === 'string')) {
    fail(where + ' must be a list of names, e.g. ["CoreTelephony.framework", "libz.tbd"]');
  }
  for (const item of list) {
    if (item.endsWith('.xcframework')) {
      fail(where + ': ' + item + ' is an .xcframework. Frameworks shipped with the package go in ' +
           'vendoredFrameworks; this list is for system frameworks only');
    }
    // System frameworks are Xxx.framework, system libraries libxxx.tbd. Names only, no paths
    if (!/^[A-Za-z0-9_]+\.framework$/.test(item) && !/^lib[A-Za-z0-9_.+-]+\.tbd$/.test(item)) {
      fail(where + ': ' + JSON.stringify(item) + ' is not recognized. Write system frameworks as Xxx.framework ' +
           'and system libraries as libxxx.tbd: the name only, no path');
    }
  }
  return list;
}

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

// ---- Project settings: languages, Info.plist, entitlements ----
//
// All of these come from nacre.config.json; nothing in the generated ios/ needs editing by hand.

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// A one-line value in YAML. All JSON syntax is valid YAML, but put a space after colons and commas
// (the parser XcodeGen uses does not always accept "a":1 written tightly). plists have no null
function yamlInline(value, where) {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) {
    return '[' + value.map((item) => yamlInline(item, where)).join(', ') + ']';
  }
  if (isPlainObject(value)) {
    return '{' + Object.entries(value)
      .map(([key, item]) => JSON.stringify(key) + ': ' + yamlInline(item, where))
      .join(', ') + '}';
  }
  fail(where + ' has a value the project file cannot express (' + String(value) +
       '): only strings, numbers, booleans, arrays and objects are allowed');
}

// One line in a .strings file
function stringsLine(key, text) {
  const escaped = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  return '"' + key + '" = "' + escaped + '";\n';
}

// The languages the App supports. The first one is the default language.
//
// Why declare them: measured, an App that declares no language gets system-provided text (error
// messages, the system's built-in buttons) always in English, not following the phone's language;
// only when declared does it follow. This is unrelated to whether there are permission strings
function readLanguages(config) {
  const ios = config.ios || {};
  if (ios.languages === undefined) return [];
  const list = ios.languages;
  if (!Array.isArray(list) || list.length === 0 || !list.every((item) => typeof item === 'string')) {
    fail('ios.languages must be a list of language codes, the first one being the default, e.g. ["en", "zh-Hans"]');
  }
  for (const code of list) {
    // Localization directory names the system recognizes: en, zh-Hans, pt-BR and the like
    if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) {
      fail('ios.languages: ' + JSON.stringify(code) + ' does not look like a language code (e.g. en, zh-Hans, pt-BR)');
    }
    if (list.indexOf(code) !== list.lastIndexOf(code)) {
      fail('ios.languages: ' + code + ' is listed twice');
    }
  }
  return list;
}

// Whether a value is "text written per language": an object, all values strings, at least one key a
// declared language. An object with no language among its keys is an ordinary dictionary (like
// NSAppTransportSecurity). If so, returns { the default language's text, per-language texts },
// checking three kinds of mistakes along the way
function localized(value, languages, where) {
  if (!isPlainObject(value)) return null;
  const keys = Object.keys(value);
  const allText = keys.length > 0 && keys.every((key) => typeof value[key] === 'string');
  if (!allText) return null;
  if (languages.length === 0) {
    // No language declared. If it looks like per-language text (all keys look like language codes),
    // report an error so it is not silently written into Info.plist as a dictionary
    const looksLocalized = keys.every((key) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(key));
    if (looksLocalized) {
      fail(where + ' is written per language, but the app does not declare its languages. Add ios.languages, e.g. ' +
           JSON.stringify(keys));
    }
    return null;
  }
  if (!keys.some((key) => languages.includes(key))) return null;
  const unknown = keys.filter((key) => !languages.includes(key));
  if (unknown.length > 0) {
    fail(where + ': ' + unknown.join(', ') + ' is not in ios.languages (' +
         languages.join(', ') + '). Is the language code misspelled, or missing from ios.languages?');
  }
  const fallback = value[languages[0]];
  if (fallback === undefined || fallback.trim() === '') {
    fail(where + ' has no text for the default language ' + languages[0]);
  }
  return { fallback, byLanguage: value };
}

// These keys each have a dedicated config option; writing them in ios.infoPlist would conflict with
// them
const RESERVED_INFO_KEYS = {
  CFBundleIdentifier: 'bundleId',
  CFBundleDisplayName: 'displayName',
  CFBundleShortVersionString: 'version',
  CFBundleVersion: 'buildNumber',
  CFBundleURLTypes: 'ios.urlSchemes',
  UISupportedInterfaceOrientations: 'ios.orientations',
  // The splash screen is configured by the generator: which of these two keys is used, when a color
  // or image is given, depends on what was given
  UILaunchScreen: 'launchScreen',
  UILaunchStoryboardName: 'launchScreen',
};

// These schemes belong to the system: declaring them in an app does nothing, the system still hands
// them to its own apps (listed in Apple's documentation "Defining a custom URL scheme for your
// app"). Someone writing https most likely wants universal links, which is a different setup
const SYSTEM_URL_SCHEMES = ['http', 'https', 'mailto', 'tel', 'sms', 'facetime', 'facetime-audio'];

// Which custom schemes the app handles (myapp://…). When another app or a link opens us with one
// of these schemes, JS receives the openurl event on application.
//
// The name syntax is defined by RFC 3986: starts with a letter, followed by letters, digits, +, -,
// .. The system does not complain about a malformed name, that scheme just never opens this app, so
// it is blocked here
function readURLSchemes(ios) {
  const list = ios.urlSchemes;
  if (list === undefined) return [];
  const usage = 'ios.urlSchemes must be a list of scheme names (without ://), e.g. ["myapp"]';
  if (!Array.isArray(list)) fail(usage);
  const seen = new Set();
  for (const scheme of list) {
    if (typeof scheme !== 'string') {
      fail(usage + '; ' + JSON.stringify(scheme) + ' is not a string');
    }
    if (!/^[A-Za-z][A-Za-z0-9+.-]*$/.test(scheme)) {
      fail('ios.urlSchemes: ' + JSON.stringify(scheme) + ' is not a scheme name. ' +
           'It must start with a letter, followed only by letters, digits, +, - and .' +
           (scheme.includes(':') ? ' (no ://)' : ''));
    }
    // Scheme names are case-insensitive
    const key = scheme.toLowerCase();
    if (SYSTEM_URL_SCHEMES.includes(key)) {
      fail('ios.urlSchemes: ' + scheme + ' is a system scheme; an app that declares it never receives it. ' +
           'To open the app from https links, set up universal links (associated domains), not this');
    }
    if (seen.has(key)) fail('ios.urlSchemes: ' + scheme + ' is listed twice (scheme names are case-insensitive)');
    seen.add(key);
  }
  return list;
}

// Orientations the app allows. Names are the same as a page's supportedInterfaceOrientations in JS,
// including the three combined names; omitted means portrait only. A page's
// supportedInterfaceOrientations narrows further within this range
const ORIENTATIONS = {
  portrait: ['UIInterfaceOrientationPortrait'],
  portraitUpsideDown: ['UIInterfaceOrientationPortraitUpsideDown'],
  landscapeLeft: ['UIInterfaceOrientationLandscapeLeft'],
  landscapeRight: ['UIInterfaceOrientationLandscapeRight'],
  landscape: ['UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
  all: ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown',
        'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
  allButUpsideDown: ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft',
                     'UIInterfaceOrientationLandscapeRight'],
};
const ORIENTATION_ORDER = ORIENTATIONS.all;

function readOrientations(ios) {
  const list = ios.orientations;
  if (list === undefined) return ['UIInterfaceOrientationPortrait'];
  const choices = Object.keys(ORIENTATIONS).join(', ');
  if (!Array.isArray(list)) fail('ios.orientations must be a list of orientation names, e.g. ["portrait", "landscape"]');
  if (list.length === 0) fail('ios.orientations needs at least one orientation; expected some of: ' + choices);
  const chosen = new Set();
  for (const name of list) {
    const values = typeof name === 'string' ? ORIENTATIONS[name] : undefined;
    if (values === undefined) {
      fail('ios.orientations has no value ' + JSON.stringify(name) + '; expected one of: ' + choices);
    }
    for (const value of values) chosen.add(value);
  }
  return ORIENTATION_ORDER.filter((value) => chosen.has(value));
}

// Reads the config into the things generating the project needs:
//   info         keys and values written into Info.plist (localized text takes the default
//                language's string; ios.urlSchemes becomes CFBundleURLTypes here)
//   strings      language -> { key: the text in that language }, written as each language's
//                InfoPlist.strings
//   entitlements entitlement keys and values
//   notes        messages to show during generation
function readProjectConfig(config, capabilities) {
  if (typeof config.name !== 'string' || config.name === '') {
    fail('"name" in nacre.config.json must be a string: it names the project and the product. ' +
         'For the name shown under the icon use displayName, which can be written per language');
  }
  const ios = config.ios === undefined ? {} : config.ios;
  if (!isPlainObject(ios)) fail('"ios" in nacre.config.json must be an object');
  const languages = readLanguages(config);
  const info = {};
  const strings = {};
  for (const code of languages) strings[code] = {};
  const notes = [];

  // A text that may be written per language
  const addText = (key, value, where) => {
    const texts = localized(value, languages, where);
    if (texts === null) return false;
    info[key] = texts.fallback;
    const missing = [];
    for (const code of languages) {
      if (typeof texts.byLanguage[code] === 'string' && texts.byLanguage[code].trim() !== '') {
        strings[code][key] = texts.byLanguage[code];
      } else {
        missing.push(code);
      }
    }
    if (missing.length > 0) {
      notes.push(where + ' has no text for ' + missing.join(', ') + '; these languages show the default (' +
                 languages[0] + ') text');
    }
    return true;
  };

  // The name under the icon. Written into every language's file: the system does not recognize a
  // language whose localization directory is empty
  const displayName = config.displayName === undefined ? config.name : config.displayName;
  if (!addText('CFBundleDisplayName', displayName, 'displayName')) {
    if (typeof displayName !== 'string' || displayName === '') {
      fail('displayName must be a string, or an object written per language');
    }
    info.CFBundleDisplayName = displayName;
  }
  for (const code of languages) {
    if (strings[code].CFBundleDisplayName === undefined) {
      strings[code].CFBundleDisplayName = info.CFBundleDisplayName;
    }
  }

  if (ios.infoPlist !== undefined && !isPlainObject(ios.infoPlist)) {
    fail('ios.infoPlist must be an object: Info.plist keys and their values');
  }
  for (const [key, value] of Object.entries(ios.infoPlist || {})) {
    const where = 'ios.infoPlist.' + key;
    if (RESERVED_INFO_KEYS[key] !== undefined) {
      fail(where + ': this key is controlled by ' + RESERVED_INFO_KEYS[key] + ' in nacre.config.json; change that instead');
    }
    if (key === 'UIApplicationSceneManifest') {
      fail(where + ': UIApplicationSceneManifest is set by the app shell and cannot be changed here');
    }
    if (value === null || value === undefined) {
      fail(where + ' has no value. Remove the line if you do not want this key');
    }
    if (!addText(key, value, where)) {
      yamlInline(value, where);   // check now, so an error can name the key
      info[key] = value;
    }
  }

  if (ios.entitlements !== undefined && !isPlainObject(ios.entitlements)) {
    fail('ios.entitlements must be an object: entitlement keys and their values');
  }
  // Custom schemes: one group, identified by the app's bundle id. Role is Editor: these schemes are
  // defined by this app (Viewer means "I can open schemes defined by others")
  info.UISupportedInterfaceOrientations = readOrientations(ios);
  const urlSchemes = readURLSchemes(ios);
  if (urlSchemes.length > 0) {
    info.CFBundleURLTypes = [{
      CFBundleTypeRole: 'Editor',
      CFBundleURLName: config.bundleId,
      CFBundleURLSchemes: urlSchemes,
    }];
  }

  const entitlements = { ...(ios.entitlements || {}) };
  for (const [key, value] of Object.entries(entitlements)) {
    if (value === null || value === undefined) fail('ios.entitlements.' + key + ' has no value');
    yamlInline(value, 'ios.entitlements.' + key);
  }

  // Has the project written what the capability packages need? **Block it here**: an app missing
  // usage text builds and runs fine, and only crashes the first time the user uses that feature, or
  // gets rejected on upload to the App Store
  const problems = [];
  for (const cap of capabilities) {
    for (const key of cap.infoPlist) {
      const value = info[key];
      if (typeof value !== 'string' || value.trim() === '') {
        problems.push(cap.package + ' needs ' + key + ' in Info.plist: a sentence shown to the user ' +
                      'explaining why the app needs this permission. Put it in ios.infoPlist in ' +
                      'nacre.config.json');
      }
    }
    for (const key of cap.entitlements) {
      if (entitlements[key] === undefined) {
        problems.push(cap.package + ' needs the entitlement ' + key +
                      '. Put it in ios.entitlements in nacre.config.json');
      }
    }
  }
  if (problems.length > 0) fail(problems.join('\n          '));

  return { languages, info, strings, entitlements, notes };
}

function projectYaml(config, runtime, capabilities, project, icon, launch) {
  const name = config.name;
  const moduleName = moduleNameFor(name);
  const { languages, info, entitlements } = project;
  // The project's own keys in Info.plist. CFBundleDisplayName is among them
  const infoLines = Object.entries(info)
    .map(([key, value]) => '        ' + key + ': ' + yamlInline(value, key))
    .join('\n');
  const languageOption = languages.length > 0
    ? '\n  developmentLanguage: ' + yamlInline(languages[0])
    : '';
  const localizations = languages.length > 0
    ? '\n        CFBundleLocalizations: ' + yamlInline(languages)
    : '';
  const entitlementBlock = Object.keys(entitlements).length > 0
    ? '    entitlements:\n      path: App/App.entitlements\n      properties:\n' +
      Object.entries(entitlements)
        .map(([key, value]) => '        ' + JSON.stringify(key) + ': ' + yamlInline(value, key))
        .join('\n') + '\n'
    : '';
  const excluded = Object.entries(MANIFEST.excludedArchitectures || {})
    .map(([sdk, archs]) => `    EXCLUDED_ARCHS[sdk=${sdk}*]: ${archs.join(' ')}`)
    .join('\n');

  // Two ways to reference the runtime. source references the project, framework references the
  // build product
  const references = runtime.mode === 'source'
    ? `projectReferences:\n  NacreRuntime:\n    path: ${runtime.projectPath}\n\n`
    : '';
  // The core, plus every capability package the project installed. Each must be embedded in the app
  // and signed: they are separate frameworks, and capability packages only link the core without
  // embedding it. When a package has no target (third-party packages), its prebuilt framework is
  // used even when referencing source. Third-party frameworks shipped with packages come after,
  // embedded and signed the same way
  const usesTarget = (c) => runtime.mode === 'source' && c.target !== undefined;
  const names = [
    runtime.mode === 'source' ? `target: NacreRuntime/${MANIFEST.moduleName}`
                              : `framework: ${MANIFEST.xcframework}`,
    ...capabilities.map((c) => (usesTarget(c) ? `target: NacreRuntime/${c.target}`
                                              : `framework: ${c.xcframework}`)),
    ...capabilities.flatMap((c) => c.vendored.map((v) => `framework: ${v.file}`)),
  ];
  // System frameworks the packages need the app to link. Listed once even if several packages need
  // the same one; sorted to keep the generated project stable
  const sdks = [...new Set(capabilities.flatMap((c) => c.systemFrameworks))].sort();
  const dependency = [
    ...names.map((line) => `      - ${line}\n        embed: true\n        codeSign: true`),
    ...sdks.map((sdk) => `      - sdk: ${sdk}`),
  ].join('\n');

  return `# Generated by nacre. Do not edit: the next generate overwrites it.
# To change something, edit nacre.config.json in the project root.
name: ${name}

options:
  bundleIdPrefix: ${config.bundleId.split('.').slice(0, -1).join('.') || 'app'}
  deploymentTarget:
    iOS: "${config.deploymentTarget || MANIFEST.deploymentTarget}"
  createIntermediateGroups: true${languageOption}

${references}targets:
  App:
    type: application
    platform: iOS
    sources:
      - path: App
      # The whole directory goes into the app bundle as a resource (at ${MANIFEST.js.directory}/)
      - path: ${MANIFEST.js.directory}
        type: folder
        buildPhase: resources
    dependencies:
${dependency}
    info:
      path: App/Info.plist
      properties:
${infoLines}${localizations}
        CFBundleShortVersionString: "${config.version || '0.1.0'}"
        CFBundleVersion: "${config.buildNumber || '1'}"
        ${launch === null ? 'UILaunchScreen: {}'
                          : 'UILaunchStoryboardName: ' + JSON.stringify(LAUNCH_STORYBOARD)}
        UIApplicationSupportsIndirectInputEvents: true
        UIApplicationSceneManifest:
          UIApplicationSupportsMultipleScenes: false
          UISceneConfigurations:
            UIWindowSceneSessionRoleApplication:
              - UISceneConfigurationName: Default Configuration
                UISceneDelegateClassName: $(PRODUCT_MODULE_NAME).SceneDelegate
${entitlementBlock}    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: ${config.bundleId}
        PRODUCT_NAME: ${name}
        # Must differ from the runtime's module name ${MANIFEST.moduleName}; otherwise import ${MANIFEST.moduleName} imports the app itself
        PRODUCT_MODULE_NAME: ${moduleName}
        # The icon name. With no icon it must be set to empty explicitly: XcodeGen defaults an app to
        # AppIcon, and the build fails when the asset catalog exists but has no such icon
        ASSETCATALOG_COMPILER_APPICON_NAME: ${icon === null ? '""' : JSON.stringify(ICON_NAME)}
        SWIFT_VERSION: "5.0"
${settingsBlock(MANIFEST.appSettings, '        ')}

settings:
  base:
    ARCHS: ${(MANIFEST.architectures || ['arm64']).join(' ')}
${excluded}
${settingsBlock(MANIFEST.projectSettings, '    ')}
`;
}

function generate(projectDir, options) {
  loadPlatform(projectDir);
  const configPath = path.join(projectDir, 'nacre.config.json');
  if (!fs.existsSync(configPath)) fail('cannot find ' + configPath);
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!config.name || !config.bundleId) fail('nacre.config.json must have "name" and "bundleId"');
  // If the config has errors, stop before touching any file
  const capabilities = findCapabilities(projectDir);
  const project = readProjectConfig(config, capabilities);
  const icon = findIcon(projectDir);
  const launch = findLaunchScreen(projectDir, config);

  const iosDir = path.join(projectDir, 'ios');
  const runtime = { mode: options.runtime };
  if (runtime.mode === 'source') {
    const src = path.resolve(options.runtimePath || path.join(__dirname, '..', '..', '..', 'ios'));
    if (!fs.existsSync(path.join(src, 'project.yml'))) {
      fail('--runtime=source needs the runtime source directory (the one containing project.yml); got ' + src +
           '. Pass --runtime-path=<dir>');
    }
    // XcodeGen's projectReferences use relative paths, relative to the generated ios/
    runtime.projectPath = path.relative(iosDir, path.join(src, MANIFEST.moduleName + '.xcodeproj'));
  }

  // Template: the host shell. Laid down fresh every time, overwriting hand edits; this is
  // intentional
  fs.rmSync(path.join(iosDir, 'App'), { recursive: true, force: true });
  copyDir(path.join(IOS_PKG, 'template'), iosDir);

  // The project's own icon and splash screen. If not provided, nothing is written
  writeIcon(icon, path.join(iosDir, 'App'));
  writeLaunchScreen(launch, path.join(iosDir, 'App'));

  // One localization directory per language, holding the app name and usage texts in that language.
  // App/ is laid down fresh every time, so removed languages leave no directory behind
  for (const code of project.languages) {
    const dir = path.join(iosDir, 'App', code + '.lproj');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'InfoPlist.strings'),
      Object.entries(project.strings[code]).map(([key, text]) => stringsLine(key, text)).join(''));
  }

  // Prebuilt products: the core is in @nacrejs/ios, each capability in its own package. When
  // referencing source, the core and packages with a target are not copied (the runtime project
  // builds them); packages without a target and third-party frameworks shipped with packages are
  // copied in both modes
  {
    const files = [
      ...(runtime.mode === 'framework' ? [{ src: path.join(IOS_PKG, MANIFEST.xcframework), owner: '@nacrejs/ios' }] : []),
      ...capabilities
        .filter((c) => runtime.mode === 'framework' || c.target === undefined)
        .map((c) => ({ src: path.join(c.dir, c.xcframework), owner: c.package })),
      ...capabilities.flatMap((c) => c.vendored.map((v) => ({ src: v.from, owner: c.package }))),
    ].map((f) => ({ ...f, file: path.basename(f.src) }));
    // Check that everything is there first, then touch what is in ios/
    for (const { src, file, owner } of files) {
      if (!fs.existsSync(src)) {
        fail(owner + ': ' + file + ' is missing from ' + path.dirname(src) +
             '. The package is incomplete; reinstall it');
      }
    }
    // Packages installed at the previous generation but removed this time: their products must not
    // stay in ios/
    for (const entry of fs.readdirSync(iosDir)) {
      if (entry.endsWith('.xcframework') && !files.some((f) => f.file === entry)) {
        fs.rmSync(path.join(iosDir, entry), { recursive: true, force: true });
      }
    }
    for (const { src, file } of files) {
      const to = path.join(iosDir, file);
      fs.rmSync(to, { recursive: true, force: true });
      copyDir(src, to);
    }
  }

  // The project's own assets. main.js is written into the same directory by the bundler; it is not
  // touched here
  const assetsFrom = path.join(projectDir, MANIFEST.js.assets);
  const assetsTo = path.join(iosDir, MANIFEST.js.directory, 'assets');
  fs.rmSync(assetsTo, { recursive: true, force: true });
  if (fs.existsSync(assetsFrom)) copyDir(assetsFrom, assetsTo);
  else fs.mkdirSync(path.join(iosDir, MANIFEST.js.directory), { recursive: true });

  fs.writeFileSync(path.join(iosDir, 'project.yml'),
                   projectYaml(config, runtime, capabilities, project, icon, launch));
  fs.writeFileSync(path.join(iosDir, '.gitignore'),
    '# This whole directory is generated by nacre. Delete it and generate again any time.\n*\n');

  // The project can be anywhere, and once a relative path turns into a string of ../../.. an
  // absolute path reads better
  const shown = path.relative(process.cwd(), iosDir);
  console.log('Generated ' + (shown.startsWith('..') ? iosDir : shown) +
              ' (runtime: ' + runtime.mode + ')');
  console.log('Capability packages: ' + (capabilities.length
    ? capabilities.map((c) => c.package).join(', ')
    : 'none (core only)'));
  if (project.languages.length > 0) {
    console.log('Languages: ' + project.languages.join(', ') + ' (default ' + project.languages[0] + ')');
  }
  for (const note of project.notes) console.log('Note: ' + note);
  console.log('Next: bundle your JS, then run xcodegen generate in that directory');
}

function main(argv) {
  const [command, target, ...rest] = argv;
  if (command !== 'generate' || !target) {
    console.error('Usage: nacre generate <project-dir> [--runtime=framework|source] [--runtime-path=<dir>]');
    process.exit(1);
  }
  const options = { runtime: 'framework', runtimePath: null };
  for (const arg of rest) {
    const [key, value] = arg.split('=');
    if (key === '--runtime') options.runtime = value;
    else if (key === '--runtime-path') options.runtimePath = value;
    else fail('unknown option ' + arg);
  }
  if (options.runtime !== 'framework' && options.runtime !== 'source') {
    fail('--runtime must be "framework" or "source"');
  }
  generate(path.resolve(target), options);
}

main(process.argv.slice(2));
