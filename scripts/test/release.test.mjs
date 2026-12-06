// Tests for scripts/release.mjs: only the parts that touch neither the network nor npm: how
// versions are converted, the publishing order, how a package is judged "complete".
//
//   node --test scripts/test/*.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  checkAll, checkAndroid, checkAndroidModules, checkPackage, frameworkVersion, pendingPackages, publishOrder, setVersion,
  tagFor,
} from '../release.mjs';

const LICENSE = 'the license text\n';

/**
 * Build a small repository in a temporary directory: the license at the root, plus the given
 * packages.
 * @param {Record<string, { pkg: object, files?: Record<string, string> }>} packages directory
 *   name → contents
 */
function repo(packages) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-release-test-'));
  fs.writeFileSync(path.join(root, 'LICENSE.md'), LICENSE);
  fs.mkdirSync(path.join(root, 'ios'), { recursive: true });
  fs.writeFileSync(path.join(root, 'ios', 'project.yml'),
                   'a:\n        MARKETING_VERSION: "0.1.0"\n        NACRE_VERSION: "0.1.0"\nb:\n        MARKETING_VERSION: "0.1.0"\n');
  for (const [dir, { pkg, files = {} }] of Object.entries(packages)) {
    const at = path.join(root, 'packages', dir);
    fs.mkdirSync(at, { recursive: true });
    fs.writeFileSync(path.join(at, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
    for (const [file, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(at, file)), { recursive: true });
      fs.writeFileSync(path.join(at, file), content);
    }
  }
  return root;
}

/** A complete package */
const good = (name, dir, extra = {}) => ({
  pkg: {
    name, version: '0.0.1', license: 'FSL-1.1-MIT',
    repository: { type: 'git', url: 'git+https://example.com/x.git', directory: 'packages/' + dir },
    files: ['index.d.ts'],
    publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' }, ...extra,
  },
  files: { 'index.d.ts': 'export {};\n', 'LICENSE.md': LICENSE, 'README.md': '# x\n' },
});

// ---------------------------------------------------------------- converting versions

test('dist-tag: a release version gets latest, a suffixed one gets the suffix name', () => {
  assert.equal(tagFor('0.0.1'), 'latest');
  assert.equal(tagFor('0.0.1-beta.1'), 'beta');
  assert.equal(tagFor('1.2.3-rc.0'), 'rc');
});

test('dist-tag: rejects something that is not a version number', () => {
  assert.throws(() => tagFor('beta'), /version number/);
  assert.throws(() => tagFor('0.0.1-'), /version number/);
});

test('framework version: drops the suffix, keeps the three numbers', () => {
  assert.equal(frameworkVersion('0.0.1-beta.1'), '0.0.1');
  assert.equal(frameworkVersion('1.2.3'), '1.2.3');
});

// ---------------------------------------------------------------- publishing order

test('publish order: types, runtime and CLI first, capability packages by name, unpublished ones left out', () => {
  const root = repo({
    photos: good('@nacrejs/photos', 'photos'),
    cli: good('@nacrejs/cli', 'cli'),
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true } },
    ios: good('@nacrejs/ios', 'ios'),
    camera: good('@nacrejs/camera', 'camera'),
    types: good('@nacrejs/types', 'types'),
  });
  assert.deepEqual(publishOrder(root).map((p) => p.name),
                   ['@nacrejs/types', '@nacrejs/ios', '@nacrejs/cli', '@nacrejs/camera', '@nacrejs/photos']);
});

// ---------------------------------------------------------------- whether a package is complete

test('complete package: no problems', () => {
  const root = repo({ types: good('@nacrejs/types', 'types') });
  assert.deepEqual(checkPackage(root, 'types', '0.0.1'), []);
});

