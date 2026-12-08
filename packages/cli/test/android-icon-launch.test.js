// App icon and splash screen when platform is "android".
//
//   node --test packages/cli/test/
//
// The icon is an Android adaptive icon: images with conventional names in the project root, each
// 432x432 pixels (108 dp at 4x),
//   icon-foreground.png  foreground, required if you want an icon
//   icon-background.png  background image; alternatively iconBackground in nacre.config.json
//                        (a color); white with neither
//   icon-monochrome.png  monochrome image, used for themed icons from Android 13
// The splash screen uses AndroidX core-splashscreen, so Android 11 gets the same splash screen as
// 12 and later:
//   launchScreen  background color, same notation as iOS (one color, or { light, dark });
//                 unrecognized means not written
//   launch.png    the image in the middle, 1152x1152 pixels (288 dp at 4x). Without it the app icon is used
//
// Only what the command writes is checked here. Whether the system accepts it and how it looks was
// checked on a real device.
'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const zlib = require('node:zlib');

const CLI = path.resolve(__dirname, '..', 'bin', 'nacre.js');
const ANDROID_PKG = path.resolve(__dirname, '..', '..', 'android');
const MANIFEST = JSON.parse(fs.readFileSync(path.join(ANDROID_PKG, 'nacre-android.json'), 'utf8'));

const SHOP = { platform: 'android', name: 'Shop', applicationId: 'com.example.shop' };

/** A valid PNG: the given width and height, all three channels of every pixel are fill (default 0, pure black) */
function png(width, height, fill = 0) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([head, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;    // 8 bits per channel
  ihdr[9] = 2;    // RGB
  // Each row starts with a filter-type byte (0), followed by the pixels
  const rows = Buffer.alloc(height * (1 + width * 3), fill);
  for (let y = 0; y < height; y++) rows[y * (1 + width * 3)] = 0;
  const pixels = zlib.deflateSync(rows);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', pixels), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const LAYER = png(432, 432);
const LAUNCH = png(1152, 1152);

/**
 * Create a project (or reuse an existing one) and run the command once.
 * @param {object} config the content of nacre.config.json
 * @param {{ dir?: string, files?: Record<string, string | Buffer> }} [options]
 *   dir: run again on this existing project; files: extra files in the project (directories in the path are created)
 */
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
  for (const [file, content] of Object.entries(options.files || {})) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), content);
  }
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(config));
  const out = spawnSync('node', [CLI, 'generate', dir, '--runtime=source'], { encoding: 'utf8' });
  return {
    dir,
    ok: out.status === 0,
    stderr: out.stderr || '',
    exists: (file) => fs.existsSync(path.join(dir, file)),
    read: (file) => fs.readFileSync(path.join(dir, file), 'utf8'),
    bytes: (file) => fs.readFileSync(path.join(dir, file)),
  };
}

function assertGenerated(out) {
  assert.equal(out.ok, true, out.stderr);
}

function assertRejected(out, ...patterns) {
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /^nacre: /);
  for (const pattern of patterns) assert.match(out.stderr, pattern);
  assert.equal(out.exists('android'), false, 'android/ was generated despite the error');
}

const RES = 'android/app/src/main/res/';
const ANDROID_MANIFEST = 'android/app/src/main/AndroidManifest.xml';
const ADAPTIVE = RES + 'mipmap-anydpi/ic_launcher.xml';
const COLORS = RES + 'values/colors.xml';
const NIGHT_COLORS = RES + 'values-night/colors.xml';
const THEMES = RES + 'values/themes.xml';
// The splash screen theme for Android 12 and later, and the inset app icon used on the splash
// screen (only below 12)
const THEMES_V31 = RES + 'values-v31/themes.xml';
const LAUNCH_ICON = RES + 'drawable/launch_icon.xml';

/** The start tag of <application ...> or <activity ...> in the manifest */
function openTag(xml, name) {
  const match = new RegExp('<' + name + '\\b[^>]*>').exec(xml);
  assert.ok(match, 'the manifest has no <' + name + '>');
  return match[0];
}

