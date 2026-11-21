#!/usr/bin/env node
// Two things run-device.sh needs: pick a connected real device, and sign the built .app.
//
//   node ios/scripts/device.mjs pick
//       print the UDID of a connected iPhone. If NACRE_DEVICE is set, use it (and check that
//       it is connected)
//
//   node ios/scripts/device.mjs sign <App.app> <UDID> <bundle id>
//       change the app's bundle id, embed the provisioning profile, write entitlements,
//       sign the frameworks inside first, then the app
//
// Signing uses the development certificate and provisioning profiles already on this machine; no
// bundle id has to be registered on Apple's website:
// it picks a profile "that includes this device, has not expired, and whose application-identifier
// is <team>.* or exactly <team>.<bundle id>" (an exact match for the bundle id is preferred), then
// a signing identity installed in the keychain and on that profile's certificate list. To choose
// explicitly, set NACRE_PROFILE=<path to .mobileprovision> and NACRE_SIGN_IDENTITY=<SHA-1 or name
// of the certificate>.
//
// A wildcard profile cannot sign capabilities that need an explicit bundle id (push, associated
// domains); acceptance does not use them.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

/** @param {string} message */
function fail(message) {
  console.error('device: ' + message);
  process.exit(1);
}

/** @param {string} cmd @param {string[]} args */
function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}


// ---- picking a device ----