for (const [what, change, expected] of [
  ['marked private', (p) => { p.pkg.private = true; }, /private/],
  ['version differs from the other packages', (p) => { p.pkg.version = '0.0.2'; }, /version is 0\.0\.2/],
  ['license is not FSL-1.1-MIT', (p) => { p.pkg.license = 'MIT'; }, /license/],
  ['public access not set', (p) => { delete p.pkg.publishConfig.access; }, /publishConfig\.access/],
  ['official registry not set', (p) => { delete p.pkg.publishConfig.registry; }, /publishConfig\.registry/],
  ['registry is a mirror', (p) => { p.pkg.publishConfig.registry = 'https://registry.npmmirror.com/'; },
   /publishConfig\.registry/],
  ['packed files not limited', (p) => { delete p.pkg.files; }, /files/],
  ['wrong repository directory', (p) => { p.pkg.repository.directory = 'packages/other'; }, /repository/],
  ['a file listed in files does not exist', (p) => { p.pkg.files.push('Missing.xcframework'); }, /Missing\.xcframework/],
  ['no license file', (p) => { delete p.files['LICENSE.md']; }, /LICENSE\.md/],
  ['license file differs from the root one', (p) => { p.files['LICENSE.md'] = 'edited\n'; }, /LICENSE\.md.*differs/],
  ['no README', (p) => { delete p.files['README.md']; }, /README\.md/],
  ['depends on another Nacre package without a pinned version', (p) => { p.pkg.peerDependencies = { '@nacrejs/types': '*' }; },
   /@nacrejs\/types.*0\.0\.1/],
]) {
  test('incomplete: ' + what, () => {
    const one = good('@nacrejs/types', 'types');
    change(one);
    const root = repo({ types: one });
    const problems = checkPackage(root, 'types', '0.0.1');
    assert.equal(problems.length, 1, JSON.stringify(problems));
    assert.match(problems[0], expected);
  });
}

test('depends on other Nacre packages pinned to the same version: no problems', () => {
  const one = good('@nacrejs/camera', 'camera',
                   { peerDependencies: { '@nacrejs/ios': '0.0.1', '@nacrejs/types': '0.0.1' } });
  assert.deepEqual(checkPackage(repo({ camera: one }), 'camera', '0.0.1'), []);
});

test('unpublished package: only requires it to be marked private', () => {
  const root = repo({ 'example-module': { pkg: { name: '@nacrejs/example-module', version: '9.9.9', private: true } } });
  assert.deepEqual(checkPackage(root, 'example-module', '0.0.1'), []);
});

test('unpublished package not marked private: reported, so it is not published by mistake', () => {
  const root = repo({ 'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1' } } });
  const problems = checkPackage(root, 'example-module', '0.0.1');
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /private/);
});

// ---------------------------------------------------------------- changing the version

test('set version: updates every package version, the dependencies between packages, the framework version and the version in the startup log together', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    camera: good('@nacrejs/camera', 'camera',
                 { peerDependencies: { '@nacrejs/ios': '0.0.1', '@nacrejs/types': '0.0.1', other: '^1.0.0' } }),
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true } },
  });
  setVersion(root, '0.0.2-beta.3');
  const read = (dir) => JSON.parse(fs.readFileSync(path.join(root, 'packages', dir, 'package.json'), 'utf8'));
  assert.equal(read('types').version, '0.0.2-beta.3');
  assert.equal(read('example-module').version, '0.0.2-beta.3');
  assert.deepEqual(read('camera').peerDependencies,
                   { '@nacrejs/ios': '0.0.2-beta.3', '@nacrejs/types': '0.0.2-beta.3', other: '^1.0.0' });
  assert.equal(fs.readFileSync(path.join(root, 'ios', 'project.yml'), 'utf8'),
               'a:\n        MARKETING_VERSION: "0.0.2"\n        NACRE_VERSION: "0.0.2-beta.3"\nb:\n        MARKETING_VERSION: "0.0.2"\n');
});

// The Android manifest holds the runtime's version (the generated project fetches nacre:runtime
// from the package's maven/ by it). The manifest has comments and blank lines; only this one value
// changes, everything else stays as it was
const ANDROID_MANIFEST = '{\n  "//": "notes",\n  "manifestVersion": 1,\n  "runtimeVersion": "0.0.1",\n\n  "runtime": "nacre:runtime"\n}\n';

test('set version: updates runtimeVersion in the Android manifest and leaves everything else untouched', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    android: { pkg: { name: '@nacrejs/android', version: '0.0.1', private: true },
               files: { 'nacre-android.json': ANDROID_MANIFEST } },
  });
  setVersion(root, '0.0.2-beta.3');
  assert.equal(fs.readFileSync(path.join(root, 'packages', 'android', 'nacre-android.json'), 'utf8'),
               ANDROID_MANIFEST.replace('"runtimeVersion": "0.0.1"', '"runtimeVersion": "0.0.2-beta.3"'));
});