/** The splash screen theme entry in themes.xml, null if absent. file defaults to the one under values/ */
function themeItem(out, name, file = THEMES) {
  const match = new RegExp('<item name="' + name + '">([^<]*)</item>').exec(out.read(file));
  return match ? match[1] : null;
}

// ---- Icon ----

test('no icon: no android:icon in the manifest and no icon resources (the home screen shows the system default icon)', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.doesNotMatch(openTag(out.read(ANDROID_MANIFEST), 'application'), /android:icon=/);
  assert.equal(out.exists(ADAPTIVE), false);
  assert.equal(out.exists(RES + 'mipmap-xxxhdpi'), false);
});

test('only icon-foreground.png: an adaptive icon with this image as the foreground and a white background', () => {
  const out = generate(SHOP, { files: { 'icon-foreground.png': LAYER } });
  assertGenerated(out);
  assert.match(openTag(out.read(ANDROID_MANIFEST), 'application'), /android:icon="@mipmap\/ic_launcher"/);
  assert.deepEqual(out.bytes(RES + 'mipmap-xxxhdpi/ic_launcher_foreground.png'), LAYER);
  const xml = out.read(ADAPTIVE);
  assert.match(xml, /<adaptive-icon xmlns:android="http:\/\/schemas\.android\.com\/apk\/res\/android">/);
  assert.match(xml, /<foreground android:drawable="@mipmap\/ic_launcher_foreground"\s*\/>/);
  assert.match(xml, /<background android:drawable="@color\/ic_launcher_background"\s*\/>/);
  assert.doesNotMatch(xml, /<monochrome/);
  assert.match(out.read(COLORS), /<color name="ic_launcher_background">#FFFFFF<\/color>/);
  assert.equal(out.exists(RES + 'mipmap-xxxhdpi/ic_launcher_background.png'), false);
  assert.equal(out.exists(RES + 'mipmap-xxxhdpi/ic_launcher_monochrome.png'), false);
});

for (const [value, expected] of [['#0a84ff', '#0A84FF'], ['#0A84FF', '#0A84FF'], ['#f80', '#FF8800']]) {
  test('iconBackground ' + value + ': the background is this color (' + expected + ')', () => {
    const out = generate({ ...SHOP, iconBackground: value }, { files: { 'icon-foreground.png': LAYER } });
    assertGenerated(out);
    assert.match(out.read(ADAPTIVE), /<background android:drawable="@color\/ic_launcher_background"\s*\/>/);
    assert.match(out.read(COLORS), new RegExp('<color name="ic_launcher_background">' + expected + '</color>'));
  });
}

test('icon-background.png present: the background is this image, no background color is written', () => {
  const background = png(432, 432, 0xff);   // white, distinguishable from the foreground (black)
  const out = generate(SHOP, { files: { 'icon-foreground.png': LAYER, 'icon-background.png': background } });
  assertGenerated(out);
  assert.match(out.read(ADAPTIVE), /<background android:drawable="@mipmap\/ic_launcher_background"\s*\/>/);
  assert.deepEqual(out.bytes(RES + 'mipmap-xxxhdpi/ic_launcher_background.png'), background);
  assert.equal(out.exists(COLORS) && /ic_launcher_background/.test(out.read(COLORS)), false);
});

test('icon-monochrome.png present: adds a monochrome layer (themed icons, Android 13 and later)', () => {
  const out = generate(SHOP, { files: { 'icon-foreground.png': LAYER, 'icon-monochrome.png': LAYER } });
  assertGenerated(out);
  assert.match(out.read(ADAPTIVE), /<monochrome android:drawable="@mipmap\/ic_launcher_monochrome"\s*\/>/);
  assert.deepEqual(out.bytes(RES + 'mipmap-xxxhdpi/ic_launcher_monochrome.png'), LAYER);
});

test('a file name in the wrong case does not count: Icon-Foreground.png is treated as absent', () => {
  const out = generate(SHOP, { files: { 'Icon-Foreground.png': LAYER } });
  assertGenerated(out);
  assert.doesNotMatch(openTag(out.read(ANDROID_MANIFEST), 'application'), /android:icon=/);
  assert.equal(out.exists(ADAPTIVE), false);
});

test('icon removed before generating again: the icon resources and android:icon in the manifest go away too', () => {
  const first = generate(SHOP, { files: { 'icon-foreground.png': LAYER, 'icon-monochrome.png': LAYER } });
  assertGenerated(first);
  fs.rmSync(path.join(first.dir, 'icon-foreground.png'));
  fs.rmSync(path.join(first.dir, 'icon-monochrome.png'));
  const second = generate(SHOP, { dir: first.dir });
  assertGenerated(second);
  assert.equal(second.exists(ADAPTIVE), false);
  assert.equal(second.exists(RES + 'mipmap-xxxhdpi'), false);
  assert.equal(second.exists(LAUNCH_ICON), false);
  assert.equal(second.exists(THEMES_V31), false);
  assert.doesNotMatch(openTag(second.read(ANDROID_MANIFEST), 'application'), /android:icon=/);
});

const LAYER_SIZE = /432×432/;

for (const [what, files, config, ...patterns] of [
  ['icon-foreground.png is not 432×432', { 'icon-foreground.png': png(1024, 1024) }, {},
    /icon-foreground\.png is 1024×1024/, LAYER_SIZE],
  ['icon-foreground.png is not a PNG', { 'icon-foreground.png': 'not a png' }, {},
    /icon-foreground\.png is not a PNG/, LAYER_SIZE],
  ['icon-foreground.png is a directory', { 'icon-foreground.png/x': 'x' }, {},
    /icon-foreground\.png is a directory/, LAYER_SIZE],
  ['icon-background.png is not 432×432', { 'icon-foreground.png': LAYER, 'icon-background.png': png(108, 108) }, {},
    /icon-background\.png is 108×108/, LAYER_SIZE],
  ['icon-monochrome.png is not a PNG', { 'icon-foreground.png': LAYER, 'icon-monochrome.png': 'x' }, {},
    /icon-monochrome\.png is not a PNG/, LAYER_SIZE],
  ['only icon-background.png, no foreground', { 'icon-background.png': LAYER }, {},
    /icon-background\.png/, /icon-foreground\.png/],
  ['only icon-monochrome.png, no foreground', { 'icon-monochrome.png': LAYER }, {},
    /icon-monochrome\.png/, /icon-foreground\.png/],
  ['iconBackground set, no foreground', {}, { iconBackground: '#0A84FF' },
    /"iconBackground"/, /icon-foreground\.png/],
  ['both icon-background.png and iconBackground', { 'icon-foreground.png': LAYER, 'icon-background.png': LAYER },
    { iconBackground: '#0A84FF' }, /icon-background\.png/, /"iconBackground"/],
  ['iconBackground is a color name', { 'icon-foreground.png': LAYER }, { iconBackground: 'blue' }, /"iconBackground"/],
  ['iconBackground has 5 hex digits', { 'icon-foreground.png': LAYER }, { iconBackground: '#12345' }, /"iconBackground"/],
  ['iconBackground has alpha', { 'icon-foreground.png': LAYER }, { iconBackground: '#0A84FF80' }, /"iconBackground"/],
  ['iconBackground is not a string', { 'icon-foreground.png': LAYER }, { iconBackground: 5 }, /"iconBackground"/],
  ['iconBackground given per light and dark mode', { 'icon-foreground.png': LAYER },
    { iconBackground: { light: '#FFFFFF', dark: '#000000' } }, /"iconBackground"/],
]) {
  test(what + ': error, nothing is generated', () => {
    assertRejected(generate({ ...SHOP, ...config }, { files }), ...patterns);
  });
}

// ---- Splash screen ----

test('the activity uses the splash screen theme and switches back to the app theme afterwards; the Application theme is unchanged', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const xml = out.read(ANDROID_MANIFEST);
  assert.match(openTag(xml, 'activity'), /android:theme="@style\/Theme\.Nacre\.Launch"/);
  assert.match(openTag(xml, 'application'),
    new RegExp('android:theme="' + MANIFEST.application['android:theme'].replace(/[.]/g, '\\.') + '"'));
  const themes = out.read(THEMES);
  assert.match(themes, /<style name="Theme\.Nacre\.Launch" parent="Theme\.SplashScreen">/);
  assert.equal(themeItem(out, 'postSplashScreenTheme'), MANIFEST.application['android:theme']);
});

