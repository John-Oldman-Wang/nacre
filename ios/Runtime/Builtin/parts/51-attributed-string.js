// Attributed text: NSAttributedString / NSMutableAttributedString, paragraph styles, shadows,
// attachments, and the members added to UILabel / UITextField / UITextView / UIButton
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
//
// The file name starts with 51-, not 50-: it adds members to UITextView's prototype, and UITextView
// is defined in 50-text-view.js, which would sort after 50-attributed-string.
(function (ctx) {
  'use strict';

  const {
    RECT_FIELDS,
    SIZE_FIELDS,
    colorArg,
    colorString,
    constructNative,
    define,
    defineNativeClass,
    describeValue,
    has,
    nativeCall,
    nativeCallObject,
    nativeCallObjectArray,
    nativeClassCall,
    nativeClassObject,
    nativeGet,
    nativeGetObject,
    nativeGetOwned,
    nativeSet,
    nativeSetOwned,
    own,
    ownOne,
    requireNative,
    stateKey,
    stateOption,
    structArg,
    toBoolean,
    toInteger,
    toNumber,
    toRect,
    toSize,
    toText,
    nearestNative,
  } = ctx;

  // ---- Attribute names and the kind of value each takes ----
  // Same order as the native table (AttributeKeyPairs); objects read back have their keys in this
  // order
  const ATTRIBUTE_KINDS = new Map([
    ['font', 'font'],
    ['paragraphStyle', 'paragraphStyle'],
    ['foregroundColor', 'color'],
    ['backgroundColor', 'color'],
    ['ligature', 'integer'],
    ['kern', 'number'],
    ['tracking', 'number'],
    ['strikethroughStyle', 'line'],
    ['underlineStyle', 'line'],
    ['strokeColor', 'color'],
    ['strokeWidth', 'number'],
    ['shadow', 'shadow'],
    ['attachment', 'attachment'],
    ['link', 'link'],
    ['baselineOffset', 'number'],
    ['underlineColor', 'color'],
    ['strikethroughColor', 'color'],
  ]);
  const ATTRIBUTE_NAMES = [...ATTRIBUTE_KINDS.keys()].join(' / ');
  // The wrappers for these kinds of values must be held by the attributed string's wrapper: the
  // identity of fonts and attachments matters, and a color's "the written string reads back as is"
  // lives on the color's wrapper. Paragraph styles and shadows are stored as copies, so the outside
  // object has nothing to do with the attributed string and isn't held
  const KEPT_KINDS = new Set(['font', 'color', 'attachment']);

  // Unknown names throw and list the usable ones, as for a wrong enum value
  function attributeKind(name) {
    const kind = typeof name === 'string' ? ATTRIBUTE_KINDS.get(name) : undefined;
    if (kind === undefined) {
      throw new TypeError('NSAttributedString has no attribute ' + describeValue(name) +
                          '; expected one of: ' + ATTRIBUTE_NAMES);
    }
    return kind;
  }
  function typed(value, cls, className, what) {
    if (!(value instanceof cls)) {
      throw new TypeError(what + ' must be a ' + className + ', got ' + describeValue(value));
    }
    return value;
  }
  // Converts an attribute value to its bridge form. Per the argument conversion rules: numbers are
  // converted as numbers, objects aren't converted.
  // Returning undefined means this key has no effect (a bad color, already warned)
  function attributeValue(name, kind, value) {
    switch (kind) {
      case 'font': return typed(value, UIFont, 'UIFont', name);
      case 'paragraphStyle': return typed(value, NSParagraphStyle, 'NSParagraphStyle', name);
      case 'shadow': return typed(value, NSShadow, 'NSShadow', name);
      case 'attachment': return typed(value, NSTextAttachment, 'NSTextAttachment', name);
      case 'color':
        // Attributes have no "empty color" value: if you don't want this color, leave the key out
        if (value === null) {
          throw new TypeError(name + ' must be a color string or a UIColor, got null');
        }
        return colorArg(value, name);
      case 'integer': return toInteger(value, name);
      case 'number': return toNumber(value, name);
      case 'line':
        if (!Array.isArray(value)) {
          throw new TypeError(name + ' must be an array of style names, got ' +
                              describeValue(value));
        }
        return Array.from(value);
      default: return toText(value);   // link: a string, or a URL object by its address
    }
  }
  // A set of attributes -> a flattened "key, value, key, value…" appended after the method's fixed
  // arguments for the bridge.
  // A dictionary mixes objects and scalars, and the argument pack already stores those two
  // separately by index (see splitArgs), so once flattened it gets through. null / undefined mean
  // "no attributes"; keys whose value is undefined count as absent
  function attributePairs(attributes, what) {
    if (attributes == null) return [];
    if (typeof attributes !== 'object') {
      throw new TypeError(what + ': attributes must be an object or null, got ' +
                          describeValue(attributes));
    }
    const pairs = [];
    for (const name of Object.keys(attributes)) {
      const value = attributes[name];
      if (value === undefined) continue;
      const converted = attributeValue(name, attributeKind(name), value);
      if (converted !== undefined) pairs.push(name, converted);
    }
    return pairs;
  }
  // Ownership: the attributed string holds the fonts, colors and attachments put into it. Only ever
  // added, never removed: when that range is later deleted or the attribute replaced, nothing is
  // cleaned up; an extra reference never gives a wrong answer
  function keepAttributeObjects(owner, pairs) {
    for (let i = 0; i + 1 < pairs.length; i += 2) {
      if (KEPT_KINDS.has(ATTRIBUTE_KINDS.get(pairs[i]))) ownOne(owner, 'attributes', pairs[i + 1]);
    }
  }
  // The attributes at one position, read back. info is the first half native provides (the scalar
  // values and which keys are objects), objects the second half (those objects), taken starting at
  // offset
  function readAttributes(owner, info, objects, offset) {
    const byName = new Map();
    for (let i = 0; i < info.objects.length; i++) byName.set(info.objects[i], objects[offset + i]);
    const out = {};
    for (const [name, kind] of ATTRIBUTE_KINDS) {
      if (byName.has(name)) {
        const value = byName.get(name);
        if (KEPT_KINDS.has(kind)) ownOne(owner, 'attributes', value);
        out[name] = kind === 'color' ? colorString(value) : value;
      } else if (has(info.values, name)) {
        out[name] = info.values[name];
      }
    }
    return out;
  }

  // ---- Ranges and indices ----
  // NSRange is defined in the multi-line text part (global). The rangeArg there isn't exported, so
  // a copy is written here. Fields are converted to integers; native rejects negative and
  // out-of-range values, since it knows the string's length
  const RANGE_FIELDS = ['location', 'length'];
  function rangeArg(value, what) {
    const o = structArg(value, RANGE_FIELDS, what);
    return { location: Math.trunc(o.location) + 0, length: Math.trunc(o.length) + 0 };
  }
  function rangeOption(options, what) {
    const o = options || {};
    if (!has(o, 'range')) throw new TypeError(what + ' needs { range }');
    return rangeArg(o.range, what + ' range');
  }
  function attributedArg(value, what) {
    if (!(value instanceof NSAttributedString)) {
      throw new TypeError(what + ' needs an NSAttributedString, got ' + describeValue(value));
    }
    return value;
  }

  // ---- NSParagraphStyle ----
  // Paragraph style: alignment, line spacing, paragraph spacing, indents, line break mode. This
  // class's properties are read-only; the modifiable one is NSMutableParagraphStyle below
  const NSParagraphStyle = defineNativeClass('NSParagraphStyle', class NSParagraphStyle extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'NSParagraphStyle', []);
    }
    static get defaultParagraphStyle() {
      return nativeClassObject('NSParagraphStyle', 'defaultParagraphStyle');
    }

    get alignment() { requireNative(this, 'alignment'); return nativeGet(this, 'alignment'); }
    get lineSpacing() { requireNative(this, 'lineSpacing'); return nativeGet(this, 'lineSpacing'); }
    get paragraphSpacing() {
      requireNative(this, 'paragraphSpacing');
      return nativeGet(this, 'paragraphSpacing');
    }
    get paragraphSpacingBefore() {
      requireNative(this, 'paragraphSpacingBefore');
      return nativeGet(this, 'paragraphSpacingBefore');
    }
    get firstLineHeadIndent() {
      requireNative(this, 'firstLineHeadIndent');
      return nativeGet(this, 'firstLineHeadIndent');
    }
    get headIndent() { requireNative(this, 'headIndent'); return nativeGet(this, 'headIndent'); }
    get tailIndent() { requireNative(this, 'tailIndent'); return nativeGet(this, 'tailIndent'); }
    get lineBreakMode() {
      requireNative(this, 'lineBreakMode');
      return nativeGet(this, 'lineBreakMode');
    }
    get minimumLineHeight() {
      requireNative(this, 'minimumLineHeight');
      return nativeGet(this, 'minimumLineHeight');
    }
    get maximumLineHeight() {
      requireNative(this, 'maximumLineHeight');
      return nativeGet(this, 'maximumLineHeight');
    }
    get lineHeightMultiple() {
      requireNative(this, 'lineHeightMultiple');
      return nativeGet(this, 'lineHeightMultiple');
    }
    get baseWritingDirection() {
      requireNative(this, 'baseWritingDirection');
      return nativeGet(this, 'baseWritingDirection');
    }
    get hyphenationFactor() {
      requireNative(this, 'hyphenationFactor');
      return nativeGet(this, 'hyphenationFactor');
    }
    get defaultTabInterval() {
      requireNative(this, 'defaultTabInterval');
      return nativeGet(this, 'defaultTabInterval');
    }
    get allowsDefaultTighteningForTruncation() {
      requireNative(this, 'allowsDefaultTighteningForTruncation');
      return nativeGet(this, 'allowsDefaultTighteningForTruncation');
    }

    copy() { return nativeCallObject(this, 'copy', []); }
    mutableCopy() { return nativeCallObject(this, 'mutableCopy', []); }
  });

  // The modifiable paragraph style. The getters are written again here: if a subclass defined only
  // setters, the getters of the same names would be hidden (accessor properties are replaced as a
  // whole)
  defineNativeClass('NSMutableParagraphStyle', class NSMutableParagraphStyle extends NSParagraphStyle {
    constructor() {
      super();
      constructNative(this, new.target, 'NSMutableParagraphStyle', []);
    }

    get alignment() { requireNative(this, 'alignment'); return nativeGet(this, 'alignment'); }
    set alignment(value) { requireNative(this, 'alignment'); nativeSet(this, 'alignment', value); }
    get lineSpacing() { requireNative(this, 'lineSpacing'); return nativeGet(this, 'lineSpacing'); }
    set lineSpacing(value) {
      requireNative(this, 'lineSpacing');
      nativeSet(this, 'lineSpacing', toNumber(value, 'lineSpacing'));
    }
    get paragraphSpacing() {
      requireNative(this, 'paragraphSpacing');
      return nativeGet(this, 'paragraphSpacing');
    }
    set paragraphSpacing(value) {
      requireNative(this, 'paragraphSpacing');
      nativeSet(this, 'paragraphSpacing', toNumber(value, 'paragraphSpacing'));
    }
    get paragraphSpacingBefore() {
      requireNative(this, 'paragraphSpacingBefore');
      return nativeGet(this, 'paragraphSpacingBefore');
    }
    set paragraphSpacingBefore(value) {
      requireNative(this, 'paragraphSpacingBefore');
      nativeSet(this, 'paragraphSpacingBefore', toNumber(value, 'paragraphSpacingBefore'));
    }
    get firstLineHeadIndent() {
      requireNative(this, 'firstLineHeadIndent');
      return nativeGet(this, 'firstLineHeadIndent');
    }
    set firstLineHeadIndent(value) {
      requireNative(this, 'firstLineHeadIndent');
      nativeSet(this, 'firstLineHeadIndent', toNumber(value, 'firstLineHeadIndent'));
    }
    get headIndent() { requireNative(this, 'headIndent'); return nativeGet(this, 'headIndent'); }
    set headIndent(value) {
      requireNative(this, 'headIndent');
      nativeSet(this, 'headIndent', toNumber(value, 'headIndent'));
    }
    get tailIndent() { requireNative(this, 'tailIndent'); return nativeGet(this, 'tailIndent'); }
    set tailIndent(value) {
      requireNative(this, 'tailIndent');
      nativeSet(this, 'tailIndent', toNumber(value, 'tailIndent'));
    }
    get lineBreakMode() {
      requireNative(this, 'lineBreakMode');
      return nativeGet(this, 'lineBreakMode');
    }
    set lineBreakMode(value) {
      requireNative(this, 'lineBreakMode');
      nativeSet(this, 'lineBreakMode', value);
    }
    get minimumLineHeight() {
      requireNative(this, 'minimumLineHeight');
      return nativeGet(this, 'minimumLineHeight');
    }
    set minimumLineHeight(value) {
      requireNative(this, 'minimumLineHeight');
      nativeSet(this, 'minimumLineHeight', toNumber(value, 'minimumLineHeight'));
    }
    get maximumLineHeight() {
      requireNative(this, 'maximumLineHeight');
      return nativeGet(this, 'maximumLineHeight');
    }
    set maximumLineHeight(value) {
      requireNative(this, 'maximumLineHeight');
      nativeSet(this, 'maximumLineHeight', toNumber(value, 'maximumLineHeight'));
    }
    get lineHeightMultiple() {
      requireNative(this, 'lineHeightMultiple');
      return nativeGet(this, 'lineHeightMultiple');
    }
    set lineHeightMultiple(value) {
      requireNative(this, 'lineHeightMultiple');
      nativeSet(this, 'lineHeightMultiple', toNumber(value, 'lineHeightMultiple'));
    }
    get baseWritingDirection() {
      requireNative(this, 'baseWritingDirection');
      return nativeGet(this, 'baseWritingDirection');
    }
    set baseWritingDirection(value) {
      requireNative(this, 'baseWritingDirection');
      nativeSet(this, 'baseWritingDirection', value);
    }
    get hyphenationFactor() {
      requireNative(this, 'hyphenationFactor');
      return nativeGet(this, 'hyphenationFactor');
    }
    set hyphenationFactor(value) {
      requireNative(this, 'hyphenationFactor');
      nativeSet(this, 'hyphenationFactor', toNumber(value, 'hyphenationFactor'));
    }
    get defaultTabInterval() {
      requireNative(this, 'defaultTabInterval');
      return nativeGet(this, 'defaultTabInterval');
    }
    set defaultTabInterval(value) {
      requireNative(this, 'defaultTabInterval');
      nativeSet(this, 'defaultTabInterval', toNumber(value, 'defaultTabInterval'));
    }
    get allowsDefaultTighteningForTruncation() {
      requireNative(this, 'allowsDefaultTighteningForTruncation');
      return nativeGet(this, 'allowsDefaultTighteningForTruncation');
    }
    set allowsDefaultTighteningForTruncation(value) {
      requireNative(this, 'allowsDefaultTighteningForTruncation');
      nativeSet(this, 'allowsDefaultTighteningForTruncation', toBoolean(value));
    }

    // Copies all property values from another paragraph style. After copying it has no relation to
    // the argument, so no ownership edge is recorded
    setParagraphStyle(style) {
      nativeCall(this, 'setParagraphStyle:',
                 [typed(style, NSParagraphStyle, 'NSParagraphStyle', 'setParagraphStyle style')]);
    }
  });

  // ---- NSShadow ----
  const NSShadow = defineNativeClass('NSShadow', class NSShadow extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'NSShadow', []);
    }
    get shadowOffset() {
      requireNative(this, 'shadowOffset');
      return toSize(nativeGet(this, 'shadowOffset'));
    }
    set shadowOffset(value) {
      requireNative(this, 'shadowOffset');
      nativeSet(this, 'shadowOffset', structArg(value, SIZE_FIELDS, 'shadowOffset'));
    }
    get shadowBlurRadius() {
      requireNative(this, 'shadowBlurRadius');
      return nativeGet(this, 'shadowBlurRadius');
    }
    set shadowBlurRadius(value) {
      requireNative(this, 'shadowBlurRadius');
      nativeSet(this, 'shadowBlurRadius', toNumber(value, 'shadowBlurRadius'));
    }
    get shadowColor() {
      requireNative(this, 'shadowColor');
      return colorString(nativeGetOwned(this, 'shadowColor'));
    }
    set shadowColor(value) {
      requireNative(this, 'shadowColor');
      const color = colorArg(value, 'shadowColor');
      if (color === undefined) return;   // invalid, already warned; keep the old value
      nativeSetOwned(this, 'shadowColor', color);
    }
  });

  // ---- NSTextAttachment ----
  // An attachment in attributed text: shows an image at the position of one character
  const NSTextAttachment = defineNativeClass('NSTextAttachment', class NSTextAttachment extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'NSTextAttachment', []);
    }
    static textAttachmentWithImage(image) {
      const attachment = nativeClassCall(
        'NSTextAttachment', 'textAttachmentWithImage:',
        [typed(image, UIImage, 'UIImage', 'textAttachmentWithImage image')]);
      own(attachment, 'image', image);
      return attachment;
    }
    get image() { requireNative(this, 'image'); return nativeGetOwned(this, 'image'); }
    set image(value) { requireNative(this, 'image'); nativeSetOwned(this, 'image', value); }
    get bounds() { requireNative(this, 'bounds'); return toRect(nativeGet(this, 'bounds')); }
    set bounds(value) {
      requireNative(this, 'bounds');
      nativeSet(this, 'bounds', structArg(value, RECT_FIELDS, 'bounds'));
    }
  });

  // ---- NSAttributedString ----
  // Three ways to construct: no arguments, text plus a set of attributes, or a copy of another
  // attributed string
  function initArgs(owner, className, string, attributes) {
    if (string instanceof NSAttributedString) {
      // The copied attribute values are still the original objects, held by the original attributed
      // string's wrapper
      ownOne(owner, 'sources', string);
      return [string];
    }
    if (string === undefined && attributes === undefined) return [];
    const pairs = attributePairs(attributes, 'new ' + className);
    keepAttributeObjects(owner, pairs);
    return [toText(string), ...pairs];
  }

  const NSAttributedString = defineNativeClass('NSAttributedString', class NSAttributedString extends NSObject {
    constructor(string, attributes) {
      super();
      // A subclass's super() also arrives here. Then it is the subclass that builds the native
      // object, so the arguments needn't be computed twice
      if (nearestNative(new.target) !== NSAttributedString) return;
      constructNative(this, new.target, 'NSAttributedString',
                      initArgs(this, 'NSAttributedString', string, attributes));
    }

    // An attributed string containing just one attachment: a placeholder character (U+FFFC)
    // carrying the attachment attribute
    static attributedStringWithAttachment(attachment, options) {
      const o = options || {};
      const pairs = attributePairs(has(o, 'attributes') ? o.attributes : null,
                                   'attributedStringWithAttachment');
      const result = nativeClassCall(
        'NSAttributedString', 'attributedStringWithAttachment:attributes:',
        [typed(attachment, NSTextAttachment, 'NSTextAttachment',
               'attributedStringWithAttachment attachment'),
         ...pairs]);
      ownOne(result, 'attributes', attachment);
      keepAttributeObjects(result, pairs);
      return result;
    }

    get string() { requireNative(this, 'string'); return nativeGet(this, 'string'); }
    get length() { requireNative(this, 'length'); return nativeGet(this, 'length'); }

    // Reading the attributes at one position crosses the bridge twice: first for the scalar values
    // and "which keys are objects", then for those objects (a single call returns either JSON or an
    // object array, not a mix of both).
    // The second trip is skipped when there are no object values
    attributesAtIndex(index) {
      const at = toInteger(index, 'attributesAtIndex index');
      const info = nativeCall(this, 'nacre:attributesAtIndex:', [at]);
      const objects = info.objects.length === 0
        ? [] : nativeCallObjectArray(this, 'nacre:attributeObjectsAtIndex:', [at]);
      return readAttributes(this, info, objects, 0);
    }
    attribute(name, options) {
      attributeKind(name);
      const o = options || {};
      if (!has(o, 'atIndex')) throw new TypeError('attribute needs { atIndex }');
      // The class's own method, not this.attributesAtIndex: a subclass may override it
      const value = NSAttributedString.prototype.attributesAtIndex.call(this, o.atIndex)[name];
      return value === undefined ? null : value;
    }
    // Iterates over "consecutive runs with identical attributes". All runs are fetched at once
    // first, then the callback is called run by run: the iteration covers the content at the moment
    // of the call, and changing this attributed string inside the callback doesn't affect this pass
    enumerateAttributesInRange(range, callback) {
      const r = rangeArg(range, 'enumerateAttributesInRange range');
      if (typeof callback !== 'function') {
        throw new TypeError('enumerateAttributesInRange needs a callback function, got ' +
                            describeValue(callback));
      }
      const runs = nativeCall(this, 'nacre:runsInRange:', [r]);
      const objects = runs.some((run) => run.objects.length > 0)
        ? nativeCallObjectArray(this, 'nacre:runObjectsInRange:', [r]) : [];
      let offset = 0;
      const items = runs.map((run) => {
        const attributes = readAttributes(this, run, objects, offset);
        offset += run.objects.length;
        return [attributes, new NSRange(run.range.location, run.range.length)];
      });
      for (const [attributes, runRange] of items) callback(attributes, runRange);
    }
    attributedSubstringFromRange(range) {
      const result = nativeCallObject(
        this, 'attributedSubstringFromRange:',
        [rangeArg(range, 'attributedSubstringFromRange range')]);
      ownOne(result, 'sources', this);
      return result;
    }
    isEqualToAttributedString(other) {
      return nativeCall(this, 'isEqualToAttributedString:',
                        [attributedArg(other, 'isEqualToAttributedString')]);
    }
    containsAttachmentsInRange(range) {
      return nativeCall(this, 'containsAttachmentsInRange:',
                        [rangeArg(range, 'containsAttachmentsInRange range')]);
    }

    // ---- Measuring size ----
    size() { return toSize(nativeCall(this, 'size', [])); }
    boundingRectWithSize(size, options) {
      const o = options || {};
      const given = has(o, 'options') ? o.options : [];
      if (!Array.isArray(given)) {
        throw new TypeError('boundingRectWithSize options must be an array of option names, got ' +
                            describeValue(given));
      }
      return toRect(nativeCall(this, 'boundingRectWithSize:options:context:',
                               [structArg(size, SIZE_FIELDS, 'boundingRectWithSize'),
                                Array.from(given)]));
    }

    // ---- Copies ----
    copy() {
      const result = nativeCallObject(this, 'copy', []);
      if (result !== this) ownOne(result, 'sources', this);
      return result;
    }
    mutableCopy() {
      const result = nativeCallObject(this, 'mutableCopy', []);
      ownOne(result, 'sources', this);
      return result;
    }
  });

  // ---- NSMutableAttributedString ----
  defineNativeClass('NSMutableAttributedString', class NSMutableAttributedString extends NSAttributedString {
    constructor(string, attributes) {
      super();
      constructNative(this, new.target, 'NSMutableAttributedString',
                      initArgs(this, 'NSMutableAttributedString', string, attributes));
    }

    // Replaces text. Give one of withString and withAttributedString
    replaceCharactersInRange(range, options) {
      const r = rangeArg(range, 'replaceCharactersInRange range');
      const o = options || {};
      if (has(o, 'withAttributedString')) {
        const other = attributedArg(o.withAttributedString,
                                    'replaceCharactersInRange withAttributedString');
        nativeCall(this, 'replaceCharactersInRange:withAttributedString:', [r, other]);
        ownOne(this, 'sources', other);
        return;
      }
      if (!has(o, 'withString')) {
        throw new TypeError(
          'replaceCharactersInRange needs { withString } or { withAttributedString }');
      }
      nativeCall(this, 'replaceCharactersInRange:withString:', [r, toText(o.withString)]);
    }
    // The attributes are flattened and appended after range for the bridge; see attributePairs
    setAttributes(attributes, options) {
      const r = rangeOption(options, 'setAttributes');
      const pairs = attributePairs(attributes, 'setAttributes');
      nativeCall(this, 'setAttributes:range:', [r, ...pairs]);
      keepAttributeObjects(this, pairs);
    }
    addAttribute(name, options) {
      const kind = attributeKind(name);
      const o = options || {};
      if (!has(o, 'value')) throw new TypeError('addAttribute needs { value }');
      const r = rangeOption(o, 'addAttribute');
      const converted = attributeValue(name, kind, o.value);
      if (converted === undefined) return;   // bad color, already warned; add nothing
      nativeCall(this, 'addAttributes:range:', [r, name, converted]);
      keepAttributeObjects(this, [name, converted]);
    }
    addAttributes(attributes, options) {
      const r = rangeOption(options, 'addAttributes');
      const pairs = attributePairs(attributes, 'addAttributes');
      if (pairs.length === 0) return;
      nativeCall(this, 'addAttributes:range:', [r, ...pairs]);
      keepAttributeObjects(this, pairs);
    }
    removeAttribute(name, options) {
      attributeKind(name);
      nativeCall(this, 'removeAttribute:range:', [name, rangeOption(options, 'removeAttribute')]);
    }
    appendAttributedString(attributedString) {
      const other = attributedArg(attributedString, 'appendAttributedString');
      nativeCall(this, 'appendAttributedString:', [other]);
      ownOne(this, 'sources', other);
    }
    insertAttributedString(attributedString, options) {
      const other = attributedArg(attributedString, 'insertAttributedString');
      const o = options || {};
      if (!has(o, 'atIndex')) throw new TypeError('insertAttributedString needs { atIndex }');
      nativeCall(this, 'insertAttributedString:atIndex:',
                 [other, toInteger(o.atIndex, 'insertAttributedString atIndex')]);
      ownOne(this, 'sources', other);
    }
    deleteCharactersInRange(range) {
      nativeCall(this, 'deleteCharactersInRange:',
                 [rangeArg(range, 'deleteCharactersInRange range')]);
    }
    setAttributedString(attributedString) {
      const other = attributedArg(attributedString, 'setAttributedString');
      nativeCall(this, 'setAttributedString:', [other]);
      ownOne(this, 'sources', other);
    }
  });

  // ---- Members added to existing classes ----
  //
  // The view takes the content as of the assignment (native copies it), and what reads back is an
  // immutable snapshot, not necessarily the object written. So:
  //   write: record an ownership edge so the view holds the wrapper of the attributed string
  //          written; that wrapper holds the wrappers of the fonts, colors and attachments, which
  //          is what lets the attribute values in a snapshot read back be recognized
  //   read:  record no edge (don't use nativeGetOwned). The snapshot read back is a new wrapper
  //          without those edges; replacing the edge from the write with it would let go of what
  //          should be kept
  //
  // The getters are named functions at this level, and property names are always written as
  // literals: check-api.sh checks literals (property names in getters, the second argument of
  // defineProperty), and can't see them hidden in a loop or a variable
  function readAttributedText() {
    requireNative(this, 'attributedText');
    return nativeGetObject(this, 'attributedText');
  }
  function writeAttributedText(value) {
    requireNative(this, 'attributedText');
    nativeSetOwned(this, 'attributedText', value);
  }
  function readAttributedPlaceholder() {
    requireNative(this, 'attributedPlaceholder');
    return nativeGetObject(this, 'attributedPlaceholder');
  }
  function writeAttributedPlaceholder(value) {
    requireNative(this, 'attributedPlaceholder');
    nativeSetOwned(this, 'attributedPlaceholder', value);
  }
  function readCurrentAttributedTitle() {
    requireNative(this, 'currentAttributedTitle');
    return nativeGetObject(this, 'currentAttributedTitle');
  }
  Object.defineProperty(UILabel.prototype, 'attributedText', {
    configurable: true, enumerable: false, get: readAttributedText, set: writeAttributedText,
  });
  Object.defineProperty(UITextField.prototype, 'attributedText', {
    configurable: true, enumerable: false, get: readAttributedText, set: writeAttributedText,
  });
  Object.defineProperty(UITextField.prototype, 'attributedPlaceholder', {
    configurable: true,
    enumerable: false,
    get: readAttributedPlaceholder,
    set: writeAttributedPlaceholder,
  });
  Object.defineProperty(UITextView.prototype, 'attributedText', {
    configurable: true, enumerable: false, get: readAttributedText, set: writeAttributedText,
  });

  // UIButton: per-state attributed titles. The same shape as setTitle / titleForState
  define(UIButton.prototype, 'setAttributedTitle', function setAttributedTitle(title, options) {
    const state = stateOption(options, 'setAttributedTitle');
    if (title != null) attributedArg(title, 'setAttributedTitle');
    nativeCall(this, 'setAttributedTitle:forState:', [title == null ? null : title, state]);
    own(this, stateKey('attributedTitle', state), title == null ? null : title);
  });
  // The getters accept only a single state, the same as titleForState
  define(UIButton.prototype, 'attributedTitleForState', function attributedTitleForState(state) {
    return nativeCallObject(this, 'attributedTitleForState:', [[state]]);
  });
  Object.defineProperty(UIButton.prototype, 'currentAttributedTitle', {
    configurable: true, enumerable: false, get: readCurrentAttributedTitle,
  });
})