// A native module package for Android names the runtime version it was compiled against
// (requires.runtimeVersion in its nacre-android.json; the CLI requires it to equal the installed
// runtime). Our own module packages are released with the runtime, so the version moves with it
const MODULE_MANIFEST = '{\n  "//": "notes",\n  "capability": "example-module",\n  "requires": {\n    "runtimeVersion": "0.0.1"\n  },\n  "dependency": "nacre:example-module:1.0.0"\n}\n';

test('set version: updates requires.runtimeVersion in a module package\'s Android manifest and nothing else in it', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true },
                        files: { 'nacre-android.json': MODULE_MANIFEST } },
  });
  setVersion(root, '0.0.2-beta.3');
  assert.equal(fs.readFileSync(path.join(root, 'packages', 'example-module', 'nacre-android.json'), 'utf8'),
               MODULE_MANIFEST.replace('"runtimeVersion": "0.0.1"', '"runtimeVersion": "0.0.2-beta.3"'));
});

test('set version: rejects something that is not a version number and changes nothing', () => {
  const root = repo({ types: good('@nacrejs/types', 'types') });
  assert.throws(() => setVersion(root, 'next'), /version number/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'packages', 'types', 'package.json'), 'utf8')).version,
               '0.0.1');
});

// ---------------------------------------------------------------- which are not published yet

test('pending packages: those already on npm at this version are skipped, order unchanged', () => {
  const root = repo({
    types: good('@nacrejs/types', 'types'),
    ios: good('@nacrejs/ios', 'ios'),
    cli: good('@nacrejs/cli', 'cli'),
    camera: good('@nacrejs/camera', 'camera'),
  });
  const asked = [];
  const pending = pendingPackages(root, (name, version) => {
    asked.push(name + '@' + version);
    return name === '@nacrejs/types' || name === '@nacrejs/cli';
  });
  assert.deepEqual(pending.map((p) => p.name), ['@nacrejs/ios', '@nacrejs/camera']);
  assert.deepEqual(asked, ['@nacrejs/types@0.0.1', '@nacrejs/ios@0.0.1', '@nacrejs/cli@0.0.1', '@nacrejs/camera@0.0.1']);
});

test('pending packages: empty when everything is published', () => {
  const root = repo({ types: good('@nacrejs/types', 'types') });
  assert.deepEqual(pendingPackages(root, () => true), []);
});

// ---------------------------------------------------------------- Android's prebuilt runtime

/**
 * A @nacrejs/android: the manifest has runtimeVersion, maven/ holds the given coordinates (poms
 * only), and the third-party notices list the noticed coordinates
 */
function androidRepo({ runtimeVersion = '0.0.1', runtime = true, coordinates = [], noticed = coordinates } = {}) {
  const files = {
    'nacre-android.json': ANDROID_MANIFEST.replace('"0.0.1"', JSON.stringify(runtimeVersion)),
    'THIRD-PARTY-NOTICES.md': '# Third-Party Notices\n\n| Library | License |\n| --- | --- |\n' +
      noticed.map((c) => '| `' + c + '` | Apache-2.0 |\n').join(''),
  };
  if (runtime) {
    for (const ext of ['aar', 'pom', 'module']) files['maven/nacre/runtime/0.0.1/runtime-0.0.1.' + ext] = ext;
  }
  for (const c of coordinates) {
    const [group, name, version] = c.split(':');
    files['maven/' + group.split('.').join('/') + '/' + name + '/' + version + '/' + name + '-' + version + '.pom'] =
      '<project/>';
  }
  return repo({ android: { pkg: { name: '@nacrejs/android', version: '0.0.1', private: true }, files } });
}

const LIBS = ['com.squareup.okhttp3:okhttp:5.5.1', 'androidx.core:core:1.13.0'];

test('Android: manifest runtimeVersion matches the version, no problems', () => {
  assert.deepEqual(checkAndroid(androidRepo(), '0.0.1', { built: false }), []);
});

test('Android: a wrong manifest runtimeVersion is reported whether or not it was built', () => {
  const problems = checkAndroid(androidRepo({ runtimeVersion: '0.1.0' }), '0.0.1', { built: false });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /runtimeVersion/);
  assert.match(problems[0], /0\.1\.0/);
});

test('Android built package: runtime present, every coordinate in the third-party notices, no problems', () => {
  assert.deepEqual(checkAndroid(androidRepo({ coordinates: LIBS }), '0.0.1', { built: true }), []);
});