test('nothing given: no background color or image is set (the background follows system light and dark mode, the image is the system default icon)', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  assert.equal(themeItem(out, 'windowSplashScreenBackground'), null);
  assert.equal(themeItem(out, 'windowSplashScreenAnimatedIcon'), null);
  assert.equal(out.exists(NIGHT_COLORS), false);
  assert.equal(out.exists(THEMES_V31), false);
  assert.equal(out.exists(LAUNCH_ICON), false);
});

test('icon present, no launch.png, Android 12 and later: the splash screen shows the app icon as is', () => {
  const out = generate(SHOP, { files: { 'icon-foreground.png': LAYER } });
  assertGenerated(out);
  assert.equal(themeItem(out, 'windowSplashScreenAnimatedIcon', THEMES_V31), '@mipmap/ic_launcher');
});

test('icon present, no launch.png, before Android 12: the splash screen shows the app icon inset by 1/6', () => {
  // Below 12 the splash screen is drawn by the AndroidX library: the icon is drawn at 288 dp,
  // showing only the centered 192 dp circle. With the whole adaptive icon drawn at 288 dp only the
  // middle 48/108 shows, 1.5 times larger than from 12 (72/108); insetting 1/6 on each side makes
  // the adaptive icon 192 dp, the same as from 12
  const out = generate(SHOP, { files: { 'icon-foreground.png': LAYER } });
  assertGenerated(out);
  assert.equal(themeItem(out, 'windowSplashScreenAnimatedIcon'), '@drawable/launch_icon');
  const xml = out.read(LAUNCH_ICON);
  const inset = openTag(xml, 'inset');
  assert.match(inset, /android:drawable="@mipmap\/ic_launcher"/);
  const percent = /android:inset="([0-9.]+)%"/.exec(inset);
  assert.ok(percent, 'inset is not a percentage: ' + inset);
  assert.ok(Math.abs(Number(percent[1]) - 100 / 6) < 0.001, 'inset is not 1/6: ' + percent[1] + '%');
});

