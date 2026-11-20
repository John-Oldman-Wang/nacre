// Cases for nacre generate: project settings (languages, Info.plist, custom schemes, entitlements,
// capability package requirements).
//
//   node --test packages/cli/test/
//
// Each case creates a minimal project in a temporary directory, runs the CLI once, and looks at the
// generated files and errors. Uses --runtime=source: it only references the runtime project, so no
// xcframework needs to be built first. Only what the CLI writes is checked here; "does Xcode accept
// this project" is ensured by the acceptance suite and the example projects being regenerated every
// time.
'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
// The command looks for @nacrejs/ios (runtime, host shell, manifest) in the project's node_modules.
// Each temporary project links to the real package in the repository, so the cases test the real
// manifest and the real host shell
const IOS_PKG = path.resolve(__dirname, '..', '..', 'ios');
function linkPlatform(dir) {
  const at = path.join(dir, 'node_modules', '@nacrejs', 'ios');
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.symlinkSync(IOS_PKG, at, 'dir');
}

/**
 * Create a project and generate its ios/.
 * @param {object} config the content of nacre.config.json
 * @param {Record<string, object>} [capabilities] package name -> its nacre-ios.json
 * @param {Record<string, Record<string, string>>} [files] package name -> extra files the package should contain
 *   (relative path -> content). Used to create frameworks shipped with a package
 */
function generate(config, capabilities = {}, files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
  linkPlatform(dir);
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  const dependencies = {};
  for (const [name, manifest] of Object.entries(capabilities)) {
    dependencies[name] = '1.0.0';
    const at = path.join(dir, 'node_modules', name);
    fs.mkdirSync(at, { recursive: true });
    fs.writeFileSync(path.join(at, 'nacre-ios.json'), JSON.stringify(manifest));
    for (const [file, content] of Object.entries(files[name] || {})) {
      fs.mkdirSync(path.dirname(path.join(at, file)), { recursive: true });
      fs.writeFileSync(path.join(at, file), content);
    }
  }
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ dependencies }));
  let stdout = '';
  let stderr = '';
  let ok = true;
  try {
    stdout = execFileSync('node', [CLI, 'generate', dir, '--runtime=source'],
                          { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    ok = false;
    stdout = String(err.stdout || '');
    stderr = String(err.stderr || '');
  }
  const read = (file) => {
    const at = path.join(dir, 'ios', file);
    return fs.existsSync(at) ? fs.readFileSync(at, 'utf8') : null;
  };
  const exists = (file) => fs.existsSync(path.join(dir, 'ios', file));
  return { ok, stdout, stderr, read, exists, dir, yaml: read('project.yml') || '' };
}

const BASE = { name: 'Shop', bundleId: 'com.example.shop' };
/** The manifest of a fake capability package */
const capability = (requires) => ({
  capability: 'fake', target: 'NacreFake', xcframework: 'NacreFake.xcframework',
  requires: { runtimeVersion: '0.1.0', ...requires },
});

// ---------------------------------------------------------------- no new settings

test('no ios: as before, no localization directories and no entitlements', () => {
  const out = generate(BASE);
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /CFBundleDisplayName: "Shop"/);
  assert.doesNotMatch(out.yaml, /developmentLanguage/);
  assert.doesNotMatch(out.yaml, /CFBundleLocalizations/);
  assert.doesNotMatch(out.yaml, /entitlements:/);
  assert.equal(out.read('App/en.lproj/InfoPlist.strings'), null);
});

test('displayName is a string: written into Info.plist as before', () => {
  const out = generate({ ...BASE, displayName: '小店' });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /CFBundleDisplayName: "小店"/);
});

// ---------------------------------------------------------------- languages

test('ios.languages: one localization directory per language, the first is the default language', () => {
  const out = generate({ ...BASE, ios: { languages: ['en', 'zh-Hans'] } });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /developmentLanguage: "en"/);
  assert.match(out.yaml, /CFBundleLocalizations: \["en", "zh-Hans"\]/);
  // The directory must not be empty, otherwise the system does not recognize the language: put at
  // least the app name in it
  assert.equal(out.read('App/en.lproj/InfoPlist.strings'), '"CFBundleDisplayName" = "Shop";\n');
  assert.equal(out.read('App/zh-Hans.lproj/InfoPlist.strings'), '"CFBundleDisplayName" = "Shop";\n');
});

