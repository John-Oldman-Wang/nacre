// Cases after the command-line tool was split out of @nacrejs/ios: it is a separate package,
// @nacrejs/cli, and the command is nacre; the runtime, host shell and manifest are in the
// @nacrejs/ios the project installs itself, and it looks there.
//
//   node --test packages/cli/test/
//
// Each case creates a minimal project in a temporary directory, puts a @nacrejs/ios (fake, or
// pointing to the real one in the repository) in its node_modules, runs the command once, and looks
// at the generated files and errors.
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI_PKG = path.resolve(__dirname, '..');
const CLI = path.join(CLI_PKG, 'bin', 'nacre.js');
const REPO = path.resolve(CLI_PKG, '..', '..');
const REAL_IOS = path.join(REPO, 'packages', 'ios');
const RUNTIME_SOURCE = path.join(REPO, 'ios');
const realManifest = () =>
  JSON.parse(fs.readFileSync(path.join(REAL_IOS, 'nacre-ios.json'), 'utf8'));

const HAN = /\p{Script=Han}/u;

/** Run the command once */
function run(args) {
  const out = spawnSync('node', [CLI, ...args], { encoding: 'utf8' });
  return { status: out.status, stdout: out.stdout || '', stderr: out.stderr || '' };
}

/**
 * Create a project.
 * @param {null | 'real' | { manifest?: object, files?: Record<string, string> }} ios
 *   null: don't install @nacrejs/ios; 'real': link to the real package in the repository;
 *   object: create a fake package; manifest is laid over the real manifest, files are extra files in the package
 */
function project(ios) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
  fs.writeFileSync(path.join(dir, 'nacre.config.json'),
                   JSON.stringify({ platform: 'ios', name: 'Shop', bundleId: 'com.example.shop' }));
  fs.writeFileSync(path.join(dir, 'main.js'), '');
  const dependencies = {};
  if (ios !== null) {
    dependencies['@nacrejs/ios'] = '1.0.0';
    const at = path.join(dir, 'node_modules', '@nacrejs', 'ios');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    if (ios === 'real') {
      fs.symlinkSync(REAL_IOS, at, 'dir');
    } else {
      fs.mkdirSync(at, { recursive: true });
      const manifest = { ...realManifest(), ...(ios.manifest || {}) };
      for (const key of Object.keys(manifest)) {
        if (manifest[key] === undefined) delete manifest[key];
      }
      fs.writeFileSync(path.join(at, 'nacre-ios.json'), JSON.stringify(manifest));
      const files = { 'template/App/AppDelegate.swift': '// fake shell\n', ...(ios.files || {}) };
      for (const [file, content] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(at, file)), { recursive: true });
        fs.writeFileSync(path.join(at, file), content);
      }
    }
  }
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ dependencies }));
  return dir;
}

const source = (dir) => run(['generate', dir, '--runtime=source', '--runtime-path=' + RUNTIME_SOURCE, '--no-xcodegen']);
const generated = (dir) => fs.existsSync(path.join(dir, 'ios'));

// ---------------------------------------------------------------- what each of the two packages
// contains

test('@nacrejs/cli provides the nacre command', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(CLI_PKG, 'package.json'), 'utf8'));
  assert.equal(pkg.name, '@nacrejs/cli');
  assert.deepEqual(pkg.bin, { nacre: './bin/nacre.js' });
});

test('@nacrejs/ios no longer has a command or tests', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REAL_IOS, 'package.json'), 'utf8'));
  assert.equal(pkg.bin, undefined);
  assert.equal(fs.existsSync(path.join(REAL_IOS, 'bin')), false);
  assert.equal(fs.existsSync(path.join(REAL_IOS, 'test')), false);
});

test('the @nacrejs/ios manifest carries format version 1', () => {
  assert.equal(realManifest().manifestVersion, 1);
});

// ---------------------------------------------------------------- finding @nacrejs/ios

test('the real @nacrejs/ios installed: generation succeeds', () => {
  const dir = project('real');
  const out = source(dir);
  assert.equal(out.status, 0, out.stderr);
  assert.equal(fs.existsSync(path.join(dir, 'ios', 'project.yml')), true);
  assert.equal(fs.existsSync(path.join(dir, 'ios', 'App', 'AppDelegate.swift')), true);
});

test('@nacrejs/ios not installed: error says to install it, nothing is written', () => {
  const dir = project(null);
  const out = source(dir);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /@nacrejs\/ios is not installed/);
  assert.match(out.stderr, /npm install @nacrejs\/ios/);
  assert.equal(generated(dir), false);
});