test('icon present, no launch.png: the Android 12+ theme and the pre-12 theme differ only in the icon item', () => {
  const out = generate({ ...SHOP, launchScreen: { light: '#FFFFFF', dark: '#101826' } },
    { files: { 'icon-foreground.png': LAYER } });
  assertGenerated(out);
  const strip = (xml) => xml.replace(/<item name="windowSplashScreenAnimatedIcon">[^<]*<\/item>/, '');
  assert.equal(strip(out.read(THEMES_V31)), strip(out.read(THEMES)));
  assert.equal(themeItem(out, 'windowSplashScreenBackground', THEMES_V31), '@color/launch_background');
  assert.equal(themeItem(out, 'postSplashScreenTheme', THEMES_V31), MANIFEST.application['android:theme']);
});

test('launch.png present: the splash screen shows this image, even with an icon, on every version', () => {
  const out = generate(SHOP, { files: { 'icon-foreground.png': LAYER, 'launch.png': LAUNCH } });
  assertGenerated(out);
  assert.equal(themeItem(out, 'windowSplashScreenAnimatedIcon'), '@drawable/launch_image');
  assert.deepEqual(out.bytes(RES + 'drawable-xxxhdpi/launch_image.png'), LAUNCH);
  assert.equal(out.exists(THEMES_V31), false);
  assert.equal(out.exists(LAUNCH_ICON), false);
});