test('Android built package: no runtime of this version in maven/, says to run the build script first', () => {
  const problems = checkAndroid(androidRepo({ runtime: false, coordinates: LIBS }), '0.0.1', { built: true });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /nacre\/runtime\/0\.0\.1/);
  assert.match(problems[0], /build-maven\.sh/);
});

test('Android built package: a coordinate in maven/ but not in the third-party notices is reported', () => {
  const problems = checkAndroid(androidRepo({ coordinates: LIBS, noticed: [LIBS[0]] }), '0.0.1', { built: true });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /androidx\.core:core:1\.13\.0/);
  assert.match(problems[0], /THIRD-PARTY-NOTICES/);
});

test('Android built package: a coordinate in the third-party notices but not in maven/ is reported too', () => {
  const problems = checkAndroid(androidRepo({ coordinates: [LIBS[0]], noticed: LIBS }), '0.0.1', { built: true });
  assert.equal(problems.length, 1, JSON.stringify(problems));
  assert.match(problems[0], /androidx\.core:core:1\.13\.0/);
});

test('Android not built: maven/ and the third-party notices are not checked', () => {
  assert.deepEqual(checkAndroid(androidRepo({ runtime: false, coordinates: LIBS, noticed: [] }), '0.0.1',
                                { built: false }), []);
});

// ---------------------------------------------------------------- Android native module packages

test('Android module packages: requires.runtimeVersion matches the version, no problems', () => {
  const root = repo({
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true },
                        files: { 'nacre-android.json': MODULE_MANIFEST } },
  });
  assert.deepEqual(checkAndroidModules(root, '0.0.1'), []);
});

test('Android module packages: a requires.runtimeVersion behind the version is reported', () => {
  const root = repo({
    'example-module': { pkg: { name: '@nacrejs/example-module', version: '0.0.1', private: true },
                        files: { 'nacre-android.json': MODULE_MANIFEST } },
  });
  const problems = checkAndroidModules(root, '0.0.2');
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^@nacrejs\/example-module: nacre-android\.json has requires\.runtimeVersion 0\.0\.1, expected 0\.0\.2/);
});

test('Android module packages: @nacrejs/android itself and packages without the manifest are not modules', () => {
  const root = repo({
    android: { pkg: { name: '@nacrejs/android', version: '0.0.1', private: true },
               files: { 'nacre-android.json': ANDROID_MANIFEST } },
    types: good('@nacrejs/types', 'types'),
  });
  assert.deepEqual(checkAndroidModules(root, '0.0.2'), []);
});

// ---------------------------------------------------------------- the whole repository: check and check-ios

/**
 * A repository about to be published: types, plus a published @nacrejs/android whose maven/ has not
 * been built (as on the macOS job, where it is built on Linux instead)
 */
function releaseRepo({ androidVersion = '0.0.1' } = {}) {
  const android = good('@nacrejs/android', 'android',
                       { version: androidVersion, files: ['nacre-android.json', 'maven', 'THIRD-PARTY-NOTICES.md'] });
  android.files = { ...android.files, 'nacre-android.json': ANDROID_MANIFEST, 'THIRD-PARTY-NOTICES.md': '# Notices\n' };
  const root = repo({ types: good('@nacrejs/types', 'types'), android });
  fs.writeFileSync(path.join(root, 'ios', 'project.yml'),
                   'a:\n        MARKETING_VERSION: "0.0.1"\n        NACRE_VERSION: "0.0.1"\n');
  return root;
}

test('check: a published @nacrejs/android without maven/ is incomplete', () => {
  const problems = checkAll(releaseRepo());
  assert.ok(problems.some((p) => /^@nacrejs\/android: "files" lists maven, which does not exist/.test(p)), problems.join('\n'));
  assert.ok(problems.some((p) => /^@nacrejs\/android: maven\/ has no nacre\/runtime\/0\.0\.1/.test(p)), problems.join('\n'));
});

test('check-ios: what Android builds (maven/) is not checked, so nothing is reported', () => {
  assert.deepEqual(checkAll(releaseRepo(), { androidBuilt: false }), []);
});

test('check-ios: the rest of @nacrejs/android is still checked', () => {
  const problems = checkAll(releaseRepo({ androidVersion: '0.0.2' }), { androidBuilt: false });
  assert.deepEqual(problems, ['@nacrejs/android: version is 0.0.2, the other packages are 0.0.1']);
});