test('the host shell comes from the @nacrejs/ios installed in the project, not from the package of the command itself', () => {
  const dir = project({ files: { 'template/App/Marker.swift': '// from the installed package\n' } });
  const out = source(dir);
  assert.equal(out.status, 0, out.stderr);
  assert.equal(fs.readFileSync(path.join(dir, 'ios', 'App', 'Marker.swift'), 'utf8'),
               '// from the installed package\n');
});

test('the manifest also comes from the @nacrejs/ios installed in the project', () => {
  // Change the deployment target to a value the real manifest does not have; only if it appears in
  // the generated project was this one read
  const dir = project({ manifest: { deploymentTarget: '99.0' } });
  const out = source(dir);
  assert.equal(out.status, 0, out.stderr);
  assert.match(fs.readFileSync(path.join(dir, 'ios', 'project.yml'), 'utf8'), /iOS: "99\.0"/);
});

test('framework mode: the runtime is copied into ios/ from the @nacrejs/ios installed in the project', () => {
  const dir = project({ files: { 'Nacre.xcframework/Info.plist': '<plist/>\n' } });
  const out = run(['generate', dir, '--no-xcodegen']);
  assert.equal(out.status, 0, out.stderr);
  assert.equal(fs.readFileSync(path.join(dir, 'ios', 'Nacre.xcframework', 'Info.plist'), 'utf8'),
               '<plist/>\n');
});

test('framework mode, no runtime in the package: error says the package is incomplete, without mentioning repository scripts', () => {
  const dir = project({});
  const out = run(['generate', dir, '--no-xcodegen']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /@nacrejs\/ios/);
  assert.match(out.stderr, /Nacre\.xcframework/);
  assert.match(out.stderr, /is missing/);
  assert.doesNotMatch(out.stderr, /build-xcframework\.sh/);
});

// ---------------------------------------------------------------- manifest format version

test('manifest format version unknown to this command: error says to upgrade @nacrejs/cli, nothing is written', () => {
  const dir = project({ manifest: { manifestVersion: 2 } });
  const out = source(dir);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /manifest version 2/);
  assert.match(out.stderr, /@nacrejs\/cli/);
  assert.equal(generated(dir), false);
});

test('manifest without a format version: rejected the same way', () => {
  const dir = project({ manifest: { manifestVersion: undefined } });
  const out = source(dir);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /manifest version/);
  assert.equal(generated(dir), false);
});

// ---------------------------------------------------------------- usage and language

test('no arguments: prints usage, the command is called nacre', () => {
  const out = run([]);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /Usage: nacre <command>/);
  assert.match(out.stderr, /^\s+generate\b/m);
});

test('unknown option: error', () => {
  const dir = project('real');
  const out = run(['generate', dir, '--nope']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /unknown option --nope/);
});

test('invalid --runtime: error', () => {
  const dir = project('real');
  const out = run(['generate', dir, '--runtime=binary']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /--runtime must be "framework" or "source"/);
});

test('errors are prefixed with the command name nacre', () => {
  const out = source(project(null));
  assert.match(out.stderr, /^nacre: /);
});

test('output on success is in English', () => {
  const out = source(project('real'));
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /Generated /);
  assert.doesNotMatch(out.stdout, HAN);
});

test('comments the command writes into generated files are in English', () => {
  const dir = project('real');
  assert.equal(source(dir).status, 0);
  for (const file of ['project.yml', '.gitignore']) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, 'ios', file), 'utf8'), HAN, file);
  }
});

test('user-facing strings in the command source contain no Chinese', () => {
  // This checks what is exposed (output and error messages), not comments, so strip the comments
  // first. Both kinds of comments only appear at the start of a line or after code; the source has
  // no // other than in string literals. The source is the entry point in bin/ plus the
  // per-platform generation in lib/
  const lib = path.join(CLI_PKG, 'lib');
  const files = [CLI, ...fs.readdirSync(lib).filter((f) => f.endsWith('.js')).map((f) => path.join(lib, f))];
  assert.ok(files.length >= 3, 'no source found in lib/');
  const code = files.map((file) => fs.readFileSync(file, 'utf8')).join('\n')
    .split('\n')
    .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
    .map((line) => line.replace(/\s\/\/ .*$/, ''))
    .join('\n');
  const hits = code.split('\n').filter((line) => HAN.test(line));
  assert.deepEqual(hits, []);
});
