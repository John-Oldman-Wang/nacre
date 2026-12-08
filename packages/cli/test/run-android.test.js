// nacre run on an Android project: pick a device or emulator that can run the app (arm64-v8a,
// Android 11 / API 30 or later), start an emulator when none is running, build the Debug APK,
// install it, restart the app and stream its log.
//
//   node --test packages/cli/test/
//
// adb, emulator and gradlew are stubs in a fake Android SDK; AVDs are files in a temporary
// ANDROID_AVD_HOME, the way the emulator keeps them. Nothing else is on PATH.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { makeProject, stubs, nacre } = require('./support');

const MAC = { platform: 'darwin', arch: 'arm64' };

const PHONE = { serial: 'PHONE-1', abis: ['arm64-v8a', 'armeabi-v7a'], sdk: 34, model: 'Pixel 6' };
const PHONE_2 = { serial: 'PHONE-2', abis: ['arm64-v8a'], sdk: 35, model: 'Pixel 8' };
const OLD_PHONE = { serial: 'OLD-1', abis: ['arm64-v8a', 'armeabi-v7a'], sdk: 29, model: 'Pixel 3' };
const X86_EMULATOR = { serial: 'emulator-5560', abis: ['x86_64'], sdk: 35 };

const AVD = { name: 'Pixel_9_API_37', abi: 'arm64-v8a', sdk: 37 };
const AVD_2 = { name: 'Pixel_9_Pro_API_36', abi: 'arm64-v8a', sdk: 36 };
const AVD_X86 = { name: 'Pixel_X86_API_37', abi: 'x86_64', sdk: 37 };
const AVD_OLD = { name: 'Pixel_API_29', abi: 'arm64-v8a', sdk: 29 };

function run(state, { args = [], host = MAC, config, sdk = true } = {}) {
  const dir = makeProject({ platform: 'android', config });
  const stub = stubs(state, { tools: [], sdk });
  const out = nacre(['run', dir, ...args], { env: stub.env, host });
  return { ...out, dir, stub };
}

/** adb calls on one device, without the -s SERIAL in front */
function adbOn(stub, serial) {
  return stub.calls('adb').filter((c) => c.startsWith('-s ' + serial + ' ')).map((c) => c.slice(serial.length + 4));
}

/** The device the app was installed on */
function installedOn(stub) {
  const install = stub.calls('adb').find((c) => / install /.test(c));
  assert.ok(install, 'nothing was installed:\n' + stub.calls('adb').join('\n'));
  return install.split(' ')[1];
}

/** emulator calls that start an AVD (not -list-avds) */
const launched = (stub) => stub.calls('emulator').filter((c) => /(^| )-avd /.test(c));

// ---- One device ----

