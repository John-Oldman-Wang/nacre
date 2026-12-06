#!/usr/bin/env node
// Script for publishing the npm packages. The packages live as-is in packages/<dir>/; all packages
// share one version and are published together.
//
//   node scripts/release.mjs version <version>    change the version: every package, the
//                                                 dependencies between packages, the version
//                                                 written into the frameworks
//   node scripts/release.mjs check                check that every package is complete;
//                                                 changes nothing
//   node scripts/release.mjs check-ios            the same, without what Android builds
//                                                 (maven/): for the macOS job, which doesn't
//                                                 build it. check-android checks that part
//   node scripts/release.mjs pack [dir]           check, then pack each package to publish
//                                                 into a tarball (default build/npm)
//   node scripts/release.mjs pending              list the packages whose version is not on
//                                                 npm yet, one per line
//   node scripts/release.mjs publish [--dry-run]  check, then publish to npm in order,
//                                                 skipping those already published
//
// A version with a suffix (0.0.1-beta.1) is published to the dist-tag of the same name (beta) and
// does not become the one installed by default; a release version is published to latest.
//
// publish can be rerun: npm accepts a given version only once, so it first asks whether each
// package already has this version and skips those that do. If it stops halfway, running it again
// publishes the rest. CI also relies on pending to decide whether a merge should publish.
//
// Unpublished packages (those marked private: the example module) still get their version bumped,
// but are not checked, packed or published.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LICENSE_ID = 'FSL-1.1-MIT';
// Publishing and lookups both name the official registry explicitly. Many people's npm points at a
// mirror (registry.npmmirror.com); mirrors do not accept publishes, and npm login would also be sent
// to the mirror's login page
const REGISTRY = 'https://registry.npmjs.org/';
const SCOPE = '@nacrejs/';
// Packages that are deliberately not published. They must be marked private; every other package
// must not be. Listing them explicitly is what tells "forgot to remove private" apart from "never
// meant to be published"
const UNPUBLISHED = ['@nacrejs/example-module'];
// Other packages depend on these, so they are published first
const FIRST = ['@nacrejs/types', '@nacrejs/ios', '@nacrejs/cli'];

const VERSION = /^(\d+\.\d+\.\d+)(?:-([a-z]+)(?:\.\d+)?)?$/;

function parseVersion(version) {
  const match = VERSION.exec(String(version));
  if (!match) {
    throw new Error('not a version number: ' + version + ' (expected something like 1.2.3 or 1.2.3-beta.1)');
  }
  return { core: match[1], channel: match[2] || null };
}

/** Which npm dist-tag this version is published to */
export function tagFor(version) {
  return parseVersion(version).channel || 'latest';
}

/** The version written into the framework's Info.plist: three numeric components only */
export function frameworkVersion(version) {
  return parseVersion(version).core;
}

function readPackages(root) {
  const base = path.join(root, 'packages');
  return fs.readdirSync(base).sort()
    .filter((dir) => fs.existsSync(path.join(base, dir, 'package.json')))
    .map((dir) => {
      const file = path.join(base, dir, 'package.json');
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      return { dir, at: path.join(base, dir), file, pkg, name: pkg.name };
    });
}

/** The packages to publish, in publishing order */
export function publishOrder(root) {
  const publishable = readPackages(root).filter((p) => p.pkg.private !== true);
  const rank = (p) => (FIRST.includes(p.name) ? FIRST.indexOf(p.name) : FIRST.length);
  return publishable.sort((a, b) => rank(a) - rank(b) || (a.name < b.name ? -1 : 1));
}

/**
 * Whether a package is complete. Returns a list of problems; an empty list means complete.
 * @param {string} root repository root
 * @param {string} dir directory name under packages/
 * @param {string} version the version every package should have
 * @param {{ unbuilt?: string[] }} [options] unbuilt: entries of "files" that are built elsewhere
 *   and checked there, so they need not exist here
 */
