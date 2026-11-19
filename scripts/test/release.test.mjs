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
  checkPackage, frameworkVersion, pendingPackages, publishOrder, setVersion, tagFor,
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