test('one phone that can run the app: build, install, restart, stream the log', () => {
  const out = run({ devices: [PHONE], logcatOutput: '[JS][log] hello from the app' });
  assert.equal(out.status, 0, out.stderr);
  const gradle = out.stub.log().filter((call) => call.tool === 'gradlew');
  assert.equal(gradle.length, 1);
  assert.ok(gradle[0].args.includes(':app:assembleDebug'), gradle[0].args.join(' '));
  assert.equal(gradle[0].cwd, path.join(out.dir, 'android'));
  const apk = path.join(out.dir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  const calls = adbOn(out.stub, 'PHONE-1');
  for (const call of [
    'install -r ' + apk,
    'shell am force-stop com.example.shop',
    'logcat -c',
    'logcat -v raw -s Nacre:V',
    'shell am start -W -n com.example.shop/nacre.app.MainActivity',
  ]) assert.ok(calls.includes(call), call + ' not in:\n' + calls.join('\n'));
  const at = (call) => calls.indexOf(call);
  assert.ok(at('install -r ' + apk) < at('shell am force-stop com.example.shop'));
  assert.ok(at('shell am force-stop com.example.shop') < at('logcat -c'));
  assert.ok(at('logcat -c') < at('shell am start -W -n com.example.shop/nacre.app.MainActivity'));
  assert.ok(at('logcat -c') < at('logcat -v raw -s Nacre:V'));
  assert.match(out.stdout, /\[JS\]\[log\] hello from the app/);
  assert.deepEqual(launched(out.stub), []);
});

test('generate first, then the build, then install', () => {
  const out = run({ devices: [PHONE] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(fs.existsSync(path.join(out.dir, 'android', 'app', 'build.gradle.kts')), true);
  const tools = out.stub.log().map((call) => call.tool + (call.tool === 'adb' ? ' ' + call.args.slice(2, 3).join('') : ''));
  assert.ok(tools.indexOf('gradlew') < tools.indexOf('adb install'), tools.join('\n'));
});

test('a device that cannot run the app is passed over when one that can is there', () => {
  const out = run({ devices: [X86_EMULATOR, OLD_PHONE, PHONE] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(installedOn(out.stub), 'PHONE-1');
});

test('minSdk in nacre.config.json raises the API level a device needs', () => {
  const out = run({ devices: [PHONE, PHONE_2] }, { config: { minSdk: 35 } });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(installedOn(out.stub), 'PHONE-2');
});

test('devices that are offline are not used', () => {
  const out = run({ devices: [PHONE], offline: [{ serial: 'PHONE-9', state: 'offline' }] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(installedOn(out.stub), 'PHONE-1');
});

// ---- More than one ----

test('two devices that can run the app, not in a terminal: error lists them and asks for --target', () => {
  const out = run({ devices: [PHONE, PHONE_2] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, /--target/);
  assert.match(out.stderr, /PHONE-1/);
  assert.match(out.stderr, /PHONE-2/);
  assert.deepEqual(out.stub.calls('gradlew'), []);
});

test('--target picks a device by serial', () => {
  const out = run({ devices: [PHONE, PHONE_2] }, { args: ['--target', 'PHONE-2'] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(installedOn(out.stub), 'PHONE-2');
});

test('--target=… works too', () => {
  const out = run({ devices: [PHONE, PHONE_2] }, { args: ['--target=PHONE-1'] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(installedOn(out.stub), 'PHONE-1');
});

// ---- Devices that can't run it ----

test('--target names an x86_64 device: error names the ABI, nothing is built', () => {
  const out = run({ devices: [X86_EMULATOR, PHONE] }, { args: ['--target', 'emulator-5560'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*emulator-5560/);
  assert.match(out.stderr, /x86_64/);
  assert.match(out.stderr, /arm64-v8a/);
  assert.deepEqual(out.stub.calls('gradlew'), []);
});

test('--target names a device on API 29: error names the API level', () => {
  const out = run({ devices: [OLD_PHONE, PHONE] }, { args: ['--target', 'OLD-1'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*OLD-1/);
  assert.match(out.stderr, /API 29/);
  assert.match(out.stderr, /API 30/);
  assert.deepEqual(out.stub.calls('gradlew'), []);
});

test('only devices that cannot run the app, no AVDs: error says why for each', () => {
  const out = run({ devices: [X86_EMULATOR, OLD_PHONE] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, /emulator-5560.*x86_64/);
  assert.match(out.stderr, /OLD-1.*API 29/);
  assert.match(out.stderr, /arm64-v8a/);
  assert.deepEqual(out.stub.calls('gradlew'), []);
});

test('a phone that has not allowed USB debugging: the error says so', () => {
  const out = run({ offline: [{ serial: 'PHONE-9', state: 'unauthorized' }] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /PHONE-9/);
  assert.match(out.stderr, /USB debugging/);
});

// ---- Emulators ----

test('nothing online: the first AVD that can run the app is started and waited for', () => {
  const out = run({ avds: [AVD_X86, AVD_OLD, AVD, AVD_2] });
  assert.equal(out.status, 0, out.stderr);
  const started = launched(out.stub);
  assert.equal(started.length, 1);
  assert.match(started[0], /(^| )-avd Pixel_9_API_37( |$)/);
  assert.equal(installedOn(out.stub), 'emulator-5554');
  const calls = adbOn(out.stub, 'emulator-5554');
  assert.ok(calls.indexOf('shell getprop sys.boot_completed') !== -1, calls.join('\n'));
  assert.ok(calls.indexOf('shell getprop sys.boot_completed') < calls.findIndex((c) => c.startsWith('install ')));
  // The emulator is up before the build starts
  const tools = out.stub.log().map((call) => call.tool);
  assert.ok(tools.indexOf('emulator') < tools.indexOf('gradlew'));
});

test('only devices that cannot run the app online, an AVD that can: the AVD is started', () => {
  const out = run({ devices: [X86_EMULATOR], avds: [AVD] });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(launched(out.stub).length, 1);
  assert.equal(installedOn(out.stub), 'emulator-5554');
});

test('no device or AVD can run the app: error says arm64-v8a and API 30, nothing is started', () => {
  const out = run({ avds: [AVD_X86, AVD_OLD] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, /arm64-v8a/);
  assert.match(out.stderr, /API 30/);
  assert.match(out.stderr, /Pixel_X86_API_37/);
  assert.deepEqual(launched(out.stub), []);
  assert.deepEqual(out.stub.calls('gradlew'), []);
});

test('no device and no AVD at all: error says how to get one', () => {
  const out = run({});
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, /arm64-v8a/);
  assert.match(out.stderr, /avdmanager|Android Studio/);
});

test('an x86_64 computer cannot run arm64 emulators: error points to a phone instead', () => {
  const out = run({ avds: [AVD] }, { host: { platform: 'linux', arch: 'x64' } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, /phone/i);
  assert.deepEqual(launched(out.stub), []);
});

test('Android does not need a Mac: a phone works from Linux', () => {
  const out = run({ devices: [PHONE] }, { host: { platform: 'linux', arch: 'x64' } });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(installedOn(out.stub), 'PHONE-1');
});

test('--target names an AVD that is not running: it is started', () => {
  const out = run({ avds: [AVD, AVD_2] }, { args: ['--target', 'Pixel_9_Pro_API_36'] });
  assert.equal(out.status, 0, out.stderr);
  const started = launched(out.stub);
  assert.equal(started.length, 1);
  assert.match(started[0], /(^| )-avd Pixel_9_Pro_API_36( |$)/);
  assert.equal(installedOn(out.stub), 'emulator-5554');
});

test('--target names an AVD that is already running: that emulator is used, not started again', () => {
  const out = run({ avds: [AVD, AVD_2], started: ['Pixel_9_API_37'] }, { args: ['--target', 'Pixel_9_API_37'] });
  assert.equal(out.status, 0, out.stderr);
  assert.deepEqual(launched(out.stub), []);
  assert.equal(installedOn(out.stub), 'emulator-5554');
});

test('--target names an x86_64 AVD: error before starting it', () => {
  const out = run({ avds: [AVD_X86, AVD] }, { args: ['--target', 'Pixel_X86_API_37'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*Pixel_X86_API_37/);
  assert.match(out.stderr, /x86_64/);
  assert.deepEqual(launched(out.stub), []);
});

test('--target names an AVD on API 29: error before starting it', () => {
  const out = run({ avds: [AVD_OLD, AVD] }, { args: ['--target', 'Pixel_API_29'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /API 29/);
  assert.deepEqual(launched(out.stub), []);
});

test('--target matches nothing: error lists the devices and AVDs there are', () => {
  const out = run({ devices: [PHONE], avds: [AVD] }, { args: ['--target', 'nope'] });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*"nope"/);
  assert.match(out.stderr, /PHONE-1/);
  assert.match(out.stderr, /Pixel_9_API_37/);
});

test('the emulator exits before it has booted: error names the AVD', () => {
  const out = run({ avds: [AVD], emulatorExit: 1 });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*Pixel_9_API_37/m);
  assert.deepEqual(out.stub.calls('gradlew'), []);
});

// ---- The SDK ----

test('no Android SDK: error says to set ANDROID_HOME', () => {
  const out = run({ devices: [PHONE] }, { sdk: false });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: cannot find the Android SDK/);
  assert.match(out.stderr, /ANDROID_HOME/);
});

test('ANDROID_HOME not set: the SDK where Android Studio puts it on a Mac is used, and passed to Gradle', () => {
  const dir = makeProject({ platform: 'android' });
  const stub = stubs({ devices: [PHONE] }, { tools: [], sdk: true });
  const env = { ...stub.env };
  const sdk = path.join(env.HOME, 'Library', 'Android', 'sdk');
  fs.mkdirSync(path.dirname(sdk), { recursive: true });
  fs.symlinkSync(env.ANDROID_HOME, sdk, 'dir');
  delete env.ANDROID_HOME;
  const out = nacre(['run', dir], { env, host: MAC });
  assert.equal(out.status, 0, out.stderr);
  const gradle = stub.log().find((call) => call.tool === 'gradlew');
  assert.equal(gradle.androidHome, sdk);
});

test('the SDK has no adb: error says to install platform-tools', () => {
  const out = run({ devices: [PHONE] }, { sdk: { adb: false } });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: /);
  assert.match(out.stderr, /platform-tools/);
});

// ---- Failures after the device is picked ----

test('the build fails: error, nothing is installed', () => {
  const out = run({ devices: [PHONE], gradleStatus: 1 });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: the build failed/m);
  assert.equal(out.stub.calls('adb').some((c) => / install /.test(c)), false);
});

test('installing fails: error, the app is not started', () => {
  const out = run({ devices: [PHONE], installStatus: 1 });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: .*install/m);
  assert.equal(out.stub.calls('adb').some((c) => c.includes('am start')), false);
});

test('a project problem is reported before anything is run: the JS entry is missing', () => {
  const dir = makeProject({ platform: 'android', files: { 'main.js': null } });
  const stub = stubs({ devices: [PHONE] }, { tools: [], sdk: true });
  const out = nacre(['run', dir], { env: stub.env, host: MAC });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /^nacre: cannot find JS entry main\.js/);
  assert.deepEqual(stub.calls('gradlew'), []);
});

test('no device is a problem found before generating', () => {
  const dir = makeProject({ platform: 'android' });
  const stub = stubs({}, { tools: [], sdk: true });
  const out = nacre(['run', dir], { env: stub.env, host: MAC });
  assert.equal(out.status, 1);
  assert.equal(fs.existsSync(path.join(dir, 'android')), false);
});
