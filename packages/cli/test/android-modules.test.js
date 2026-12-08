// Native module packages when platform is "android".
//
//   node --test packages/cli/test/
//
// A native module package has a nacre-android.json at its root with "capability". Only the
// project's direct dependencies (dependencies and devDependencies in its package.json) count. For
// each one found, the command:
//   - adds the package's local Maven repository ("maven", a directory in the package) and the extra
//     repositories it lists ("repositories") to settings.gradle.kts, before google() and
//     mavenCentral()
//   - adds implementation("<dependency>") to app/build.gradle.kts
// Packages inside the runtime repository may also have "project", a project of the runtime's Gradle
// build: in source mode Gradle swaps the dependency for that project instead of taking the AAR.
//
// The module's AAR is compiled against the runtime, so "requires.runtimeVersion" must equal the
// installed @nacrejs/android's runtimeVersion.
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

const SHOP = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };
const SETTINGS = 'android/settings.gradle.kts';
const APP_GRADLE = 'android/app/build.gradle.kts';

/** The manifest of a module package, with the given fields replaced */
const moduleManifest = (fields = {}) => ({
  capability: 'risk',
  requires: { runtimeVersion: VERSION },
  maven: 'maven',
  dependency: 'com.example:risk-nacre:1.0.0',
  ...fields,
});

/**
 * A fake @nacrejs/android for framework mode: template and manifest copied, the runtime in maven/
 */
function fakeAndroidPackage() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-android-pkg-'));
  fs.cpSync(path.join(ANDROID_PKG, 'template'), path.join(dir, 'template'), { recursive: true });
  fs.copyFileSync(path.join(ANDROID_PKG, 'nacre-android.json'), path.join(dir, 'nacre-android.json'));
  fs.copyFileSync(path.join(ANDROID_PKG, 'package.json'), path.join(dir, 'package.json'));
  const runtime = path.join(dir, 'maven', 'nacre', 'runtime', VERSION);
  fs.mkdirSync(runtime, { recursive: true });
  for (const ext of ['aar', 'pom', 'module']) {
    fs.writeFileSync(path.join(runtime, 'runtime-' + VERSION + '.' + ext), ext);
  }
  return dir;
}

/**
 * Create a project, install @nacrejs/android and the given packages, run the command once.
 * @param {object} options
 * @param {Record<string, object | null>} [options.modules] package name -> its nacre-android.json
 *   (null: no manifest). Each is installed in node_modules with a maven/ directory
 * @param {string[]} [options.listed] names in package.json's dependencies (default: every module)
 * @param {string[]} [options.devListed] names in package.json's devDependencies
 * @param {string[]} [options.withoutMaven] packages installed without their maven/ directory
 * @param {string[]} [options.notInstalled] packages listed but not installed
 * @param {string[]} [options.args] command arguments (default --runtime=source)
 * @param {string} [options.dir] run again on this existing project
 */
function generate(options = {}) {
  const modules = options.modules || {};
  let dir = options.dir;
  if (!dir) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
    const framework = (options.args || []).includes('--runtime=framework');
    const at = path.join(dir, 'node_modules', '@nacrejs', 'android');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(framework ? fakeAndroidPackage() : ANDROID_PKG, at, 'dir');
    for (const [name, manifest] of Object.entries(modules)) {
      if ((options.notInstalled || []).includes(name)) continue;
      const pkgDir = path.join(dir, 'node_modules', ...name.split('/'));
      fs.mkdirSync(pkgDir, { recursive: true });
      fs.writeFileSync(path.join(pkgDir, 'package.json'), JSON.stringify({ name, version: '1.0.0' }));
      if (manifest !== null) fs.writeFileSync(path.join(pkgDir, 'nacre-android.json'), JSON.stringify(manifest));
      if (!(options.withoutMaven || []).includes(name)) fs.mkdirSync(path.join(pkgDir, 'maven'));
    }
    const listed = options.listed || Object.keys(modules);
    const pkg = {
      dependencies: Object.fromEntries(listed.map((name) => [name, '1.0.0'])),
      devDependencies: Object.fromEntries((options.devListed || []).map((name) => [name, '1.0.0'])),
    };
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify(pkg));
    fs.writeFileSync(path.join(dir, 'main.js'), '');
  }
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(SHOP));
  const out = spawnSync('node', [CLI, 'generate', dir, ...(options.args || ['--runtime=source'])],
                        { encoding: 'utf8' });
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

