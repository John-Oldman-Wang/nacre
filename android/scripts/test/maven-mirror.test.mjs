// Tests for android/scripts/maven-mirror.mjs: only the part that does not touch the network - how
// coordinates are read, which directory in the repository they go in, and which files a coordinate
// needs. Downloading and verification are checked when build-maven.sh really builds the package,
// and whether the package is complete is checked by scripts/smoke-android.sh building once with
// only the repository in the package.
//
//   node --test android/scripts/test/*.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { coordinatePath, filesFromModule, filesFromPom, parentOf, parseCoordinates } from '../maven-mirror.mjs';

// ---------------------------------------------------------------- Coordinates

test('parse coordinates: one group:name:version per line, deduplicated and sorted, other lines ignored', () => {
  const text = [
    'nacre-component androidx.core:core:1.13.0',
    'nacre-component com.squareup.okhttp3:okhttp:5.5.1',
    '> Task :app:nacreListComponents',
    'nacre-component androidx.core:core:1.13.0',
    'nacre-component org.jetbrains.kotlin:kotlin-stdlib:2.2.21',
    '',
  ].join('\n');
  assert.deepEqual(parseCoordinates(text), [
    { group: 'androidx.core', name: 'core', version: '1.13.0' },
    { group: 'com.squareup.okhttp3', name: 'okhttp', version: '5.5.1' },
    { group: 'org.jetbrains.kotlin', name: 'kotlin-stdlib', version: '2.2.21' },
  ]);
});

test('parse coordinates: throws when there are none, so an empty repository is never built', () => {
  assert.throws(() => parseCoordinates('BUILD SUCCESSFUL\n'), /no components/);
});

test('directory of a coordinate in the repository: dots in group become slashes, followed by name and version', () => {
  assert.equal(coordinatePath({ group: 'androidx.core', name: 'core', version: '1.13.0' }), 'androidx/core/core/1.13.0');
  assert.equal(coordinatePath({ group: 'nacre', name: 'runtime', version: '0.0.2-beta.1' }), 'nacre/runtime/0.0.2-beta.1');
});

// ---------------------------------------------------------------- Which files to download

/** A Gradle .module file */
function module(variants) {
  return { formatVersion: '1.1', component: { group: 'g', module: 'm', version: '1' }, variants };
}
const file = (url, sha256 = 'a'.repeat(64)) => ({ name: url, url, size: 1, sha256 });

test('.module: files in the api and runtime variants used by Java / Android, each file downloaded once', () => {
  const files = filesFromModule(module([
    { name: 'releaseVariantReleaseApiPublication',
      attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'java-api' },
      files: [file('core-1.13.0.aar', '1'.repeat(64))] },
    { name: 'releaseVariantReleaseRuntimePublication',
      attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'java-runtime' },
      files: [file('core-1.13.0.aar', '1'.repeat(64))] },
  ]));
  assert.deepEqual(files, [{ url: 'core-1.13.0.aar', sha256: '1'.repeat(64) }]);
});

test('.module: sources and documentation variants are skipped', () => {
  const files = filesFromModule(module([
    { name: 'runtime', attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'java-runtime' },
      files: [file('x-1.jar')] },
    { name: 'sourcesElements', attributes: { 'org.gradle.category': 'documentation', 'org.gradle.usage': 'java-runtime' },
      files: [file('x-1-sources.jar')] },
  ]));
  assert.deepEqual(files.map((f) => f.url), ['x-1.jar']);
});

test('.module: Kotlin Multiplatform common metadata and variants for other platforms are skipped', () => {
  const files = filesFromModule(module([
    { name: 'metadataApiElements',
      attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'kotlin-metadata' },
      files: [file('okio-3.9.1-metadata.jar')] },
    { name: 'jsApiElements',
      attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'kotlin-api' },
      files: [file('okio-js.klib')] },
    { name: 'jvmRuntimeElements',
      attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'java-runtime' },
      files: [file('okio-jvm-3.9.1.jar')] },
  ]));
  assert.deepEqual(files.map((f) => f.url), ['okio-jvm-3.9.1.jar']);
});

test('.module: a variant that points to another coordinate (available-at) has no files of its own and is skipped', () => {
  const files = filesFromModule(module([
    { name: 'androidRuntimeElements-published',
      attributes: { 'org.gradle.category': 'library', 'org.gradle.usage': 'java-runtime' },
      'available-at': { url: '../../okhttp-android/5.5.1/okhttp-android-5.5.1.module',
                        group: 'com.squareup.okhttp3', module: 'okhttp-android', version: '5.5.1' } },
  ]));
  assert.deepEqual(files, []);
});

test('.module: a variant without a category is treated as a library', () => {
  const files = filesFromModule(module([
    { name: 'apiElements', attributes: { 'org.gradle.usage': 'java-api' }, files: [file('y-2.jar')] },
  ]));
  assert.deepEqual(files.map((f) => f.url), ['y-2.jar']);
});

test('.module: a file without sha256 is rejected, since the download could not be verified', () => {
  assert.throws(() => filesFromModule(module([
    { name: 'runtime', attributes: { 'org.gradle.usage': 'java-runtime' },
      files: [{ name: 'z.jar', url: 'z.jar', size: 1 }] },
  ])), /sha256/);
});

test('pom only: files follow packaging; none means jar, aar means aar, bundle means jar, pom means no files', () => {
  const pom = (packaging) => '<project><modelVersion>4.0.0</modelVersion>' +
    (packaging ? '<packaging>' + packaging + '</packaging>' : '') + '</project>';
  const at = { group: 'g', name: 'lib', version: '1.0' };
  assert.deepEqual(filesFromPom(pom(null), at), ['lib-1.0.jar']);
  assert.deepEqual(filesFromPom(pom('jar'), at), ['lib-1.0.jar']);
  assert.deepEqual(filesFromPom(pom('aar'), at), ['lib-1.0.aar']);
  assert.deepEqual(filesFromPom(pom('bundle'), at), ['lib-1.0.jar']);
  assert.deepEqual(filesFromPom(pom('pom'), at), []);
});

test('pom only: packaging inside dependencies is ignored, only the project packaging counts', () => {
  const pom = '<project><dependencies><dependency><packaging>aar</packaging></dependency></dependencies></project>';
  assert.deepEqual(filesFromPom(pom, { group: 'g', name: 'lib', version: '1.0' }), ['lib-1.0.jar']);
});

// ---------------------------------------------------------------- Parent poms

test('parent pom: Gradle reads the parent pom when it resolves a pom, so read the parent coordinates', () => {
  const pom = '<project><parent><groupId>com.google.guava</groupId><artifactId>guava-parent</artifactId>' +
    '<version>26.0-android</version></parent><artifactId>listenablefuture</artifactId><version>1.0</version></project>';
  assert.deepEqual(parentOf(pom), { group: 'com.google.guava', name: 'guava-parent', version: '26.0-android' });
});

test('parent pom: null when there is none', () => {
  assert.equal(parentOf('<project><groupId>g</groupId><artifactId>a</artifactId><version>1</version></project>'), null);
});

test('parent pom: coordinates inside dependencies are ignored', () => {
  const pom = '<project><dependencies><dependency><groupId>x</groupId><artifactId>y</artifactId>' +
    '<version>1</version></dependency></dependencies></project>';
  assert.equal(parentOf(pom), null);
});
