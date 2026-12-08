// Cases for nacre generate: the app icon.
//
//   node --test packages/cli/test/
//
// The icon uses a conventional file name, not an entry in nacre.config.json: icon.icon in the
// project root (an Icon Composer icon file, a directory) or icon.png (a 1024x1024 image). If both
// exist, icon.icon is used. Not provided means no icon: no error, no hint, no default icon.
//
// Only what the CLI writes is checked here. "Does Xcode accept this project" was measured with a
// probe project.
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
const TEMPLATE = path.join(IOS_PKG, 'template');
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
  ihdr[8] = 8;    // 8 bits per channel
  ihdr[9] = 2;    // RGB
  // Each row starts with a filter-type byte, followed by the pixels
  const pixels = zlib.deflateSync(Buffer.alloc(height * (1 + width * 3)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', pixels), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const GOOD_PNG = png(1024, 1024);
const ICON_JSON = JSON.stringify({ groups: [{ layers: [{ 'image-name': 'glyph.png', name: 'glyph' }] }] });

/** Put an Icon Composer icon file in the project root (it is a directory) */
function writeIconDocument(dir, name = 'icon.icon') {
  fs.mkdirSync(path.join(dir, name, 'Assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, name, 'icon.json'), ICON_JSON);
  fs.writeFileSync(path.join(dir, name, 'Assets', 'glyph.png'), png(8, 8));
}

/** Create an empty project and return its directory */
function project() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-cli-test-'));
  linkPlatform(dir);
  fs.writeFileSync(path.join(dir, 'nacre.config.json'), JSON.stringify(BASE));
  fs.writeFileSync(path.join(dir, 'package.json'), '{}');
  fs.writeFileSync(path.join(dir, 'main.js'), '');
  return dir;
}

/** Run generation once on a project directory */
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
  const yaml = exists('project.yml') ? fs.readFileSync(at('project.yml'), 'utf8') : '';
  return { ok, stdout, stderr, exists, read, yaml, dir };
}

/**
 * Create a project, put a few things in it, generate.
 * @param {(dir: string) => void} [prepare] put files into the project directory before generating
 */
function generate(prepare = () => {}) {
  const dir = project();
  prepare(dir);
  return run(dir);
}

/** The build setting for the icon name: one line, the value a quoted string */
const iconSetting = (yaml) => {
  const found = yaml.match(/^\s*ASSETCATALOG_COMPILER_APPICON_NAME: (.*)$/m);
  return found ? found[1] : null;
};

/** Generation printed nothing about the icon: no hint when absent, and none when present either */
function assertSilent(out) {
  assert.doesNotMatch(out.stdout + out.stderr, /icon/i);
}

/** The generated project has no icon at all, and nothing was said about it */
function assertNoIcon(out) {
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/Assets.xcassets'), false, 'there should be no asset catalog');
  assert.equal(out.exists('App/AppIcon.icon'), false, 'there should be no .icon');
  // XcodeGen's default icon name for an app is AppIcon, and the build fails when the assets don't
  // contain it (observed in practice). Without an icon it must be set explicitly to empty
  assert.equal(iconSetting(out.yaml), '""');
  assertSilent(out);
}

// ---------------------------------------------------------------- no icon provided

test('no icon: the project has no icon and the icon name is empty', () => {
  assertNoIcon(generate());
});

test('the template has no default icon', () => {
  assert.equal(fs.existsSync(path.join(TEMPLATE, 'App', 'Assets.xcassets')), false);
  const leftovers = fs.readdirSync(path.join(TEMPLATE, 'App'), { recursive: true })
    .filter((file) => /\.(png|icon|appiconset)$/.test(String(file)));
  assert.deepEqual(leftovers, []);
});

// ---------------------------------------------------------------- icon.png

test('icon.png: goes into the asset catalog of the project, icon name AppIcon', () => {
  const out = generate((dir) => fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG));
  assert.equal(out.ok, true, out.stderr);
  assert.equal(iconSetting(out.yaml), '"AppIcon"');
  // The image is copied as is, not a byte changed
  assert.deepEqual(out.read('App/Assets.xcassets/AppIcon.appiconset/icon.png'), GOOD_PNG);
  assert.equal(out.exists('App/Assets.xcassets/Contents.json'), true);
  assert.equal(out.exists('App/AppIcon.icon'), false);
  // It is the project's icon, not a JS asset: not copied into the JS/ directory of the app bundle
  assert.equal(out.exists('JS/icon.png'), false);
  assert.equal(out.exists('JS/assets/icon.png'), false);
  assertSilent(out);
});

test('icon.png: the icon set holds only this image, no appearance variants', () => {
  const out = generate((dir) => fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG));
  const contents = JSON.parse(out.read('App/Assets.xcassets/AppIcon.appiconset/Contents.json'));
  assert.deepEqual(contents.images, [
    { filename: 'icon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' },
  ]);
});

