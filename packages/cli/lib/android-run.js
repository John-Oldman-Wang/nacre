// nacre run on an Android project: build the Debug APK, install it on a phone or emulator, restart
// the app and stream its log until Ctrl+C.
//
// The runtime's native libraries are built for arm64-v8a only, and the lowest system it supports is
// Android 11 (API 30, or the project's minSdk). An x86_64 emulator image or an older phone fails
// only at install time (INSTALL_FAILED_NO_MATCHING_ABIS) or not at all, so devices are checked
// before anything is built:
//
//   1. Find the SDK: ANDROID_HOME, else where Android Studio puts it on a Mac.
//   2. Pick the device: --target (an adb serial or an AVD name), else the one online device that
//      can run the app (asking in a terminal when there are several), else the first AVD that can,
//      which is started. An arm64 emulator needs an arm64 computer.
//   3. Generate android/ when it is missing or out of date; otherwise copy only the JS entry.
//   4. Start the emulator if the device is an AVD, and wait for it to boot.
//   5. ./gradlew :app:assembleDebug, adb install -r, am force-stop, logcat -c, then logcat (only
//      the runtime's tag) while am start opens the app.
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  fail, loadPlatformPackage, findEntry, copyIfChanged, projectState, staleReasons, stampRuntime,
  run: runTool, isArm64Host, sleep, interactive, choose, shown,
} = require('./common.js');
const android = require('./android.js');

const EXE = process.platform === 'win32' ? '.exe' : '';
const ACTIVITY = 'nacre.app.MainActivity';
const LOG_TAG = 'Nacre';
// How long an emulator may take to boot. The first boot of a new AVD takes a few minutes
const BOOT_TIMEOUT_MS = 10 * 60 * 1000;

// ---- The SDK ----

// The SDK directory and where it was found, null when there is none
function findSdk() {
  if (process.env.ANDROID_HOME) {
    return { dir: process.env.ANDROID_HOME, from: 'ANDROID_HOME', exists: fs.existsSync(process.env.ANDROID_HOME) };
  }
  if (process.platform === 'darwin') {
    const dir = path.join(os.homedir(), 'Library', 'Android', 'sdk');
    if (fs.existsSync(dir)) return { dir, from: 'Android Studio', exists: true };
  }
  return null;
}

function requireSdk() {
  const sdk = findSdk();
  if (sdk === null) {
    fail('cannot find the Android SDK. Set ANDROID_HOME to where it is installed' +
         (process.platform === 'darwin' ? ' (Android Studio puts it in ~/Library/Android/sdk)' : ''));
  }
  if (!sdk.exists) fail('cannot find the Android SDK: ANDROID_HOME is ' + sdk.dir + ', which does not exist');
  const adb = path.join(sdk.dir, 'platform-tools', 'adb' + EXE);
  if (!fs.existsSync(adb)) {
    fail('cannot find adb in ' + path.join(sdk.dir, 'platform-tools') + '. Install the platform tools: sdkmanager "platform-tools"');
  }
  return { dir: sdk.dir, adb, emulator: path.join(sdk.dir, 'emulator', 'emulator' + EXE) };
}

// ---- Devices and AVDs ----

const adbOut = (sdk, args) => runTool(sdk.adb, args, { timeout: 30000 });
const prop = (sdk, serial, name) => adbOut(sdk, ['-s', serial, 'shell', 'getprop', name]).stdout.trim();

// What adb sees: { serial, state, abis, sdk, model, avd }. abis, sdk, model only for online devices
// (state "device"); avd only for running emulators
function listDevices(sdk) {
  const out = adbOut(sdk, ['devices']);
  if (out.status !== 0) fail('adb devices failed: ' + (out.stderr.trim() || 'no output'));
  const devices = [];
  for (const line of out.stdout.split('\n')) {
    const [serial, state] = line.trim().split(/\s+/);
    if (!serial || !state || line.startsWith('List of devices') || serial.startsWith('*')) continue;
    const device = { serial, state };
    if (state === 'device') {
      device.abis = prop(sdk, serial, 'ro.product.cpu.abilist').split(',').map((abi) => abi.trim()).filter(Boolean);
      device.sdk = Number(prop(sdk, serial, 'ro.build.version.sdk')) || null;
      device.model = prop(sdk, serial, 'ro.product.model') || null;
    }
    if (serial.startsWith('emulator-')) device.avd = avdName(sdk, serial);
    devices.push(device);
  }
  return devices;
}

