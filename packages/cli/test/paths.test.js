// How the command finds packages, how it writes paths, and how values in project.yml are written.
//
//   node --test packages/cli/test/
//
// - Packages are found the Node way: walk up from the project directory looking for
//   node_modules/<package name>; the nearest wins. Also works when npm or yarn workspaces hoist
//   dependencies to a parent directory. Platform packages (@nacrejs/ios, @nacrejs/android) and iOS
//   capability packages are all found this way
// - Relative paths written into the generated project: when the literally computed path does not
//   reach the target from the real location (passing through a symlink, e.g. macOS's /var links
//   to /private/var), compute from both real paths instead. Gradle and XcodeGen both resolve by
//   real path
// - Values in project.yml that come from the config (name, bundle id, version, build number,
//   minimum OS version) are always written as quoted strings: a name containing ": " would be read
//   by YAML as a key-value pair, and with " #" the rest would be read as a comment
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
const IOS_PKG = path.resolve(__dirname, '..', '..', 'ios');
const ANDROID_PKG = path.resolve(__dirname, '..', '..', 'android');
const ANDROID_SRC = path.resolve(__dirname, '..', '..', '..', 'android');
const IOS_SRC = path.resolve(__dirname, '..', '..', '..', 'ios');
const IOS = { platform: 'ios', name: 'Shop', bundleId: 'com.example.shop' };
const ANDROID = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };

const tmp = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

/** Link target to dir/node_modules/<name> */
function install(dir, name, target) {
  const at = path.join(dir, 'node_modules', ...name.split('/'));
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.symlinkSync(target, at, 'dir');
}

function run(projectDir, args) {
  const out = spawnSync('node', [CLI, 'generate', projectDir, ...args, '--no-xcodegen'], { encoding: 'utf8' });
  return { ok: out.status === 0, stdout: out.stdout || '', stderr: out.stderr || '' };
}

/** Write a project (the directory must already exist) */
function project(dir, config, pkg = {}) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
  fs.writeFileSync(path.join(dir, 'main.js'), '');
}

/**
 * Resolve a relative path the way Gradle and XcodeGen do: starting from base's real location
 * (the target need not exist)
 */
const resolveReal = (base, relative) => path.resolve(fs.realpathSync(base), relative);

/** A fake capability package (iOS): a manifest plus an empty xcframework directory */
function fakeCapability(dir) {
  fs.mkdirSync(path.join(dir, 'NacreFake.xcframework'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'nacre-ios.json'), JSON.stringify({
    capability: 'fake', target: 'NacreFake', xcframework: 'NacreFake.xcframework',
  }));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: '@nacrejs/fake', version: '1.0.0' }));
}

/** A fake @nacrejs/android: template and manifest copied as is, with the runtime at the manifest's version in maven/ */
function fakeAndroidPackage() {
  const dir = tmp('nacre-cli-android-pkg-');
  fs.cpSync(path.join(ANDROID_PKG, 'template'), path.join(dir, 'template'), { recursive: true });
  for (const file of ['nacre-android.json', 'package.json']) fs.copyFileSync(path.join(ANDROID_PKG, file), path.join(dir, file));
  const version = JSON.parse(fs.readFileSync(path.join(dir, 'nacre-android.json'), 'utf8')).runtimeVersion;
  const runtime = path.join(dir, 'maven', 'nacre', 'runtime', version);
  fs.mkdirSync(runtime, { recursive: true });
  for (const ext of ['aar', 'pom', 'module']) fs.writeFileSync(path.join(runtime, 'runtime-' + version + '.' + ext), ext);
  return dir;
}

// ---- Finding packages: walk up the Node way ----

test('iOS: @nacrejs/ios and capability packages installed only in a parent directory (hoisted by workspaces) are found', () => {
  const root = tmp('nacre-cli-workspace-');
  install(root, '@nacrejs/ios', IOS_PKG);
  const capability = tmp('nacre-cli-capability-');
  fakeCapability(capability);
  install(root, '@nacrejs/fake', capability);
  const app = path.join(root, 'apps', 'shop');
  project(app, IOS, { dependencies: { '@nacrejs/fake': '1.0.0' } });
  const out = run(app, ['--runtime=source']);
  assert.equal(out.ok, true, out.stderr);
  assert.match(fs.readFileSync(path.join(app, 'ios', 'project.yml'), 'utf8'), /NacreFake/);
});

test('iOS: a copy in the node_modules of the project itself wins (the nearest one counts)', () => {
  const root = tmp('nacre-cli-workspace-');
  // The one higher up is broken: it has no manifest
  fs.mkdirSync(path.join(root, 'node_modules', '@nacrejs', 'ios'), { recursive: true });
  const app = path.join(root, 'apps', 'shop');
  project(app, IOS);
  install(app, '@nacrejs/ios', IOS_PKG);
  const out = run(app, ['--runtime=source']);
  assert.equal(out.ok, true, out.stderr);
});

test('iOS: not found at any level, reported as not installed as before', () => {
  const app = path.join(tmp('nacre-cli-workspace-'), 'apps', 'shop');
  project(app, IOS);
  const out = run(app, ['--runtime=source']);
  assert.equal(out.ok, false);
  assert.match(out.stderr, /@nacrejs\/ios is not installed/);
});

