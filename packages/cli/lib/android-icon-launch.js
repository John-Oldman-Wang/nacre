// Android app icon and splash screen: the images with conventional file names in the project root
// (icon-foreground.png, icon-background.png, icon-monochrome.png, launch.png), plus iconBackground
// and launchScreen in nacre.config.json. Used by lib/android.js.
//
// Same as iOS: "not provided" is not an error, "provided but unusable" is; file names are compared
// exactly. find first (read only), then write once all the config has been checked.
'use strict';

const fs = require('fs');
const path = require('path');
const { fail, pngSize, parseColor, readLaunchColor } = require('./common.js');

// ---- App icon ----
//
// The launcher icon is an Android adaptive icon: foreground and background layers stacked, each 108
// dp square; the launcher clips the outer ring to the manufacturer's shape (circle, rounded
// square…), showing the middle 72 dp; a centered circle of 66 dp diameter survives any shape.
// From Android 13 there can also be a monochrome layer, which the system uses, tinted by the
// wallpaper, when the user turns on "themed icons".
//
//   icon-foreground.png  foreground. Required if you want an icon
//   icon-background.png  background image. Alternatively write iconBackground (a color); with
//                        neither the background is white
//   icon-monochrome.png  monochrome image, optional
//
// Each is 432x432 pixels (108 dp at 4x), only this one size; the system scales for other screen
// densities. **No foreground means no icon**: the manifest gets no android:icon and the launcher
// shows the system default icon. iOS's single icon.png is not copied: an image filling the whole
// canvas used as the foreground gets its corners clipped; shrunk into the safe zone, it becomes a
// small picture inside a colored circle.

const LAYER_SIZE = 432;
const LAYER_USAGE = 'Each icon layer must be a ' + LAYER_SIZE + '×' + LAYER_SIZE + ' PNG (108dp at 4x); ' +
                    'keep the artwork inside the center circle ' + (LAYER_SIZE * 66 / 108) +
                    ' pixels across, the part every launcher shows';
const LAYERS = ['foreground', 'background', 'monochrome'];
const DEFAULT_ICON_BACKGROUND = [255, 255, 255];

// Names of these resources in the generated project. Users never see them and should not depend on
// them
const ICON = 'ic_launcher';
const ICON_BACKGROUND_COLOR = 'ic_launcher_background';

// Look up one PNG with a conventional file name: null if absent; an error if present but not a size
// x size PNG
function findPng(projectDir, names, file, size, usage) {
  if (!names.includes(file)) return null;
  const from = path.join(projectDir, file);
  if (fs.statSync(from).isDirectory()) fail(file + ' is a directory. ' + usage);
  const actual = pngSize(from);
  if (actual === null) fail(file + ' is not a PNG file (bad file signature). ' + usage);
  if (actual.width !== size || actual.height !== size) {
    fail(file + ' is ' + actual.width + '×' + actual.height + '. ' + usage);
  }
  return from;
}

// Find the project's icon. null if absent; otherwise { foreground, background, monochrome }, where
// background is { file } or { color: [r, g, b] }, and monochrome is null if absent
function findIcon(projectDir, config) {
  const names = fs.readdirSync(projectDir);
  const layers = {};
  for (const layer of LAYERS) {
    layers[layer] = findPng(projectDir, names, 'icon-' + layer + '.png', LAYER_SIZE, LAYER_USAGE);
  }
  const color = config.iconBackground;
  if (layers.foreground === null) {
    // Only a background or monochrome image given: it would have no effect, and people would think
    // it worked
    const extra = layers.background !== null ? 'icon-background.png'
                : layers.monochrome !== null ? 'icon-monochrome.png'
                : color !== undefined ? '"iconBackground"' : null;
    if (extra !== null) {
      fail(extra + ' needs icon-foreground.png: the foreground layer is the icon, the other layers only ' +
           'go with it. Add icon-foreground.png, or remove ' + extra);
    }
    return null;
  }
  let background = { color: DEFAULT_ICON_BACKGROUND };
  if (color !== undefined) {
    if (layers.background !== null) {
      fail('Use icon-background.png or "iconBackground" for the icon background, not both');
    }
    const rgb = parseColor(color);
    if (rgb === null) {
      fail('"iconBackground" must be one color written as #RRGGBB or #RGB, e.g. "#0A84FF"; got ' +
           JSON.stringify(color));
    }
    background = { color: rgb };
  } else if (layers.background !== null) {
    background = { file: layers.background };
  }
  return { foreground: layers.foreground, background, monochrome: layers.monochrome };
}

