// Receiving rich content (Android 12 and later): a keyboard sending an image, pasting, dragging in.
// View's receiveContentMimeTypes, the receivecontent event (ReceiveContentEvent) and
// performReceiveContent(); and application.contentResolver (ContentResolver, every version), which
// reads the content:// addresses such content comes as. The native side is
// ReceiveContentDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing View and Application without changing
// their files.
//
// - receiveContentMimeTypes is state: a list of MIME types, read back as a frozen copy, default [].
//   Not a list, or an empty string in it, throws TypeError; a type starting with '*' logs a warning
//   and the whole write has no effect (Java throws for it).
// - receivecontent is dispatched on the spot (the system wants to know what is left right away)
//   and is not cancelable; it only comes while receiveContentMimeTypes is not empty. remaining is
//   writable and starts as clip: null means the listener took everything, another ClipData is what
//   goes on to the view's own handling (a text field inserts text).
// - performReceiveContent hands the view content as if the user had; it returns what is left (a new
//   ClipData) or null. InvalidStateError while the view is not attached.
// - On Android 11 the View members and ReceiveContentEvent are not defined.
// - contentResolver.read reads in the background and resolves with a Blob; NotFoundError when there
//   is nothing at the address, NotAllowedError when this App may not read it, NotReadableError for
//   other failures (a DOMException whose cause is the Java exception); RangeError when out of memory.
(function (ctx) {
  'use strict';

  const {
    Application,
    IGNORE,
    addEventListenerOn,
    attachedNative,
    clipDataOf,
    clipPayloadOf,
    define,
    defineEventClass,
    defineNativeClass,
    defineViewState,
    describeValue,
    dispatchEventOn,
    enumArgument,
    nativeCall,
    nativeCallAsync,
    nativeCallObject,
    nativeClassCallValue,
    nativeOnly,
    nativeSet,
    requireAttached,
  } = ctx;
  const { View } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');

  // ---- ContentResolver ----

  // Errors come back as { '@error': { name, message, exception, detail } }: a DOMException whose
  // cause is an Error named after the Java exception
  function settled(result) {
    if (result !== null && typeof result === 'object' && Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, exception, detail } = result['@error'];
      const error = new ctx.DOMException(message, name);
      const cause = new Error(detail);
      define(cause, 'name', exception);
      define(error, 'cause', cause);
      throw error;
    }
    return result;
  }

  class ContentResolver {
    constructor() {
      nativeOnly(new.target);
    }

    // The MIME type of what is at the address, or null when the provider does not say
    getType(uri) {
      if (arguments.length < 1) {
        throw new TypeError("Failed to execute 'getType' on 'ContentResolver': 1 argument required, but only 0 present.");
      }
      return nativeCall(this, 'getType', [`${uri}`]);
    }

    // Reads what is at the address in the background: a Blob whose type is getType(uri) (empty
    // when unknown)
    read(uri) {
      try {
        if (arguments.length < 1) {
          throw new TypeError("Failed to execute 'read' on 'ContentResolver': 1 argument required, but only 0 present.");
        }
        return nativeCallAsync(this, 'read', [`${uri}`]).then(settled);
      } catch (err) {
        return Promise.reject(err);
      }
    }
  }
  defineNativeClass('ContentResolver', ContentResolver);

  // One per process, requested from native on first read
  let resolver = null;
  Object.defineProperty(Application.prototype, 'contentResolver', {
    get() {
      if (resolver === null) resolver = nativeCallObject(this, 'contentResolver', []);
      return resolver;
    },
    enumerable: true,
    configurable: true,
  });

  // ---- The View members: Android 12 and later ----

  if (nativeClassCallValue('@build', 'hasSdk', [31]) !== true) return;

  const sourceOf = (v, what) => enumArgument('receiveContentSource', v, what);

  const ReceiveContentEvent = defineEventClass('ReceiveContentEvent', Event, {
    clip: ['ClipData', null],
    source: [sourceOf, 'app'],
    isPlainTextRequested: ['boolean', false],
    linkUri: ['string?', null],
  }, {
    // clip and source have no sensible default: required, as PromiseRejectionEvent's promise
    check: (init, name) => {
      for (const key of ['clip', 'source']) {
        if (init[key] === undefined) {
          throw new TypeError("Failed to construct '" + name + "': required member " + key + ' is undefined.');
        }
      }
    },
  });
  // remaining: writable, starts as clip. null or a ClipData; anything else throws TypeError
  const remainingOf = new WeakMap();  // ReceiveContentEvent -> what was written
  Object.defineProperty(ReceiveContentEvent.prototype, 'remaining', {
    get() {
      if (!(this instanceof ReceiveContentEvent)) throw new TypeError('Illegal invocation');
      return remainingOf.has(this) ? remainingOf.get(this) : this.clip;
    },
    set(v) {
      if (!(this instanceof ReceiveContentEvent)) throw new TypeError('Illegal invocation');
      if (v === undefined) v = null;
      if (v !== null && clipPayloadOf(v) === undefined) {
        throw new TypeError("Failed to set the 'remaining' property on 'ReceiveContentEvent': " +
                            "the value is not of type 'ClipData'.");
      }
      remainingOf.set(this, v);
    },
    enumerable: true,
    configurable: true,
  });

  // The system handed the view content (dispatched synchronously by native): dispatch the public
  // event, then tell native what is left, within the same dispatch
  const RECEIVE = '@receivecontent';
  const wired = new WeakSet();  // views that have the internal listener
  function onReceive(e) {
    const view = this;
    const { clip: raw, source, isPlainTextRequested, linkUri } = e.detail;
    const clip = clipDataOf(raw);
    const event = new ReceiveContentEvent('receivecontent', { clip, source, isPlainTextRequested, linkUri });
    dispatchEventOn(view, event);
    const standIn = attachedNative(view);
    if (standIn === null) return;
    const left = event.remaining;
    if (left === clip) nativeCall(standIn, '@remaining', ['same', null]);
    else if (left === null) nativeCall(standIn, '@remaining', ['none', null]);
    else nativeCall(standIn, '@remaining', ['clip', clipPayloadOf(left)]);
  }

  // The MIME types this view takes beyond what it handles itself ('image/*', 'image/gif'). Not
  // empty: receivecontent is dispatched, and a keyboard offers to send these
  defineViewState(View, 'receiveContentMimeTypes', {
    order: 1020,
    initial: Object.freeze([]),
    convert: (v, what) => {
      // Per Web IDL's sequence: an iterable object; a string does not count
      if (!isObject(v) || typeof v[Symbol.iterator] !== 'function') {
        throw new TypeError(what + ': expected an array of MIME types, got ' + describeValue(v));
      }
      const types = Array.from(v, (t) => `${t}`);
      if (types.includes('')) throw new TypeError(what + ': a MIME type cannot be an empty string');
      const wild = types.find((t) => t.startsWith('*'));
      if (wild !== undefined) {
        console.warn('[Nacre] ' + what + ': ' + JSON.stringify(wild) + ' is not accepted (a type cannot start ' +
                     "with '*'; give 'image/*' and the like), ignored");
        return IGNORE;
      }
      return Object.freeze(types);
    },
    apply: (standIn, value, page, view) => {
      if (value.length > 0 && !wired.has(view)) {
        wired.add(view);
        addEventListenerOn(view, RECEIVE, onReceive);
      }
      nativeSet(standIn, 'receiveContentMimeTypes', value);
    },
  });

  // Hands the view content as if the user had (an App's own "paste" button). Returns what nobody
  // took, or null
  Object.defineProperty(View.prototype, 'performReceiveContent', {
    value: function performReceiveContent(options) {
      const where = "Failed to execute 'performReceiveContent' on 'View'";
      if (arguments.length < 1) throw new TypeError(where + ': 1 argument required, but only 0 present.');
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(where + ": parameter 1 is not of type 'object'.");
      if (o.clip === undefined) throw new TypeError(where + ': required member clip is undefined.');
      const payload = clipPayloadOf(o.clip);
      if (payload === undefined) throw new TypeError(where + ": clip is not of type 'ClipData'.");
      const source = o.source === undefined ? 'app' : sourceOf(o.source, where + ': source');
      const plain = Boolean(o.isPlainTextRequested);
      const linkUri = o.linkUri == null ? null : `${o.linkUri}`;
      const standIn = requireAttached(this, 'performReceiveContent');
      const raw = nativeCall(standIn, 'performReceiveContent', [payload, source, plain, linkUri]);
      return raw === null ? null : clipDataOf(raw);
    },
    writable: true,
    enumerable: false,
    configurable: true,
  });

})