test('Android: @nacrejs/android installed only in a parent directory is found, and the maven/ path points there', () => {
  const root = tmp('nacre-cli-workspace-');
  install(root, '@nacrejs/android', fakeAndroidPackage());
  const app = path.join(root, 'apps', 'shop');
  project(app, ANDROID);
  const out = run(app, []);
  assert.equal(out.ok, true, out.stderr);
  const settings = fs.readFileSync(path.join(app, 'android', 'settings.gradle.kts'), 'utf8');
  const url = /uri\("([^"]+)"\)/.exec(settings)[1];
  assert.equal(url, '../../../node_modules/@nacrejs/android/maven');
});

// ---- A project directory reached through a symlink: paths resolve correctly from the real
// location ----

test('Android source mode: the project directory is a symlink, includeBuild resolves to the runtime from the real location', () => {
  // The real directory is three levels deeper than the link: counting up literally never reaches
  // the common ancestor of the real locations, so the literally computed path resolves wrong
  // (macOS's /var is one level shallower than /private/var, which is this case). The other way
  // round, when the link is deeper, the extra .. stops at the root and happens to resolve correctly
  const real = path.join(tmp('nacre-cli-real-'), 'x', 'y', 'z');
  fs.mkdirSync(real, { recursive: true });
  const link = path.join(tmp('nacre-cli-link-'), 'app');
  fs.symlinkSync(real, link, 'dir');
  project(link, ANDROID);
  install(link, '@nacrejs/android', ANDROID_PKG);
  const out = run(link, ['--runtime=source']);
  assert.equal(out.ok, true, out.stderr);
  const settings = fs.readFileSync(path.join(link, 'android', 'settings.gradle.kts'), 'utf8');
  const from = /includeBuild\("([^"]+)"\)/.exec(settings)[1];
  assert.equal(resolveReal(path.join(link, 'android'), from), fs.realpathSync(ANDROID_SRC));
});

test('iOS source mode: the project directory is a symlink, the path to the runtime project resolves from the real location', () => {
  // The real directory is three levels deeper than the link: counting up literally never reaches
  // the common ancestor of the real locations, so the literally computed path resolves wrong
  // (macOS's /var is one level shallower than /private/var, which is this case). The other way
  // round, when the link is deeper, the extra .. stops at the root and happens to resolve correctly
  const real = path.join(tmp('nacre-cli-real-'), 'x', 'y', 'z');
  fs.mkdirSync(real, { recursive: true });
  const link = path.join(tmp('nacre-cli-link-'), 'app');
  fs.symlinkSync(real, link, 'dir');
  project(link, IOS);
  install(link, '@nacrejs/ios', IOS_PKG);
  const out = run(link, ['--runtime=source']);
  assert.equal(out.ok, true, out.stderr);
  const yaml = fs.readFileSync(path.join(link, 'ios', 'project.yml'), 'utf8');
  const match = /path: "?([^"\n]+\.xcodeproj)"?/.exec(yaml);
  assert.ok(match, 'path to the runtime project not found:\n' + yaml);
  assert.equal(resolveReal(path.join(link, 'ios'), match[1]), path.join(fs.realpathSync(IOS_SRC), 'Nacre.xcodeproj'));
});

// ---- Values in project.yml are quoted ----

test('project.yml: name, bundle ID, version, build number and deployment target are written as quoted strings', () => {
  const app = tmp('nacre-cli-test-');
  install(app, '@nacrejs/ios', IOS_PKG);
  project(app, { ...IOS, name: 'Shop: Dev #1', version: '1.0 #beta', buildNumber: '7: x', deploymentTarget: '26.0' });
  const out = run(app, ['--runtime=source']);
  assert.equal(out.ok, true, out.stderr);
  const yaml = fs.readFileSync(path.join(app, 'ios', 'project.yml'), 'utf8');
  for (const line of [
    'name: "Shop: Dev #1"',
    'bundleIdPrefix: "com.example"',
    'iOS: "26.0"',
    'CFBundleShortVersionString: "1.0 #beta"',
    'CFBundleVersion: "7: x"',
    'PRODUCT_BUNDLE_IDENTIFIER: "com.example.shop"',
    'PRODUCT_NAME: "Shop: Dev #1"',
  ]) {
    assert.ok(yaml.split('\n').some((l) => l.trim() === line), 'missing line: ' + line + '\n' + yaml);
  }
});

test('project.yml: quotes and backslashes in values are escaped', () => {
  const app = tmp('nacre-cli-test-');
  install(app, '@nacrejs/ios', IOS_PKG);
  project(app, { ...IOS, name: 'Tom\'s "Shop"', version: '1.0\\2' });
  const out = run(app, ['--runtime=source']);
  assert.equal(out.ok, true, out.stderr);
  const yaml = fs.readFileSync(path.join(app, 'ios', 'project.yml'), 'utf8');
  assert.ok(yaml.includes('name: "Tom\'s \\"Shop\\""'), yaml);
  assert.ok(yaml.includes('CFBundleShortVersionString: "1.0\\\\2"'), yaml);
});
