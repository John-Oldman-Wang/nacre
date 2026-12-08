// languages and per-language displayName when platform is "android".
//
//   node --test packages/cli/test/
//
// Written the same way as iOS: languages is an array of language codes, the first being the default
// language; displayName may be an object per language. When languages is set, three things are
// generated, so that "which languages are listed" means the same on Android as on iOS:
//   - one strings.xml per language (the default language is also written into the unqualified
//     values/); languages without their own text use the default one
//   - res/xml/locales_config.xml: all languages, in the order written; the manifest's application
//     points to it. defaultLocale from Android 15 is not written: on a Pixel 6 (Android 17) it had
//     no visible effect
//   - androidResources.localeFilters in app/build.gradle.kts: keeps only the listed languages,
//     other translations of dependency libraries are left out of the package
// Without languages: none of the three is added, Android's defaults apply.
//
// Only what the command writes is checked here. How the system picks a language was checked on a
// real device.
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
const ANDROID_PKG = path.resolve(__dirname, '..', '..', 'android');

const SHOP = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };

/** Create a project (or reuse an existing one) and run the command once */
function generate(config, options = {}) {
  let dir = options.dir;
  if (!dir) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
    const at = path.join(dir, 'node_modules', '@nacrejs', 'android');
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.symlinkSync(ANDROID_PKG, at, 'dir');
    fs.writeFileSync(path.join(dir, 'package.json'), '{}');
    fs.writeFileSync(path.join(dir, 'main.js'), '');
  }
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  const out = spawnSync('node', [CLI, 'generate', dir, '--runtime=source'], { encoding: 'utf8' });
  return {
    dir,
    ok: out.status === 0,
    stdout: out.stdout || '',
    stderr: out.stderr || '',
    exists: (file) => fs.existsSync(path.join(dir, file)),
    read: (file) => fs.readFileSync(path.join(dir, file), 'utf8'),
  };
}

function assertGenerated(out) {
  assert.equal(out.ok, true, out.stderr);
}

/** It reported an error and generated nothing */
function assertRejected(out, pattern) {
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: /);
  if (pattern) assert.match(out.stderr, pattern);
  assert.equal(out.exists('android'), false, 'android/ was generated despite the error');
}

const RES = 'android/app/src/main/res/';
const APP_GRADLE = 'android/app/build.gradle.kts';
const ANDROID_MANIFEST = 'android/app/src/main/AndroidManifest.xml';
const LOCALES_CONFIG = RES + 'xml/locales_config.xml';

/** The app name in one values directory (values is the unqualified one) */
function appName(out, folder) {
  const xml = out.read(RES + folder + '/strings.xml');
  const match = xml.match(/<string name="app_name">([^<]*)<\/string>/);
  assert.ok(match, folder + '/strings.xml has no app_name');
  return match[1];
}

/** Which values-* directories under res/ contain a strings.xml (sorted) */
function stringFolders(out) {
  return fs.readdirSync(path.join(out.dir, RES))
    .filter((name) => name.startsWith('values-') && out.exists(RES + name + '/strings.xml'))
    .sort();
}

/** The languages listed in locales_config.xml (in the order written) and defaultLocale */
function localeConfig(out) {
  const xml = out.read(LOCALES_CONFIG);
  assert.match(xml, /<locale-config xmlns:android="http:\/\/schemas\.android\.com\/apk\/res\/android"/);
  const names = [...xml.matchAll(/<locale android:name="([^"]*)"\s*\/>/g)].map((match) => match[1]);
  const fallback = xml.match(/android:defaultLocale="([^"]*)"/);
  return { names, defaultLocale: fallback ? fallback[1] : null };
}