export function checkPackage(root, dir, version, { unbuilt = [] } = {}) {
  const at = path.join(root, 'packages', dir);
  const pkg = JSON.parse(fs.readFileSync(path.join(at, 'package.json'), 'utf8'));
  const who = pkg.name;
  const problems = [];
  const add = (text) => problems.push(who + ': ' + text);
  // Unpublished packages have only one requirement: they must not be published by mistake
  if (UNPUBLISHED.includes(who)) {
    if (pkg.private !== true) add('it is not to be published, so package.json must have "private": true');
    return problems;
  }

  if (pkg.private !== undefined) add('package.json has "private", so publishing would be rejected');
  if (pkg.version !== version) add('version is ' + pkg.version + ', the other packages are ' + version);
  if (pkg.license !== LICENSE_ID) add('license must be ' + LICENSE_ID + ', it is ' + pkg.license);
  if (!pkg.publishConfig || pkg.publishConfig.access !== 'public') {
    add('publishConfig.access must be public: scoped packages are private by default, so the first publish would be rejected');
  }
  if (!pkg.publishConfig || pkg.publishConfig.registry !== REGISTRY) {
    add('publishConfig.registry must be ' + REGISTRY + ': without it, anyone whose npm points at a mirror would publish to the mirror');
  }
  if (!pkg.repository || pkg.repository.directory !== 'packages/' + dir) {
    add('repository.directory must be packages/' + dir);
  }
  if (!Array.isArray(pkg.files) || pkg.files.length === 0) {
    add('no "files": without it, files users do not need, such as tests, are packed too');
  } else {
    for (const file of pkg.files) {
      if (!unbuilt.includes(file) && !fs.existsSync(path.join(at, file))) {
        add('"files" lists ' + file + ', which does not exist' +
            (file.endsWith('.xcframework') ? ' (run ios/scripts/build-xcframework.sh first)' : ''));
      }
    }
  }
  if (!fs.existsSync(path.join(at, 'README.md'))) add('no README.md');
  const license = path.join(at, 'LICENSE.md');
  if (!fs.existsSync(license)) {
    add('no LICENSE.md');
  } else if (fs.readFileSync(license, 'utf8') !== fs.readFileSync(path.join(root, 'LICENSE.md'), 'utf8')) {
    add('LICENSE.md differs from the one at the repository root');
  }
  for (const section of ['dependencies', 'peerDependencies']) {
    for (const [name, range] of Object.entries(pkg[section] || {})) {
      if (name.startsWith(SCOPE) && range !== version) {
        add(section + ': ' + name + ' must be pinned to ' + version + ' (all packages are published together with one version), it is ' + range);
      }
    }
  }
  return problems;
}

/**
 * The packages whose version is not on npm yet, in publishing order.
 * @param {string} root
 * @param {(name: string, version: string) => boolean} isPublished
 */
export function pendingPackages(root, isPublished) {
  return publishOrder(root).filter((p) => !isPublished(p.name, p.pkg.version));
}

/** Ask npm whether this version of this package exists */
function isPublishedOnNpm(name, version) {
  try {
    const out = execFileSync('npm', ['view', name + '@' + version, 'version', '--registry', REGISTRY],
                             { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.trim() === version;
  } catch {
    // npm exits non-zero both when the package does not exist and when the version does not exist
    return false;
  }
}

/**
 * Whether the version written into the prebuilt framework is right: it will not match if the
 * version was changed without rebuilding
 */
function checkFrameworkVersions(root, version) {
  const want = frameworkVersion(version);
  const problems = [];
  for (const p of publishOrder(root)) {
    for (const file of (p.pkg.files || []).filter((f) => f.endsWith('.xcframework'))) {
      const name = path.basename(file, '.xcframework');
      const plist = path.join(p.at, file, 'ios-arm64', name + '.framework', 'Info.plist');
      if (!fs.existsSync(plist)) continue;   // if missing, checkPackage has already reported it
      let got = '';
      try {
        got = execFileSync('plutil', ['-extract', 'CFBundleShortVersionString', 'raw', plist],
                           { encoding: 'utf8' }).trim();
      } catch {
        got = '(unreadable)';
      }
      if (got !== want) {
        problems.push(p.name + ': ' + file + ' has version ' + got + ', expected ' + want +
                      '. It is stale; rerun ios/scripts/build-xcframework.sh');
      }
      // The runtime also compiles the full version (with the beta suffix) into the binary and
      // prints it in the startup log. Info.plist has only three numeric components and cannot
      // tell beta.1 from beta.2, so the binary is checked separately for this string
      if (p.name === '@nacrejs/ios') {
        const binary = path.join(p.at, file, 'ios-arm64', name + '.framework', name);
        if (fs.existsSync(binary) && !fs.readFileSync(binary).includes(Buffer.from(version))) {
          problems.push(p.name + ': the binary in ' + file + ' does not contain the version ' + version +
                        ', so the startup log would print a different version. It is stale; rerun ios/scripts/build-xcframework.sh');
        }
      }
    }
  }
  return problems;
}

// ---- Android's prebuilt runtime ----
//
// The maven/ of @nacrejs/android is a local Maven repository (built by build-maven.sh, not
// committed): nacre:runtime, plus the libraries the runtime and the host shell depend on, stored
// unchanged. runtimeVersion in the manifest nacre-android.json is the runtime's version; the
// generated project fetches the runtime by it.

const ANDROID_DIR = 'android';
const RUNTIME_VERSION = /("runtimeVersion":\s*)"[^"]*"/;

/** Every coordinate in maven/ (group:name:version), derived from the directory each pom is in */
function mavenCoordinates(maven) {
  const found = [];
  const walk = (dir, parts) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), [...parts, entry.name]);
      } else if (entry.name.endsWith('.pom') && parts.length >= 3) {
        const version = parts[parts.length - 1];
        const name = parts[parts.length - 2];
        if (entry.name === name + '-' + version + '.pom') {
          found.push(parts.slice(0, -2).join('.') + ':' + name + ':' + version);
        }
      }
    }
  };
  walk(maven, []);
  return found.sort();
}