test('displayName per language', () => {
  const out = generate({
    ...BASE,
    displayName: { en: 'Shop', 'zh-Hans': '小店' },
    ios: { languages: ['en', 'zh-Hans'] },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /CFBundleDisplayName: "Shop"/);   // Info.plist has the default language's
  assert.equal(out.read('App/zh-Hans.lproj/InfoPlist.strings'), '"CFBundleDisplayName" = "小店";\n');
});

test('a language removed before generating again: its folder is not kept', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
  linkPlatform(dir);
  fs.writeFileSync(path.join(dir, 'package.json'), '{}');
  const run = (config) => {
    fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
    execFileSync('node', [CLI, 'generate', dir, '--runtime=source'], { stdio: 'ignore' });
  };
  run({ ...BASE, ios: { languages: ['en', 'ja'] } });
  assert.equal(fs.existsSync(path.join(dir, 'ios/App/ja.lproj')), true);
  run({ ...BASE, ios: { languages: ['en'] } });
  assert.equal(fs.existsSync(path.join(dir, 'ios/App/ja.lproj')), false);
  assert.equal(fs.existsSync(path.join(dir, 'ios/App/en.lproj')), true);
});

for (const [what, languages, expected] of [
  ['is not an array', 'en', /ios\.languages/],
  ['is an empty array', [], /ios\.languages/],
  ['has a duplicate', ['en', 'en'], /ios\.languages.*en/],
  ['has an item that does not look like a language code', ['english!'], /english!/],
  ['has an item that is not a string', [1], /ios\.languages/],
]) {
  test('ios.languages ' + what + ': error', () => {
    const out = generate({ ...BASE, ios: { languages } });
    assert.equal(out.ok, false);
    assert.match(out.stderr, expected);
  });
}

// ---------------------------------------------------------------- Info.plist