// ---- Splash screen ----
//
// Uses AndroidX core-splashscreen: from Android 12 the system shows a splash screen every time an
// app opens (a background color with an icon in the middle, clipped to a circle); 11 has none, and
// this library makes 11 behave the same. The template activity installs it at the start of
// onCreate; the activity theme is the Theme.Nacre.Launch written below, and after the splash screen
// it switches back to the app's theme (the one on application in the manifest).
//
//   launchScreen  background color; notation, and treating unrecognized values as absent, same as
//                 iOS (readLaunchColor in common.js)
//   launch.png    the image in the middle, 1152x1152 pixels (288 dp at 4x); only the centered
//                 circle of 768 pixels diameter shows
//
// Without launch.png the app icon is used, which is Android's default. **This library's own default
// is the system robot icon** (its Theme.SplashScreen says @android:drawable/sym_def_app_icon), so
// when there is an icon it has to be pointed to explicitly; without an icon the launcher shows that
// default icon anyway, so nothing is set. A missing background color is not set either: the library
// defaults to the system background color that follows light/dark mode.
//
// Below 12 the app icon has to be inset: from 12 the system draws the splash screen, drawing the
// adaptive icon's 108 units at 288 dp and showing the centered 192 dp circle (72 units); below 12
// the library draws it with the window background (its compat_splash_screen_no_icon_background),
// drawing the icon as an ordinary image at 288 dp, and the adaptive icon scales itself up by
// another 2/3, so only 48 units are left in the centered 192 dp circle: 1.5 times too large, and
// content toward the edge of the safe zone gets clipped. So below 12 an inset of 1/6 on each side
// puts the adaptive icon at 192 dp; from 12 (values-v31) the icon is still given directly: the
// system recognizes adaptive icons, and a wrapper would hide that. launch.png is an ordinary image
// and is the same on both.

const LAUNCH_SIZE = 1152;
const LAUNCH_USAGE = 'The launch screen image on Android must be a ' + LAUNCH_SIZE + '×' + LAUNCH_SIZE +
                     ' PNG (288dp at 4x); only the center circle ' + (LAUNCH_SIZE * 2 / 3) +
                     ' pixels across shows';

const LAUNCH_THEME = 'Theme.Nacre.Launch';
const LAUNCH_BACKGROUND = 'launch_background';
const LAUNCH_IMAGE = 'launch_image';
const LAUNCH_ICON = 'launch_icon';   // app icon on the splash screen below 12 (inset)
const LAUNCH_ICON_INSET = (100 / 6).toFixed(4) + '%';

function findLaunchScreen(projectDir, config) {
  const names = fs.readdirSync(projectDir);
  return {
    color: readLaunchColor(config),
    image: findPng(projectDir, names, 'launch.png', LAUNCH_SIZE, LAUNCH_USAGE),
  };
}

// ---- Writing ----

const hex = (rgb) => '#' + rgb.map((value) => value.toString(16).toUpperCase().padStart(2, '0')).join('');

function resources(generated, lines) {
  return ['<?xml version="1.0" encoding="utf-8"?>', '<!-- ' + generated + ' -->', '<resources>',
          ...lines.map((line) => '    ' + line), '</resources>', ''].join('\n');
}

function color(name, rgb) {
  return '<color name="' + name + '">' + hex(rgb) + '</color>';
}

