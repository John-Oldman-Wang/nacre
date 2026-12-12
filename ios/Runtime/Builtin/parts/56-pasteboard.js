// The pasteboard: UIPasteboard (the system one and the app's own named ones), its change event,
// and the DDMatch family that pattern detection hands back.
//
// Reading the content (string, strings, URL, URLs, image, images, color, colors, items, the value,
// values and data of a type, detected values) really fetches it: when it comes from another app,
// the system may ask the user first and the call waits for the answer. The queries (has…,
// numberOfItems, pasteboardTypes, changeCount, the item-set queries) and detectPatternsForPatterns
// do not fetch it.
//
// Values of an item cross the bridge as tagged trees; see NacrePasteboard.mm for the format. The
// check here is the pasteboard's own rather than checkPlainData: a pasteboard also holds Dates,
// binary data (Blob), URLs, images, colors and rich text, and the last four only as the whole value
// of a type. The errors are the same kind: DataCloneError with the path in the message.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    DOMException,
    Event,
    colorArg,
    colorString,
    defineEventClass,
    defineNativeClass,
    describeValue,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeCallObjectArray,
    nativeClassCall,
    nativeClassCallValue,
    nativeClassObject,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeOnly,
    nativeSet,
    nativeSetObject,
    nativeSetObjectArray,
    own,
    requireNative,
    subscribeNative,
    toBoolean,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  defineEventClass('UIPasteboardChangeEvent', Event, {
    typesAdded: ['frozenArray', () => Object.freeze([])],
    typesRemoved: ['frozenArray', () => Object.freeze([])],
  });

  // ---- Arguments ----
  function optionsOf(options) { return options == null ? {} : options; }

  function isIterableObject(value) {
    return value !== null && typeof value === 'object' && typeof value[Symbol.iterator] === 'function';
  }

  // A list of strings (types, strings). Elements are converted like non-nullable strings
  function textList(value, what) {
    if (!isIterableObject(value)) {
      throw new TypeError(what + ' must be an array of strings, got ' + describeValue(value));
    }
    return Array.from(value, (item) => toText(item));
  }

  // An absolute URL: a URL object, or a string URL can parse. Normalized the way URL normalizes it
  function urlText(value, what) {
    if (value instanceof URL) return value.href;
    const text = toText(value);
    try {
      return new URL(text).href;
    } catch (e) {
      throw new TypeError(what + ': ' + JSON.stringify(text) + ' is not a valid absolute URL');
    }
  }

  // An item set: null (or no value) is every item; otherwise indexes, converted like integers.
  // Whether they are in range is native's call (RangeError there)
  function itemSetArg(value, what) {
    if (value == null) return null;
    if (!isIterableObject(value)) {
      throw new TypeError(what + ' must be an array of item indexes or null, got ' +
                          describeValue(value));
    }
    return Array.from(value, (item, i) => toInteger(item, what + '[' + i + ']'));
  }

  // Like the Web's input.valueAsDate: only a Date. Date.prototype.getTime has its own type check
  const dateTime = Date.prototype.getTime;
  function isDate(value) {
    try {
      dateTime.call(value);
      return true;
    } catch (e) {
      return false;
    }
  }
  function dateArg(value, what) {
    if (!isDate(value)) throw new TypeError(what + ' must be a Date, got ' + describeValue(value));
    const ms = dateTime.call(value);
    if (!Number.isFinite(ms)) throw new TypeError(what + ' must be a valid Date, got an invalid one');
    return ms;
  }

  function requiredType(options, what) {
    const type = optionsOf(options).forPasteboardType;
    if (type === undefined) throw new TypeError(what + ': options.forPasteboardType is required');
    return toText(type);
  }

  function patternList(value, what) {
    if (!isIterableObject(value)) {
      throw new TypeError(what + ': patterns must be an array of pattern names, got ' +
                          describeValue(value));
    }
    return Array.from(value);
  }

  // Own data properties even for the key __proto__
  function setMember(target, key, value) {
    Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
  }

  function memberPath(at, key) {
    return /^[A-Za-z_$][\w$]*$/.test(key) ? at + '.' + key : at + '[' + JSON.stringify(key) + ']';
  }

  // ---- Writing values ----
  const ALLOWED = 'a pasteboard holds strings, finite numbers, booleans, Dates, Blobs, and arrays ' +
                  'and plain objects of those';

  function fail(at, why) {
    throw new DOMException(at + ': ' + why, 'DataCloneError');
  }

  /**
   * One value to a tree. objects collects the native objects; base is the argument position of the
   * first one.
   * @param {'item' | 'value' | false} top 'item' at the top of an item (URL, UIImage, UIColor,
   *   NSAttributedString allowed), 'value' at the top of setValue (URL allowed), false when nested
   */
  function encodeValue(value, at, top, slots, ancestors) {
    switch (typeof value) {
      case 'string':
        if (!value.isWellFormed()) fail(at, 'strings with an unpaired surrogate cannot be put on the pasteboard');
        return ['s', value];
      case 'number':
        if (!Number.isFinite(value)) fail(at, 'NaN and Infinity cannot be put on the pasteboard');
        return ['n', value];
      case 'boolean':
        return ['b', value];
      case 'object':
        break;
      default:
        fail(at, typeof value + ' cannot be put on the pasteboard; ' + ALLOWED);
    }
    if (value === null) fail(at, 'null cannot be put on the pasteboard; ' + ALLOWED);
    if (value instanceof Blob) {
      slots.objects.push(value);
      return ['o', slots.base + slots.objects.length - 1];
    }
    if (isDate(value)) {
      const ms = dateTime.call(value);
      if (!Number.isFinite(ms)) fail(at, 'an invalid Date cannot be put on the pasteboard');
      return ['d', ms];
    }
    if (value instanceof URL) {
      if (!top) fail(at, 'a URL can only be the whole value of a type, not nested in it');
      return ['u', value.href];
    }
    if (value instanceof UIImage || value instanceof UIColor || value instanceof NSAttributedString) {
      const kind = value instanceof UIImage ? 'a UIImage' : value instanceof UIColor ? 'a UIColor'
                                                          : 'an NSAttributedString';
      if (top !== 'item') {
        fail(at, kind + (top ? ' cannot be set with setValue; put it in an item'
                             : ' can only be the whole value of a type, not nested in it'));
      }
      slots.objects.push(value);
      return ['o', slots.base + slots.objects.length - 1];
    }
    const isArray = Array.isArray(value);
    if (!isArray) {
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) {
        const name = (value.constructor && value.constructor.name) || 'an object that is not a plain object';
        fail(at, 'only plain objects can be put on the pasteboard, got ' + name);
      }
    }
    if (ancestors.has(value)) fail(at, 'circular structures cannot be put on the pasteboard');
    ancestors.add(value);
    let tree;
    if (isArray) {
      const list = [];
      for (let i = 0; i < value.length; i++) {
        const element = value[i];
        if (element === undefined) fail(at + '[' + i + ']', 'undefined cannot be put on the pasteboard; ' + ALLOWED);
        list.push(encodeValue(element, at + '[' + i + ']', false, slots, ancestors));
      }
      tree = ['a', list];
    } else {
      const map = {};
      for (const key of Object.keys(value)) {
        if (!key.isWellFormed()) fail(at, 'strings with an unpaired surrogate cannot be put on the pasteboard');
        const member = value[key];
        // Following the conversion rules: a member that is undefined counts as not written
        if (member === undefined) continue;
        setMember(map, key, encodeValue(member, memberPath(at, key), false, slots, ancestors));
      }
      tree = ['m', map];
    }
    ancestors.delete(value);
    return tree;
  }

  // Items: an array of objects whose keys are types. The key 'automatic' lets the system pick the
  // types from the value
  function encodeItems(items, slots) {
    if (!isIterableObject(items)) {
      throw new TypeError('items must be an array of objects whose keys are types, got ' +
                          describeValue(items));
    }
    return Array.from(items, (item, i) => {
      const at = 'items[' + i + ']';
      if (item === null || typeof item !== 'object') {
        throw new TypeError(at + ' must be an object whose keys are types, got ' + describeValue(item));
      }
      const tree = {};
      for (const type of Object.keys(item)) {
        const value = item[type];
        if (value === undefined) continue;
        if (type === '') throw new TypeError(at + ': a type cannot be an empty string');
        const path = at + '[' + JSON.stringify(type) + ']';
        if (!type.isWellFormed()) fail(path, 'strings with an unpaired surrogate cannot be put on the pasteboard');
        setMember(tree, type, encodeValue(value, path, 'item', slots, new Set()));
      }
      return tree;
    });
  }

  // ---- Reading values ----
  const SKIP = Symbol('skip');

  function decodeTree(tree, objects) {
    switch (tree[0]) {
      case 's':
      case 'b':
        return tree[1];
      case 'n':
        // Non-finite numbers come as their names: Number('NaN'), Number('-Infinity')…
        return typeof tree[1] === 'number' ? tree[1] : Number(tree[1]);
      case 'd':
        return new Date(tree[1]);
      case 'u':
        try {
          return new URL(tree[1]);
        } catch (e) {
          console.warn('[Nacre] the pasteboard holds a URL that URL cannot parse, read as a string: ' +
                       JSON.stringify(tree[1]));
          return tree[1];
        }
      case 'o':
        return objects[tree[1]];
      case 'z':
        return null;
      case 'a':
        return tree[1].map((element) => {
          const value = decodeTree(element, objects);
          return value === SKIP ? null : value;
        });
      case 'm': {
        const out = {};
        for (const key of Object.keys(tree[1])) {
          const value = decodeTree(tree[1][key], objects);
          if (value !== SKIP) setMember(out, key, value);
        }
        return out;
      }
      default:
        console.warn('[Nacre] the pasteboard holds a value of class ' + tree[1] +
                     ', which has no JS counterpart; left out');
        return SKIP;
    }
  }

  // One read: {tree, stash}. The native objects are taken from the stash right away
  function decodeRead(pasteboard, result) {
    const objects = result.stash === null ? [] : nativeCallObjectArray(pasteboard, 'nacreTakeStash:', [result.stash]);
    const value = decodeTree(result.tree, objects);
    return value === SKIP ? null : value;
  }

  defineNativeClass('UIPasteboard', class UIPasteboard extends NSObject {
    constructor() { nativeOnly(new.target); }
    // The system singleton is always alive, so the class itself holds on to its wrapper
    static get generalPasteboard() {
      return own(this, 'generalPasteboard',
                 nativeClassObject('UIPasteboard', 'generalPasteboard'));
    }
    static pasteboardWithName(name, options) {
      return nativeClassCall('UIPasteboard', 'pasteboardWithName:create:',
                             [toText(name), toBoolean(optionsOf(options).create)]);
    }
    static pasteboardWithUniqueName() {
      return nativeClassCall('UIPasteboard', 'pasteboardWithUniqueName', []);
    }
    static removePasteboardWithName(name) {
      nativeClassCallValue('UIPasteboard', 'removePasteboardWithName:', [toText(name)]);
    }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    get name() { requireNative(this, 'name'); return nativeGet(this, 'name'); }
    get isPersistent() { requireNative(this, 'isPersistent'); return nativeGet(this, 'isPersistent'); }
    get changeCount() { requireNative(this, 'changeCount'); return nativeGet(this, 'changeCount'); }
    get numberOfItems() { requireNative(this, 'numberOfItems'); return nativeGet(this, 'numberOfItems'); }
    get pasteboardTypes() {
      requireNative(this, 'pasteboardTypes');
      return nativeGet(this, 'pasteboardTypes');
    }

    get string() { requireNative(this, 'string'); return nativeGet(this, 'string'); }
    set string(value) { requireNative(this, 'string'); nativeSet(this, 'string', toTextOrNull(value)); }
    // An empty pasteboard gives an empty list; null like images and colors, nil and empty mean the
    // same in ObjC
    get strings() {
      requireNative(this, 'strings');
      const list = nativeGet(this, 'strings');
      return Array.isArray(list) && list.length === 0 ? null : list;
    }
    set strings(value) {
      requireNative(this, 'strings');
      nativeSet(this, 'strings', value == null ? null : textList(value, 'strings'));
    }
    get hasStrings() { requireNative(this, 'hasStrings'); return nativeGet(this, 'hasStrings'); }

    get URL() { requireNative(this, 'URL'); return nativeGet(this, 'URL'); }
    set URL(value) {
      requireNative(this, 'URL');
      nativeSet(this, 'URL', value == null ? null : urlText(value, 'URL'));
    }
    get URLs() {
      requireNative(this, 'URLs');
      const list = nativeGet(this, 'URLs');
      return Array.isArray(list) && list.length === 0 ? null : list;
    }
    set URLs(value) {
      requireNative(this, 'URLs');
      if (value == null) {
        nativeSet(this, 'URLs', null);
        return;
      }
      if (!isIterableObject(value)) {
        throw new TypeError('URLs must be an array of URLs or null, got ' + describeValue(value));
      }
      nativeSet(this, 'URLs', Array.from(value, (item, i) => urlText(item, 'URLs[' + i + ']')));
    }
    get hasURLs() { requireNative(this, 'hasURLs'); return nativeGet(this, 'hasURLs'); }

    // Images read back are new objects decoded from the pasteboard, not the ones written
    get image() { requireNative(this, 'image'); return nativeGetObject(this, 'image'); }
    set image(value) {
      requireNative(this, 'image');
      if (value != null && !(value instanceof UIImage)) {
        throw new TypeError('image must be a UIImage or null, got ' + describeValue(value));
      }
      nativeSetObject(this, 'image', value);
    }
    get images() {
      requireNative(this, 'images');
      const list = nativeGetObjectArray(this, 'images');
      return list.length === 0 ? null : list;
    }
    set images(value) {
      requireNative(this, 'images');
      let list = [];
      if (value != null) {
        if (!isIterableObject(value)) {
          throw new TypeError('images must be an array of UIImage or null, got ' + describeValue(value));
        }
        list = Array.from(value, (item, i) => {
          if (!(item instanceof UIImage)) {
            throw new TypeError('images[' + i + '] must be a UIImage, got ' + describeValue(item));
          }
          return item;
        });
      }
      nativeSetObjectArray(this, 'images', list);
    }
    get hasImages() { requireNative(this, 'hasImages'); return nativeGet(this, 'hasImages'); }

    // Colors read and write as strings, like everywhere else. A wrong color is a warning and the
    // value stays; one wrong color in colors and the whole write is skipped
    get color() { requireNative(this, 'color'); return colorString(nativeGetObject(this, 'color')); }
    set color(value) {
      requireNative(this, 'color');
      const color = colorArg(value, 'color');
      if (color !== undefined) nativeSetObject(this, 'color', color);
    }
    get colors() {
      requireNative(this, 'colors');
      const list = nativeGetObjectArray(this, 'colors');
      return list.length === 0 ? null : list.map(colorString);
    }
    set colors(value) {
      requireNative(this, 'colors');
      const list = [];
      if (value != null) {
        if (!isIterableObject(value)) {
          throw new TypeError('colors must be an array of colors or null, got ' + describeValue(value));
        }
        for (const item of value) {
          if (item == null) {
            console.warn('[Nacre] colors: ' + String(item) + ' is not a valid color, ignored');
            return;
          }
          const color = colorArg(item, 'colors');
          if (color === undefined) return;   // invalid, already warned; write nothing at all
          list.push(color);
        }
      }
      nativeSetObjectArray(this, 'colors', list);
    }
    get hasColors() { requireNative(this, 'hasColors'); return nativeGet(this, 'hasColors'); }

    get items() {
      requireNative(this, 'items');
      return decodeRead(this, nativeCall(this, 'nacreItems', []));
    }
    set items(value) {
      requireNative(this, 'items');
      const slots = { base: 1, objects: [] };
      const tree = encodeItems(value, slots);
      nativeCall(this, 'setItems:', [tree, ...slots.objects]);
    }
    setItems(items, options) {
      requireNative(this, 'setItems');
      const o = optionsOf(options);
      const expiration = o.expirationDate == null ? null
        : dateArg(o.expirationDate, 'setItems: options.expirationDate');
      const slots = { base: 3, objects: [] };
      const tree = encodeItems(items, slots);
      nativeCall(this, 'setItems:options:', [tree, expiration, toBoolean(o.localOnly), ...slots.objects]);
    }
    addItems(items) {
      requireNative(this, 'addItems');
      const slots = { base: 1, objects: [] };
      const tree = encodeItems(items, slots);
      nativeCall(this, 'addItems:', [tree, ...slots.objects]);
    }

    setValue(value, options) {
      requireNative(this, 'setValue');
      const type = requiredType(options, 'setValue');
      const slots = { base: 2, objects: [] };
      const tree = encodeValue(value, 'setValue: value', 'value', slots, new Set());
      nativeCall(this, 'setValue:forPasteboardType:', [tree, type, ...slots.objects]);
    }
    setData(data, options) {
      requireNative(this, 'setData');
      if (!(data instanceof Blob)) {
        throw new TypeError('setData needs a Blob, got ' + describeValue(data));
      }
      nativeCall(this, 'setData:forPasteboardType:', [data, requiredType(options, 'setData')]);
    }
    valueForPasteboardType(type) {
      requireNative(this, 'valueForPasteboardType');
      return decodeRead(this, nativeCall(this, 'valueForPasteboardType:', [toText(type)]));
    }
    valuesForPasteboardType(type, options) {
      requireNative(this, 'valuesForPasteboardType');
      const set = itemSetArg(optionsOf(options).inItemSet, 'valuesForPasteboardType: inItemSet');
      return decodeRead(this, nativeCall(this, 'valuesForPasteboardType:inItemSet:', [toText(type), set]));
    }
    // Without inItemSet: the first item, one Blob. With it (null is every item): an array
    dataForPasteboardType(type, options) {
      requireNative(this, 'dataForPasteboardType');
      const inItemSet = optionsOf(options).inItemSet;
      if (inItemSet === undefined) return nativeCallObject(this, 'dataForPasteboardType:', [toText(type)]);
      const set = itemSetArg(inItemSet, 'dataForPasteboardType: inItemSet');
      return decodeRead(this, nativeCall(this, 'dataForPasteboardType:inItemSet:', [toText(type), set]));
    }
    containsPasteboardTypes(types, options) {
      requireNative(this, 'containsPasteboardTypes');
      const list = textList(types, 'containsPasteboardTypes: types');
      const inItemSet = optionsOf(options).inItemSet;
      if (inItemSet === undefined) return nativeCall(this, 'containsPasteboardTypes:', [list]);
      const set = itemSetArg(inItemSet, 'containsPasteboardTypes: inItemSet');
      return nativeCall(this, 'containsPasteboardTypes:inItemSet:', [list, set]);
    }
    pasteboardTypesForItemSet(itemSet) {
      requireNative(this, 'pasteboardTypesForItemSet');
      return nativeCall(this, 'pasteboardTypesForItemSet:',
                        [itemSetArg(itemSet, 'pasteboardTypesForItemSet: itemSet')]);
    }
    itemSetWithPasteboardTypes(types) {
      requireNative(this, 'itemSetWithPasteboardTypes');
      return nativeCall(this, 'itemSetWithPasteboardTypes:',
                        [textList(types, 'itemSetWithPasteboardTypes: types')]);
    }

    // Detection. A misspelled pattern or an index out of range throws on the spot; the detection
    // itself is a promise. Without inItemSet: the first item; with it (null is every item): one
    // answer per item
    detectPatternsForPatterns(patterns, options) {
      requireNative(this, 'detectPatternsForPatterns');
      const list = patternList(patterns, 'detectPatternsForPatterns');
      const inItemSet = optionsOf(options).inItemSet;
      const set = inItemSet === undefined ? null
        : itemSetArg(inItemSet, 'detectPatternsForPatterns: inItemSet');
      nativeCall(this, 'nacreCheckPatterns:inItemSet:', [list, set]);
      return inItemSet === undefined
        ? nativeCallAsync(this, 'detectPatternsForPatterns:', [list])
        : nativeCallAsync(this, 'detectPatternsForPatterns:inItemSet:', [list, set]);
    }
    detectValuesForPatterns(patterns, options) {
      requireNative(this, 'detectValuesForPatterns');
      const list = patternList(patterns, 'detectValuesForPatterns');
      const inItemSet = optionsOf(options).inItemSet;
      const set = inItemSet === undefined ? null
        : itemSetArg(inItemSet, 'detectValuesForPatterns: inItemSet');
      nativeCall(this, 'nacreCheckPatterns:inItemSet:', [list, set]);
      const pending = inItemSet === undefined
        ? nativeCallAsync(this, 'detectValuesForPatterns:', [list])
        : nativeCallAsync(this, 'detectValuesForPatterns:inItemSet:', [list, set]);
      return pending.then((result) => decodeRead(this, result));
    }
  });

  // ---- What detection finds ----
  // Only the system makes them: detectValuesForPatterns hands them out
  defineNativeClass('DDMatch', class DDMatch extends NSObject {
    constructor() { nativeOnly(new.target); }
    get matchedString() { requireNative(this, 'matchedString'); return nativeGet(this, 'matchedString'); }
  });

  defineNativeClass('DDMatchLink', class DDMatchLink extends DDMatch {
    get URL() { requireNative(this, 'URL'); return nativeGet(this, 'URL'); }
  });

  defineNativeClass('DDMatchPhoneNumber', class DDMatchPhoneNumber extends DDMatch {
    get phoneNumber() { requireNative(this, 'phoneNumber'); return nativeGet(this, 'phoneNumber'); }
    get label() { requireNative(this, 'label'); return nativeGet(this, 'label'); }
  });

  defineNativeClass('DDMatchEmailAddress', class DDMatchEmailAddress extends DDMatch {
    get emailAddress() { requireNative(this, 'emailAddress'); return nativeGet(this, 'emailAddress'); }
    get label() { requireNative(this, 'label'); return nativeGet(this, 'label'); }
  });

  defineNativeClass('DDMatchPostalAddress', class DDMatchPostalAddress extends DDMatch {
    get street() { requireNative(this, 'street'); return nativeGet(this, 'street'); }
    get city() { requireNative(this, 'city'); return nativeGet(this, 'city'); }
    get state() { requireNative(this, 'state'); return nativeGet(this, 'state'); }
    get postalCode() { requireNative(this, 'postalCode'); return nativeGet(this, 'postalCode'); }
    get country() { requireNative(this, 'country'); return nativeGet(this, 'country'); }
  });

  // Dates cross as milliseconds, time zones as their identifiers ('America/Los_Angeles')
  const toDate = (ms) => (ms === null ? null : new Date(ms));
  defineNativeClass('DDMatchCalendarEvent', class DDMatchCalendarEvent extends DDMatch {
    get isAllDay() { requireNative(this, 'isAllDay'); return nativeGet(this, 'isAllDay'); }
    get startDate() { requireNative(this, 'startDate'); return toDate(nativeGet(this, 'startDate')); }
    get startTimeZone() { requireNative(this, 'startTimeZone'); return nativeGet(this, 'startTimeZone'); }
    get endDate() { requireNative(this, 'endDate'); return toDate(nativeGet(this, 'endDate')); }
    get endTimeZone() { requireNative(this, 'endTimeZone'); return nativeGet(this, 'endTimeZone'); }
  });

  defineNativeClass('DDMatchShipmentTrackingNumber', class DDMatchShipmentTrackingNumber extends DDMatch {
    get carrier() { requireNative(this, 'carrier'); return nativeGet(this, 'carrier'); }
    get trackingNumber() { requireNative(this, 'trackingNumber'); return nativeGet(this, 'trackingNumber'); }
  });

  defineNativeClass('DDMatchFlightNumber', class DDMatchFlightNumber extends DDMatch {
    get airline() { requireNative(this, 'airline'); return nativeGet(this, 'airline'); }
    get flightNumber() { requireNative(this, 'flightNumber'); return nativeGet(this, 'flightNumber'); }
  });

  defineNativeClass('DDMatchMoneyAmount', class DDMatchMoneyAmount extends DDMatch {
    get currency() { requireNative(this, 'currency'); return nativeGet(this, 'currency'); }
    get amount() { requireNative(this, 'amount'); return nativeGet(this, 'amount'); }
  });
})