test('ios.infoPlist with one string: every language uses it', () => {
  const out = generate({
    ...BASE,
    ios: { languages: ['en', 'zh-Hans'], infoPlist: { NSCameraUsageDescription: 'Scan codes' } },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /NSCameraUsageDescription: "Scan codes"/);
  // Only one text, so it isn't repeated in each language's file
  assert.doesNotMatch(out.read('App/zh-Hans.lproj/InfoPlist.strings'), /NSCameraUsageDescription/);
});

test('ios.infoPlist per language: the default language goes into Info.plist, each language into its own file', () => {
  const out = generate({
    ...BASE,
    ios: {
      languages: ['en', 'zh-Hans'],
      infoPlist: {
        NSFaceIDUsageDescription: { en: 'Confirm orders with Face ID', 'zh-Hans': '用面容 ID 确认下单' },
      },
    },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /NSFaceIDUsageDescription: "Confirm orders with Face ID"/);
  assert.match(out.read('App/en.lproj/InfoPlist.strings'),
               /"NSFaceIDUsageDescription" = "Confirm orders with Face ID";/);
  assert.match(out.read('App/zh-Hans.lproj/InfoPlist.strings'),
               /"NSFaceIDUsageDescription" = "用面容 ID 确认下单";/);
});

test('a language missing a string: falls back to the default language, noted during generation, not an error', () => {
  const out = generate({
    ...BASE,
    ios: {
      languages: ['en', 'zh-Hans', 'ja'],
      infoPlist: { NSFaceIDUsageDescription: { en: 'Confirm orders', 'zh-Hans': '确认下单' } },
    },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.doesNotMatch(out.read('App/ja.lproj/InfoPlist.strings'), /NSFaceIDUsageDescription/);
  assert.match(out.stdout, /NSFaceIDUsageDescription.*ja/);
});

test('quotes, backslashes and newlines in the text are escaped', () => {
  const out = generate({
    ...BASE,
    ios: {
      languages: ['en', 'fr'],
      infoPlist: { NSCameraUsageDescription: { en: 'Scan', fr: 'Pour "scanner"\\ici\nsuite' } },
    },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.read('App/fr.lproj/InfoPlist.strings'),
               /"NSCameraUsageDescription" = "Pour \\"scanner\\"\\\\ici\\nsuite";/);
});

test('no orientations: portrait only', () => {
  const out = generate({ ...BASE });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /UISupportedInterfaceOrientations: .*UIInterfaceOrientationPortrait/);
  assert.doesNotMatch(out.yaml, /UIInterfaceOrientationLandscape/);
});

test('ios.orientations: names as in JS, combined names expanded when written into Info.plist', () => {
  const out = generate({ ...BASE, ios: { orientations: ['portrait', 'landscape'] } });
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.yaml.match(/UISupportedInterfaceOrientations/g).length, 1);
  assert.match(out.yaml, /UIInterfaceOrientationPortrait/);
  assert.match(out.yaml, /UIInterfaceOrientationLandscapeLeft/);
  assert.match(out.yaml, /UIInterfaceOrientationLandscapeRight/);
  assert.doesNotMatch(out.yaml, /UpsideDown/);
});

for (const [what, orientations, expected] of [
  ['is not an array', 'portrait', /ios\.orientations must be a list/],
  ['is an empty array', [], /at least one/],
  ['has a misspelled name', ['sideways'], /"sideways".*portrait.*landscapeRight/s],
]) {
  test('ios.orientations ' + what + ': error', () => {
    const out = generate({ ...BASE, ios: { orientations } });
    assert.equal(out.ok, false);
    assert.match(out.stderr, expected);
  });
}

test('UISupportedInterfaceOrientations in ios.infoPlist: error, use ios.orientations instead', () => {
  const out = generate({ ...BASE, ios: { infoPlist: { UISupportedInterfaceOrientations: ['UIInterfaceOrientationPortrait'] } } });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /ios\.orientations/);
});

test('ios.infoPlist values that are not text are carried over as is: arrays, booleans, numbers, dictionaries', () => {
  const out = generate({
    ...BASE,
    ios: {
      infoPlist: {
        LSApplicationQueriesSchemes: ['maps', 'tel'],
        ITSAppUsesNonExemptEncryption: false,
        MyNumber: 3,
        NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
      },
    },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /LSApplicationQueriesSchemes: \["maps", "tel"\]/);
  assert.match(out.yaml, /ITSAppUsesNonExemptEncryption: false/);
  assert.match(out.yaml, /MyNumber: 3/);
  assert.match(out.yaml, /NSAppTransportSecurity: \{"NSAllowsLocalNetworking": true\}/);
});

test('dictionary keys that are not languages: treated as a plain dictionary, not as per-language text', () => {
  const out = generate({
    ...BASE,
    ios: { languages: ['en', 'zh-Hans'], infoPlist: { MyDict: { a: 'x', b: 'y' } } },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /MyDict: \{"a": "x", "b": "y"\}/);
});

for (const [what, config, expected] of [
  ['written per language, but ios.languages is not declared',
   { ...BASE, ios: { infoPlist: { NSCameraUsageDescription: { en: 'a', 'zh-Hans': 'b' } } } },
   /MyDict|NSCameraUsageDescription/],
  ['a language not listed in ios.languages appears',
   { ...BASE, ios: { languages: ['en', 'zh-Hans'],
                     infoPlist: { NSCameraUsageDescription: { en: 'a', 'zh-CN': 'b' } } } },
   /NSCameraUsageDescription.*zh-CN/],
  ['is missing the default language text',
   { ...BASE, ios: { languages: ['en', 'zh-Hans'],
                     infoPlist: { NSCameraUsageDescription: { 'zh-Hans': '扫码' } } } },
   /NSCameraUsageDescription.*en/],
  ['with displayName in an unlisted language',
   { ...BASE, displayName: { en: 'Shop', de: 'Laden' }, ios: { languages: ['en'] } },
   /displayName.*de/],
  ['has a null value',
   { ...BASE, ios: { infoPlist: { Something: null } } },
   /Something/],
  ['ios.infoPlist is not an object',
   { ...BASE, ios: { infoPlist: ['x'] } },
   /ios\.infoPlist/],
]) {
  test('ios.infoPlist ' + what + ': error', () => {
    const out = generate(config);
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, expected);
  });
}

// These keys are managed by other config options; writing them in ios.infoPlist would conflict with
// them
for (const [key, use] of [
  ['CFBundleIdentifier', /bundleId/],
  ['CFBundleDisplayName', /displayName/],
  ['CFBundleShortVersionString', /version/],
  ['CFBundleVersion', /buildNumber/],
  ['UIApplicationSceneManifest', /UIApplicationSceneManifest/],
  ['CFBundleURLTypes', /ios\.urlSchemes/],
]) {
  test('ios.infoPlist with ' + key + ': error points to the setting to use instead', () => {
    const out = generate({ ...BASE, ios: { infoPlist: { [key]: 'x' } } });
    assert.equal(out.ok, false);
    assert.match(out.stderr, new RegExp(key));
    assert.match(out.stderr, use);
  });
}

test('name as a per-language object: error points to displayName', () => {
  const out = generate({ name: { en: 'Shop' }, bundleId: 'com.example.shop' });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /displayName/);
});

// ---------------------------------------------------------------- custom schemes

test('no ios.urlSchemes: Info.plist has no CFBundleURLTypes', () => {
  const out = generate(BASE);
  assert.equal(out.ok, true, out.stderr);
  assert.doesNotMatch(out.yaml, /CFBundleURLTypes/);
});

test('ios.urlSchemes: written as CFBundleURLTypes in Info.plist', () => {
  const out = generate({ ...BASE, ios: { urlSchemes: ['myapp'] } });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /CFBundleURLTypes: \[\{.*"CFBundleURLSchemes": \["myapp"\].*\}\]/);
  // This group of schemes is identified by the app's bundle id
  assert.match(out.yaml, /CFBundleURLTypes: \[\{.*"CFBundleURLName": "com\.example\.shop".*\}\]/);
});

test('two ios.urlSchemes: both in the same group, in the order written', () => {
  const out = generate({ ...BASE, ios: { urlSchemes: ['myapp', 'myapp-dev'] } });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /"CFBundleURLSchemes": \["myapp", "myapp-dev"\]/);
  assert.equal(out.yaml.match(/CFBundleURLName/g).length, 1);
});

