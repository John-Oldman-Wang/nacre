// framework mode (the default) when platform is "android": the generated project references the
// prebuilt runtime in @nacrejs/android.
//
//   node --test packages/cli/test/
//
// The package's maven/ is a local Maven repository: nacre:runtime (AAR, pom, .module), plus the
// libraries the runtime and the host shell depend on, with unchanged coordinates. The repositories
// in the generated settings.gradle.kts are, in order:
//   - the package's maven/, only for the nacre group: nacre:runtime comes only from here
//   - the package's maven/, for everything else: dependency libraries come from the package first
//   - google(), mavenCentral(): versions the package lacks (the user's own dependencies needing higher
//     versions) and Android's build tools come from here
// app/build.gradle.kts is the same in both modes.
//
// packages/android in the repository normally has no maven/ (it is built by
// android/scripts/build-maven.sh and not committed), so these cases install a fake
// @nacrejs/android: template and manifest copied as is, with a few placeholder files in maven/.
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
const ANDROID_PKG = path.resolve(__dirname, '..', '..', 'android');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ANDROID_PKG, 'nacre-android.json'), 'utf8'));
const VERSION = MANIFEST.runtimeVersion;
const RUNTIME_DIR = 'maven/nacre/runtime/' + VERSION;

const SHOP = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };

/**
 * A fake @nacrejs/android: template and manifest copied as is, with or without the runtime in maven/ per withRuntime
 * @param {{ withRuntime?: boolean }} [options]
 */
function fakePackage(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-android-pkg-'));
  fs.cpSync(path.join(ANDROID_PKG, 'template'), path.join(dir, 'template'), { recursive: true });
  fs.copyFileSync(path.join(ANDROID_PKG, 'nacre-android.json'), path.join(dir, 'nacre-android.json'));
  fs.copyFileSync(path.join(ANDROID_PKG, 'package.json'), path.join(dir, 'package.json'));
  const lib = path.join(dir, 'maven', 'com', 'squareup', 'okhttp3', 'okhttp', '5.5.1');
  fs.mkdirSync(lib, { recursive: true });
  fs.writeFileSync(path.join(lib, 'okhttp-5.5.1.pom'), '<project/>');
  if (options.withRuntime !== false) {
    const runtime = path.join(dir, RUNTIME_DIR);
    fs.mkdirSync(runtime, { recursive: true });
    for (const ext of ['aar', 'pom', 'module']) {
      fs.writeFileSync(path.join(runtime, 'runtime-' + VERSION + '.' + ext), ext);
    }
  }
  return dir;
}

/**
 * Create a project, install pkg (a @nacrejs/android directory), run the command once
 * @param {object} config the content of nacre.config.json
 * @param {{ pkg?: string, args?: string[], dir?: string }} [options] args defaults to no --runtime (that is, framework)
 */
function generate(config, options = {}) {
  let dir = options.dir;
  if (!dir) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
    const at = path.join(dir, 'node_modules', '@nacrejs', 'android');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(options.pkg || fakePackage(), at, 'dir');
    fs.writeFileSync(path.join(dir, 'package.json'), '{}');
    fs.writeFileSync(path.join(dir, 'main.js'), '');
  }
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  const out = spawnSync('node', [CLI, 'generate', dir, ...(options.args || [])], { encoding: 'utf8' });
  return {
    dir,
    ok: out.status === 0,
    stdout: out.stdout || '',
    stderr: out.stderr || '',
    exists: (file) => fs.existsSync(path.join(dir, file)),
    read: (file) => fs.readFileSync(path.join(dir, file), 'utf8'),
  };
}

function assertGenerated(out) {
  assert.equal(out.ok, true, out.stderr);
}

const SETTINGS = 'android/settings.gradle.kts';
const APP_GRADLE = 'android/app/build.gradle.kts';

/** The repositories { … } section of dependencyResolutionManagement in settings.gradle.kts */
function dependencyRepositories(settings) {
  const start = settings.indexOf('dependencyResolutionManagement');
  assert.notEqual(start, -1, 'no dependencyResolutionManagement:\n' + settings);
  const open = settings.indexOf('repositories {', start);
  let depth = 0;
  for (let i = open; i < settings.length; i++) {
    if (settings[i] === '{') depth++;
    if (settings[i] === '}' && --depth === 0) return settings.slice(open, i + 1);
  }
  assert.fail('no matching } for repositories {');
}