function assertRejected(out, pattern) {
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: /);
  if (pattern) assert.match(out.stderr, pattern);
  assert.equal(out.exists('android'), false, 'android/ was generated despite the error');
}

/** The repositories block of dependencyResolutionManagement */
function repositoriesBlock(settings) {
  const start = settings.indexOf('dependencyResolutionManagement');
  assert.notEqual(start, -1, 'no dependencyResolutionManagement in settings.gradle.kts');
  const open = settings.indexOf('repositories {', start);
  let depth = 0;
  for (let i = open; i < settings.length; i++) {
    if (settings[i] === '{') depth++;
    if (settings[i] === '}' && --depth === 0) return settings.slice(open, i + 1);
  }
  throw new Error('unbalanced repositories block');
}

/** The dependencies block of app/build.gradle.kts */
function dependenciesBlock(appGradle) {
  const start = appGradle.lastIndexOf('dependencies {');
  return appGradle.slice(start, appGradle.indexOf('\n}', start) + 2);
}

// ---- Found and wired in ----

test('a module in dependencies: its maven/ goes into the repositories, its dependency into the app', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() } });
  assertGenerated(out);
  const repos = repositoriesBlock(out.read(SETTINGS));
  assert.match(repos, /maven \{\s+url = uri\("\.\.\/node_modules\/risk-nacre\/maven"\)\s+\}/);
  // Before google() and mavenCentral(): the module's own repository is asked first
  assert.ok(repos.indexOf('risk-nacre/maven') < repos.indexOf('google()'), repos);
  const deps = dependenciesBlock(out.read(APP_GRADLE));
  assert.match(deps, /implementation\("com\.example:risk-nacre:1\.0\.0"\)/);
  // After the runtime
  assert.ok(deps.indexOf('nacre:runtime') < deps.indexOf('com.example:risk-nacre'), deps);
});

test('a module in devDependencies counts too', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() }, listed: [], devListed: ['risk-nacre'] });
  assertGenerated(out);
  assert.match(out.read(APP_GRADLE), /implementation\("com\.example:risk-nacre:1\.0\.0"\)/);
});

test('a scoped package: the path keeps the scope', () => {
  const out = generate({ modules: { '@acme/risk': moduleManifest() } });
  assertGenerated(out);
  assert.match(repositoriesBlock(out.read(SETTINGS)), /uri\("\.\.\/node_modules\/@acme\/risk\/maven"\)/);
});

test('framework mode: the module repository comes after the runtime package\'s, before google()', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() }, args: ['--runtime=framework'] });
  assertGenerated(out);
  const repos = repositoriesBlock(out.read(SETTINGS));
  const at = repos.indexOf('risk-nacre/maven');
  assert.notEqual(at, -1, repos);
  assert.ok(repos.indexOf('nacreLibraries') < at, repos);
  assert.ok(at < repos.indexOf('google()'), repos);
  assert.match(out.read(APP_GRADLE), /implementation\("com\.example:risk-nacre:1\.0\.0"\)/);
});

test('extra repositories are added after the module\'s own, in the order given', () => {
  const out = generate({
    modules: {
      'risk-nacre': moduleManifest({
        repositories: ['https://repo.example.com/maven', 'https://mirror.example.com/releases'],
      }),
    },
  });
  assertGenerated(out);
  const repos = repositoriesBlock(out.read(SETTINGS));
  const own = repos.indexOf('risk-nacre/maven');
  const first = repos.indexOf('uri("https://repo.example.com/maven")');
  const second = repos.indexOf('uri("https://mirror.example.com/releases")');
  assert.ok(own !== -1 && first !== -1 && second !== -1, repos);
  assert.ok(own < first && first < second && second < repos.indexOf('google()'), repos);
});

test('without "maven": only the extra repositories (the AAR is published elsewhere)', () => {
  const manifest = moduleManifest({ repositories: ['https://repo.example.com/maven'] });
  delete manifest.maven;
  const out = generate({ modules: { 'risk-nacre': manifest }, withoutMaven: ['risk-nacre'] });
  assertGenerated(out);
  const repos = repositoriesBlock(out.read(SETTINGS));
  assert.doesNotMatch(repos, /node_modules\/risk-nacre/);
  assert.match(repos, /uri\("https:\/\/repo\.example\.com\/maven"\)/);
  assert.match(out.read(APP_GRADLE), /implementation\("com\.example:risk-nacre:1\.0\.0"\)/);
});