test('scheme names may contain digits, plus signs, hyphens and dots', () => {
  const out = generate({ ...BASE, ios: { urlSchemes: ['com.example.shop', 'a1+b-c'] } });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /"CFBundleURLSchemes": \["com\.example\.shop", "a1\+b-c"\]/);
});

test('ios.urlSchemes is an empty array: same as not writing it', () => {
  const out = generate({ ...BASE, ios: { urlSchemes: [] } });
  assert.equal(out.ok, true, out.stderr);
  assert.doesNotMatch(out.yaml, /CFBundleURLTypes/);
});

test('ios.urlSchemes together with other Info.plist keys: they do not affect each other', () => {
  const out = generate({
    ...BASE,
    ios: { urlSchemes: ['myapp'], infoPlist: { LSApplicationQueriesSchemes: ['maps'] } },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /"CFBundleURLSchemes": \["myapp"\]/);
  assert.match(out.yaml, /LSApplicationQueriesSchemes: \["maps"\]/);
});

for (const [what, urlSchemes, expected] of [
  ['is not an array (a string)', 'myapp', /ios\.urlSchemes/],
  ['is not an array (an object)', { myapp: true }, /ios\.urlSchemes/],
  ['has an item that is not a string', ['myapp', 1], /ios\.urlSchemes/],
  ['has a null item', [null], /ios\.urlSchemes/],
  ['has an empty string', [''], /ios\.urlSchemes/],
  ['has one starting with a digit', ['1app'], /ios\.urlSchemes.*"1app"/],
  ['has one with a space', ['my app'], /ios\.urlSchemes.*"my app"/],
  ['has one with an underscore', ['my_app'], /ios\.urlSchemes.*"my_app"/],
  ['has one with ://', ['myapp://'], /ios\.urlSchemes.*"myapp:\/\/"/],
  ['has one listed twice', ['myapp', 'myapp'], /ios\.urlSchemes.*myapp/],
  ['has one listed twice in different case', ['myapp', 'MyApp'], /ios\.urlSchemes.*MyApp/],
  ['has the system scheme https', ['https'], /ios\.urlSchemes.*https/],
  ['has the system scheme tel', ['myapp', 'tel'], /ios\.urlSchemes.*tel/],
]) {
  test('ios.urlSchemes ' + what + ': error', () => {
    const out = generate({ ...BASE, ios: { urlSchemes } });
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, expected);
  });
}

