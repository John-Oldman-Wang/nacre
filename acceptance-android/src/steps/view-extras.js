// More on View, ImageView, Drawable and Typeface: layout and text direction (right to left),
// filtering touches when another window covers the view, marking content sensitive (Android 15 and
// later), letting a disabled view still be clicked (Android 12 and later), keeping the system's
// back gesture off part of a view, clipping a view's drawing to a rectangle, playing the system's
// sound effects; ImageView's baseline; Drawable's color filter; auto-mirroring on BitmapDrawable,
// RippleDrawable and AnimatedImageDrawable; BitmapDrawable's gravity and anti-aliasing;
// RippleDrawable's effect color (Android 12 and later); and Typeface.createFromFile.
//
// Following the general rules for binding classes: everything here except playSoundEffect() and
// createFromFile() is state (JS is the source of truth, read back as written, writable while free,
// set on the native side once attached). A misspelled enum name logs a warning and leaves the value
// unchanged; a wrong type throws TypeError; a negative size throws RangeError. Members that only
// exist from a later Android are missing on older systems.
//
// Effects verified on the device: layoutDirection (the order of a horizontal LinearLayout's
// children), allowClickWhenDisabled (a real tap), clipBounds and Drawable.colorFilter (screen pixels
// through the test server), ImageView.baseline and baselineAlignBottom (where a baseline-aligned row
// puts the image), Typeface.createFromFile (the same size as the same font from assets). The others
// (text direction, touches under overlays, sensitive content, gesture exclusion, sound effects,
// mirroring, gravity, anti-aliasing, effect color) are only checked to be accepted by the native
// side.
import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Runs fn and collects the warnings logged meanwhile (the first argument of console.warn), joined
 * with ' | '; an empty string if there were none
 * @param {() => unknown} fn
 */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() is true, for at most ms milliseconds. true if it became true
 * @param {() => boolean} fn @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/**
 * The screen pixel at (fx, fy), fractions of the screen's width and height: "r,g,b", or null if the
 * test server can't tell
 * @param {number} fx @param {number} fy
 */
async function pixel(fx, fy) {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/pixel?fx=' + fx + '&fy=' + fy);
    if (!res.ok) return null;
    const p = /** @type {{ r: number, g: number, b: number }} */ (await res.json());
    return [p.r, p.g, p.b].join(',');
  } catch {
    return null;
  }
}

/**
 * The warning for a misspelled enum name
 * @param {string} what @param {string} value @param {string[]} names
 */
const misspelled = (what, value, names) =>
  '[Nacre] ' + what + ' has no value ' + JSON.stringify(value) + '; expected one of: ' + names.join(' / ') + ', ignored';

/** @param {{ frame: { x: number, y: number, width: number, height: number } | null }} v */
const frameOf = (v) => v.frame ?? { x: NaN, y: NaN, width: NaN, height: NaN };

