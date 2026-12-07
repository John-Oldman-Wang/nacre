// Text layout on TextView: line breaking, hyphenation, justification, CJK line breaking, the text's
// languages, marquee repeats, horizontal scaling, line height and font metrics, selecting all on
// focus, the cursor and the selection handles; the keyboard's languages on EditText. The native side
// is TextLayoutDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing TextView (10-view.js, 32-text.js) and
// EditText (38-input.js) without changing those files.
//
// Following the general rules for binding classes: everything here is state (JS is the source of
// truth, read back as written, writable while free, set on the native side once attached). A
// misspelled enum name logs a warning and leaves the value unchanged; so does a language tag that is
// not well-formed (like a color). Members that only exist from a later Android are missing on older
// systems, and enum names that only exist from a later Android are not in the name tables there.
// Defaults are those of a TextView created without the system's default style (measured): for
// example breakStrategy starts as 'simple' on TextView too, not Java's documented 'highQuality'.
(function (ctx) {
  'use strict';

  const {
    Drawable,
    IGNORE,
    defineModelSlot,
    defineViewState,
    describeValue,
    enumProperty,
    nativeCall,
    nativeClassCallValue,
    nativeSet,
    pxFloat,
    refineViewState,
    toInteger,
    toNumber,
  } = ctx;
  const { TextView, EditText } = globalThis;

  const hasSdk = (level) => nativeClassCallValue('@build', 'hasSdk', [level]) === true;
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  // A state set on native under the same name
  const set = (name) => (standIn, value) => nativeSet(standIn, name, value);
  function enumState(Cls, name, order, initial) {
    defineViewState(Cls, name, {
      order,
      initial,
      convert: (v, what) => enumProperty(name, v, what),
      apply: set(name),
    });
  }
  function boolState(Cls, name, order, initial) {
    defineViewState(Cls, name, { order, initial, convert: (v) => Boolean(v), apply: set(name) });
  }

  // A list of BCP 47 language tags ('ja-JP', 'zh-Hant'), or null for the system's. Written as an
  // array of strings; read back frozen, as written. Only checks the tag is well-formed (letters and
  // digits in hyphen-separated parts of 1–8, the first 2–8 letters)
  const wellFormed = /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/;
  function toLanguageTags(v, what) {
    if (v == null) return null;
    if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ': expected an array of language tags or null, got ' + describeValue(v));
    }
    const tags = Array.from(v, String);
    if (tags.length === 0) throw new RangeError(what + ': expected at least one language tag, or null');
    for (const tag of tags) {
      if (!wellFormed.test(tag)) {
        console.warn('[Nacre] ' + what + ': ' + JSON.stringify(tag) + ' is not a well-formed language tag, ignored');
        return IGNORE;
      }
    }
    return Object.freeze(tags);
  }

  // ---- Line breaking, hyphenation, justification ----

  // How lines are broken: 'simple', 'highQuality' (looks at the whole paragraph), 'balanced' (lines
  // of similar length)
  enumState(TextView, 'breakStrategy', 580, 'simple');
  // How often words are hyphenated at the end of a line: 'none', 'normal', 'full'; from Android 13
  // also 'normalFast', 'fullFast'
  enumState(TextView, 'hyphenationFrequency', 581, 'none');
  // 'none', 'interWord' (stretches the spaces between words); from Android 15 also 'interCharacter'
  enumState(TextView, 'justificationMode', 582, 'none');

  // ---- CJK line breaking (Android 13 and later) ----

  if (hasSdk(33)) {
    // How strictly line breaks follow CJK rules: 'none', 'loose', 'normal', 'strict'; from Android
    // 15 also 'noBreak', 'auto'
    enumState(TextView, 'lineBreakStyle', 583, 'none');
    // 'none', 'phrase' (Japanese and Korean break between phrases, not between characters); from
    // Android 15 also 'auto'
    enumState(TextView, 'lineBreakWordStyle', 584, 'none');
  }

  // ---- Languages ----

  // The text's languages, in order of preference: they pick the glyphs for characters shared by
  // several languages (Chinese, Japanese) and the hyphenation and line breaking rules. null follows
  // the system's language
  defineViewState(TextView, 'textLocales', {
    order: 585,
    initial: null,
    convert: toLanguageTags,
    apply: set('textLocales'),
  });

  // ---- Marquee, horizontal scaling ----

  // How many times the marquee (ellipsize = 'marquee') scrolls; Infinity scrolls forever
  defineViewState(TextView, 'marqueeRepeatLimit', {
    order: 586,
    initial: 3,
    convert: (v, what) => {
      if (Number(v) === Infinity) return Infinity;
      const n = toInteger(v, what);
      if (n < 0) throw new RangeError(what + ': expected a number not less than 0 or Infinity, got ' + n);
      return n;
    },
    apply: (standIn, value) => nativeSet(standIn, 'marqueeRepeatLimit', value === Infinity ? -1 : value),
  });
  // Stretches the glyphs horizontally: 1 is unchanged, 2 twice as wide
  defineViewState(TextView, 'textScaleX', {
    order: 587,
    initial: 1,
    convert: (v, what) => toNumber(v, what),
    apply: set('textScaleX'),
  });

  // ---- Line height and font metrics ----

  // Lines tall enough for scripts with tall glyphs (Thai, Arabic…) instead of the compact height.
  // Java's default is true for Apps targeting Android 15 or later running on Android 15 or later,
  // false on 11–14; from Android 16 the system ignores false for such Apps
  boolState(TextView, 'isElegantTextHeight', 588, hasSdk(35));
  // Lines grow so that glyphs from fallback fonts (emoji, other scripts) are not cut off
  boolState(TextView, 'isFallbackLineSpacing', 589, true);
  if (hasSdk(35)) {
    // Measures the width from the glyphs' drawn bounds, so italic or overhanging glyphs are not cut
    boolState(TextView, 'useBoundsForWidth', 590, true);
    // Moves the text right when the first glyph overhangs to the left
    boolState(TextView, 'shiftDrawingOffsetForStartOverhang', 591, false);
    // Lines are at least as tall as the text's language usually needs. true by default on EditText
    // (measured)
    boolState(TextView, 'isLocalePreferredLineHeightForMinimumUsed', 592, false);
    refineViewState(EditText, 'isLocalePreferredLineHeightForMinimumUsed', { initial: true });
    // Lines are at least this tall: { ascent, descent, top, bottom, leading } (dp, ascent and top
    // negative: above the baseline), or null
    const metricKeys = ['ascent', 'descent', 'top', 'bottom', 'leading'];
    defineViewState(TextView, 'minimumFontMetrics', {
      order: 593,
      initial: null,
      units: 'dp',
      convert: (v, what) => {
        if (v == null) return null;
        if (!isObject(v)) {
          throw new TypeError(what + ': expected an object { ascent, descent, top, bottom, leading } or null, got ' +
                              describeValue(v));
        }
        const m = {};
        for (const key of metricKeys) {
          if (v[key] === undefined) throw new TypeError(what + ': ' + key + ' is required');
          m[key] = toNumber(v[key], what + '.' + key);
        }
        return Object.freeze(m);
      },
      apply: (standIn, value, page) => nativeSet(standIn, 'minimumFontMetrics',
                                                 value === null ? null : metricKeys.map((k) => pxFloat(page, value[k]))),
    });
  }

  // ---- Selection: selecting all on focus, the cursor, the handles ----

  // Gaining focus selects all the text
  boolState(TextView, 'selectAllOnFocus', 594, false);
  // The cursor and the selection handles: a Drawable, or null for the theme's
  for (const [name, order] of [['textCursorDrawable', 596], ['textSelectHandle', 597],
                               ['textSelectHandleLeft', 598], ['textSelectHandleRight', 599]]) {
    defineModelSlot(TextView, name, {
      order,
      Cls: Drawable,
      set: (standIn, d) => nativeCall(standIn, '@' + name, [d]),
    });
  }

  // ---- The keyboard's languages (EditText) ----

  // Which languages the keyboard should offer for this field, in order; null leaves it to the
  // keyboard. Taking effect on a field that has focus restarts its input
  defineViewState(EditText, 'imeHintLocales', {
    order: 595,
    initial: null,
    convert: toLanguageTags,
    apply: set('imeHintLocales'),
  });
})