test('a wrong ios.urlSchemes entry is named in the error', () => {
  const out = generate({ ...BASE, ios: { urlSchemes: ['good', 'bad one', 'fine'] } });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /"bad one"/);
  assert.doesNotMatch(out.stderr, /"good"|"fine"/);
});

// ---------------------------------------------------------------- entitlement

test('ios.entitlements: written into the project', () => {
  const out = generate({
    ...BASE,
    ios: {
      entitlements: {
        'aps-environment': 'development',
        'com.apple.developer.associated-domains': ['applinks:example.com'],
      },
    },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /entitlements:\n\s+path: App\/App\.entitlements/);
  assert.match(out.yaml, /"aps-environment": "development"/);
  assert.match(out.yaml, /"com\.apple\.developer\.associated-domains": \["applinks:example\.com"\]/);
});

test('ios.entitlements is not an object: error', () => {
  const out = generate({ ...BASE, ios: { entitlements: 'push' } });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /ios\.entitlements/);
});

// ---------------------------------------------------------------- capability package requirements

test('a capability package requires a usage description the project lacks: error on generate, naming the package and the key', () => {
  const out = generate(BASE, {
    'fake-auth': capability({ infoPlist: ['NSFaceIDUsageDescription'] }),
  });
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /fake-auth/);
  assert.match(out.stderr, /NSFaceIDUsageDescription/);
  assert.match(out.stderr, /ios\.infoPlist/);
});

test('the usage description a capability package requires is present: passes', () => {
  const out = generate(
    { ...BASE, ios: { infoPlist: { NSFaceIDUsageDescription: 'Confirm orders' } } },
    { 'fake-auth': capability({ infoPlist: ['NSFaceIDUsageDescription'] }) });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /NSFaceIDUsageDescription: "Confirm orders"/);
});

test('the usage description a capability package requires is blank: error', () => {
  const out = generate(
    { ...BASE, ios: { infoPlist: { NSFaceIDUsageDescription: '  ' } } },
    { 'fake-auth': capability({ infoPlist: ['NSFaceIDUsageDescription'] }) });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /NSFaceIDUsageDescription/);
});

test('two packages each require a key and neither is set: both reported at once', () => {
  const out = generate(BASE, {
    'fake-auth': capability({ infoPlist: ['NSFaceIDUsageDescription'] }),
    'fake-camera': { ...capability({ infoPlist: ['NSCameraUsageDescription'] }),
                     target: 'NacreCam', xcframework: 'NacreCam.xcframework' },
  });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /NSFaceIDUsageDescription/);
  assert.match(out.stderr, /NSCameraUsageDescription/);
});

test('a capability package requires an entitlement the project lacks: error', () => {
  const out = generate(BASE, {
    'fake-push': capability({ entitlements: ['aps-environment'] }),
  });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /fake-push/);
  assert.match(out.stderr, /aps-environment/);
  assert.match(out.stderr, /ios\.entitlements/);
});

test('the entitlement a capability package requires is present: passes', () => {
  const out = generate(
    { ...BASE, ios: { entitlements: { 'aps-environment': 'development' } } },
    { 'fake-push': capability({ entitlements: ['aps-environment'] }) });
  assert.equal(out.ok, true, out.stderr);
});

test('requires.infoPlist of a capability package is not a string array: error (the package itself is wrong)', () => {
  const out = generate(BASE, { 'fake-auth': capability({ infoPlist: 'NSFaceIDUsageDescription' }) });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /fake-auth/);
});

test('a capability package that requires nothing (like keychain): passes as before', () => {
  const out = generate(BASE, { 'fake-plain': capability({}) });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /NacreRuntime\/NacreFake/);
});

// ---------------------------------------------------------------- native module packages
//
// Third-party native modules are the same kind of package as our capability packages. The manifest
// accepts two more things: third-party prebuilt frameworks shipped with the package (to be embedded
// in the app) and system frameworks the app must link.

/** The minimum files an xcframework of a dynamic framework must contain */
const dynamicFramework = (dir, name) => ({
  [dir + '/' + name + '.xcframework/Info.plist']: '<plist/>',
  [dir + '/' + name + '.xcframework/ios-arm64/' + name + '.framework/' + name]: '\xcf\xfa\xed\xfe dynamic',
});