test('icon.png with an alpha channel: accepted (builds, verified)', () => {
  const withAlpha = Buffer.from(GOOD_PNG);
  withAlpha[25] = 6;   // change the color type in IHDR to RGBA. The CLI only looks at width and height, not the checksum
  const out = generate((dir) => fs.writeFileSync(path.join(dir, 'icon.png'), withAlpha));
  assert.equal(out.ok, true, out.stderr);
  assert.equal(iconSetting(out.yaml), '"AppIcon"');
});

// ---------------------------------------------------------------- icon.icon

test('icon.icon: copied whole into the project, renamed AppIcon.icon, icon name AppIcon', () => {
  const out = generate((dir) => writeIconDocument(dir));
  assert.equal(out.ok, true, out.stderr);
  assert.equal(iconSetting(out.yaml), '"AppIcon"');
  assert.equal(String(out.read('App/AppIcon.icon/icon.json')), ICON_JSON);
  assert.deepEqual(out.read('App/AppIcon.icon/Assets/glyph.png'), png(8, 8));
  // No separate asset catalog is created
  assert.equal(out.exists('App/Assets.xcassets'), false);
  assertSilent(out);
});

// ---------------------------------------------------------------- both present

test('both icon.icon and icon.png: icon.icon is used, no error, no note', () => {
  const out = generate((dir) => {
    writeIconDocument(dir);
    fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
  });
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/AppIcon.icon/icon.json'), true);
  assert.equal(out.exists('App/Assets.xcassets'), false);
  assert.equal(iconSetting(out.yaml), '"AppIcon"');
  assertSilent(out);
});

test('both present, the unused icon.png is invalid: ignored', () => {
  const out = generate((dir) => {
    writeIconDocument(dir);
    fs.writeFileSync(path.join(dir, 'icon.png'), png(512, 512));
  });
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/AppIcon.icon/icon.json'), true);
});

// ---------------------------------------------------------------- file names must match exactly
//
// The macOS file system is case-insensitive by default: asking "does icon.png exist" also says yes
// for Icon.png. So these cases really would fail on macOS.

for (const name of ['Icon.png', 'ICON.PNG', 'icon.PNG', 'icon.Png']) {
  test('file name ' + name + ' (wrong case): not recognized, treated as absent', () => {
    assertNoIcon(generate((dir) => fs.writeFileSync(path.join(dir, name), GOOD_PNG)));
  });
}

for (const name of ['Icon.icon', 'icon.Icon', 'ICON.ICON']) {
  test('file name ' + name + ' (wrong case): not recognized, treated as absent', () => {
    assertNoIcon(generate((dir) => writeIconDocument(dir, name)));
  });
}

test('Icon.icon is not recognized, the icon.png next to it is', () => {
  const out = generate((dir) => {
    writeIconDocument(dir, 'Icon.icon');
    fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
  });
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/AppIcon.icon'), false);
  assert.equal(out.exists('App/Assets.xcassets/AppIcon.appiconset/icon.png'), true);
});

for (const name of ['icon-dark.png', 'icon-tinted.png', 'favicon.png', 'AppIcon.png',
                    'icon.jpg', 'icon.png.bak', 'app.icon']) {
  test('other name ' + name + ': not recognized', () => {
    assertNoIcon(generate((dir) => fs.writeFileSync(path.join(dir, name), GOOD_PNG)));
  });
}

test('icon.png in assets/ is not the app icon: it stays a JS asset', () => {
  const out = generate((dir) => {
    fs.mkdirSync(path.join(dir, 'assets'));
    fs.writeFileSync(path.join(dir, 'assets', 'icon.png'), GOOD_PNG);
  });
  assertNoIcon(out);
  assert.equal(out.exists('JS/assets/icon.png'), true);
});

