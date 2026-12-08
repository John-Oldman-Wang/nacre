// The command line itself: help, version, unknown commands.
//
//   node --test packages/cli/test/
//
// The first screen of help shows only the four commands a user needs and how to start; options
// for working on Nacre itself (--runtime, --runtime-path) are in nacre generate --help and in
// nacre --help --all.
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { nacre, CLI_VERSION } = require('./support');

const COMMANDS = ['create', 'generate', 'run', 'doctor'];

test('nacre --help: the four commands and how to start, on stdout, exit code 0', () => {
  for (const flag of ['--help', '-h']) {
    const out = nacre([flag]);
    assert.equal(out.status, 0, flag);
    for (const command of COMMANDS) assert.match(out.stdout, new RegExp('^\\s+' + command + '\\b', 'm'), flag);
    assert.match(out.stdout, /nacre create my-app --platform ios/);
    assert.match(out.stdout, /npm start/);
  }
});

test('nacre --help does not show the options for working on Nacre itself', () => {
  const out = nacre(['--help']);
  assert.doesNotMatch(out.stdout, /--runtime/);
});

test('nacre --help --all also shows --runtime and --runtime-path', () => {
  const out = nacre(['--help', '--all']);
  assert.equal(out.status, 0);
  assert.match(out.stdout, /--runtime=framework\|source/);
  assert.match(out.stdout, /--runtime-path/);
});

test('nacre with no arguments: the same help, exit code 1', () => {
  const out = nacre([]);
  assert.equal(out.status, 1);
  for (const command of COMMANDS) assert.match(out.stderr, new RegExp('^\\s+' + command + '\\b', 'm'));
});

test('each command has its own --help listing its options', () => {
  const expected = {
    create: ['--platform', '--name', '--id', '--no-install'],
    generate: ['--runtime=framework|source', '--runtime-path', '--no-xcodegen'],
    run: ['--target'],
    doctor: ['--runtime=framework|source'],
  };
  for (const [command, options] of Object.entries(expected)) {
    const out = nacre([command, '--help']);
    assert.equal(out.status, 0, command);
    assert.match(out.stdout, new RegExp('Usage: nacre ' + command), command);
    for (const option of options) assert.ok(out.stdout.includes(option), command + ' --help lists ' + option);
  }
});

test('nacre --version prints the version of @nacrejs/cli', () => {
  const out = nacre(['--version']);
  assert.equal(out.status, 0);
  assert.equal(out.stdout.trim(), CLI_VERSION);
});

test('unknown command: error says how to get help', () => {
  const out = nacre(['build']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: unknown command "build"/);
  assert.match(out.stderr, /nacre --help/);
});

test('an option that needs a value but has none: error', () => {
  const out = nacre(['create', 'app', '--platform']);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: --platform needs a value/);
});
