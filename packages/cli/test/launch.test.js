// Cases for nacre generate: the splash screen.
//
//   node --test packages/cli/test/
//
// The splash screen is a background color plus a centered image, each optional:
//   color  launchScreen at the top level of nacre.config.json: one color, or { light, dark }
//   image  launch.png in the project root, treated as 3x
// With neither it is blank, as before. There is one more way out: put launch.storyboard in the
// project root and it is used as is, ignoring the two above.
//
// Only what the CLI writes is checked here. How it looks on screen was measured with a probe
// project.
'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const zlib = require('node:zlib');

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
const BASE = { platform: 'ios', name: 'Shop', bundleId: 'com.example.shop' };

/** A valid PNG: pure black, the given width and height */
function png(width, height) {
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
  ihdr[8] = 8;
  ihdr[9] = 6;    // RGBA: the logo has a transparent background
  const pixels = zlib.deflateSync(Buffer.alloc(height * (1 + width * 4)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', pixels), chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * A PNG with only the header: the CLI only reads width and height, so measuring the limit for
 * large images doesn't need millions of real pixels
 */
function pngHeaderOnly(width, height) {
  const head = Buffer.from(png(1, 1).subarray(0, 33));
  head.writeUInt32BE(width, 16);
  head.writeUInt32BE(height, 20);
  return head;
}

const LOGO = png(360, 360);
const USER_STORYBOARD = '<?xml version="1.0" encoding="UTF-8"?>\n<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" launchScreen="YES"><!-- mine --></document>\n';

/**
 * Create a project, put a few things in it, generate.
 * @param {object} config content merged into nacre.config.json
 * @param {(dir: string) => void} [prepare] put files into the project directory before generating
 */
function generate(config = {}, prepare = () => {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
  linkPlatform(dir);
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify({ ...BASE, ...config }));
  fs.writeFileSync(path.join(dir, 'package.json'), '{}');
  fs.writeFileSync(path.join(dir, 'main.js'), '');
  prepare(dir);
  return run(dir);
}

function run(dir) {
  let stdout = '';
  let stderr = '';
  let ok = true;
  try {
    stdout = execFileSync('node', [CLI, 'generate', dir, '--runtime=source', '--no-xcodegen'],
                          { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    ok = false;
    stdout = String(err.stdout || '');
    stderr = String(err.stderr || '');
  }
  const at = (file) => path.join(dir, 'ios', file);
  const exists = (file) => fs.existsSync(at(file));
  const read = (file) => (exists(file) ? fs.readFileSync(at(file)) : null);
  const text = (file) => (exists(file) ? fs.readFileSync(at(file), 'utf8') : null);
  const json = (file) => JSON.parse(text(file));
  const yaml = text('project.yml') || '';
  return { ok, stdout, stderr, exists, read, text, json, yaml, dir };
}

const putLogo = (dir) => fs.writeFileSync(path.join(dir, 'launch.png'), LOGO);
const STORYBOARD = 'App/LaunchScreen.storyboard';
const COLORSET = 'App/Assets.xcassets/LaunchBackground.colorset/Contents.json';
const IMAGESET = 'App/Assets.xcassets/LaunchLogo.imageset';

/** Generation printed nothing about the splash screen: no hint when not given, and none when given either */
function assertSilent(out) {
  assert.doesNotMatch(out.stdout + out.stderr, /launch/i);
}

/** Info.plist uses the storyboard as the splash screen and no longer has the empty UILaunchScreen */
function assertUsesStoryboard(out) {
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /^\s*UILaunchStoryboardName: "LaunchScreen"$/m);
  assert.doesNotMatch(out.yaml, /UILaunchScreen:/);
  assert.equal(out.exists(STORYBOARD), true);
  assertSilent(out);
}

/** As before: an empty UILaunchScreen, no storyboard, nothing for the splash screen in the asset catalog */
function assertBlank(out) {
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /^\s*UILaunchScreen: \{\}$/m);
  assert.doesNotMatch(out.yaml, /UILaunchStoryboardName/);
  assert.equal(out.exists(STORYBOARD), false, 'there should be no storyboard');
  assert.equal(out.exists('App/Assets.xcassets'), false, 'there should be no asset catalog');
  assertSilent(out);
}

/** One entry of a color set: { red, green, blue }, each "0xRR" */
const components = (entry) => {
  const c = entry.color.components;
  return [c.red, c.green, c.blue, c.alpha];
};

// ---------------------------------------------------------------- the four combinations

test('neither background color nor image: a blank launch screen, as before', () => {
  assertBlank(generate());
});

test('background color only: a solid background, no image', () => {
  const out = generate({ launchScreen: '#0A84FF' });
  assertUsesStoryboard(out);
  const storyboard = out.text(STORYBOARD);
  assert.match(storyboard, /launchScreen="YES"/);
  assert.match(storyboard, /<color key="backgroundColor" name="LaunchBackground"\/>/);
  assert.doesNotMatch(storyboard, /<imageView/);
  // The color is a color set in the asset catalog: the same value in both appearances, so only one
  // entry
  const colors = out.json(COLORSET).colors;
  assert.equal(colors.length, 1);
  assert.deepEqual(components(colors[0]), ['0x0A', '0x84', '0xFF', '1.000']);
  assert.equal(colors[0].color['color-space'], 'srgb');
  assert.equal(colors[0].appearances, undefined);
  assert.equal(out.exists(IMAGESET), false);
});

test('image only: the image on the system background (white in light mode, black in dark mode)', () => {
  const out = generate({}, putLogo);
  assertUsesStoryboard(out);
  const storyboard = out.text(STORYBOARD);
  assert.match(storyboard, /<color key="backgroundColor" systemColor="systemBackgroundColor"\/>/);
  assert.doesNotMatch(storyboard, /LaunchBackground/);
  assert.match(storyboard, /<imageView [^>]*image="LaunchLogo"/);
  assert.equal(out.exists(COLORSET), false);
  // The image is copied as is
  assert.deepEqual(out.read(IMAGESET + '/launch.png'), LOGO);
});

test('both background color and image: the image on the background color', () => {
  const out = generate({ launchScreen: '#0A84FF' }, putLogo);
  assertUsesStoryboard(out);
  const storyboard = out.text(STORYBOARD);
  assert.match(storyboard, /<color key="backgroundColor" name="LaunchBackground"\/>/);
  assert.match(storyboard, /<imageView [^>]*image="LaunchLogo"/);
  assert.equal(out.exists(COLORSET), true);
  assert.equal(out.exists(IMAGESET + '/launch.png'), true);
});

// ---------------------------------------------------------------- the two ways to write the color

test('background color per light and dark mode: two entries in the color set, the second for the dark appearance', () => {
  const out = generate({ launchScreen: { light: '#FFFFFF', dark: '#101820' } });
  assertUsesStoryboard(out);
  const colors = out.json(COLORSET).colors;
  assert.equal(colors.length, 2);
  assert.deepEqual(components(colors[0]), ['0xFF', '0xFF', '0xFF', '1.000']);
  assert.equal(colors[0].appearances, undefined);
  assert.deepEqual(components(colors[1]), ['0x10', '0x18', '0x20', '1.000']);
  assert.deepEqual(colors[1].appearances, [{ appearance: 'luminosity', value: 'dark' }]);
});

test('three-digit and lowercase color values: both accepted', () => {
  const short = generate({ launchScreen: '#f80' });
  assert.equal(short.ok, true, short.stderr);
  assert.deepEqual(components(short.json(COLORSET).colors[0]), ['0xFF', '0x88', '0x00', '1.000']);
  const lower = generate({ launchScreen: { light: '#0a84ff', dark: '#abc' } });
  assert.equal(lower.ok, true, lower.stderr);
  const colors = lower.json(COLORSET).colors;
  assert.deepEqual(components(colors[0]), ['0x0A', '0x84', '0xFF', '1.000']);
  assert.deepEqual(components(colors[1]), ['0xAA', '0xBB', '0xCC', '1.000']);
});

// ---------------------------------------------------------------- image

test('launch.png is treated as @3x: the image set has only the 3x entry, 360×360 pixels is 120×120 points', () => {
  const out = generate({}, putLogo);
  assert.equal(out.ok, true, out.stderr);
  assert.deepEqual(out.json(IMAGESET + '/Contents.json').images,
                   [{ filename: 'launch.png', idiom: 'universal', scale: '3x' }]);
  assert.match(out.text(STORYBOARD), /<image name="LaunchLogo" width="120" height="120"\/>/);
});

test('the image is centered and scaled down to fit when larger than the screen: four constraints plus aspect fit', () => {
  const storyboard = generate({}, putLogo).text(STORYBOARD);
  assert.match(storyboard, /<imageView [^>]*contentMode="scaleAspectFit"/);
  for (const [attribute, relation] of [
    ['centerX', null], ['centerY', null], ['width', 'lessThanOrEqual'], ['height', 'lessThanOrEqual'],
  ]) {
    const line = storyboard.split('\n').find((l) =>
      l.includes('<constraint ') && l.includes('firstAttribute="' + attribute + '"'));
    assert.ok(line, 'missing the ' + attribute + ' constraint');
    assert.match(line, new RegExp('secondAttribute="' + attribute + '"'));
    if (relation) assert.match(line, new RegExp('relation="' + relation + '"'));
    else assert.doesNotMatch(line, /relation=/);
  }
});

test('launch.png dimensions not a multiple of 3: accepted, points rounded', () => {
  const out = generate({}, (dir) => fs.writeFileSync(path.join(dir, 'launch.png'), png(100, 50)));
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.text(STORYBOARD), /<image name="LaunchLogo" width="33" height="17"\/>/);
});

test('launch.png of exactly 4 million pixels: accepted', () => {
  const out = generate({}, (dir) =>
    fs.writeFileSync(path.join(dir, 'launch.png'), pngHeaderOnly(2000, 2000)));
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists(IMAGESET + '/launch.png'), true);
});

test('launch.png is not copied into the app bundle as a JS asset', () => {
  const out = generate({}, putLogo);
  assert.equal(out.exists(IMAGESET + '/launch.png'), true);
  assert.equal(out.exists('JS/launch.png'), false);
  assert.equal(out.exists('JS/assets/launch.png'), false);
});

// ---------------------------------------------------------------- together with the icon

test('launch screen without an icon: the asset catalog exists, the icon name is still empty', () => {
  const out = generate({ launchScreen: '#0A84FF' }, putLogo);
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/Assets.xcassets/Contents.json'), true);
  // With no AppIcon in the asset catalog while the icon name points to it, the build fails
  // (observed in practice)
  assert.match(out.yaml, /^\s*ASSETCATALOG_COMPILER_APPICON_NAME: ""$/m);
  assert.equal(out.exists('App/Assets.xcassets/AppIcon.appiconset'), false);
});

test('launch screen and icon.png: each kept separately in the same asset catalog', () => {
  const out = generate({ launchScreen: '#0A84FF' }, (dir) => {
    putLogo(dir);
    const icon = pngHeaderOnly(1024, 1024);
    fs.writeFileSync(path.join(dir, 'icon.png'), icon);
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /^\s*ASSETCATALOG_COMPILER_APPICON_NAME: "AppIcon"$/m);
  assert.equal(out.exists('App/Assets.xcassets/AppIcon.appiconset/icon.png'), true);
  assert.equal(out.exists(IMAGESET + '/launch.png'), true);
  assert.equal(out.exists(COLORSET), true);
});

// ---------------------------------------------------------------- launch.storyboard

test('launch.storyboard: copied into the project as is and used as the launch screen', () => {
  const out = generate({}, (dir) =>
    fs.writeFileSync(path.join(dir, 'launch.storyboard'), USER_STORYBOARD));
  assertUsesStoryboard(out);
  assert.equal(out.text(STORYBOARD), USER_STORYBOARD);
  assert.equal(out.exists('App/Assets.xcassets'), false);
});

test('launch.storyboard with launch.png and launchScreen: launch.storyboard is used, no error, no note', () => {
  const out = generate({ launchScreen: { light: '#FFFFFF', dark: '#000000' } }, (dir) => {
    fs.writeFileSync(path.join(dir, 'launch.storyboard'), USER_STORYBOARD);
    putLogo(dir);
  });
  assertUsesStoryboard(out);
  assert.equal(out.text(STORYBOARD), USER_STORYBOARD);
  // The other two are not used, and not put into the project
  assert.equal(out.exists(COLORSET), false);
  assert.equal(out.exists(IMAGESET), false);
});

test('launch.storyboard present, the unused launch.png is invalid: ignored', () => {
  const out = generate({}, (dir) => {
    fs.writeFileSync(path.join(dir, 'launch.storyboard'), USER_STORYBOARD);
    fs.writeFileSync(path.join(dir, 'launch.png'), 'not a png');
  });
  assertUsesStoryboard(out);
  assert.equal(out.text(STORYBOARD), USER_STORYBOARD);
});

test('launch.storyboard present, launchScreen invalid: launchScreen is ignored, launch.storyboard is used', () => {
  const out = generate({ launchScreen: 'blue' }, (dir) =>
    fs.writeFileSync(path.join(dir, 'launch.storyboard'), USER_STORYBOARD));
  assertUsesStoryboard(out);
  assert.equal(out.text(STORYBOARD), USER_STORYBOARD);
  assert.equal(out.exists(COLORSET), false);
});

// ---------------------------------------------------------------- file names must match exactly

for (const name of ['Launch.png', 'launch.PNG', 'LAUNCH.PNG', 'launch-dark.png', 'launch@3x.png',
                    'launch.jpg', 'splash.png']) {
  test('file name ' + name + ': not recognized, treated as absent', () => {
    assertBlank(generate({}, (dir) => fs.writeFileSync(path.join(dir, name), LOGO)));
  });
}

for (const name of ['Launch.storyboard', 'launch.Storyboard', 'LaunchScreen.storyboard']) {
  test('file name ' + name + ': not recognized, treated as absent', () => {
    assertBlank(generate({}, (dir) => fs.writeFileSync(path.join(dir, name), USER_STORYBOARD)));
  });
}

test('Launch.storyboard is not recognized, the launch.png next to it is', () => {
  const out = generate({}, (dir) => {
    fs.writeFileSync(path.join(dir, 'Launch.storyboard'), USER_STORYBOARD);
    putLogo(dir);
  });
  assertUsesStoryboard(out);
  assert.notEqual(out.text(STORYBOARD), USER_STORYBOARD);
  assert.equal(out.exists(IMAGESET + '/launch.png'), true);
});

test('launch.png in assets/ is not the launch screen image: it stays a JS asset', () => {
  const out = generate({}, (dir) => {
    fs.mkdirSync(path.join(dir, 'assets'));
    fs.writeFileSync(path.join(dir, 'assets', 'launch.png'), LOGO);
  });
  assert.equal(out.ok, true, out.stderr);
  assert.match(out.yaml, /^\s*UILaunchScreen: \{\}$/m);
  assert.equal(out.exists(STORYBOARD), false);
  assert.equal(out.exists('JS/assets/launch.png'), true);
});

// ---------------------------------------------------------------- regenerating

test('launch.png and launchScreen removed before generating again: back to a blank launch screen', () => {
  const first = generate({ launchScreen: '#0A84FF' }, putLogo);
  assert.equal(first.exists(STORYBOARD), true);
  fs.rmSync(path.join(first.dir, 'launch.png'));
  fs.writeFileSync(path.join(first.dir, 'nacre.config.json'), JSON.stringify(BASE));
  assertBlank(run(first.dir));
});

test('switching from launch.storyboard to a background color and generating again: the storyboard is the generated one', () => {
  const first = generate({ launchScreen: '#0A84FF' }, (dir) =>
    fs.writeFileSync(path.join(dir, 'launch.storyboard'), USER_STORYBOARD));
  assert.equal(first.text(STORYBOARD), USER_STORYBOARD);
  fs.rmSync(path.join(first.dir, 'launch.storyboard'));
  const out = run(first.dir);
  assertUsesStoryboard(out);
  assert.match(out.text(STORYBOARD), /name="LaunchBackground"/);
  assert.equal(out.exists(COLORSET), true);
});

// ---------------------------------------------------------------- written, but unrecognized
//
// An unrecognized launchScreen is treated as not written: no error, no hint. The wrong result is
// visible on screen (the background is the system default), so generation does not block it.

for (const [what, launchScreen] of [
  ['is a number', 255],
  ['is a boolean', true],
  ['is an array', ['#FFFFFF', '#000000']],
  ['is null', null],
  ['is a color name', 'white'],
  ['has no #', '0A84FF'],
  ['has the wrong number of digits', '#0A84F'],
  ['has non-hex characters', '#GG00FF'],
  ['is an empty string', ''],
  ['has alpha (8 digits)', '#0A84FF80'],
  ['has alpha (4 digits)', '#08F8'],
  ['is in rgb() form', 'rgb(10, 132, 255)'],
  ['is an object without dark', { light: '#FFFFFF' }],
  ['is an object without light', { dark: '#000000' }],
  ['is an empty object', {}],
  ['has an invalid light color', { light: 'white', dark: '#000000' }],
  ['has a dark value that is not a string', { light: '#FFFFFF', dark: 0 }],
]) {
  test('launchScreen ' + what + ': treated as absent, blank launch screen', () => {
    assertBlank(generate({ launchScreen }));
  });
}

for (const [what, extra] of [
  ['with an unknown key', { tinted: '#333333' }],
  ['with the image in it too', { image: 'launch.png' }],
]) {
  test('launchScreen object ' + what + ': the extras are ignored, light and dark are used', () => {
    const out = generate({ launchScreen: { light: '#FFFFFF', dark: '#101820', ...extra } });
    assertUsesStoryboard(out);
    const colors = out.json(COLORSET).colors;
    assert.equal(colors.length, 2);
    assert.deepEqual(components(colors[0]), ['0xFF', '0xFF', '0xFF', '1.000']);
    assert.deepEqual(components(colors[1]), ['0x10', '0x18', '0x20', '1.000']);
  });
}

test('launchScreen not recognized, launch.png valid: only the image, on the system background', () => {
  const out = generate({ launchScreen: 'white' }, putLogo);
  assertUsesStoryboard(out);
  assert.equal(out.exists(COLORSET), false);
  assert.equal(out.exists(IMAGESET), true);
  assert.match(out.text(STORYBOARD), /systemBackgroundColor/);
});

test('launchScreen nested under ios (old format): error, not treated as absent', () => {
  const out = generate({ ios: { launchScreen: '#0A84FF' } });
  assert.equal(out.ok, false, 'expected an error, but generation succeeded');
  assert.match(out.stderr, /"ios"/);
});

// ---------------------------------------------------------------- still reported

for (const key of ['UILaunchScreen', 'UILaunchStoryboardName']) {
  test(key + ' in infoPlist: error points to launchScreen', () => {
    const out = generate({ infoPlist: { [key]: 'x' } });
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, new RegExp(key));
    assert.match(out.stderr, /launchScreen/);
  });
}

for (const [what, prepare, expected] of [
  ['launch.png is actually a JPEG',
   (dir) => fs.writeFileSync(path.join(dir, 'launch.png'),
                             Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46])),
   /launch\.png.*PNG/],
  ['launch.png is a directory',
   (dir) => fs.mkdirSync(path.join(dir, 'launch.png')),
   /launch\.png.*directory/],
  // Measured: above a certain image size (5.76 megapixels works, 6.76 does not) the whole splash
  // screen turns black
  ['launch.png over 4 million pixels (2001×2000)',
   (dir) => fs.writeFileSync(path.join(dir, 'launch.png'), pngHeaderOnly(2001, 2000)),
   /launch\.png.*2001×2000.*4000000 pixels/],
  ['launch.png over 4 million pixels (narrow and tall)',
   (dir) => fs.writeFileSync(path.join(dir, 'launch.png'), pngHeaderOnly(900, 4500)),
   /launch\.png.*900×4500.*4000000 pixels/],
  ['launch.storyboard is a directory',
   (dir) => fs.mkdirSync(path.join(dir, 'launch.storyboard')),
   /launch\.storyboard.*directory/],
]) {
  test(what + ': error names the file and what is wrong', () => {
    const out = generate({}, prepare);
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, /^nacre: /);
    assert.match(out.stderr, expected);
    assert.equal(fs.existsSync(path.join(out.dir, 'ios')), false, 'ios/ should not be written yet when there is an error');
  });
}