/** @param {import("../main.js").StepContext} ctx */
export async function stepViewExtras(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  const sdk = Build.VERSION.SDK_INT;
  const v = new View();
  const any = /** @type {any} */ (v);

  // ===== Layout and text direction =====
  assert('layoutDirection 默认 inherit', v.layoutDirection, 'inherit');
  v.layoutDirection = 'rtl';
  assert('layoutDirection 写 rtl 读回', v.layoutDirection, 'rtl');
  assert('layoutDirection 写错：打警告',
         warnings(() => { any.layoutDirection = 'right'; }),
         misspelled('layoutDirection', 'right', ['ltr', 'rtl', 'inherit', 'locale']));
  assert('写错之后 layoutDirection 不变', v.layoutDirection, 'rtl');
  const textDirections = ['inherit', 'firstStrong', 'anyRtl', 'ltr', 'rtl', 'locale', 'firstStrongLtr', 'firstStrongRtl'];
  assert('View 的 textDirection 默认 inherit', v.textDirection, 'inherit');
  assert('TextView 的 textDirection 默认 inherit', new TextView().textDirection, 'inherit');
  v.textDirection = 'anyRtl';
  assert('textDirection 写 anyRtl 读回', v.textDirection, 'anyRtl');
  assert('textDirection 写错：打警告',
         warnings(() => { any.textDirection = 'auto'; }), misspelled('textDirection', 'auto', textDirections));

  // ===== Touches under overlays, sensitive content, clicking while disabled =====
  assert('filterTouchesWhenObscured 默认 false', v.filterTouchesWhenObscured, false);
  any.filterTouchesWhenObscured = 1;
  assert('filterTouchesWhenObscured = 1 转成 true', v.filterTouchesWhenObscured, true);
  assert('Android 15 起有 contentSensitivity', 'contentSensitivity' in v, sdk >= 35);
  if ('contentSensitivity' in v) {
    assert('contentSensitivity 默认 auto', v.contentSensitivity, 'auto');
    v.contentSensitivity = 'sensitive';
    assert('contentSensitivity 写 sensitive 读回', v.contentSensitivity, 'sensitive');
    assert('contentSensitivity 写错：打警告',
           warnings(() => { any.contentSensitivity = 'secret'; }),
           misspelled('contentSensitivity', 'secret', ['auto', 'sensitive', 'notSensitive']));
  }
  assert('Android 12 起有 allowClickWhenDisabled', 'allowClickWhenDisabled' in v, sdk >= 31);
  if ('allowClickWhenDisabled' in v) {
    assert('allowClickWhenDisabled 默认 false', v.allowClickWhenDisabled, false);
  }

  // ===== Keeping the back gesture off part of the view =====
  assert('systemGestureExclusionRects 默认是空数组', JSON.stringify(v.systemGestureExclusionRects), '[]');
  assert('systemGestureExclusionRects 读出来是冻结的', Object.isFrozen(v.systemGestureExclusionRects), true);
  v.systemGestureExclusionRects = [{ x: 0, y: 10, width: 40, height: 200 }];
  assert('systemGestureExclusionRects 写了读回', JSON.stringify(v.systemGestureExclusionRects),
         '[{"x":0,"y":10,"width":40,"height":200}]');
  assert('读回的每个矩形也是冻结的', Object.isFrozen(v.systemGestureExclusionRects[0]), true);
  assert('systemGestureExclusionRects 写的不是数组抛 TypeError',
         thrown(() => { any.systemGestureExclusionRects = { x: 0, y: 0, width: 1, height: 1 }; }), 'TypeError');
  assert('systemGestureExclusionRects 里的矩形少一项抛 TypeError',
         thrown(() => { any.systemGestureExclusionRects = [{ x: 0, y: 0, width: 1 }]; }), 'TypeError');
  assert('systemGestureExclusionRects 里的宽是负数抛 RangeError',
         thrown(() => { v.systemGestureExclusionRects = [{ x: 0, y: 0, width: -1, height: 1 }]; }), 'RangeError');
  assert('写错之后 systemGestureExclusionRects 不变', v.systemGestureExclusionRects.length, 1);

  // ===== Clipping the drawing to a rectangle =====
  assert('clipBounds 默认 null', v.clipBounds, null);
  v.clipBounds = { x: 1, y: 2, width: 30, height: 40 };
  assert('clipBounds 写了读回', JSON.stringify(v.clipBounds), '{"x":1,"y":2,"width":30,"height":40}');
  assert('clipBounds 读出来是冻结的', Object.isFrozen(v.clipBounds), true);
  assert('clipBounds 的高是负数抛 RangeError',
         thrown(() => { v.clipBounds = { x: 0, y: 0, width: 1, height: -1 }; }), 'RangeError');
  assert('clipBounds 写数抛 TypeError', thrown(() => { any.clipBounds = 5; }), 'TypeError');
  v.clipBounds = null;
  assert('clipBounds = null 不裁', v.clipBounds, null);

  // ===== Sound effects =====
  assert('自由的视图 playSoundEffect 抛 InvalidStateError', thrown(() => v.playSoundEffect('click')), 'InvalidStateError');
  assert('playSoundEffect() 没参数抛 TypeError', thrown(() => any.playSoundEffect()), 'TypeError');
  assert('playSoundEffect 名字写错抛 TypeError', thrown(() => any.playSoundEffect('beep')), 'TypeError');

  // ===== ImageView's baseline =====
  const image = new ImageView();
  assert('ImageView 的 baseline 默认 null', image.baseline, null);
  image.baseline = 10;
  assert('ImageView 的 baseline 写 10 读回', image.baseline, 10);
  assert('ImageView 的 baseline 写负数抛 RangeError', thrown(() => { image.baseline = -1; }), 'RangeError');
  assert('ImageView 的 baseline 写 abc 抛 TypeError', thrown(() => { /** @type {any} */ (image).baseline = 'abc'; }), 'TypeError');
  assert('baselineAlignBottom 默认 false', image.baselineAlignBottom, false);

  // ===== Drawable: color filter, auto-mirroring; BitmapDrawable; RippleDrawable =====
  const red = new ColorDrawable('#ff0000');
  const anyRed = /** @type {any} */ (red);
  assert('Drawable 的 colorFilter 默认 null', red.colorFilter, null);
  red.colorFilter = { color: '#00ff00' };
  assert('colorFilter 读回补上了 mode（srcAtop）', JSON.stringify(red.colorFilter), '{"color":"#00ff00","mode":"srcAtop"}');
  assert('colorFilter 读出来是冻结的', Object.isFrozen(red.colorFilter), true);
  assert('colorFilter 写数抛 TypeError', thrown(() => { anyRed.colorFilter = 5; }), 'TypeError');
  assert('colorFilter 的 mode 写错：打警告',
         warnings(() => { anyRed.colorFilter = { color: '#0000ff', mode: 'paint' }; }) !== '', true);
  assert('写错之后 colorFilter 不变', red.colorFilter?.color, '#00ff00');
  red.colorFilter = null;
  assert('colorFilter = null 去掉', red.colorFilter, null);

  assert('ColorDrawable 上没有 isAutoMirrored', 'isAutoMirrored' in red, false);
  assert('GradientDrawable 上没有 isAutoMirrored', 'isAutoMirrored' in new GradientDrawable(), false);
  const bitmap = await AImageDecoder.decodeBitmap('images/halves.png');
  const bd = new BitmapDrawable(bitmap);
  const anyBd = /** @type {any} */ (bd);
  assert('BitmapDrawable 的 isAutoMirrored 默认 false', bd.isAutoMirrored, false);
  bd.isAutoMirrored = true;
  assert('BitmapDrawable 的 isAutoMirrored 写 true 读回', bd.isAutoMirrored, true);
  const ripple = new RippleDrawable('#00000040');
  assert('RippleDrawable 的 isAutoMirrored 默认 false', ripple.isAutoMirrored, false);
  ripple.isAutoMirrored = true;
  assert('RippleDrawable 的 isAutoMirrored 写 true 读回', ripple.isAutoMirrored, true);
  const animated = await AImageDecoder.decodeDrawable('images/spin.gif');
  assert('AnimatedImageDrawable 的 isAutoMirrored 默认 false', animated.isAutoMirrored, false);
  animated.isAutoMirrored = true;
  assert('AnimatedImageDrawable 的 isAutoMirrored 写 true 读回', animated.isAutoMirrored, true);

  assert('BitmapDrawable 的 gravity 默认铺满', JSON.stringify(bd.gravity), '["fillHorizontal","fillVertical"]');
  bd.gravity = ['centerHorizontal', 'bottom'];
  assert('BitmapDrawable 的 gravity 写了读回', JSON.stringify(bd.gravity), '["centerHorizontal","bottom"]');
  assert('BitmapDrawable 的 gravity 读出来是冻结的', Object.isFrozen(bd.gravity), true);
  assert('BitmapDrawable 的 gravity 写错名字：打警告，不变',
         warnings(() => { anyBd.gravity = ['middle']; }) !== '' && bd.gravity[0] === 'centerHorizontal', true);
  assert('BitmapDrawable 的 gravity 一个方向写两个：打警告，不变',
         warnings(() => { bd.gravity = ['left', 'right']; }) !== '' && bd.gravity[0] === 'centerHorizontal', true);
  assert('BitmapDrawable 的 gravity 写字符串抛 TypeError', thrown(() => { anyBd.gravity = 'center'; }), 'TypeError');
  assert('BitmapDrawable 的 isAntiAlias 默认 false', bd.isAntiAlias, false);
  bd.isAntiAlias = true;
  assert('BitmapDrawable 的 isAntiAlias 写 true 读回', bd.isAntiAlias, true);

  assert('Android 12 起 RippleDrawable 有 effectColor', 'effectColor' in ripple, sdk >= 31);
  if ('effectColor' in ripple) {
    assert('effectColor 默认 #ffffff8d', ripple.effectColor, '#ffffff8d');
    ripple.effectColor = '#ff000080';
    assert('effectColor 写了原样读回', ripple.effectColor, '#ff000080');
    assert('effectColor 写错：打警告，不变',
           warnings(() => { ripple.effectColor = '#GGG'; }) !== '' && ripple.effectColor === '#ff000080', true);
  }

  // ===== Typeface.createFromFile =====
  const fs = application.fileSystem;
  const fontPath = fs.files + '/acceptance-tall.ttf';
  // A run that stopped halfway may have left the copy behind
  if (await fs.exists(fontPath)) await fs.remove(fontPath);
  await fs.copy(fs.assets + '/fonts/tall.ttf', fontPath);
  const fromFile = Typeface.createFromFile(fontPath);
  assert('createFromFile 读 files 里的字体', fromFile instanceof Typeface, true);
  assert('createFromFile 相对路径抛 TypeError', thrown(() => Typeface.createFromFile('fonts/tall.ttf')), 'TypeError');
  assert('createFromFile 文件不存在：Java 的异常带类名',
         thrown(() => Typeface.createFromFile(fs.files + '/missing.ttf')), 'RuntimeException');
  assert('createFromFile() 没参数抛 TypeError', thrown(() => /** @type {any} */ (Typeface).createFromFile()), 'TypeError');

  // ===== Attach =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  screen.paddingTop = 160;
  activity.contentView = screen;

  // layoutDirection: a horizontal row lays its children out from the right
  const row = new LinearLayout();
  const first = new View();
  first.layout = { width: 50, height: 20 };
  const second = new View();
  second.layout = { width: 50, height: 20 };
  row.addView(first);
  row.addView(second);
  screen.addView(row);
  await sleep(400);
  assert('默认（跟着系统，从左到右）：第一个在左边', frameOf(first).x < frameOf(second).x, true);
  row.layoutDirection = 'rtl';
  await sleep(400);
  assert('layoutDirection = rtl：第一个在右边', frameOf(first).x > frameOf(second).x, true);
  row.layoutDirection = 'ltr';
  screen.layoutDirection = 'rtl';
  await sleep(400);
  assert('自己写 ltr，不跟父视图的 rtl', frameOf(first).x < frameOf(second).x, true);
  row.layoutDirection = 'inherit';
  await sleep(400);
  assert('写 inherit：跟着父视图的 rtl', frameOf(first).x > frameOf(second).x, true);
  screen.layoutDirection = 'inherit';
  row.textDirection = 'rtl';
  row.filterTouchesWhenObscured = true;
  if ('contentSensitivity' in row) row.contentSensitivity = 'sensitive';
  row.systemGestureExclusionRects = [{ x: 0, y: 0, width: 50, height: 20 }];
  await sleep(200);
  assert('挂着时写文字方向、遮挡、敏感、手势让位不抛', row.textDirection, 'rtl');
  assert('挂着的视图 playSoundEffect 不抛，返回 undefined', row.playSoundEffect('click'), undefined);
  if (sdk >= 31) row.playSoundEffect('navigationRepeatDown');
  screen.removeView(row);

  // allowClickWhenDisabled: a disabled view still gets the click
  if ('allowClickWhenDisabled' in v) {
    const button = new TextView();
    button.text = '禁用也能点';
    button.textSize = 24;
    button.isEnabled = false;
    button.allowClickWhenDisabled = true;
    let clicks = 0;
    button.addEventListener('click', () => { clicks++; });
    screen.addView(button);
    await sleep(400);
    request('tap 禁用也能点');
    assert('allowClickWhenDisabled：不可用的视图也收到 click', await waitFor(() => clicks > 0, 10000), true);
    screen.removeView(button);
  }

  // ImageView's baseline: a baseline-aligned row moves the image so its baseline meets the text's
  const line = new LinearLayout();
  const label = new TextView();
  label.text = 'Mg';
  label.textSize = 30;
  const icon = new ImageView();
  icon.drawable = new ColorDrawable('#0000ff');
  icon.layout = { width: 20, height: 20 };
  line.addView(label);
  line.addView(icon);
  screen.addView(line);
  await sleep(400);
  assert('没写 baseline：图贴着顶（不参与基线对齐）', frameOf(icon).y, 0);
  icon.baseline = 8;
  await sleep(400);
  const textBaseline = frameOf(label).y + (label.baseline ?? NaN);
  assert('baseline = 8：图的顶边在文字基线上方 8 dp', Math.abs(frameOf(icon).y + 8 - textBaseline) <= 1, true);
  icon.baseline = null;
  icon.baselineAlignBottom = true;
  await sleep(400);
  const textBaseline2 = frameOf(label).y + (label.baseline ?? NaN);
  assert('baselineAlignBottom：图的底边落在文字基线上',
         Math.abs(frameOf(icon).y + 20 - textBaseline2) <= 1, true);
  screen.removeView(line);

  // Typeface.createFromFile: the same size as the same font from assets
  const fromAssets = new TextView();
  fromAssets.text = 'Mg';
  fromAssets.typeface = Typeface.createFromAsset('fonts/tall.ttf');
  const fromFiles = new TextView();
  fromFiles.text = 'Mg';
  fromFiles.typeface = fromFile;
  const plainText = new TextView();
  plainText.text = 'Mg';
  screen.addView(fromAssets);
  screen.addView(fromFiles);
  screen.addView(plainText);
  await sleep(400);
  assert('createFromFile 的字体和 createFromAsset 的排出来一样高', frameOf(fromFiles).height, frameOf(fromAssets).height);
  assert('和默认字体不一样高（字体真的换了）', frameOf(fromFiles).height !== frameOf(plainText).height, true);

  // clipBounds and Drawable.colorFilter: screen pixels
  const canvas = new View();
  const paint = new ColorDrawable('#ff0000');
  canvas.background = paint;
  activity.contentView = canvas;
  await sleep(600);
  assert('整屏是红的', await pixel(0.75, 0.5), '255,0,0');
  const width = frameOf(canvas).width;
  canvas.clipBounds = { x: 0, y: 0, width: width / 2, height: frameOf(canvas).height };
  await sleep(600);
  assert('clipBounds 裁掉右半边：左边还是红的', await pixel(0.25, 0.5), '255,0,0');
  assert('clipBounds 裁掉右半边：右边不是红的', (await pixel(0.75, 0.5)) !== '255,0,0', true);
  canvas.clipBounds = null;
  paint.colorFilter = { color: '#00ff00', mode: 'srcIn' };
  await sleep(600);
  assert('colorFilter 把红色染成绿色', await pixel(0.75, 0.5), '0,255,0');
  paint.colorFilter = null;
  await sleep(600);
  assert('colorFilter = null 回到红色', await pixel(0.75, 0.5), '255,0,0');
  activity.contentView = null;
  await fs.remove(fontPath);
}
