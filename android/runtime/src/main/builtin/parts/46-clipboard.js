// The clipboard: application.clipboardManager (ClipboardManager), and the two value classes
// ClipData and ClipDescription. The native side is ClipboardDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. application.clipboardManager is added to the existing Application
// (21-application.js) without changing that file.
//
// ClipData and ClipDescription are values, not wrappers of native objects: frozen, and every read
// of primaryClip gives a new ClipData. What is on the clipboard comes over from native as JSON; what
// JS puts on it goes over as a plain object. Each item has text, htmlText or uri (strings); Java's
// items that carry an Intent are not provided. The MIME types are worked out from the items, so
// they always match what is in them. Java's newPlainText / newHtmlText / newRawUri are covered by
// the constructor; hasPrimaryClip() is primaryClipDescription !== null; clearPrimaryClip() is
// primaryClip = null.
(function (ctx) {
  'use strict';

  const {
    Application,
    defineNativeClass,
    define,
    describeValue,
    kSubscribe,
    nativeCallObject,
    nativeGet,
    nativeOnly,
    nativeSet,
    subscribeNative,
    toTextOrNull,
  } = ctx;

  const kToken = Symbol('clip');
  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  // What a clip is: its label, MIME types, when it was put on the clipboard and the flags. Given by
  // the system or built together with a ClipData; cannot be new'ed
  class ClipDescription {
    #label; #mimeTypes; #timestamp; #isStyledText; #isSensitive; #isRemoteDevice;
    constructor(token, raw) {
      if (token !== kToken) throw new TypeError('Illegal constructor: ClipDescription is built with a ClipData');
      this.#label = raw.label;
      this.#mimeTypes = Object.freeze(raw.mimeTypes.slice());
      this.#timestamp = raw.timestamp;
      this.#isStyledText = raw.isStyledText;
      this.#isSensitive = raw.isSensitive;
      this.#isRemoteDevice = raw.isRemoteDevice;
      Object.freeze(this);
    }
    // The label the App that copied it gave (for the user to see what it is); null when there is
    // none
    get label() { return this.#label; }
    // The MIME types of the items, in order of first appearance, without repeats: 'text/plain',
    // 'text/html', 'text/uri-list'; content another App copied may have others
    get mimeTypes() { return this.#mimeTypes; }
    // When it was put on the clipboard: milliseconds since 1970 (new Date(timestamp) works). null
    // for one that has not been on the clipboard
    get timestamp() { return this.#timestamp; }
    // Whether the first item carries styled text. Only known for what is on the clipboard, from
    // Android 12; otherwise null
    get isStyledText() { return this.#isStyledText; }
    // Marked as sensitive (a password, a code): from Android 13 the system does not show its
    // content in the "copied" preview
    get isSensitive() { return this.#isSensitive; }
    // Came from another device (copied on another device and synced over)
    get isRemoteDevice() { return this.#isRemoteDevice; }
  }

  // One item: an object { text, htmlText, uri }, each a string or null. Per Web IDL members that
  // are undefined count as not given
  function toItem(v, what) {
    if (!isObject(v)) throw new TypeError(what + ': expected an object, got ' + describeValue(v));
    const item = { text: toTextOrNull(v.text), htmlText: toTextOrNull(v.htmlText), uri: toTextOrNull(v.uri) };
    if (item.text === null && item.htmlText === null && item.uri === null) {
      throw new TypeError(what + ': an item needs text, htmlText or uri');
    }
    if (item.htmlText !== null && item.text === null) {
      throw new TypeError(what + ': htmlText needs text too (the plain text for receivers that do not read HTML)');
    }
    return Object.freeze(item);
  }

  // The MIME types the items make up, in order of first appearance
  function mimeTypesOf(items) {
    const out = [];
    const add = (t) => { if (!out.includes(t)) out.push(t); };
    for (const item of items) {
      if (item.htmlText !== null) add('text/html');
      else if (item.text !== null) add('text/plain');
      if (item.uri !== null) add('text/uri-list');
    }
    return out;
  }

  // The plain object handed to native when a ClipData is put on the clipboard. Read through the
  // private fields, not the public getters a subclass could override
  let payloadOf = null;

  // What is on the clipboard: a description and one or more items.
  // new ClipData({ label, items, isSensitive }): items is an array of { text, htmlText, uri }
  class ClipData {
    #description; #items;
    constructor(init, raw) {
      if (init === kToken) {
        // From native: what is on the clipboard
        this.#items = Object.freeze(raw.items.map((i) => Object.freeze({ text: i.text, htmlText: i.htmlText, uri: i.uri })));
        this.#description = new ClipDescription(kToken, raw);
      } else {
        if (arguments.length < 1) throw new TypeError("Failed to construct 'ClipData': 1 argument required, but only 0 present.");
        const o = init == null ? {} : init;
        if (!isObject(o)) throw new TypeError("Failed to construct 'ClipData': the argument is not an object.");
        const list = o.items;
        if (list === undefined) throw new TypeError("Failed to construct 'ClipData': required member items is undefined.");
        if (!isObject(list) || typeof list[Symbol.iterator] !== 'function') {
          throw new TypeError("Failed to construct 'ClipData': items must be an array, got " + describeValue(list));
        }
        const items = Array.from(list, (v, i) => toItem(v, "Failed to construct 'ClipData': items[" + i + ']'));
        if (items.length === 0) throw new TypeError("Failed to construct 'ClipData': items must not be empty");
        this.#items = Object.freeze(items);
        this.#description = new ClipDescription(kToken, {
          label: toTextOrNull(o.label),
          mimeTypes: mimeTypesOf(items),
          timestamp: null,
          isStyledText: null,
          isSensitive: Boolean(o.isSensitive),
          isRemoteDevice: false,
        });
      }
      Object.freeze(this);
    }
    get description() { return this.#description; }
    // The items, frozen: each is { text, htmlText, uri }
    get items() { return this.#items; }
    static {
      payloadOf = (v) => {
        if (!isObject(v) || !(#items in v)) return undefined;
        const d = v.#description;
        return {
          label: d.label,
          mimeTypes: d.mimeTypes.slice(),
          isSensitive: d.isSensitive,
          items: v.#items.map((i) => ({ text: i.text, htmlText: i.htmlText, uri: i.uri })),
        };
      };
    }
  }

  // The system clipboard. One per process: application.clipboardManager; cannot be new'ed
  class ClipboardManager extends EventTarget {
    constructor() {
      super();
      nativeOnly(new.target);
    }

    // What is on the clipboard, null when it is empty. Reading fetches the content: from Android 12,
    // when the content came from another App, the system shows "pasted from your clipboard"; while
    // the App does not have focus it reads null. Writing a ClipData puts it on the clipboard;
    // writing null clears it
    get primaryClip() {
      const raw = nativeGet(this, 'primaryClip');
      return raw === null ? null : new ClipData(kToken, raw);
    }
    set primaryClip(value) {
      if (value == null) {
        nativeSet(this, 'primaryClip', null);
        return;
      }
      const payload = payloadOf(value);
      if (payload === undefined) {
        throw new TypeError("Failed to set the 'primaryClip' property on 'ClipboardManager': the value is not of type 'ClipData'.");
      }
      nativeSet(this, 'primaryClip', payload);
    }

    // What is on the clipboard without fetching the content (no "pasted" notice); null when empty
    get primaryClipDescription() {
      const raw = nativeGet(this, 'primaryClipDescription');
      return raw === null ? null : new ClipDescription(kToken, raw);
    }

    [kSubscribe](type, on) {
      if (type === 'primaryclipchange') subscribeNative(this, type, on);
    }
  }
  defineNativeClass('ClipboardManager', ClipboardManager);
  define(globalThis, 'ClipData', ClipData);
  define(globalThis, 'ClipDescription', ClipDescription);

  // One per process, requested from native on first read
  let manager = null;
  Object.defineProperty(Application.prototype, 'clipboardManager', {
    get() {
      if (manager === null) manager = nativeCallObject(this, 'clipboardManager', []);
      return manager;
    },
    enumerable: true,
    configurable: true,
  });

  // For other parts that pass ClipData across the bridge (receiving rich content, 56-receive-content.js):
  // a ClipData from what native gives, and the plain object native takes (undefined when the value
  // is not a ClipData)
  Object.assign(ctx, {
    clipDataOf: (raw) => new ClipData(kToken, raw),
    clipPayloadOf: (v) => payloadOf(v),
  });
})