function connectedDevices() {
  const dir = mkdtempSync(join(tmpdir(), 'nacre-device-'));
  try {
    const out = join(dir, 'devices.json');
    run('xcrun', ['devicectl', 'list', 'devices', '--quiet', '--json-output', out]);
    const devices = JSON.parse(readFileSync(out, 'utf8')).result.devices;
    return devices
      // The tunnel is open, or a cable is plugged in (transportType has a value). A closed tunnel
      // is fine:
      // devicectl opens it itself when installing. Accepting only an open tunnel would treat a
      // phone that sat idle for a while, with its tunnel closed, as disconnected even with the
      // cable plugged in (observed in practice)
      .filter((d) => d.hardwareProperties?.reality === 'physical' &&
                     d.hardwareProperties?.platform === 'iOS' &&
                     d.connectionProperties?.pairingState === 'paired' &&
                     (d.connectionProperties?.tunnelState === 'connected' ||
                      Boolean(d.connectionProperties?.transportType)))
      .map((d) => ({ udid: d.hardwareProperties.udid, name: d.deviceProperties?.name ?? '' }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function pick() {
  const devices = connectedDevices();
  const wanted = process.env.NACRE_DEVICE;
  if (wanted) {
    const found = devices.find((d) => d.udid === wanted || d.name === wanted);
    if (!found) fail('NACRE_DEVICE=' + wanted + ' is not connected. Connected: ' + (devices.map((d) => d.name + ' ' + d.udid).join(', ') || 'none'));
    return found;
  }
  if (devices.length === 0) fail('No iPhone connected. Connect it with a cable and unlock it; the first time, tap "Trust" on the phone');
  return devices[0];
}

// ---- signing ----

/** Signing identities available in the keychain: [{ sha1, name }] */
function identities() {
  const out = run('security', ['find-identity', '-v', '-p', 'codesigning']);
  return [...out.matchAll(/^\s*\d+\) ([0-9A-F]{40}) "(.+)"$/gm)].map((m) => ({ sha1: m[1], name: m[2] }));
}

/** Decode one provisioning profile */
function readProfile(path) {
  const dir = mkdtempSync(join(tmpdir(), 'nacre-profile-'));
  try {
    const plist = join(dir, 'profile.plist');
    writeFileSync(plist, run('security', ['cms', '-D', '-i', path]));
    // The whole thing can't be converted to JSON (it contains dates and binary certificates), so
    // read field by field. Dates read with raw are ISO strings, binary data is base64, arrays give
    // their element count
    /** @param {string} key */
    const raw = (key) => run('plutil', ['-extract', key, 'raw', '-o', '-', plist]).trim();
    /** @param {string} key */
    const json = (key) => JSON.parse(run('plutil', ['-extract', key, 'json', '-o', '-', plist]));
    const certs = [];
    const count = Number(raw('DeveloperCertificates'));
    for (let i = 0; i < count; i++) {
      certs.push(createHash('sha1').update(Buffer.from(raw('DeveloperCertificates.' + i), 'base64'))
        .digest('hex').toUpperCase());
    }
    const entitlements = json('Entitlements');
    return {
      path,
      name: raw('Name'),
      team: json('TeamIdentifier')[0],
      appId: entitlements['application-identifier'] ?? '',
      entitlements,
      devices: /** @type {string[]} */ (json('ProvisionedDevices')),
      expires: new Date(raw('ExpirationDate')),
      certs,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function profileFiles() {
  const dirs = [join(homedir(), 'Library/Developer/Xcode/UserData/Provisioning Profiles'),
                join(homedir(), 'Library/MobileDevice/Provisioning Profiles')];
  return dirs.filter(existsSync).flatMap((dir) =>
    readdirSync(dir).filter((f) => f.endsWith('.mobileprovision')).map((f) => join(dir, f)));
}

/** @param {string} udid @param {string} bundleId */
function chooseSigning(udid, bundleId) {
  const ids = identities();
  if (ids.length === 0) fail('The keychain has no development certificate that can sign (security find-identity -v -p codesigning is empty)');
  const wantedId = process.env.NACRE_SIGN_IDENTITY;
  const usable = wantedId ? ids.filter((i) => i.sha1 === wantedId.toUpperCase() || i.name === wantedId) : ids;
  if (usable.length === 0) fail('The keychain has no NACRE_SIGN_IDENTITY=' + wantedId);

  const files = process.env.NACRE_PROFILE ? [process.env.NACRE_PROFILE] : profileFiles();
  /** @type {string[]} */
  const rejected = [];
  /** @type {{ profile: ReturnType<typeof readProfile>, identity: { sha1: string, name: string } } | null} */
  let wildcard = null;
  for (const file of files) {
    const p = readProfile(file);
    const why = [];
    if (!p.devices.includes(udid)) why.push('does not include this device');
    if (!(p.expires > new Date())) why.push('expired');
    if (p.appId !== p.team + '.*' && p.appId !== p.team + '.' + bundleId) why.push('bundle ID does not match (' + p.appId + ')');
    const identity = usable.find((i) => p.certs.includes(i.sha1));
    if (!identity) why.push('none of its certificates is in the keychain');
    // An exact match for the bundle id is preferred: it carries capabilities a wildcard cannot sign
    // (push and the like). Remember the wildcard one, and use it only if no exact match turns up
    // after looking at all of them
    if (why.length === 0 && identity) {
      if (p.appId === p.team + '.' + bundleId) return { profile: p, identity };
      if (wildcard === null) wildcard = { profile: p, identity };
      continue;
    }
    rejected.push('  ' + (p.name ?? file) + ': ' + why.join(', '));
  }
  if (wildcard !== null) return wildcard;
  fail('No usable provisioning profile. ' + (files.length === 0 ? 'There are none on this Mac' : 'Checked:\n' + rejected.join('\n')) +
       '\nPick one with NACRE_PROFILE=<path>');
  throw new Error('unreachable');
}

/** Change the bundle id, embed the provisioning profile, write entitlements, sign */
function sign(app, udid, bundleId) {
  if (!existsSync(join(app, 'Info.plist'))) fail(app + ' is not a .app');
  const { profile, identity } = chooseSigning(udid, bundleId);
  console.log('Signing: ' + identity.name + ', profile ' + profile.name + ', bundle ID ' + bundleId);

  run('plutil', ['-replace', 'CFBundleIdentifier', '-string', bundleId, join(app, 'Info.plist')]);
  writeFileSync(join(app, 'embedded.mobileprovision'), readFileSync(profile.path));

  // Start from the entitlements in the provisioning profile, replacing the wildcard with this
  // bundle id
  const appId = profile.team + '.' + bundleId;
  const entitlements = { ...profile.entitlements, 'application-identifier': appId };
  if (Array.isArray(entitlements['keychain-access-groups'])) {
    entitlements['keychain-access-groups'] = [appId];
  }
  const dir = mkdtempSync(join(tmpdir(), 'nacre-sign-'));
  try {
    const entPath = join(dir, 'app.entitlements');
    writeFileSync(entPath, JSON.stringify(entitlements));
    run('plutil', ['-convert', 'xml1', entPath]);

    // Sign what's inside first and the app last: the app's signature records the digest of every
    // file inside
    const frameworks = join(app, 'Frameworks');
    if (existsSync(frameworks)) {
      for (const f of readdirSync(frameworks)) {
        if (f.endsWith('.framework') || f.endsWith('.dylib')) {
          run('codesign', ['--force', '--sign', identity.sha1, '--timestamp=none', join(frameworks, f)]);
        }
      }
    }
    run('codesign', ['--force', '--sign', identity.sha1, '--timestamp=none',
                     '--entitlements', entPath, app]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const [command, ...rest] = process.argv.slice(2);
if (command === 'pick') {
  const device = pick();
  console.error('Device: ' + device.name + ' (' + device.udid + ')');
  console.log(device.udid);
} else if (command === 'sign' && rest.length === 3) {
  sign(rest[0], rest[1], rest[2]);
} else {
  fail('usage: device.mjs pick | device.mjs sign <App.app> <UDID> <bundle-id>');
}