/**
 * Whether the Android runtime is complete. Returns a list of problems.
 * The manifest's runtimeVersion is always checked; when built (about to publish, or a dry run) it
 * also checks that maven/ has the runtime at this version, that every library in maven/ is listed
 * in the third-party notices, and that the notices list nothing extra
 * @param {string} root
 * @param {string} version the version every package should have
 * @param {{ built: boolean }} options
 */
export function checkAndroid(root, version, { built }) {
  const at = path.join(root, 'packages', ANDROID_DIR);
  const problems = [];
  const add = (text) => problems.push('@nacrejs/android: ' + text);
  const manifest = JSON.parse(fs.readFileSync(path.join(at, 'nacre-android.json'), 'utf8'));
  if (manifest.runtimeVersion !== version) {
    add('nacre-android.json has runtimeVersion ' + manifest.runtimeVersion + ', expected ' + version +
        ' (scripts/release.mjs version updates it too)');
  }
  if (!built) return problems;

  const maven = path.join(at, 'maven');
  const runtime = 'nacre/runtime/' + version;
  for (const ext of ['aar', 'pom', 'module']) {
    if (!fs.existsSync(path.join(maven, runtime, 'runtime-' + version + '.' + ext))) {
      add('maven/ has no ' + runtime + '/runtime-' + version + '.' + ext + ', run android/scripts/build-maven.sh first');
      return problems;
    }
  }
  const libraries = mavenCoordinates(maven).filter((c) => !c.startsWith('nacre:runtime:'));
  const notices = path.join(at, 'THIRD-PARTY-NOTICES.md');
  const text = fs.existsSync(notices) ? fs.readFileSync(notices, 'utf8') : '';
  const noticed = new Set([...text.matchAll(/`([\w.-]+:[\w.-]+:[\w.+-]+)`/g)].map((m) => m[1]));
  const missing = libraries.filter((c) => !noticed.has(c));
  const extra = [...noticed].filter((c) => !libraries.includes(c)).sort();
  if (missing.length > 0) add('in maven/ but not in THIRD-PARTY-NOTICES.md: ' + missing.join(', '));
  if (extra.length > 0) add('in THIRD-PARTY-NOTICES.md but not in maven/: ' + extra.join(', '));
  return problems;
}

// ---- Android native module packages ----
//
// A module package's nacre-android.json names the runtime version its library is compiled against
// (requires.runtimeVersion; the CLI requires it to equal the installed runtime's). Our own module
// packages are released with the runtime, so it moves with the version.

/** The packages other than @nacrejs/android that have a nacre-android.json */
function androidModulePackages(root) {
  return readPackages(root)
    .filter((p) => p.dir !== ANDROID_DIR && fs.existsSync(path.join(p.at, 'nacre-android.json')));
}

/**
 * Whether every Android module package names this version. Returns a list of problems
 * @param {string} root
 * @param {string} version the version every package should have
 */
