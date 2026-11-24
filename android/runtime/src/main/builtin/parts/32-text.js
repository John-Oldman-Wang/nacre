// Text: on TextView, font size, color, typeface, alignment, line count, ellipsis, line height,
// letter spacing, selectability, measuring; textAlignment on View; and Typeface. The native side
// is TextDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Rules: a getter and a setter are merged into one property only when their names match, as in
// Kotlin (isTextSelectable is read-only and paired with setTextIsSelectable(); there is no
// getTextColor, so it is setTextColor() plus the read-only currentTextColor). One exception:
// getTextSize() is in pixels while setTextSize(size) is in sp; the units differ, so textSize is
// read-only and written through setTextSize(). Integer constants are string enums, and the mapping
// between names and values lives only in native (for an invalid write to an enum property, native
// gives a warning and the bridge logs it); colors are strings in CSS syntax, parsed with the
// functions 30-appearance.js puts on ctx.
// Members added to existing classes are added in this file, without changing 10-view.js.
(function (ctx) {
  'use strict';

  const {
    colorArgument,
    colorProperty,
    colorText,
    defineNativeClass,
    nativeCall,
    nativeCallObject,
    nativeClassCallObject,
    nativeClassObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    own,
    requireInstance,
    toInteger,
    toNumber,
    toText,
    toTextOrNull,
  } = ctx;

  const { View, TextView } = globalThis;

  // ---- Argument conversion: per Web IDL ----

  function describe(v) {
    return ctx.describeValue(v);
  }
  function needArgs(count, given, where) {
    if (given < count) {
      throw new TypeError("Failed to execute '" + where + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + given + ' present.');
    }
  }
  // sequence<DOMString>: an iterable object, String() applied to each item
  function toStringList(v, where) {
    if (v === null || typeof v !== 'object' || typeof v[Symbol.iterator] !== 'function') {
      throw new TypeError(where + ': expected an array of strings, got ' + describe(v));
    }
    return Array.from(v, String);
  }

  // Copies the members written in a class body (except constructor) onto an existing prototype as
  // they are: same as writing them directly in the class, non-enumerable and configurable
  function addMembers(target, source) {
    const descriptors = Object.getOwnPropertyDescriptors(source.prototype);
    delete descriptors.constructor;
    Object.defineProperties(target.prototype, descriptors);
  }

  // ---- Typeface ----

  // Typeface. Cannot be new'ed (Java has no public constructor either); obtained through the static
  // constants and factory methods. Immutable
  class Typeface {
    constructor() {
      nativeOnly(new.target);
    }

    static get DEFAULT() { return nativeClassObject('Typeface', 'DEFAULT'); }
    static get DEFAULT_BOLD() { return nativeClassObject('Typeface', 'DEFAULT_BOLD'); }
    static get SANS_SERIF() { return nativeClassObject('Typeface', 'SANS_SERIF'); }
    static get SERIF() { return nativeClassObject('Typeface', 'SERIF'); }
    static get MONOSPACE() { return nativeClassObject('Typeface', 'MONOSPACE'); }

    // Three overloads, as in Java:
    //   create(familyName, style)       familyName is a font family name ('serif', 'monospace'…)
    //                                   or null
    //   create(family, style)           family is a Typeface
    //   create(family, weight, italic)  weight is a weight from 1 to 1000
    static create(family, styleOrWeight, italic) {
      needArgs(2, arguments.length, 'create');
      if (family instanceof Typeface) {
        requireInstance(family, Typeface, 'create');
        if (arguments.length >= 3) {
          return nativeClassCallObject('Typeface', 'create',
            [family, toInteger(styleOrWeight, 'create'), Boolean(italic)]);
        }
        return nativeClassCallObject('Typeface', 'create', [family, toText(styleOrWeight)]);
      }
      if (arguments.length >= 3) {
        throw new TypeError('create(family, weight, italic): family must be a Typeface, got ' + describe(family));
      }
      return nativeClassCallObject('Typeface', 'create',
        [family == null ? null : String(family), toText(styleOrWeight)]);
    }

    static defaultFromStyle(style) {
      needArgs(1, arguments.length, 'defaultFromStyle');
      return nativeClassCallObject('Typeface', 'defaultFromStyle', [toText(style)]);
    }

    // Reads a font file (.ttf, .otf) from the project's assets/. Synchronous, as in Java. The path
    // is relative to assets/; if it is not found, Java throws
    static createFromAsset(path) {
      needArgs(1, arguments.length, 'createFromAsset');
      return nativeClassCallObject('Typeface', 'createFromAsset', [toText(path)]);
    }

    get style() { return nativeGet(this, 'style'); }
    get weight() { return nativeGet(this, 'weight'); }
    get isBold() { return nativeGet(this, 'isBold'); }
    get isItalic() { return nativeGet(this, 'isItalic'); }
  }
  defineNativeClass('Typeface', Typeface);

  // ---- View ----

  class ViewTextMembers {
    get textAlignment() { return nativeGet(this, 'textAlignment'); }
    set textAlignment(v) { nativeSet(this, 'textAlignment', toText(v)); }
  }
  addMembers(View, ViewTextMembers);

  // ---- TextView ----

  class TextViewTextMembers {
    // Font size, in pixels. Read-only: write through setTextSize()
    get textSize() { return nativeGet(this, 'textSize'); }
    // The unit used the last time the font size was set
    get textSizeUnit() { return nativeGet(this, 'textSizeUnit'); }

    // setTextSize(size): the unit is sp (scales with the user's font size setting)
    // setTextSize(unit, size): unit is 'px' | 'dip' | 'sp' | 'pt' | 'in' | 'mm'
    setTextSize(unitOrSize, size) {
      needArgs(1, arguments.length, 'setTextSize');
      if (arguments.length >= 2) {
        const value = toNumber(size, 'setTextSize');
        nativeCall(this, 'setTextSize', [toText(unitOrSize), value]);
      } else {
        nativeCall(this, 'setTextSize', [toNumber(unitOrSize, 'setTextSize')]);
      }
    }

    // Text color. Java has no getTextColor(); read it from currentTextColor
    setTextColor(color) {
      needArgs(1, arguments.length, 'setTextColor');
      nativeCall(this, 'setTextColor', [colorArgument('setTextColor', color)]);
    }
    get currentTextColor() { return colorText(nativeGet(this, 'currentTextColor')); }

    // Background color of selected text
    get highlightColor() { return colorText(nativeGet(this, 'highlightColor')); }
    set highlightColor(v) {
      const argb = colorProperty('highlightColor', v);
      if (argb !== null) nativeSet(this, 'highlightColor', argb);
    }

    get typeface() { return nativeCallObject(this, 'getTypeface', []); }
    // null and undefined mean the system default typeface
    set typeface(v) {
      const tf = v == null ? null : requireInstance(v, Typeface, 'typeface');
      nativeCall(this, 'setTypeface', [tf]);
      own(this, 'typeface', tf);
    }

    // Asks for bold or italic on top of typeface: when the font itself has no such style, the system
    // synthesizes it (emboldens, slants)
    setTypeface(typeface, style) {
      needArgs(1, arguments.length, 'setTypeface');
      const tf = typeface == null ? null : requireInstance(typeface, Typeface, 'setTypeface');
      if (arguments.length >= 2) nativeCall(this, 'setTypeface', [tf, toText(style)]);
      else nativeCall(this, 'setTypeface', [tf]);
      own(this, 'typeface', tf);
    }

    // How the text is placed within the view: an array of names
    get gravity() { return nativeGet(this, 'gravity'); }
    set gravity(v) { nativeSet(this, 'gravity', toStringList(v, 'gravity')); }

    get maxLines() { return nativeGet(this, 'maxLines'); }
    set maxLines(v) { nativeSet(this, 'maxLines', toInteger(v, 'maxLines')); }
    get minLines() { return nativeGet(this, 'minLines'); }
    set minLines(v) { nativeSet(this, 'minLines', toInteger(v, 'minLines')); }
    // A fixed number of lines: sets both maxLines and minLines to n
    setLines(lines) {
      needArgs(1, arguments.length, 'setLines');
      nativeCall(this, 'setLines', [toInteger(lines, 'setLines')]);
    }

    // Where to put the ellipsis when the text does not fit; null means none
    get ellipsize() { return nativeGet(this, 'ellipsize'); }
    set ellipsize(v) { nativeSet(this, 'ellipsize', v == null ? null : String(v)); }

    // Line height, in pixels
    get lineHeight() { return nativeGet(this, 'lineHeight'); }
    set lineHeight(v) { nativeSet(this, 'lineHeight', toInteger(v, 'lineHeight')); }
    // setLineHeight(px), or setLineHeight(unit, value): unit is the same as for setTextSize
    setLineHeight(unitOrHeight, height) {
      needArgs(1, arguments.length, 'setLineHeight');
      if (arguments.length >= 2) {
        const value = toNumber(height, 'setLineHeight');
        nativeCall(this, 'setLineHeight', [toText(unitOrHeight), value]);
      } else {
        nativeCall(this, 'setLineHeight', [toInteger(unitOrHeight, 'setLineHeight')]);
      }
    }
    // Line spacing: each line's height is "the font's line height × mult + add"; add is in pixels
    get lineSpacingExtra() { return nativeGet(this, 'lineSpacingExtra'); }
    get lineSpacingMultiplier() { return nativeGet(this, 'lineSpacingMultiplier'); }
    setLineSpacing(add, mult) {
      needArgs(2, arguments.length, 'setLineSpacing');
      nativeCall(this, 'setLineSpacing', [toNumber(add, 'setLineSpacing'), toNumber(mult, 'setLineSpacing')]);
    }

    // Letter spacing, in em (multiples of the font size)
    get letterSpacing() { return nativeGet(this, 'letterSpacing'); }
    set letterSpacing(v) { nativeSet(this, 'letterSpacing', toNumber(v, 'letterSpacing')); }

    // Whether to leave the font's built-in extra space above and below lines (for glyphs that stick
    // out, such as accents)
    get includeFontPadding() { return nativeGet(this, 'includeFontPadding'); }
    set includeFontPadding(v) { nativeSet(this, 'includeFontPadding', Boolean(v)); }

    // Whether the user can long-press to select and copy the text
    get isTextSelectable() { return nativeGet(this, 'isTextSelectable'); }
    setTextIsSelectable(selectable) {
      needArgs(1, arguments.length, 'setTextIsSelectable');
      nativeCall(this, 'setTextIsSelectable', [Boolean(selectable)]);
    }

    // Font features, in CSS font-feature-settings syntax ("'tnum'" is tabular figures); null means
    // not set
    get fontFeatureSettings() { return nativeGet(this, 'fontFeatureSettings'); }
    set fontFeatureSettings(v) { nativeSet(this, 'fontFeatureSettings', toTextOrNull(v)); }

    // Variable font axes, in CSS font-variation-settings syntax ("'wght' 700"). Java's setter has a
    // return value (whether any font file used them), so reading is a read-only property and writing
    // is a method, as in Kotlin
    get fontVariationSettings() { return nativeGet(this, 'fontVariationSettings'); }
    setFontVariationSettings(settings) {
      needArgs(1, arguments.length, 'setFontVariationSettings');
      return nativeCall(this, 'setFontVariationSettings', [toTextOrNull(settings)]);
    }

    // Distance from the first line's baseline to the view's top edge, and from the last line's
    // baseline to the bottom edge, in pixels. Implemented by changing the top and bottom padding
    get firstBaselineToTopHeight() { return nativeGet(this, 'firstBaselineToTopHeight'); }
    set firstBaselineToTopHeight(v) {
      nativeSet(this, 'firstBaselineToTopHeight', toInteger(v, 'firstBaselineToTopHeight'));
    }
    get lastBaselineToBottomHeight() { return nativeGet(this, 'lastBaselineToBottomHeight'); }
    set lastBaselineToBottomHeight(v) {
      nativeSet(this, 'lastBaselineToBottomHeight', toInteger(v, 'lastBaselineToBottomHeight'));
    }

    // Auto-sizing: when the text does not fit, picks the largest size in a set that fits. Only takes
    // effect when the view's width and height are fixed
    get autoSizeTextType() { return nativeGet(this, 'autoSizeTextType'); }
    get autoSizeMinTextSize() { return nativeGet(this, 'autoSizeMinTextSize'); }
    get autoSizeMaxTextSize() { return nativeGet(this, 'autoSizeMaxTextSize'); }
    get autoSizeStepGranularity() { return nativeGet(this, 'autoSizeStepGranularity'); }
    // The available font sizes, in pixels
    get autoSizeTextAvailableSizes() { return nativeGet(this, 'autoSizeTextAvailableSizes'); }
    // type is 'none' | 'uniform'
    setAutoSizeTextTypeWithDefaults(type) {
      needArgs(1, arguments.length, 'setAutoSizeTextTypeWithDefaults');
      nativeCall(this, 'setAutoSizeTextTypeWithDefaults', [toText(type)]);
    }
    // One size every step from min to max; unit is the same as for setTextSize
    setAutoSizeTextTypeUniformWithConfiguration(min, max, step, unit) {
      const where = 'setAutoSizeTextTypeUniformWithConfiguration';
      needArgs(4, arguments.length, where);
      nativeCall(this, where, [toInteger(min, where), toInteger(max, where), toInteger(step, where), toText(unit)]);
    }
    // Picks only from the given font sizes
    setAutoSizeTextTypeUniformWithPresetSizes(sizes, unit) {
      const where = 'setAutoSizeTextTypeUniformWithPresetSizes';
      needArgs(2, arguments.length, where);
      if (sizes === null || typeof sizes !== 'object' || typeof sizes[Symbol.iterator] !== 'function') {
        throw new TypeError(where + ': sizes must be an array of numbers, got ' + describe(sizes));
      }
      nativeCall(this, where, [Array.from(sizes, (n) => toInteger(n, where)), toText(unit)]);
    }

    // Switches for drawing text: 'underlineText' (underline), 'strikeThruText' (strikethrough),
    // 'fakeBoldText' (synthetic bold)…
    get paintFlags() { return nativeGet(this, 'paintFlags'); }
    set paintFlags(v) { nativeSet(this, 'paintFlags', toStringList(v, 'paintFlags')); }

    // Text shadow: blur radius, horizontal and vertical offset (pixels), color. A radius of 0
    // means no shadow
    setShadowLayer(radius, dx, dy, color) {
      needArgs(4, arguments.length, 'setShadowLayer');
      nativeCall(this, 'setShadowLayer', [toNumber(radius, 'setShadowLayer'), toNumber(dx, 'setShadowLayer'),
                                          toNumber(dy, 'setShadowLayer'), colorArgument('setShadowLayer', color)]);
    }
    get shadowRadius() { return nativeGet(this, 'shadowRadius'); }
    get shadowDx() { return nativeGet(this, 'shadowDx'); }
    get shadowDy() { return nativeGet(this, 'shadowDy'); }
    get shadowColor() { return colorText(nativeGet(this, 'shadowColor')); }

    // Layout results. Before layout, lineCount is 0 and baseline is -1
    get lineCount() { return nativeGet(this, 'lineCount'); }
    get baseline() { return nativeGet(this, 'baseline'); }
  }
  addMembers(TextView, TextViewTextMembers);

})