/** The values listed in localeFilters in app/build.gradle.kts; null if not written */
function localeFilters(out) {
  const gradle = out.read(APP_GRADLE);
  const match = gradle.match(/androidResources\s*\{\s*localeFilters \+= listOf\(([^)]*)\)\s*\}/);
  if (match === null) {
    assert.doesNotMatch(gradle, /localeFilters/);
    return null;
  }
  return [...match[1].matchAll(/"([^"]*)"/g)].map((item) => item[1]);
}

// ---- Without languages ----

test('no languages: only the language-neutral name, no language declaration, translations not trimmed', () => {
  const out = generate({ ...SHOP, displayName: '小店' });
  assertGenerated(out);
  assert.equal(appName(out, 'values'), '小店');
  assert.deepEqual(stringFolders(out), []);
  assert.equal(out.exists(LOCALES_CONFIG), false);
  assert.doesNotMatch(out.read(ANDROID_MANIFEST), /localeConfig/);
  assert.equal(localeFilters(out), null);
  assert.doesNotMatch(out.stdout, /Languages:/);
});

// ---- With languages ----

test('languages: the manifest points to locales_config.xml, all languages in the order given, no defaultLocale', () => {
  const out = generate({ ...SHOP, languages: ['en', 'zh-Hans'] });
  assertGenerated(out);
  assert.deepEqual(localeConfig(out), { names: ['en', 'zh-Hans'], defaultLocale: null });
  assert.match(out.read(ANDROID_MANIFEST), /<application[^>]*\sandroid:localeConfig="@xml\/locales_config"/);
});

test('languages: build.gradle.kts keeps only the listed languages, written as Android resource qualifiers', () => {
  const out = generate({ ...SHOP, languages: ['en', 'zh-Hans', 'pt-BR', 'es-419', 'zh-Hant-TW', 'fil'] });
  assertGenerated(out);
  assert.deepEqual(localeFilters(out), ['en', 'b+zh+Hans', 'b+pt+BR', 'b+es+419', 'b+zh+Hant+TW', 'fil']);
});

test('languages: one folder per language, the default language included, named by resource qualifier', () => {
  const out = generate({ ...SHOP, languages: ['en', 'zh-Hans', 'pt-BR'] });
  assertGenerated(out);
  assert.deepEqual(stringFolders(out), ['values-b+pt+BR', 'values-b+zh+Hans', 'values-en']);
});

test('languages set, displayName not set: every language uses name', () => {
  const out = generate({ ...SHOP, languages: ['en', 'zh-Hans'] });
  assertGenerated(out);
  for (const folder of ['values', 'values-en', 'values-b+zh+Hans']) assert.equal(appName(out, folder), 'Shop');
});

test('displayName is a string: every language uses it', () => {
  const out = generate({ ...SHOP, displayName: 'Shop+', languages: ['en', 'zh-Hans'] });
  assertGenerated(out);
  for (const folder of ['values', 'values-en', 'values-b+zh+Hans']) assert.equal(appName(out, folder), 'Shop+');
});

test('displayName per language: the language-neutral name is the default language one, each language gets its own', () => {
  const out = generate({ ...SHOP, displayName: { en: 'Shop', 'zh-Hans': '小店' }, languages: ['en', 'zh-Hans'] });
  assertGenerated(out);
  assert.equal(appName(out, 'values'), 'Shop');
  assert.equal(appName(out, 'values-en'), 'Shop');
  assert.equal(appName(out, 'values-b+zh+Hans'), '小店');
});

test('default language is not English: the language-neutral name follows the first language', () => {
  const out = generate({ ...SHOP, displayName: { en: 'Shop', 'zh-Hans': '小店' }, languages: ['zh-Hans', 'en'] });
  assertGenerated(out);
  assert.equal(appName(out, 'values'), '小店');
  assert.deepEqual(localeConfig(out), { names: ['zh-Hans', 'en'], defaultLocale: null });
  assert.deepEqual(localeFilters(out), ['b+zh+Hans', 'en']);
});