test('the same repository listed by two modules is added once', () => {
  const out = generate({
    modules: {
      'risk-a': moduleManifest({ dependency: 'com.example:a:1.0.0', repositories: ['https://repo.example.com/maven'] }),
      'risk-b': moduleManifest({ dependency: 'com.example:b:1.0.0', repositories: ['https://repo.example.com/maven'] }),
    },
  });
  assertGenerated(out);
  const repos = repositoriesBlock(out.read(SETTINGS));
  assert.equal(repos.split('https://repo.example.com/maven').length - 1, 1, repos);
});

test('several modules: added sorted by package name, the same every time', () => {
  const modules = {
    'zeta-nacre': moduleManifest({ capability: 'zeta', dependency: 'com.example:zeta:1.0.0' }),
    'alpha-nacre': moduleManifest({ capability: 'alpha', dependency: 'com.example:alpha:1.0.0' }),
  };
  const out = generate({ modules, listed: ['zeta-nacre', 'alpha-nacre'] });
  assertGenerated(out);
  const deps = dependenciesBlock(out.read(APP_GRADLE));
  assert.ok(deps.indexOf('com.example:alpha') < deps.indexOf('com.example:zeta'), deps);
  const repos = repositoriesBlock(out.read(SETTINGS));
  assert.ok(repos.indexOf('alpha-nacre/maven') < repos.indexOf('zeta-nacre/maven'), repos);
  const again = generate({ dir: out.dir });
  assertGenerated(again);
  assert.equal(again.read(APP_GRADLE), out.read(APP_GRADLE));
  assert.equal(again.read(SETTINGS), out.read(SETTINGS));
});

test('the module names are printed', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() } });
  assertGenerated(out);
  assert.match(out.stdout, /Native modules: risk-nacre/);
});

// ---- Not modules ----

test('installed but not a direct dependency: not added', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() }, listed: [] });
  assertGenerated(out);
  assert.doesNotMatch(out.read(APP_GRADLE), /risk-nacre/);
  assert.doesNotMatch(out.read(SETTINGS), /risk-nacre/);
});

test('a dependency without nacre-android.json is not a module', () => {
  const out = generate({ modules: { lodash: null } });
  assertGenerated(out);
  assert.doesNotMatch(out.read(SETTINGS), /lodash/);
});

test('a nacre-android.json without "capability" is not a module (@nacrejs/android itself has one)', () => {
  const manifest = moduleManifest();
  delete manifest.capability;
  const out = generate({ modules: { 'not-a-module': manifest } });
  assertGenerated(out);
  assert.doesNotMatch(out.read(APP_GRADLE), /risk-nacre/);
});

test('@nacrejs/android listed as a dependency is not taken for a module', () => {
  const out = generate({ listed: ['@nacrejs/android'] });
  assertGenerated(out);
  assert.doesNotMatch(repositoriesBlock(out.read(SETTINGS)), /@nacrejs\/android/);
});

// ---- In the runtime repository: "project" ----

test('source mode with "project": Gradle swaps the dependency for that project of the runtime build', () => {
  const out = generate({
    modules: { 'example-nacre': moduleManifest({ dependency: 'nacre:example-module:1.0.0', project: ':example-module' }) },
  });
  assertGenerated(out);
  const settings = out.read(SETTINGS);
  assert.match(settings,
    /substitute\(module\("nacre:example-module"\)\)\.using\(project\(":example-module"\)\)/);
  assert.match(out.read(APP_GRADLE), /implementation\("nacre:example-module:1\.0\.0"\)/);
});

test('source mode with "project": maven/ is not needed', () => {
  const out = generate({
    modules: { 'example-nacre': moduleManifest({ dependency: 'nacre:example-module:1.0.0', project: ':example-module' }) },
    withoutMaven: ['example-nacre'],
  });
  assertGenerated(out);
  assert.doesNotMatch(repositoriesBlock(out.read(SETTINGS)), /example-nacre/);
});

