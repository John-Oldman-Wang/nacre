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

module.exports = { MANIFEST_VERSION, fail, isPlainObject, copyDir, loadPlatformPackage };