// Write the icon and splash screen into res/ (res/ was just deleted, nothing from last time is
// left). appTheme is the theme switched back to after the splash screen
function write(icon, launch, resDir, appTheme, generated) {
  const dir = (name) => {
    fs.mkdirSync(path.join(resDir, name), { recursive: true });
    return path.join(resDir, name);
  };
  const colors = [];
  const nightColors = [];

  if (icon !== null) {
    const mipmap = dir('mipmap-xxxhdpi');
    fs.copyFileSync(icon.foreground, path.join(mipmap, ICON + '_foreground.png'));
    let background = '@color/' + ICON_BACKGROUND_COLOR;
    if (icon.background.file) {
      fs.copyFileSync(icon.background.file, path.join(mipmap, ICON + '_background.png'));
      background = '@mipmap/' + ICON + '_background';
    } else {
      colors.push(color(ICON_BACKGROUND_COLOR, icon.background.color));
    }
    const layers = [
      '    <background android:drawable="' + background + '" />',
      '    <foreground android:drawable="@mipmap/' + ICON + '_foreground" />',
    ];
    if (icon.monochrome !== null) {
      fs.copyFileSync(icon.monochrome, path.join(mipmap, ICON + '_monochrome.png'));
      layers.push('    <monochrome android:drawable="@mipmap/' + ICON + '_monochrome" />');
    }
    // minSdk is at least 30 and adaptive icons exist from 26, so they go in the unversioned
    // mipmap-anydpi
    fs.writeFileSync(path.join(dir('mipmap-anydpi'), ICON + '.xml'), [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- ' + generated + ' -->',
      '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">',
      ...layers,
      '</adaptive-icon>',
      '',
    ].join('\n'));
  }

  // Splash screen image: launch.png is the same on all versions; the app icon is used directly from
  // 12, and the inset one below 12 (see "Splash screen" above)
  let image = null;
  let imageV31 = null;
  if (launch.image !== null) {
    fs.copyFileSync(launch.image, path.join(dir('drawable-xxxhdpi'), LAUNCH_IMAGE + '.png'));
    image = '@drawable/' + LAUNCH_IMAGE;
  } else if (icon !== null) {
    fs.writeFileSync(path.join(dir('drawable'), LAUNCH_ICON + '.xml'), [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!-- ' + generated + ' -->',
      '<inset xmlns:android="http://schemas.android.com/apk/res/android"',
      '    android:drawable="@mipmap/' + ICON + '"',
      '    android:inset="' + LAUNCH_ICON_INSET + '" />',
      '',
    ].join('\n'));
    image = '@drawable/' + LAUNCH_ICON;
    imageV31 = '@mipmap/' + ICON;
  }

  if (launch.color !== null) {
    colors.push(color(LAUNCH_BACKGROUND, launch.color.light));
    if (launch.color.dark !== null) nightColors.push(color(LAUNCH_BACKGROUND, launch.color.dark));
  }
  const theme = (folder, picture) => {
    const items = [];
    if (launch.color !== null) items.push(['windowSplashScreenBackground', '@color/' + LAUNCH_BACKGROUND]);
    if (picture !== null) items.push(['windowSplashScreenAnimatedIcon', picture]);
    items.push(['postSplashScreenTheme', appTheme]);
    fs.writeFileSync(path.join(dir(folder), 'themes.xml'), resources(generated, [
      '<style name="' + LAUNCH_THEME + '" parent="Theme.SplashScreen">',
      ...items.map(([name, value]) => '    <item name="' + name + '">' + value + '</item>'),
      '</style>',
    ]));
  };
  theme('values', image);
  if (imageV31 !== null) theme('values-v31', imageV31);

  if (colors.length > 0) fs.writeFileSync(path.join(dir('values'), 'colors.xml'), resources(generated, colors));
  if (nightColors.length > 0) {
    fs.writeFileSync(path.join(dir('values-night'), 'colors.xml'), resources(generated, nightColors));
  }
}

module.exports = { ICON, LAUNCH_THEME, findIcon, findLaunchScreen, write };
