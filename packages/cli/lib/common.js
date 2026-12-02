// Things shared by all platforms: errors, copying directories, finding the platform package the
// project installed.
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

// Find the @nacrejs/<platform> the project installed and read its manifest. Read only, writes
// nothing
function loadPlatformPackage(projectDir, platform) {
  const name = '@nacrejs/' + platform;
  const dir = path.join(projectDir, 'node_modules', '@nacrejs', platform);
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

module.exports = { MANIFEST_VERSION, fail, isPlainObject, copyDir, checkOtherPlatformKeys, loadPlatformPackage };