test('framework mode ignores "project" and takes the AAR from maven/', () => {
  const out = generate({
    modules: { 'example-nacre': moduleManifest({ dependency: 'nacre:example-module:1.0.0', project: ':example-module' }) },
    args: ['--runtime=framework'],
  });
  assertGenerated(out);
  const settings = out.read(SETTINGS);
  assert.doesNotMatch(settings, /example-module"\)\)\.using/);
  assert.match(repositoriesBlock(settings), /example-nacre\/maven/);
});

// ---- Errors ----

test('listed but not installed: error naming the package', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() }, notInstalled: ['risk-nacre'] });
  assertRejected(out, /risk-nacre is not installed/);
});

test('requires.runtimeVersion differs from the installed runtime: error naming both versions', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest({ requires: { runtimeVersion: '9.9.9' } }) } });
  assertRejected(out, /risk-nacre needs runtime 9\.9\.9, but the installed @nacrejs\/android is /);
  assert.match(out.stderr, new RegExp(VERSION.replace(/\./g, '\\.')));
});

test('requires.runtimeVersion missing: error', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest({ requires: {} }) } });
  assertRejected(out, /risk-nacre: nacre-android\.json must have requires\.runtimeVersion/);
});

test('"dependency" missing: error', () => {
  const manifest = moduleManifest();
  delete manifest.dependency;
  assertRejected(generate({ modules: { 'risk-nacre': manifest } }),
                 /risk-nacre: "dependency" in nacre-android\.json must be Maven coordinates group:name:version/);
});

for (const bad of ['com.example:risk', 'com.example:risk:1.0:extra', 'com.example::1.0', 'a b:c:1', 42, '']) {
  test('"dependency" malformed (' + JSON.stringify(bad) + '): error', () => {
    assertRejected(generate({ modules: { 'risk-nacre': moduleManifest({ dependency: bad }) } }),
                   /"dependency" in nacre-android\.json must be Maven coordinates group:name:version/);
  });
}

test('"maven" names a directory the package does not have: error', () => {
  const out = generate({ modules: { 'risk-nacre': moduleManifest() }, withoutMaven: ['risk-nacre'] });
  assertRejected(out, /risk-nacre: the Maven repository maven\/ named in nacre-android\.json is missing/);
});

for (const bad of ['', '../outside', '/abs/maven', 5]) {
  test('"maven" not a directory inside the package (' + JSON.stringify(bad) + '): error', () => {
    assertRejected(generate({ modules: { 'risk-nacre': moduleManifest({ maven: bad }) } }),
                   /"maven" in nacre-android\.json must be a directory inside the package/);
  });
}

for (const bad of ['https://repo.example.com', ['http://repo.example.com/maven'], ['repo.example.com'], [''], [3]]) {
  test('"repositories" malformed (' + JSON.stringify(bad) + '): error', () => {
    assertRejected(generate({ modules: { 'risk-nacre': moduleManifest({ repositories: bad }) } }),
                   /"repositories" in nacre-android\.json must be a list of https:\/\/ URLs/);
  });
}

test('neither "maven" nor "repositories": the library comes from google() or mavenCentral()', () => {
  const manifest = moduleManifest();
  delete manifest.maven;
  const out = generate({ modules: { 'risk-nacre': manifest }, withoutMaven: ['risk-nacre'] });
  assertGenerated(out);
  assert.doesNotMatch(repositoriesBlock(out.read(SETTINGS)), /risk-nacre/);
  assert.match(out.read(APP_GRADLE), /implementation\("com\.example:risk-nacre:1\.0\.0"\)/);
});

for (const bad of ['example-module', '', 7]) {
  test('"project" malformed (' + JSON.stringify(bad) + '): error', () => {
    assertRejected(generate({ modules: { 'risk-nacre': moduleManifest({ project: bad }) } }),
                   /"project" in nacre-android\.json must be a project path in the runtime build/);
  });
}

test('"capability" not a non-empty string: error', () => {
  assertRejected(generate({ modules: { 'risk-nacre': moduleManifest({ capability: 3 }) } }),
                 /risk-nacre: "capability" in nacre-android\.json must be a non-empty string/);
});

test('two modules with the same dependency name: error naming both packages', () => {
  const out = generate({
    modules: {
      'risk-a': moduleManifest({ dependency: 'com.example:risk:1.0.0' }),
      'risk-b': moduleManifest({ dependency: 'com.example:risk:2.0.0' }),
    },
  });
  assertRejected(out, /risk-a and risk-b both bring com\.example:risk/);
});