test('vendoredFrameworks: copied into ios/, embedded in the app and signed', () => {
  const out = generate(BASE,
    { 'fake-risk': { ...capability({}), vendoredFrameworks: ['vendor/RiskSDK.xcframework'] } },
    { 'fake-risk': dynamicFramework('vendor', 'RiskSDK') });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /- framework: RiskSDK\.xcframework\n\s+embed: true\n\s+codeSign: true/);
  assert.equal(out.exists('RiskSDK.xcframework/ios-arm64/RiskSDK.framework/RiskSDK'), true);
  // The package's own framework as before
  assert.match(out.yaml, /NacreRuntime\/NacreFake/);
});

test('vendoredFrameworks can list several', () => {
  const out = generate(BASE,
    { 'fake-risk': { ...capability({}),
                     vendoredFrameworks: ['vendor/RiskSDK.xcframework', 'vendor/RiskCore.xcframework'] } },
    { 'fake-risk': { ...dynamicFramework('vendor', 'RiskSDK'), ...dynamicFramework('vendor', 'RiskCore') } });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /- framework: RiskSDK\.xcframework/);
  assert.match(out.yaml, /- framework: RiskCore\.xcframework/);
});

test('generating again after uninstalling a package with frameworks: its frameworks are not left in ios/', () => {
  const first = generate(BASE,
    { 'fake-risk': { ...capability({}), vendoredFrameworks: ['vendor/RiskSDK.xcframework'] } },
    { 'fake-risk': dynamicFramework('vendor', 'RiskSDK') });
  assert.equal(first.exists('RiskSDK.xcframework'), true);
  fs.writeFileSync(path.join(first.dir, 'package.json'), JSON.stringify({ dependencies: {} }));
  execFileSync('node', [CLI, 'generate', first.dir, '--runtime=source'], { stdio: 'ignore' });
  assert.equal(first.exists('RiskSDK.xcframework'), false);
  assert.doesNotMatch(first.read('project.yml'), /RiskSDK/);
});

for (const [what, value, extra, expected] of [
  ['is not an array', 'vendor/RiskSDK.xcframework', dynamicFramework('vendor', 'RiskSDK'), /vendoredFrameworks/],
  ['has an item that is not a string', [1], {}, /vendoredFrameworks/],
  ['has an empty string item', [''], {}, /vendoredFrameworks/],
  ['has a path that is not an .xcframework', ['vendor/RiskSDK.framework'],
   { 'vendor/RiskSDK.framework/RiskSDK': 'x' }, /RiskSDK\.framework.*\.xcframework/],
  ['has a path that does not exist', ['vendor/Missing.xcframework'], {}, /Missing\.xcframework/],
  ['has a path outside the package', ['../outside/RiskSDK.xcframework'], {}, /outside\/RiskSDK\.xcframework/],
  ['has an absolute path', ['/tmp/RiskSDK.xcframework'], {}, /\/tmp\/RiskSDK\.xcframework/],
  ['has a file, not a directory', ['vendor/RiskSDK.xcframework'], { 'vendor/RiskSDK.xcframework': 'x' },
   /RiskSDK\.xcframework/],
  ['has a static library (the framework binary is an archive)', ['vendor/RiskSDK.xcframework'],
   { 'vendor/RiskSDK.xcframework/ios-arm64/RiskSDK.framework/RiskSDK': '!<arch>\nstatic' },
   /RiskSDK\.xcframework.*static/],
  ['has a static library (.a)', ['vendor/RiskSDK.xcframework'],
   { 'vendor/RiskSDK.xcframework/ios-arm64/libRiskSDK.a': '!<arch>\nstatic' },
   /RiskSDK\.xcframework.*static/],
]) {
  test('vendoredFrameworks ' + what + ': error names the package', () => {
    const out = generate(BASE,
      { 'fake-risk': { ...capability({}), vendoredFrameworks: value } },
      { 'fake-risk': extra });
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, /fake-risk/);
    assert.match(out.stderr, expected);
  });
}

