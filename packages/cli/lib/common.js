// Things shared by all platforms: errors, copying directories, finding the platform package the
// project installed, the other platform's keys and files, and the PNGs and colors icons and splash
// screens read.
//
// A platform package (@nacrejs/ios, @nacrejs/android) contains the runtime, the host shell and a
// manifest (nacre-<platform>.json). The manifest is the contract between the platform package and
// this command, carrying a format version, manifestVersion: when the format changes, bump it; the
// command stops at a version it does not know instead of guessing.
'use strict';

const fs = require('fs');
const path = require('path');

// Manifest format versions this command understands
const MANIFEST_VERSION = 1;

function fail(message) {
  console.error('nacre: ' + message);
  process.exit(1);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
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

// The other platform's keys. With platform settings flattened to the top level, the easiest mistake
// is writing the other platform's key (bundleId in an Android project). Recognized ones are errors
// in both directions, saying what it is called on this platform; other unknown keys are still
// ignored
const OTHER_PLATFORM_KEYS = {
  // iOS keys in an Android project
  android: {
    owner: 'an iOS key',
    keys: {
      bundleId: 'the package name is "applicationId"',
      version: 'the version shown to users is "versionName"',
      buildNumber: 'the build number is "versionCode", an integer',
      deploymentTarget: 'the lowest supported system is "minSdk", an API level',
      orientations: 'the orientation is "screenOrientation", one value',
      infoPlist: 'there is no Info.plist; permissions go in "permissions"',
      entitlements: 'there are no entitlements',
    },
  },
  // Android keys in an iOS project
  ios: {
    owner: 'an Android key',
    keys: {
      applicationId: 'the bundle identifier is "bundleId"',
      versionName: 'the version shown to users is "version"',
      versionCode: 'the build number is "buildNumber", a string',
      minSdk: 'the lowest supported system is "deploymentTarget", an iOS version such as "26.0"',
      screenOrientation: 'the allowed orientations are "orientations", a list',
      permissions: 'there is no permission list; usage descriptions for permissions go in "infoPlist"',
      cleartextDomains: 'plain HTTP is allowed per domain with NSAppTransportSecurity in "infoPlist"',
      iconBackground: 'the app icon is one picture, icon.png or icon.icon, with no separate background',
    },
  },
};
const PLATFORM_NAMES = { ios: 'iOS', android: 'Android' };

function checkOtherPlatformKeys(config) {
  const { owner, keys } = OTHER_PLATFORM_KEYS[config.platform];
  for (const [key, hint] of Object.entries(keys)) {
    if (config[key] !== undefined) {
      fail('"' + key + '" is ' + owner + '; on ' + PLATFORM_NAMES[config.platform] + ' ' + hint);
    }
  }
}

// The other platform's icon and splash screen files (the ones with conventional names in the
// project root). As with keys, errors in both directions, saying what this platform expects. File
// names are compared exactly (listing the actual names in the directory, since the macOS file
// system is case-insensitive by default), same as when finding the icon
const ANDROID_ICON_HINT = 'the app icon has layers: icon-foreground.png (432×432) and optionally ' +
                          'icon-background.png or "iconBackground"';
const IOS_ICON_HINT = 'the app icon is icon.png (1024×1024) or icon.icon';
const OTHER_PLATFORM_FILES = {
  android: {
    owner: 'an iOS file',
    files: {
      'icon.png': ANDROID_ICON_HINT,
      'icon.icon': ANDROID_ICON_HINT,
      'launch.storyboard': 'the launch screen is "launchScreen" for the background and launch.png ' +
                           '(1152×1152) for the image',
    },
  },
  ios: {
    owner: 'an Android file',
    files: {
      'icon-foreground.png': IOS_ICON_HINT,
      'icon-background.png': IOS_ICON_HINT,
      'icon-monochrome.png': IOS_ICON_HINT,
    },
  },
};

function checkOtherPlatformFiles(projectDir, config) {
  const { owner, files } = OTHER_PLATFORM_FILES[config.platform];
  const names = fs.readdirSync(projectDir);
  for (const [file, hint] of Object.entries(files)) {
    if (names.includes(file)) {
      fail(file + ' is ' + owner + '; on ' + PLATFORM_NAMES[config.platform] + ' ' + hint);
    }
  }
}

// ---- Shared by icon and splash screen ----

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

// A color: # plus 6 or 3 hex digits, case-insensitive. Returns [red, green, blue], 0-255; null if
// unrecognized. Runtime colors also accept 4 or 8 digits (with alpha) and color names; these are
// not accepted here: nothing can show through behind a splash screen or icon background
function parseColor(value) {
  if (typeof value !== 'string' || !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) return null;
  const hex = value.length === 4 ? value.slice(1).replace(/./g, '$&$&') : value.slice(1);
  return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

// The splash screen background color in the config (launchScreen), written the same way on both
// platforms. Returns { light, dark }; dark null means both appearances use the same color; null if
// not written.
//
// Unrecognized values also return null, treated as not written, without error: the wrong result is
// visible on screen (the background is the system default), so generation does not block it. Only
// two forms are recognized: one color, or an object whose light and dark are both colors (extra
// keys are ignored)
function readLaunchColor(config) {
  const value = config.launchScreen;
  if (typeof value === 'string') {
    const light = parseColor(value);
    return light === null ? null : { light, dark: null };
  }
  if (!isPlainObject(value)) return null;
  const light = parseColor(value.light);
  const dark = parseColor(value.dark);
  return light === null || dark === null ? null : { light, dark };
}

// Languages the app supports. The first is the default language. Written the same way on both
// platforms (BCP 47: en, zh-Hans, pt-BR), and each converts it to its own form: localization
// directories on iOS (why iOS has to declare them is explained where ios.js uses it), resource
// qualifiers on Android (android.js)
function readLanguages(config) {
  if (config.languages === undefined) return [];
  const list = config.languages;
  if (!Array.isArray(list) || list.length === 0 || !list.every((item) => typeof item === 'string')) {
    fail('languages must be a list of language codes, the first one being the default, e.g. ["en", "zh-Hans"]');
  }
  for (const code of list) {
    // Language code: like en, zh-Hans, pt-BR. Only the format is checked; whether the language is
    // known is up to the system
    if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code)) {
      fail('languages: ' + JSON.stringify(code) + ' does not look like a language code (e.g. en, zh-Hans, pt-BR)');
    }
    if (list.indexOf(code) !== list.lastIndexOf(code)) {
      fail('languages: ' + code + ' is listed twice');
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
      fail(where + ' is written per language, but the app does not declare its languages. Add languages, e.g. ' +
           JSON.stringify(keys));
    }
    return null;
  }
  if (!keys.some((key) => languages.includes(key))) return null;
  const unknown = keys.filter((key) => !languages.includes(key));
  if (unknown.length > 0) {
    fail(where + ': ' + unknown.join(', ') + ' is not in languages (' +
         languages.join(', ') + '). Is the language code misspelled, or missing from languages?');
  }
  const fallback = value[languages[0]];
  if (fallback === undefined || fallback.trim() === '') {
    fail(where + ' has no text for the default language ' + languages[0]);
  }
  return { fallback, byLanguage: value };
}

