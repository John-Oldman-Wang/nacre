// Text layout on TextView: line breaking (breakStrategy), hyphenation, justification, CJK line
// breaking (lineBreakStyle, lineBreakWordStyle; Android 13 and later), the text's languages
// (textLocales), how many times a marquee scrolls, horizontal scaling, line height and font metrics
// (isElegantTextHeight, isFallbackLineSpacing; four more from Android 15), selecting all on focus,
// the cursor and the selection handles; and the keyboard's languages on EditText (imeHintLocales).
//
// Following the general rules for binding classes: all of these are state, JS is the source of
// truth, what is written is read back, they can be written while free and are set on the native
// side only once attached. A misspelled enum name logs a warning and leaves the value unchanged; a
// misspelled language tag does the same (like a color). Members that only exist from a later
// Android are missing on older systems; enum names that only exist from a later Android are
// "misspelled" on older systems.
//
// Effects verified on the device: textScaleX (the measured width), selectAllOnFocus (the selection
// after focus()). The others are only checked to be accepted by the native side: how text breaks,
// hyphenates and is justified, which glyphs a language picks, and how the cursor and handles look
// are for a person to look at.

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

/** @param {View} v */
const frameWidth = (v) => { const f = v.frame; return f === null ? null : f.width; };

/**
 * The warning for a misspelled enum name
 * @param {string} what @param {string} value @param {string[]} names
 */
const misspelled = (what, value, names) =>
  '[Nacre] ' + what + ' has no value ' + JSON.stringify(value) + '; expected one of: ' + names.join(' / ') + ', ignored';