function avdName(sdk, serial) {
  const out = adbOut(sdk, ['-s', serial, 'emu', 'avd', 'name']);
  const name = out.status === 0 ? out.stdout.split('\n')[0].trim() : '';
  return name === '' || name === 'OK' ? null : name;
}

function avdHome() {
  if (process.env.ANDROID_AVD_HOME) return process.env.ANDROID_AVD_HOME;
  if (process.env.ANDROID_EMULATOR_HOME) return path.join(process.env.ANDROID_EMULATOR_HOME, 'avd');
  return path.join(os.homedir(), '.android', 'avd');
}

// key=value lines of an .ini file
function readIni(file) {
  const values = {};
  if (!fs.existsSync(file)) return values;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const at = line.indexOf('=');
    if (at > 0) values[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return values;
}

// The AVDs the emulator knows: { name, abi, sdk }. abi and sdk come from the AVD's files and are
// null when they cannot be read. Empty when the emulator is not installed
function listAvds(sdk) {
  if (!fs.existsSync(sdk.emulator)) return [];
  const out = runTool(sdk.emulator, ['-list-avds'], { timeout: 30000 });
  if (out.status !== 0) return [];
  const home = avdHome();
  return out.stdout.split('\n').map((line) => line.trim()).filter((line) => /^[A-Za-z0-9._-]+$/.test(line)).map((name) => {
    const ini = readIni(path.join(home, name + '.ini'));
    const config = readIni(path.join(ini.path || path.join(home, name + '.avd'), 'config.ini'));
    const level = /android-(\d+)/.exec(ini.target || '') || /android-(\d+)/.exec(config['image.sysdir.1'] || '');
    return { name, abi: config['abi.type'] || null, sdk: level ? Number(level[1]) : null };
  });
}

// Why a device or AVD cannot run the app, null when it can. abis: the ABIs the runtime is built for
function whyNot(abis, deviceAbis, level, minSdk) {
  if (deviceAbis.length > 0 && !deviceAbis.some((abi) => abis.includes(abi))) {
    return deviceAbis.join(', ') + ': needs ' + abis.join(' or ');
  }
  if (level !== null && level < minSdk) return 'API ' + level + ': needs API ' + minSdk + ' or later';
  return null;
}

const deviceProblem = (device, abis, minSdk) => whyNot(abis, device.abis || [], device.sdk, minSdk);
function avdProblem(avd, abis, minSdk, armHost) {
  const problem = whyNot(abis, avd.abi ? [avd.abi] : [], avd.sdk, minSdk);
  if (problem !== null) return problem;
  if (!armHost && avd.abi && avd.abi.startsWith('arm')) return avd.abi + ': this computer cannot run arm64 emulators';
  return null;
}

function deviceLabel(device) {
  const details = [device.avd ? 'AVD ' + device.avd : device.model, (device.abis || []).join(', '),
                   device.sdk ? 'API ' + device.sdk : null].filter(Boolean);
  return device.serial + (details.length > 0 ? ' (' + details.join(', ') + ')' : '');
}

const avdLabel = (avd) => avd.name + ' (' + [avd.abi || 'ABI unknown', avd.sdk ? 'API ' + avd.sdk : 'API unknown'].join(', ') + ')';

const OFFLINE_HINTS = {
  unauthorized: 'unauthorized: unlock the phone and allow USB debugging in the prompt on its screen',
  offline: 'offline: reconnect it, or restart adb with adb kill-server',
  'no permissions': 'no permissions: see https://developer.android.com/studio/run/device',
};
const offlineLine = (device) => device.serial + ': ' + (OFFLINE_HINTS[device.state] || device.state);

// What there is, for an error: every device and AVD, with why it cannot be used
function inventory(devices, avds, abis, minSdk, armHost) {
  const lines = [];
  for (const device of devices) {
    if (device.state !== 'device') lines.push('  ' + offlineLine(device));
    else lines.push('  ' + deviceLabel(device) + (deviceProblem(device, abis, minSdk) ? ': cannot run the app' : ''));
  }
  for (const avd of avds) {
    if (devices.some((device) => device.avd === avd.name)) continue;
    const problem = avdProblem(avd, abis, minSdk, armHost);
    lines.push('  AVD ' + avdLabel(avd) + (problem ? ': cannot run the app (' + problem + ')' : ''));
  }
  return lines;
}

function noDeviceHelp(abis, minSdk, armHost) {
  const phone = 'connect an Android phone (' + abis.join(', ') + ', API ' + minSdk + ' or later) with USB debugging on';
  if (!armHost) return 'This computer cannot run ' + abis.join(', ') + ' emulators; ' + phone + '.';
  return 'Create an emulator with an ' + abis.join(', ') + ' system image, API ' + minSdk + ' or later, in ' +
         'Android Studio (Device Manager), or with sdkmanager and avdmanager:\n' +
         '  sdkmanager "system-images;android-37.0;google_apis;arm64-v8a"\n' +
         '  avdmanager create avd -n Pixel_API_37 -k "system-images;android-37.0;google_apis;arm64-v8a" -d pixel_9\n' +
         'Or ' + phone + '.';
}

// The device to run on: { serial } for an online device, { avd } for an AVD to start
async function pickDevice(sdk, target, abis, minSdk) {
  const devices = listDevices(sdk);
  const avds = listAvds(sdk);
  const armHost = isArm64Host();
  const online = devices.filter((device) => device.state === 'device');

  if (target !== undefined) {
    const device = devices.find((d) => d.serial === target) || online.find((d) => d.avd === target);
    if (device) {
      if (device.state !== 'device') fail(offlineLine(device));
      const problem = deviceProblem(device, abis, minSdk);
      if (problem) fail(deviceLabel(device) + ' cannot run the app: ' + problem);
      return { serial: device.serial, label: deviceLabel(device) };
    }
    const avd = avds.find((a) => a.name === target);
    if (avd) {
      const problem = avdProblem(avd, abis, minSdk, armHost);
      if (problem) fail('AVD ' + avdLabel(avd) + ' cannot run the app: ' + problem);
      return { avd: avd.name, label: 'AVD ' + avd.name };
    }
    const there = inventory(devices, avds, abis, minSdk, armHost);
    fail('no connected device or AVD matches ' + JSON.stringify(target) + '. ' +
         (there.length > 0 ? 'There are:\n' + there.join('\n') : 'There are no devices or AVDs.'));
  }

  const usable = online.filter((device) => deviceProblem(device, abis, minSdk) === null);
  if (usable.length === 1) return { serial: usable[0].serial, label: deviceLabel(usable[0]) };
  if (usable.length > 1) {
    if (!interactive()) {
      fail(usable.length + ' devices can run the app; pick one with --target <serial>:\n' +
           usable.map((device) => '  ' + deviceLabel(device)).join('\n'));
    }
    const index = await choose('More than one device can run the app:', usable.map(deviceLabel));
    return { serial: usable[index].serial, label: deviceLabel(usable[index]) };
  }
  const avd = avds.find((a) => avdProblem(a, abis, minSdk, armHost) === null &&
                               !devices.some((device) => device.avd === a.name));
  if (avd) return { avd: avd.name, label: 'AVD ' + avd.name };
  const there = inventory(devices, avds, abis, minSdk, armHost);
  fail('no device or emulator can run the app: it needs ' + abis.join(', ') + ', API ' + minSdk + ' or later.' +
       (there.length > 0 ? '\n' + there.join('\n') : '') + '\n' + noDeviceHelp(abis, minSdk, armHost));
}

// Start an AVD and wait until it has booted; returns its serial
async function startEmulator(sdk, name) {
  if (!fs.existsSync(sdk.emulator)) fail('cannot find the emulator in ' + path.dirname(sdk.emulator) + '. Install it: sdkmanager "emulator"');
  console.log('Starting the emulator ' + name + '...');
  const child = spawn(sdk.emulator, ['-avd', name], { detached: true, stdio: 'ignore' });
  let exited = null;
  child.on('exit', (code, signal) => {
    exited = signal || 'exit code ' + code;
  });
  child.on('error', (err) => {
    exited = err.message;
  });
  const deadline = Date.now() + BOOT_TIMEOUT_MS;
  let serial = null;
  for (;;) {
    if (exited !== null) {
      fail('the emulator for AVD ' + name + ' stopped before it finished booting (' + exited + '). Run ' +
           sdk.emulator + ' -avd ' + name + ' to see what it says');
    }
    if (Date.now() > deadline) fail('the emulator for AVD ' + name + ' did not finish booting in 10 minutes');
    if (serial === null) {
      const found = listDevices(sdk).find((device) => device.avd === name);
      if (found) serial = found.serial;
    }
    if (serial !== null && prop(sdk, serial, 'sys.boot_completed') === '1') break;
    await sleep(serial === null ? 500 : 1000);
  }
  // Leave it running after this command ends
  child.unref();
  return serial;
}

// ---- Run ----

// Generate android/ when it is missing or out of date, in the runtime mode used last time; otherwise
// copy the JS entry only
function prepare(projectDir, config, manifest) {
  const androidDir = path.join(projectDir, 'android');
  const reasons = staleReasons(androidDir, 'android', projectState(projectDir, 'android', manifest.js.assets));
  if (reasons.length > 0) {
    console.log('Generating android/ (' + reasons.join(', ') + ')');
    android.generate(projectDir, config, { ...stampRuntime(androidDir), next: false });
    return;
  }
  console.log('android/ is up to date');
  const entry = findEntry(projectDir, config);
  const outfile = path.join(projectDir, manifest.js.outfile);
  if (copyIfChanged(entry.file, outfile)) console.log('Copied ' + entry.given + ' to ' + shown(outfile));
}

async function run(projectDir, config, { target }) {
  // Problems with the project and the SDK come before anything runs
  const { manifest } = loadPlatformPackage(projectDir, 'android');
  findEntry(projectDir, config);
  const sdk = requireSdk();
  const minSdk = Number.isInteger(config.minSdk) ? config.minSdk : manifest.sdk.min;
  const device = await pickDevice(sdk, target, manifest.abis || ['arm64-v8a'], minSdk);

  prepare(projectDir, config, manifest);

  const serial = device.serial || await startEmulator(sdk, device.avd);
  const androidDir = path.join(projectDir, 'android');
  console.log('Building the Debug APK...');
  const gradlew = path.join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  const build = runTool(gradlew, [':app:assembleDebug'],
                        { cwd: androidDir, stdio: 'inherit', env: { ...process.env, ANDROID_HOME: sdk.dir } });
  if (build.status !== 0) fail('the build failed; Gradle\'s output is above');
  const apk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  if (!fs.existsSync(apk)) fail('the build did not produce ' + apk);

  const adb = (args, options) => runTool(sdk.adb, ['-s', serial, ...args], options);
  console.log('Installing on ' + device.label + '...');
  if (adb(['install', '-r', apk], { stdio: 'inherit' }).status !== 0) {
    fail('installing the app on ' + serial + ' failed; adb\'s output is above');
  }
  adb(['shell', 'am', 'force-stop', config.applicationId]);
  adb(['logcat', '-c']);
  console.log('Running ' + config.applicationId + ' on ' + device.label + ' (Ctrl+C to stop)');
  const logcat = spawn(sdk.adb, ['-s', serial, 'logcat', '-v', 'raw', '-s', LOG_TAG + ':V'], { stdio: 'inherit' });
  const logcatDone = new Promise((resolve) => {
    logcat.on('exit', (code) => resolve(code === null ? 1 : code));
    logcat.on('error', () => resolve(1));
  });
  const start = adb(['shell', 'am', 'start', '-W', '-n', config.applicationId + '/' + ACTIVITY]);
  if (start.status !== 0 || /Error:/.test(start.stdout)) {
    logcat.kill();
    fail('could not start the app: ' + (start.stdout + start.stderr).trim());
  }
  return logcatDone;
}

module.exports = {
  run, findSdk, listDevices, listAvds, deviceProblem, avdProblem, deviceLabel, avdLabel, offlineLine, noDeviceHelp,
};