test('launchScreen is one color: it is the background in both light and dark mode', () => {
  const out = generate({ ...SHOP, launchScreen: '#0a84ff' });
  assertGenerated(out);
  assert.equal(themeItem(out, 'windowSplashScreenBackground'), '@color/launch_background');
  assert.match(out.read(COLORS), /<color name="launch_background">#0A84FF<\/color>/);
  assert.equal(out.exists(NIGHT_COLORS), false);
});

test('launchScreen is { light, dark }: light goes in values/, dark goes in values-night/', () => {
  const out = generate({ ...SHOP, launchScreen: { light: '#FFF', dark: '#101826' } });
  assertGenerated(out);
  assert.equal(themeItem(out, 'windowSplashScreenBackground'), '@color/launch_background');
  assert.match(out.read(COLORS), /<color name="launch_background">#FFFFFF<\/color>/);
  assert.match(out.read(NIGHT_COLORS), /<color name="launch_background">#101826<\/color>/);
});

for (const [what, value] of [
  ['a color name', 'blue'],
  ['has alpha', '#0A84FF80'],
  ['not a string', 5],
  ['an object with only light', { light: '#FFFFFF' }],
  ['an object with an invalid dark', { light: '#FFFFFF', dark: 'black' }],
]) {
  test('launchScreen not recognized (' + what + '): treated as absent, as on iOS, no error', () => {
    const out = generate({ ...SHOP, launchScreen: value });
    assertGenerated(out);
    assert.equal(themeItem(out, 'windowSplashScreenBackground'), null);
    assert.equal(out.exists(NIGHT_COLORS), false);
  });
}

test('launch.png and launchScreen removed before generating again: they go away too', () => {
  const first = generate({ ...SHOP, launchScreen: { light: '#FFFFFF', dark: '#000000' } },
    { files: { 'launch.png': LAUNCH } });
  assertGenerated(first);
  fs.rmSync(path.join(first.dir, 'launch.png'));
  const second = generate(SHOP, { dir: first.dir });
  assertGenerated(second);
  assert.equal(second.exists(RES + 'drawable-xxxhdpi'), false);
  assert.equal(second.exists(NIGHT_COLORS), false);
  assert.equal(themeItem(second, 'windowSplashScreenBackground'), null);
  assert.equal(themeItem(second, 'windowSplashScreenAnimatedIcon'), null);
});

const LAUNCH_SIZE = /1152×1152/;

for (const [what, files, ...patterns] of [
  ['launch.png is not 1152×1152', { 'launch.png': png(1024, 1024) }, /launch\.png is 1024×1024/, LAUNCH_SIZE],
  ['launch.png is not a PNG', { 'launch.png': 'not a png' }, /launch\.png is not a PNG/, LAUNCH_SIZE],
  ['launch.png is a directory', { 'launch.png/x': 'x' }, /launch\.png is a directory/, LAUNCH_SIZE],
]) {
  test(what + ': error, nothing is generated', () => {
    assertRejected(generate(SHOP, { files }), ...patterns);
  });
}

// ---- The splash screen library ----

test('app/build.gradle.kts depends on the shell libraries listed in the manifest (the AndroidX splash screen)', () => {
  assert.ok(MANIFEST.appDependencies.includes('androidx.core:core-splashscreen:1.2.0'),
    'appDependencies in nacre-android.json does not include core-splashscreen');
  const out = generate(SHOP);
  assertGenerated(out);
  const gradle = out.read('android/app/build.gradle.kts');
  for (const dependency of MANIFEST.appDependencies) {
    assert.ok(gradle.includes('implementation("' + dependency + '")'), 'missing dependency ' + dependency);
  }
});

test('the template activity installs the splash screen before super.onCreate', () => {
  const out = generate(SHOP);
  assertGenerated(out);
  const kotlin = out.read('android/app/src/main/kotlin/nacre/app/MainActivity.kt');
  assert.match(kotlin, /import androidx\.core\.splashscreen\.SplashScreen\.Companion\.installSplashScreen/);
  assert.match(kotlin, /override fun onCreate\(savedInstanceState: Bundle\?\) \{\s*installSplashScreen\(\)\s*super\.onCreate\(savedInstanceState\)/);
});