/** @param {import("../main.js").StepContext} ctx */
export async function stepTextLayout(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  const sdk = Build.VERSION.SDK_INT;
  const tv = new TextView();
  const any = /** @type {any} */ (tv);

  // ===== Line breaking, hyphenation, justification =====
  // Measured: without the system's default style TextView starts with simple too (Java's documented
  // highQuality comes from that style)
  assert('TextView 的 breakStrategy 默认 simple（实测）', tv.breakStrategy, 'simple');
  assert('EditText 的 breakStrategy 默认 simple', new EditText().breakStrategy, 'simple');
  tv.breakStrategy = 'balanced';
  assert('breakStrategy 写 balanced 读回', tv.breakStrategy, 'balanced');
  assert('breakStrategy 写错：打警告',
         warnings(() => { any.breakStrategy = 'fast'; }),
         misspelled('breakStrategy', 'fast', ['simple', 'highQuality', 'balanced']));
  assert('写错之后 breakStrategy 不变', tv.breakStrategy, 'balanced');

  assert('hyphenationFrequency 默认 none', tv.hyphenationFrequency, 'none');
  tv.hyphenationFrequency = 'full';
  assert('hyphenationFrequency 写 full 读回', tv.hyphenationFrequency, 'full');
  const hyphenations = ['none', 'normal', 'full'].concat(sdk >= 33 ? ['normalFast', 'fullFast'] : []);
  assert('hyphenationFrequency 写错：打警告',
         warnings(() => { any.hyphenationFrequency = 'always'; }), misspelled('hyphenationFrequency', 'always', hyphenations));
  if (sdk >= 33) {
    tv.hyphenationFrequency = 'fullFast';
    assert('Android 13 起 hyphenationFrequency 能写 fullFast', tv.hyphenationFrequency, 'fullFast');
  }

  assert('justificationMode 默认 none', tv.justificationMode, 'none');
  tv.justificationMode = 'interWord';
  assert('justificationMode 写 interWord 读回', tv.justificationMode, 'interWord');
  const justifications = ['none', 'interWord'].concat(sdk >= 35 ? ['interCharacter'] : []);
  assert('justificationMode 写错：打警告',
         warnings(() => { any.justificationMode = 'full'; }), misspelled('justificationMode', 'full', justifications));
  if (sdk >= 35) {
    tv.justificationMode = 'interCharacter';
    assert('Android 15 起 justificationMode 能写 interCharacter', tv.justificationMode, 'interCharacter');
  }

  // ===== CJK line breaking (Android 13 and later) =====
  assert('Android 13 起有 lineBreakStyle', 'lineBreakStyle' in tv, sdk >= 33);
  assert('Android 13 起有 lineBreakWordStyle', 'lineBreakWordStyle' in tv, sdk >= 33);
  if ('lineBreakStyle' in tv) {
    assert('lineBreakStyle 默认 none', tv.lineBreakStyle, 'none');
    tv.lineBreakStyle = 'strict';
    assert('lineBreakStyle 写 strict 读回', tv.lineBreakStyle, 'strict');
    const styles = ['none', 'loose', 'normal', 'strict'].concat(sdk >= 35 ? ['noBreak', 'auto'] : []);
    assert('lineBreakStyle 写错：打警告',
           warnings(() => { any.lineBreakStyle = 'tight'; }), misspelled('lineBreakStyle', 'tight', styles));
    assert('lineBreakStyle 不收 unspecified（没有值是默认的 none）',
           warnings(() => { any.lineBreakStyle = 'unspecified'; }), misspelled('lineBreakStyle', 'unspecified', styles));
    assert('写错之后 lineBreakStyle 不变', tv.lineBreakStyle, 'strict');

    assert('lineBreakWordStyle 默认 none', tv.lineBreakWordStyle, 'none');
    tv.lineBreakWordStyle = 'phrase';
    assert('lineBreakWordStyle 写 phrase 读回', tv.lineBreakWordStyle, 'phrase');
    const wordStyles = ['none', 'phrase'].concat(sdk >= 35 ? ['auto'] : []);
    assert('lineBreakWordStyle 写错：打警告',
           warnings(() => { any.lineBreakWordStyle = 'word'; }), misspelled('lineBreakWordStyle', 'word', wordStyles));
  }

  // ===== The text's languages =====
  assert('textLocales 默认 null（跟着系统）', tv.textLocales, null);
  tv.textLocales = ['ja-JP', 'en'];
  assert('textLocales 写两种语言，原样读回', JSON.stringify(tv.textLocales), '["ja-JP","en"]');
  assert('textLocales 读出来是冻结的', Object.isFrozen(tv.textLocales), true);
  assert('textLocales 写字符串（不是数组）抛 TypeError', thrown(() => { any.textLocales = 'ja-JP'; }), 'TypeError');
  assert('textLocales 写空数组抛 RangeError', thrown(() => { tv.textLocales = []; }), 'RangeError');
  assert('textLocales 里有写错的语言：打警告',
         warnings(() => { tv.textLocales = ['zh-Hant', 'ja_JP!']; }),
         '[Nacre] textLocales: "ja_JP!" is not a well-formed language tag, ignored');
  assert('写错之后 textLocales 不变', JSON.stringify(tv.textLocales), '["ja-JP","en"]');
  tv.textLocales = null;
  assert('textLocales = null 回到跟着系统', tv.textLocales, null);
  tv.textLocales = ['zh-Hant-TW'];

  // ===== Marquee, horizontal scaling =====
  assert('marqueeRepeatLimit 默认 3', tv.marqueeRepeatLimit, 3);
  tv.marqueeRepeatLimit = Infinity;
  assert('marqueeRepeatLimit 写 Infinity（一直滚）读回', tv.marqueeRepeatLimit, Infinity);
  any.marqueeRepeatLimit = '2.7';
  assert('marqueeRepeatLimit 写 "2.7" 向零取整成 2', tv.marqueeRepeatLimit, 2);
  assert('marqueeRepeatLimit 写负数抛 RangeError', thrown(() => { tv.marqueeRepeatLimit = -1; }), 'RangeError');
  assert('marqueeRepeatLimit 写 NaN 抛 TypeError', thrown(() => { tv.marqueeRepeatLimit = NaN; }), 'TypeError');

  assert('textScaleX 默认 1', tv.textScaleX, 1);
  any.textScaleX = '1.5';
  assert('textScaleX 写 "1.5" 转成 1.5', tv.textScaleX, 1.5);
  assert('textScaleX 写 abc 抛 TypeError', thrown(() => { any.textScaleX = 'abc'; }), 'TypeError');

  // ===== Line height and font metrics =====
  // Android 15 and later: true for Apps targeting 15 or later (measured true on the phone); 11–14: false
  assert('isElegantTextHeight 默认：Android 15 起是 true，更老的是 false', tv.isElegantTextHeight, sdk >= 35);
  tv.isElegantTextHeight = false;
  assert('isElegantTextHeight 写 false 读回', tv.isElegantTextHeight, false);
  assert('isFallbackLineSpacing 默认 true', tv.isFallbackLineSpacing, true);
  any.isFallbackLineSpacing = 0;
  assert('isFallbackLineSpacing = 0 转成 false', tv.isFallbackLineSpacing, false);

  for (const name of ['useBoundsForWidth', 'shiftDrawingOffsetForStartOverhang',
                      'isLocalePreferredLineHeightForMinimumUsed', 'minimumFontMetrics']) {
    assert('Android 15 起有 ' + name, name in tv, sdk >= 35);
  }
  if ('useBoundsForWidth' in tv) {
    assert('useBoundsForWidth 默认 true（实测）', tv.useBoundsForWidth, true);
    tv.useBoundsForWidth = false;
    assert('useBoundsForWidth 写 false 读回', tv.useBoundsForWidth, false);
    assert('shiftDrawingOffsetForStartOverhang 默认 false', tv.shiftDrawingOffsetForStartOverhang, false);
    tv.shiftDrawingOffsetForStartOverhang = true;
    assert('shiftDrawingOffsetForStartOverhang 写 true 读回', tv.shiftDrawingOffsetForStartOverhang, true);
    assert('TextView 的 isLocalePreferredLineHeightForMinimumUsed 默认 false（实测）', tv.isLocalePreferredLineHeightForMinimumUsed, false);
    assert('EditText 的 isLocalePreferredLineHeightForMinimumUsed 默认 true（实测）',
           new EditText().isLocalePreferredLineHeightForMinimumUsed, true);
    tv.isLocalePreferredLineHeightForMinimumUsed = true;
    assert('isLocalePreferredLineHeightForMinimumUsed 写 true 读回', tv.isLocalePreferredLineHeightForMinimumUsed, true);

    assert('minimumFontMetrics 默认 null', tv.minimumFontMetrics, null);
    tv.minimumFontMetrics = { ascent: -12, descent: 4, top: -14, bottom: 5, leading: 0 };
    assert('minimumFontMetrics 写了读回', JSON.stringify(tv.minimumFontMetrics),
           '{"ascent":-12,"descent":4,"top":-14,"bottom":5,"leading":0}');
    assert('minimumFontMetrics 读出来是冻结的', Object.isFrozen(tv.minimumFontMetrics), true);
    assert('minimumFontMetrics 少一项抛 TypeError',
           thrown(() => { any.minimumFontMetrics = { ascent: -12, descent: 4, top: -14, bottom: 5 }; }), 'TypeError');
    assert('minimumFontMetrics 有一项是 NaN 抛 TypeError',
           thrown(() => { tv.minimumFontMetrics = { ascent: NaN, descent: 4, top: -14, bottom: 5, leading: 0 }; }), 'TypeError');
    assert('minimumFontMetrics 写数抛 TypeError', thrown(() => { any.minimumFontMetrics = 5; }), 'TypeError');
  }

  // ===== Selecting all on focus, the cursor and the handles =====
  assert('selectAllOnFocus 默认 false', tv.selectAllOnFocus, false);
  for (const name of ['textCursorDrawable', 'textSelectHandle', 'textSelectHandleLeft', 'textSelectHandleRight']) {
    assert(name + ' 默认 null（主题自带的）', any[name], null);
    any[name] = new ColorDrawable('#ff0000');
    assert(name + ' 写一个 Drawable 读回', any[name] instanceof ColorDrawable, true);
    assert(name + ' 写不是 Drawable 的抛 TypeError', thrown(() => { any[name] = '#ff0000'; }), 'TypeError');
  }

  // ===== The keyboard's languages (EditText) =====
  const field = new EditText();
  const anyField = /** @type {any} */ (field);
  assert('imeHintLocales 默认 null', field.imeHintLocales, null);
  field.imeHintLocales = ['fr-FR'];
  assert('imeHintLocales 写了原样读回', JSON.stringify(field.imeHintLocales), '["fr-FR"]');
  assert('imeHintLocales 写空数组抛 RangeError', thrown(() => { field.imeHintLocales = []; }), 'RangeError');
  assert('imeHintLocales 有写错的语言：打警告',
         warnings(() => { anyField.imeHintLocales = ['--']; }), '[Nacre] imeHintLocales: "--" is not a well-formed language tag, ignored');
  assert('TextView 上没有 imeHintLocales', 'imeHintLocales' in tv, false);

  // ===== Attach: native accepts everything written =====
  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  screen.paddingTop = 160;
  activity.contentView = screen;
  tv.text = '標準 Mg';
  screen.addView(tv);
  await sleep(400);
  assert('挂上之后排出来了', (frameWidth(tv) ?? 0) > 0, true);
  // Written while attached: set on native right away
  tv.breakStrategy = 'simple';
  tv.hyphenationFrequency = 'normal';
  tv.justificationMode = 'none';
  tv.textLocales = ['en-US'];
  tv.marqueeRepeatLimit = 1;
  if ('minimumFontMetrics' in tv) tv.minimumFontMetrics = null;
  tv.textCursorDrawable = null;
  tv.textSelectHandle = null;
  assert('挂着时写各项不抛', tv.breakStrategy + ',' + tv.textCursorDrawable, 'simple,null');

  // textScaleX: twice as wide
  const row = new LinearLayout();
  const plain = new TextView();
  plain.text = 'MMMMMMMM';
  const wide = new TextView();
  wide.text = 'MMMMMMMM';
  wide.textScaleX = 2;
  row.addView(plain);
  row.addView(wide);
  screen.addView(row);
  await sleep(400);
  const plainWidth = frameWidth(plain) ?? 0;
  const wideWidth = frameWidth(wide) ?? 0;
  console.log('  实测：textScaleX 1 宽 ' + plainWidth + ' dp，2 宽 ' + wideWidth + ' dp');
  // Not exactly twice: each glyph's scaled advance is rounded on its own (measured 94.5 → 192 dp)
  const ratio = wideWidth / plainWidth;
  assert('textScaleX = 2 排出来约宽一倍（1.9–2.1 倍）', plainWidth > 0 && ratio >= 1.9 && ratio <= 2.1, true);

  // selectAllOnFocus: focus() selects everything
  field.text = 'hello';
  field.selectAllOnFocus = true;
  assert('selectAllOnFocus 写 true 读回', field.selectAllOnFocus, true);
  screen.addView(field);
  await sleep(400);
  field.focus();
  await sleep(300);
  const sel = field.selection;
  assert('selectAllOnFocus：focus() 之后全选', sel.start + ',' + sel.end, '0,5');
  field.imeHintLocales = ['de'];
  assert('挂着、有焦点时写 imeHintLocales 不抛', JSON.stringify(field.imeHintLocales), '["de"]');
  field.blur();
  activity.windowInsetsController.hide(['ime']);
  await sleep(800);
  activity.contentView = null;
}