// Find an installed package the way Node finds modules: walk up from fromDir looking for
// node_modules/<package name>; the nearest wins, null if none. Also works when npm or yarn
// workspaces hoist dependencies to a parent directory. Symlinks are not resolved: the returned path
// is the one in node_modules, which is what the generated project records, so moving the whole
// project does not break it
function findPackage(fromDir, name) {
  let dir = path.resolve(fromDir);
  for (;;) {
    const candidate = path.join(dir, 'node_modules', ...name.split('/'));
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

// The real location of a path (symlinks resolved). If the path does not exist yet, resolve the part
// that exists and append the rest
function realLocation(p) {
  const rest = [];
  let at = path.resolve(p);
  while (!fs.existsSync(at)) {
    rest.unshift(path.basename(at));
    const parent = path.dirname(at);
    if (parent === at) break;
    at = parent;
  }
  return path.join(fs.realpathSync(at), ...rest);
}

// Relative path (slash-separated) written into the generated project: from fromDir to to. Gradle
// and XcodeGen both resolve it from the real location of fromDir, so when the literally computed
// path resolves to the wrong real location (passing through a symlink, e.g. macOS's /var links to
// /private/var, so counting up literally ends shallower than the real location), compute from both
// real locations instead
function relativePath(fromDir, to) {
  const literal = path.relative(fromDir, to);
  const fromReal = realLocation(fromDir);
  const target = realLocation(to);
  const chosen = realLocation(path.resolve(fromReal, literal)) === target ? literal : path.relative(fromReal, target);
  return chosen.split(path.sep).join('/');
}

// Find the @nacrejs/<platform> the project installed and read its manifest. Read only, writes
// nothing
function loadPlatformPackage(projectDir, platform) {
  const name = '@nacrejs/' + platform;
  const dir = findPackage(projectDir, name) || path.join(projectDir, 'node_modules', '@nacrejs', platform);
  const manifestPath = path.join(dir, 'nacre-' + platform + '.json');
  if (!fs.existsSync(manifestPath)) {
    fail(name + ' is not installed in ' + projectDir +
         '. It holds the runtime and the app shell this command puts into ' + platform + '/. Run: npm install ' + name);
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.manifestVersion !== MANIFEST_VERSION) {
    fail('the installed ' + name + ' uses manifest version ' +
         (manifest.manifestVersion === undefined ? '(none)' : JSON.stringify(manifest.manifestVersion)) +
         ', but this @nacrejs/cli reads manifest version ' + MANIFEST_VERSION +
         '. Update @nacrejs/cli and ' + name + ' so that they match');
  }
  return { dir, manifest };
}

module.exports = {
  MANIFEST_VERSION, fail, isPlainObject, copyDir, checkOtherPlatformKeys, checkOtherPlatformFiles,
  loadPlatformPackage, pngSize, parseColor, readLaunchColor, readLanguages, localized, findPackage, relativePath,
};