test('icon-dark.png next to icon.png: only icon.png is used, the icon set still has one image', () => {
  const out = generate((dir) => {
    fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
    fs.writeFileSync(path.join(dir, 'icon-dark.png'), GOOD_PNG);
    fs.writeFileSync(path.join(dir, 'icon-tinted.png'), GOOD_PNG);
  });
  assert.equal(out.ok, true, out.stderr);
  const set = 'App/Assets.xcassets/AppIcon.appiconset';
  assert.equal(JSON.parse(out.read(set + '/Contents.json')).images.length, 1);
  assert.deepEqual(fs.readdirSync(path.join(out.dir, 'ios', set)).sort(), ['Contents.json', 'icon.png']);
});

// ---------------------------------------------------------------- regenerating

test('icon.png removed before generating again: no icon left in the project', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
  assert.equal(run(dir).exists('App/Assets.xcassets/AppIcon.appiconset/icon.png'), true);
  fs.rmSync(path.join(dir, 'icon.png'));
  assertNoIcon(run(dir));
});

test('switching from icon.png to icon.icon and generating again: only the .icon is left', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
  run(dir);
  fs.rmSync(path.join(dir, 'icon.png'));
  writeIconDocument(dir);
  const out = run(dir);
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/AppIcon.icon/icon.json'), true);
  assert.equal(out.exists('App/Assets.xcassets'), false);
});

test('switching from icon.icon to icon.png and generating again: only the image in the asset catalog is left', () => {
  const dir = project();
  writeIconDocument(dir);
  run(dir);
  fs.rmSync(path.join(dir, 'icon.icon'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
  const out = run(dir);
  assert.equal(out.ok, true, out.stderr);
  assert.equal(out.exists('App/AppIcon.icon'), false);
  assert.equal(out.exists('App/Assets.xcassets/AppIcon.appiconset/icon.png'), true);
});

// ---------------------------------------------------------------- provided, but the file has a
// problem
//
// "Not provided" is not an error; "provided but unusable" is. Without blocking it, an image of the
// wrong size fails the build with a message that does not reveal the cause, and an icon.icon
// written as a plain file builds fine and silently has no icon (both observed in practice).

for (const [what, prepare, expected] of [
  ['icon.png is 512×512',
   (dir) => fs.writeFileSync(path.join(dir, 'icon.png'), png(512, 512)),
   /icon\.png.*512×512.*1024×1024/],
  ['icon.png is 2048×2048',
   (dir) => fs.writeFileSync(path.join(dir, 'icon.png'), png(2048, 2048)),
   /icon\.png.*2048×2048.*1024×1024/],
  ['icon.png is not square (1024×512)',
   (dir) => fs.writeFileSync(path.join(dir, 'icon.png'), png(1024, 512)),
   /icon\.png.*1024×512.*1024×1024/],
  ['icon.png is actually a JPEG',
   (dir) => fs.writeFileSync(path.join(dir, 'icon.png'),
                             Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46])),
   /icon\.png.*PNG/],
  ['icon.png is empty',
   (dir) => fs.writeFileSync(path.join(dir, 'icon.png'), ''),
   /icon\.png.*PNG/],
  ['icon.png is a directory',
   (dir) => fs.mkdirSync(path.join(dir, 'icon.png')),
   /icon\.png.*directory/],
  ['icon.icon is a regular file',
   (dir) => fs.writeFileSync(path.join(dir, 'icon.icon'), GOOD_PNG),
   /icon\.icon.*directory/],
  ['icon.icon has no icon.json',
   (dir) => fs.mkdirSync(path.join(dir, 'icon.icon', 'Assets'), { recursive: true }),
   /icon\.icon.*icon\.json/],
  ['both present, the icon.icon in use is invalid',
   (dir) => {
     fs.writeFileSync(path.join(dir, 'icon.icon'), 'x');
     fs.writeFileSync(path.join(dir, 'icon.png'), GOOD_PNG);
   },
   /icon\.icon/],
]) {
  test(what + ': error names the file and what is wrong', () => {
    const out = generate(prepare);
    assert.equal(out.ok, false, 'expected an error, but generation succeeded');
    assert.match(out.stderr, /^nacre: /);
    assert.match(out.stderr, expected);
    // Stop before touching any file
    assert.equal(fs.existsSync(path.join(out.dir, 'ios')), false, 'ios/ should not be written yet when there is an error');
  });
}