test('a language without a name: it uses the default language text, and the output notes it', () => {
  const out = generate({ ...SHOP, displayName: { en: 'Shop', ja: '' }, languages: ['en', 'zh-Hans', 'ja'] });
  assertGenerated(out);
  assert.equal(appName(out, 'values-b+zh+Hans'), 'Shop');
  assert.equal(appName(out, 'values-ja'), 'Shop');
  assert.match(out.stdout, /Note: displayName has no text for zh-Hans, ja; these languages show the default \(en\) text/);
});

test('names in every language are escaped as Android string resources', () => {
  const out = generate({
    ...SHOP,
    displayName: { en: 'Tom\'s "Shop" & <Co>', 'zh-Hans': '@小店' },
    languages: ['en', 'zh-Hans'],
  });
  assertGenerated(out);
  assert.equal(appName(out, 'values-en'), 'Tom\\\'s \\"Shop\\" &amp; &lt;Co&gt;');
  assert.equal(appName(out, 'values-b+zh+Hans'), '\\@小店');
});

test('output lists the languages and the default language', () => {
  const out = generate({ ...SHOP, languages: ['en', 'zh-Hans'] });
  assertGenerated(out);
  assert.match(out.stdout, /Languages: en, zh-Hans \(default en\)/);
});

test('languages removed before generating again: the per-language folders, the language declaration and the translation trimming go away too', () => {
  const first = generate({ ...SHOP, displayName: { en: 'Shop', 'zh-Hans': '小店' }, languages: ['en', 'zh-Hans'] });
  assertGenerated(first);
  const again = generate({ ...SHOP, displayName: 'Shop' }, { dir: first.dir });
  assertGenerated(again);
  assert.deepEqual(stringFolders(again), []);
  assert.equal(again.exists(LOCALES_CONFIG), false);
  assert.doesNotMatch(again.read(ANDROID_MANIFEST), /localeConfig/);
  assert.equal(localeFilters(again), null);
});

test('languages together with cleartextDomains: both xml files are in res/xml/', () => {
  const out = generate({ ...SHOP, languages: ['en'], cleartextDomains: ['localhost'] });
  assertGenerated(out);
  assert.equal(out.exists(LOCALES_CONFIG), true);
  assert.equal(out.exists(RES + 'xml/network_security_config.xml'), true);
});

// ---- Mistakes: report an error and generate nothing. Notation and error messages are the same as
// on iOS ----

const REJECTED = [
  ['languages is not an array', { languages: 'en' }, /languages must be a list of language codes/],
  ['languages is an empty array', { languages: [] }, /languages must be a list of language codes/],
  ['languages contains a non-string', { languages: [1] }, /languages must be a list of language codes/],
  ['languages has a duplicate', { languages: ['en', 'en'] }, /languages: en is listed twice/],
  ['a language code that does not look like one', { languages: ['english!'] }, /"english!" does not look like a language code/],
  ['displayName per language, but no languages',
   { displayName: { en: 'Shop', 'zh-Hans': '小店' } },
   /displayName is written per language, but the app does not declare its languages/],
  ['displayName has a language not in languages',
   { displayName: { en: 'Shop', 'zh-CN': '小店' }, languages: ['en', 'zh-Hans'] },
   /displayName: zh-CN is not in languages \(en, zh-Hans\)/],
  ['displayName has no text for the default language',
   { displayName: { 'zh-Hans': '小店' }, languages: ['en', 'zh-Hans'] },
   /displayName has no text for the default language en/],
  ['displayName has a per-language value that is not a string',
   { displayName: { en: 'Shop', 'zh-Hans': 5 }, languages: ['en', 'zh-Hans'] },
   /displayName must be a string, or an object written per language/],
  ['displayName is an empty string', { displayName: '', languages: ['en'] }, /displayName/],
];

for (const [what, patch, pattern] of REJECTED) {
  test(what + ': error, nothing is generated', () => {
    assertRejected(generate({ ...SHOP, ...patch }), pattern);
  });
}