// ---- What gets generated ----

test('without --runtime it is framework mode: the runtime source is not referenced', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const settings = out.read(SETTINGS);
  assert.doesNotMatch(settings, /includeBuild/);
  assert.doesNotMatch(settings, /substitute/);
  assert.match(settings, /rootProject\.name = "Shop"/);
  assert.match(settings, /include\(":app"\)/);
  assert.match(settings, /RepositoriesMode\.FAIL_ON_PROJECT_REPOS/);
  assert.match(out.stdout, /runtime: framework/);
});

test('--runtime=framework is the same as leaving it out', () => {
  const pkg = fakePackage();
  const plain = generate(SHOP, { pkg });
  const explicit = generate(SHOP, { pkg, args: ['--runtime=framework'] });
  assertGenerated(plain);
  assertGenerated(explicit);
  assert.equal(explicit.read(SETTINGS), plain.read(SETTINGS));
});

test('repository order: maven/ in the package for nacre only, maven/ in the package for the rest, then google(), mavenCentral()', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const repos = dependencyRepositories(out.read(SETTINGS));
  const url = '"../node_modules/@nacrejs/android/maven"';
  const exclusive = repos.indexOf('exclusiveContent');
  const filter = repos.indexOf('includeGroup("nacre")');
  const first = repos.indexOf('uri(' + url + ')');
  const second = repos.indexOf('uri(' + url + ')', first + 1);
  const google = repos.indexOf('google()');
  const central = repos.indexOf('mavenCentral()');
  assert.ok(exclusive !== -1 && filter > exclusive, 'no exclusiveContent limited to nacre:\n' + repos);
  assert.ok(first > exclusive && first < filter, 'exclusiveContent does not point to maven/ in the package:\n' + repos);
  assert.ok(second > filter, 'no second repository pointing to maven/ in the package:\n' + repos);
  assert.ok(google > second && central > google, 'wrong order:\n' + repos);
  assert.equal(repos.indexOf('uri(', second + 1), -1, 'extra repositories:\n' + repos);
});

test('the maven/ path is resolved from where @nacrejs/android is installed and reaches the runtime in the package', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const match = /uri\("([^"]+)"\)/.exec(dependencyRepositories(out.read(SETTINGS)));
  const maven = path.resolve(out.dir, 'android', match[1]);
  assert.equal(fs.existsSync(path.join(maven, 'nacre', 'runtime', VERSION, 'runtime-' + VERSION + '.aar')), true);
});

test('app/build.gradle.kts is the same as in source mode: depends on nacre:runtime, version from the manifest', () => {
  const framework = generate(SHOP);
  assertGenerated(framework);
  const source = generate(SHOP, { args: ['--runtime=source'] });
  assertGenerated(source);
  assert.equal(framework.read(APP_GRADLE), source.read(APP_GRADLE));
  assert.match(framework.read(APP_GRADLE), new RegExp('implementation\\("nacre:runtime:' +
    VERSION.replace(/\./g, '\\.') + '"\\)'));
});

test('source, then framework: settings.gradle.kts is replaced with the framework one', () => {
  const pkg = fakePackage();
  const source = generate(SHOP, { pkg, args: ['--runtime=source'] });
  assertGenerated(source);
  assert.match(source.read(SETTINGS), /includeBuild/);
  const again = generate(SHOP, { dir: source.dir });
  assertGenerated(again);
  assert.doesNotMatch(again.read(SETTINGS), /includeBuild/);
  assert.match(again.read(SETTINGS), /exclusiveContent/);
});

// ---- Incomplete package ----

test('no runtime for this version in the package: error says to reinstall, nothing is generated', () => {
  const out = generate(SHOP, { pkg: fakePackage({ withRuntime: false }) });
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: @nacrejs\/android: /);
  assert.ok(out.stderr.includes(RUNTIME_DIR), 'the error does not name the missing ' + RUNTIME_DIR + ': ' + out.stderr);
  assert.match(out.stderr, /reinstall/);
  assert.equal(out.exists('android'), false, 'android/ was generated despite the error');
});

test('source mode does not need a prebuilt runtime in the package', () => {
  const out = generate(SHOP, { pkg: fakePackage({ withRuntime: false }), args: ['--runtime=source'] });
  assertGenerated(out);
});