export function checkAndroidModules(root, version) {
  const problems = [];
  for (const p of androidModulePackages(root)) {
    const manifest = JSON.parse(fs.readFileSync(path.join(p.at, 'nacre-android.json'), 'utf8'));
    const need = manifest.requires && manifest.requires.runtimeVersion;
    if (need !== version) {
      problems.push(p.name + ': nacre-android.json has requires.runtimeVersion ' + need + ', expected ' + version +
                    ' (scripts/release.mjs version updates it too)');
    }
  }
  return problems;
}

/**
 * Change the version. Everything is read and computed first, then written together, so an error
 * midway does not leave a half-changed state
 */
export function setVersion(root, version) {
  const core = frameworkVersion(version);
  const writes = [];
  for (const p of readPackages(root)) {
    p.pkg.version = version;
    for (const section of ['dependencies', 'peerDependencies']) {
      for (const name of Object.keys(p.pkg[section] || {})) {
        if (name.startsWith(SCOPE)) p.pkg[section][name] = version;
      }
    }
    writes.push([p.file, JSON.stringify(p.pkg, null, 2) + '\n']);
  }
  const project = path.join(root, 'ios', 'project.yml');
  // MARKETING_VERSION can only be three numeric components (it goes into Info.plist); the full
  // version (with the beta suffix) goes separately into NACRE_VERSION, is compiled into the
  // runtime and printed in the startup log
  writes.push([project, fs.readFileSync(project, 'utf8')
    .replace(/(MARKETING_VERSION: )"[^"]*"/g, '$1"' + core + '"')
    .replace(/(NACRE_VERSION: )"[^"]*"/g, '$1"' + version + '"')]);
  // The runtime version in the Android manifest. The manifest has comments and blank lines, so only
  // this one value is replaced
  const androidManifest = path.join(root, 'packages', ANDROID_DIR, 'nacre-android.json');
  if (fs.existsSync(androidManifest)) {
    const text = fs.readFileSync(androidManifest, 'utf8');
    if (!RUNTIME_VERSION.test(text)) throw new Error(androidManifest + ' has no runtimeVersion');
    writes.push([androidManifest, text.replace(RUNTIME_VERSION, '$1' + JSON.stringify(version))]);
  }
  // The runtime version each Android module package is compiled against: the only runtimeVersion in
  // its manifest, inside requires
  for (const p of androidModulePackages(root)) {
    const file = path.join(p.at, 'nacre-android.json');
    const text = fs.readFileSync(file, 'utf8');
    if (!RUNTIME_VERSION.test(text)) throw new Error(file + ' has no requires.runtimeVersion');
    writes.push([file, text.replace(RUNTIME_VERSION, '$1' + JSON.stringify(version))]);
  }
  for (const [file, text] of writes) fs.writeFileSync(file, text);
  return writes.length;
}

function currentVersion(root) {
  const first = publishOrder(root)[0];
  if (!first) throw new Error('no packages to publish under packages/');
  return first.pkg.version;
}

/**
 * Whether the whole repository is ready to publish. Returns a list of problems.
 * @param {string} root repository root
 * @param {{ androidBuilt?: boolean }} [options] androidBuilt: false leaves out what Android builds
 *   (maven/ of @nacrejs/android), for where it isn't built; check-android checks it where it is
 */
export function checkAll(root, { androidBuilt = true } = {}) {
  const version = currentVersion(root);
  parseVersion(version);
  // Only check what @nacrejs/android has built when it is to be published; otherwise only check the
  // manifest's version
  const android = readPackages(root).find((p) => p.dir === ANDROID_DIR);
  const unbuilt = (dir) => (dir === ANDROID_DIR && !androidBuilt ? ['maven'] : []);
  return [
    ...readPackages(root).flatMap((p) => checkPackage(root, p.dir, version, { unbuilt: unbuilt(p.dir) })),
    ...checkFrameworkVersions(root, version),
    ...(android ? checkAndroid(root, version, { built: androidBuilt && android.pkg.private !== true }) : []),
    ...checkAndroidModules(root, version),
  ];
}

// In GitHub Actions, also print a message as an annotation. Logs require signing in to read, while
// annotations are public, so finding out why CI failed does not require digging through the log
function annotate(text) {
  if (process.env.GITHUB_ACTIONS === 'true') console.log('::error::' + text.replace(/\r?\n/g, ' '));
}

function requireClean(root) {
  const problems = checkAll(root);
  if (problems.length > 0) {
    console.error('Found ' + problems.length + ' problem(s); fix them first:');
    for (const problem of problems) { console.error('  - ' + problem); annotate(problem); }
    process.exit(1);
  }
}

function main(argv) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const [command, ...rest] = argv;

  if (command === 'version') {
    if (rest.length !== 1) { console.error('usage: release.mjs version <version>'); process.exit(1); }
    const count = setVersion(root, rest[0]);
    console.log('Version set to ' + rest[0] + ' (frameworks get ' + frameworkVersion(rest[0]) + '), ' + count + ' files changed');
    console.log('If the framework version changed, rerun ios/scripts/build-xcframework.sh; for Android, rerun android/scripts/build-maven.sh');
    return;
  }

  if (command === 'check' || command === 'check-ios') {
    const version = currentVersion(root);
    const problems = checkAll(root, { androidBuilt: command === 'check' });
    for (const problem of problems) { console.log('  - ' + problem); annotate(problem); }
    console.log(problems.length === 0
      ? 'Complete' + (command === 'check-ios' ? ' (without Android\'s maven/)' : '') + ': ' +
        publishOrder(root).length + ' packages, version ' + version + ', dist-tag ' + tagFor(version)
      : 'Found ' + problems.length + ' problem(s)');
    process.exit(problems.length === 0 ? 0 : 1);
  }

  // Only check what @nacrejs/android has built, without the iOS packages (check needs their
  // frameworks): used by scripts/smoke-android.sh, which runs where the frameworks are not built
  if (command === 'check-android') {
    const version = currentVersion(root);
    const problems = checkAndroid(root, version, { built: true });
    for (const problem of problems) { console.log('  - ' + problem); annotate(problem); }
    console.log(problems.length === 0 ? '@nacrejs/android complete: version ' + version : 'Found ' + problems.length + ' problem(s)');
    process.exit(problems.length === 0 ? 0 : 1);
  }

  if (command === 'pack') {
    requireClean(root);
    const out = path.resolve(rest[0] || path.join(root, 'build', 'npm'));
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    for (const p of publishOrder(root)) {
      const result = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', out],
                                             { cwd: p.at, encoding: 'utf8' }))[0];
      console.log(p.name.padEnd(36) + (result.size / 1048576).toFixed(2).padStart(6) + ' MB  ' +
                  String(result.entryCount).padStart(4) + ' files  ' + result.filename);
    }
    console.log('Packed into ' + path.relative(process.cwd(), out));
    return;
  }

  if (command === 'publish') {
    const dry = rest.includes('--dry-run');
    if (rest.some((arg) => arg !== '--dry-run')) { console.error('usage: release.mjs publish [--dry-run]'); process.exit(1); }
    requireClean(root);
    const version = currentVersion(root);
    const tag = tagFor(version);
    console.log((dry ? 'Dry run, not publishing: ' : 'Publishing: ') + 'version ' + version + ', dist-tag ' + tag);
    const pending = new Set(pendingPackages(root, isPublishedOnNpm).map((p) => p.name));
    for (const p of publishOrder(root)) {
      if (!pending.has(p.name)) {
        console.log('→ ' + p.name + ': ' + version + ' is already on npm, skipping');
        continue;
      }
      console.log('→ ' + p.name);
      try {
        execFileSync('npm', ['publish', '--tag', tag, '--access', 'public', '--registry', REGISTRY,
                             ...(dry ? ['--dry-run'] : [])],
                     { cwd: p.at, stdio: 'inherit' });
      } catch {
        // npm's own error has already been printed above; here we only say where it stopped and
        // what to do next
        const text = p.name + ' failed to publish; stopping here. The packages before it are already published; rerunning the same command skips them and continues';
        console.error('\n' + text);
        annotate(text);
        process.exit(1);
      }
    }
    return;
  }

  if (command === 'pending') {
    for (const p of pendingPackages(root, isPublishedOnNpm)) console.log(p.name);
    return;
  }

  console.error('usage: release.mjs version <version> | check | check-ios | check-android | pack [dir] | pending | publish [--dry-run]');
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