test('two packages ship frameworks with the same name: error names both packages', () => {
  const out = generate(BASE,
    { 'fake-risk': { ...capability({}), vendoredFrameworks: ['vendor/Shared.xcframework'] },
      'fake-pay': { ...capability({}), target: 'NacrePay', xcframework: 'NacrePay.xcframework',
                    vendoredFrameworks: ['libs/Shared.xcframework'] } },
    { 'fake-risk': dynamicFramework('vendor', 'Shared'), 'fake-pay': dynamicFramework('libs', 'Shared') });
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /Shared\.xcframework/);
  assert.match(out.stderr, /fake-risk/);
  assert.match(out.stderr, /fake-pay/);
});

test('a vendored framework with the same name as the framework of the package itself: error', () => {
  const out = generate(BASE,
    { 'fake-risk': { ...capability({}), vendoredFrameworks: ['vendor/NacreFake.xcframework'] } },
    { 'fake-risk': dynamicFramework('vendor', 'NacreFake') });
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /fake-risk/);
  assert.match(out.stderr, /NacreFake\.xcframework/);
});

test('systemFrameworks: the app links these system frameworks and libraries', () => {
  const out = generate(BASE, {
    'fake-risk': { ...capability({}), systemFrameworks: ['CoreTelephony.framework', 'libz.tbd'] },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /- sdk: CoreTelephony\.framework/);
  assert.match(out.yaml, /- sdk: libz\.tbd/);
});

test('two packages require the same system framework: written once', () => {
  const out = generate(BASE, {
    'fake-risk': { ...capability({}), systemFrameworks: ['CoreTelephony.framework'] },
    'fake-pay': { ...capability({}), target: 'NacrePay', xcframework: 'NacrePay.xcframework',
                  systemFrameworks: ['CoreTelephony.framework', 'AdSupport.framework'] },
  });
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.yaml.match(/- sdk: CoreTelephony\.framework/g).length, 1);
  assert.match(out.yaml, /- sdk: AdSupport\.framework/);
});

for (const [what, value, expected] of [
  ['is not an array', 'CoreTelephony.framework', /systemFrameworks/],
  ['has an item that is not a string', [1], /systemFrameworks/],
  ['has a name without a suffix', ['CoreTelephony'], /CoreTelephony.*(\.framework|\.tbd)/],
  ['has an item with a path', ['System/CoreTelephony.framework'], /System\/CoreTelephony\.framework/],
  ['has an .xcframework', ['RiskSDK.xcframework'], /RiskSDK\.xcframework.*vendoredFrameworks/],
]) {
  test('systemFrameworks ' + what + ': error names the package', () => {
    const out = generate(BASE, { 'fake-risk': { ...capability({}), systemFrameworks: value } });
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, /fake-risk/);
    assert.match(out.stderr, expected);
  });
}

test('a package with neither: nothing extra in the project', () => {
  const out = generate(BASE, { 'fake-plain': capability({}) });
  assert.equal(out.ok, true, out.stderr);
  assert.doesNotMatch(out.yaml, /- sdk:/);
  assert.equal((out.yaml.match(/- framework:/g) || []).length, 0);
});

// Third-party packages have no target in the runtime project: their prebuilt framework is used even
// when referencing the runtime source
test('a package without a target (third-party): its xcframework is used even with the runtime source', () => {
  const manifest = { capability: 'risk', xcframework: 'RiskModule.xcframework',
                     requires: { runtimeVersion: '0.1.0' } };
  const out = generate(BASE, { 'fake-risk': manifest },
                       { 'fake-risk': dynamicFramework('.', 'RiskModule') });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /- framework: RiskModule\.xcframework\n\s+embed: true\n\s+codeSign: true/);
  assert.equal(out.exists('RiskModule.xcframework/ios-arm64/RiskModule.framework/RiskModule'), true);
  // The core still references source
  assert.match(out.yaml, /target: NacreRuntime\/Nacre\n/);
});

test('a package without a target and without its xcframework: error names the package', () => {
  const manifest = { capability: 'risk', xcframework: 'RiskModule.xcframework',
                     requires: { runtimeVersion: '0.1.0' } };
  const out = generate(BASE, { 'fake-risk': manifest });
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /fake-risk/);
  assert.match(out.stderr, /RiskModule\.xcframework/);
});

test('manifest without xcframework: error', () => {
  const out = generate(BASE, { 'fake-risk': { capability: 'risk', target: 'NacreRisk' } });
  assert.equal(out.ok, false);
  assert.match(out.stderr, /fake-risk/);
  assert.match(out.stderr, /xcframework/);
});
