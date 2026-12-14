// Picking and saving photos: activity.pickVisualMedia(), the writing half of
// application.contentResolver and the MediaStore constants. The native side is MediaDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Activity (10-view.js) and ContentResolver
// (56-receive-content.js) without changing those files.
//
// - pickVisualMedia shows the system's photo picker (the file chooser where there is none) and
//   resolves to the content:// addresses picked, [] when the user backs out. It needs no
//   permission. Options are checked on the spot; one pick at a time per activity
//   (InvalidStateError); the activity destroyed while picking rejects with AbortError.
// - insert / update / delete / write return Promises and, like read, reject with TypeError for
//   wrong arguments. values is an object of column name -> string, finite number, boolean, null or
//   Uint8Array; a member that is undefined is left out. write takes a Blob, an ArrayBuffer or a view
//   of one, and truncates first unless { append: true }.
// - takePersistableUriPermission / releasePersistableUriPermission are synchronous and throw the
//   same DOMExceptions the Promises reject with (NotAllowedError when there is no grant to keep).
// - MediaStore has only static members, Java's names: the volume names, each collection's
//   EXTERNAL_CONTENT_URI and getContentUri(volumeName), MediaColumns' column names. Fetched from
//   native on first use.
(function (ctx) {
  'use strict';

  const {
    Activity,
    colorArgument,
    define,
    describeValue,
    enumArgument,
    isDestroyed,
    nativeCall,
    nativeCallAsync,
    nativeClassCallValue,
    nativeGet,
    requireInstance,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;
  const { ContentResolver } = globalThis;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method, on) => "Failed to execute '" + method + "' on '" + on + "'";

  function requireArguments(count, needed, method, on) {
    if (count < needed) {
      throw new TypeError(failed(method, on) + ': ' + needed + ' argument' + (needed > 1 ? 's' : '') +
                          ' required, but only ' + count + ' present.');
    }
  }

  // Errors native gives back as { '@error': { name, message, exception, detail } }: a DOMException
  // whose cause is an Error named after the Java exception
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

  // Runs fn and turns what it throws into a rejection
  function rejecting(fn) {
    try {
      return fn();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  // ---- Picking ----

  let maxLimit = null;
  function pickImagesMaxLimit() {
    if (maxLimit === null) maxLimit = nativeClassCallValue('@media', 'pickImagesMaxLimit', []);
    return maxLimit;
  }

  // Activities with a picker open
  const picking = new WeakSet();

  define(Activity.prototype, 'pickVisualMedia', function pickVisualMedia(options) {
    const what = failed('pickVisualMedia', 'Activity');
    const o = options == null ? {} : options;
    if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    const mediaType = o.mediaType === undefined
      ? 'imageAndVideo'
      : enumArgument('pickVisualMediaType', o.mediaType, what + ': mediaType');
    const mimeType = toTextOrNull(o.mimeType);
    if (mimeType === '') throw new TypeError(what + ': mimeType is empty');
    const maxItems = o.maxItems === undefined ? 1 : toInteger(o.maxItems, what + ': maxItems');
    if (maxItems < 1) throw new RangeError(what + ': maxItems must be at least 1, got ' + maxItems);
    const limit = pickImagesMaxLimit();
    if (maxItems > limit) {
      throw new RangeError(what + ': maxItems must be at most ' + limit + ' (the picker\'s limit), got ' + maxItems);
    }
    const isOrderedSelection = Boolean(o.isOrderedSelection);
    const defaultTab = o.defaultTab === undefined
      ? 'photos'
      : enumArgument('pickVisualMediaTab', o.defaultTab, what + ': defaultTab');
    const accentColor = o.accentColor == null ? null : colorArgument(what + ': accentColor', o.accentColor);
    if (isDestroyed(this)) {
      throw new ctx.DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
    }
    if (picking.has(this)) {
      throw new ctx.DOMException(what + ': a picker opened on this activity is still waiting for the user',
                                 'InvalidStateError');
    }
    const answer = nativeCallAsync(this, 'pickVisualMedia',
                                   [mediaType, mimeType, maxItems, isOrderedSelection, defaultTab, accentColor]);
    picking.add(this);
    const done = () => { picking.delete(this); };
    return answer.then(
      (uris) => { done(); return uris; },
      (err) => { done(); throw err; },
    );
  });

  // Activities with a camera capture open
  const taking = new WeakSet();

  define(Activity.prototype, 'takePicture', function takePicture(options) {
    const what = failed('takePicture', 'Activity');
    requireInstance(this, Activity, what);
    const o = options == null ? {} : options;
    if (!isObject(o) || Array.isArray(o)) {
      throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    }
    let outputPath = null;
    if (o.path !== undefined && o.path !== null) {
      if (typeof o.path !== 'string' || o.path === '') {
        throw new TypeError(what + ': options.path must be a non-empty string, got ' + describeValue(o.path));
      }
      if (!o.path.startsWith('/')) {
        throw new TypeError(what + ": options.path must be absolute (start with '/'), got " + JSON.stringify(o.path));
      }
      outputPath = o.path;
    }
    if (isDestroyed(this)) {
      throw new ctx.DOMException(what + ': the activity has been destroyed', 'InvalidStateError');
    }
    if (taking.has(this)) {
      throw new ctx.DOMException(what + ': a camera capture opened on this activity is still waiting for the user',
                                 'InvalidStateError');
    }
    const answer = nativeCallAsync(this, 'takePicture', [outputPath]);
    taking.add(this);
    const done = () => { taking.delete(this); };
    return answer.then(
      (path) => { done(); return path; },
      (err) => { done(); throw err; },
    );
  });

  // ---- ContentResolver: writing ----

  // values -> { map, blobs }: binary values travel as Blobs after the first `offset` arguments, the
  // map holding their position
  function contentValues(values, what, offset) {
    if (!isObject(values) || typeof values === 'function') {
      throw new TypeError(what + ': values must be an object, got ' + describeValue(values));
    }
    const map = {};
    const blobs = [];
    for (const key of Object.keys(values)) {
      if (key === '') throw new TypeError(what + ': a column name is empty');
      const v = values[key];
      if (v === undefined) continue;
      if (v === null || typeof v === 'string' || typeof v === 'boolean') {
        map[key] = v;
      } else if (typeof v === 'number') {
        if (!Number.isFinite(v)) throw new TypeError(what + ': column ' + JSON.stringify(key) + ' is not a finite number');
        map[key] = v;
      } else if (v instanceof Uint8Array) {
        map[key] = { '@blob': offset + blobs.length };
        blobs.push(new Blob([v]));
      } else {
        throw new TypeError(what + ': column ' + JSON.stringify(key) + ' has an unsupported value ' + describeValue(v) +
                            '; expected a string, a number, a boolean, null or a Uint8Array');
      }
    }
    return { map, blobs };
  }

  // Adds a row; resolves to its address, or null when the provider gives none
  define(ContentResolver.prototype, 'insert', function insert(uri, values) {
    return rejecting(() => {
      requireArguments(arguments.length, 2, 'insert', 'ContentResolver');
      const { map, blobs } = contentValues(values, failed('insert', 'ContentResolver'), 2);
      return nativeCallAsync(this, 'insert', [`${uri}`, map, ...blobs]).then(settled);
    });
  });

  // Changes the row(s) at the address; resolves to how many changed
  define(ContentResolver.prototype, 'update', function update(uri, values) {
    return rejecting(() => {
      requireArguments(arguments.length, 2, 'update', 'ContentResolver');
      const { map, blobs } = contentValues(values, failed('update', 'ContentResolver'), 2);
      return nativeCallAsync(this, 'update', [`${uri}`, map, ...blobs]).then(settled);
    });
  });

  // Deletes the row(s) at the address; resolves to how many went
  define(ContentResolver.prototype, 'delete', ({
    delete(uri) {
      return rejecting(() => {
        requireArguments(arguments.length, 1, 'delete', 'ContentResolver');
        return nativeCallAsync(this, 'delete', [`${uri}`]).then(settled);
      });
    },
  }).delete);

  // Writes the bytes to what is at the address, in the background
  define(ContentResolver.prototype, 'write', function write(uri, data, options) {
    return rejecting(() => {
      const what = failed('write', 'ContentResolver');
      requireArguments(arguments.length, 2, 'write', 'ContentResolver');
      let blob;
      if (data instanceof Blob) blob = data;
      else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) blob = new Blob([data]);
      else throw new TypeError(what + ': data must be a Blob, an ArrayBuffer or an ArrayBufferView, got ' + describeValue(data));
      const o = options == null ? {} : options;
      if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
      return nativeCallAsync(this, 'write', [`${uri}`, Boolean(o.append), blob]).then(settled).then(() => undefined);
    });
  });

  // { read, write } -> the two flags; read defaults to true, write to false
  function grantFlags(options, what) {
    const o = options == null ? {} : options;
    if (!isObject(o)) throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    const read = o.read === undefined ? true : Boolean(o.read);
    const write = Boolean(o.write);
    if (!read && !write) throw new TypeError(what + ': read or write must be true');
    return [read, write];
  }

  // Keeps the access the system granted to this address (a picked photo, say) across restarts
  define(ContentResolver.prototype, 'takePersistableUriPermission', function takePersistableUriPermission(uri, options) {
    const what = failed('takePersistableUriPermission', 'ContentResolver');
    requireArguments(arguments.length, 1, 'takePersistableUriPermission', 'ContentResolver');
    const flags = grantFlags(options, what);
    settled(nativeCall(this, 'takePersistableUriPermission', [`${uri}`, ...flags]));
  });

  // Gives a kept access back
  define(ContentResolver.prototype, 'releasePersistableUriPermission', function releasePersistableUriPermission(uri, options) {
    const what = failed('releasePersistableUriPermission', 'ContentResolver');
    requireArguments(arguments.length, 1, 'releasePersistableUriPermission', 'ContentResolver');
    const flags = grantFlags(options, what);
    settled(nativeCall(this, 'releasePersistableUriPermission', [`${uri}`, ...flags]));
  });

  // The accesses this App keeps: { uri, isReadPermission, isWritePermission, persistedTime }
  Object.defineProperty(ContentResolver.prototype, 'persistedUriPermissions', {
    get() {
      return Object.freeze(nativeGet(this, 'persistedUriPermissions').map((p) => Object.freeze(p)));
    },
    enumerable: true,
    configurable: true,
  });

  // ---- MediaStore ----

  let constants = null;
  const constant = () => {
    if (constants === null) {
      const c = nativeClassCallValue('@media', 'constants', []);
      Object.freeze(c.columns);
      constants = c;
    }
    return constants;
  };

  // One collection: its address on the primary external volume (not for Files, as in Java) and its
  // address on a given volume
  function collection(key, withExternal) {
    const o = {};
    if (withExternal) {
      Object.defineProperty(o, 'EXTERNAL_CONTENT_URI', { get: () => constant()[key], enumerable: true });
    }
    Object.defineProperty(o, 'getContentUri', {
      value: function getContentUri(volumeName) {
        if (arguments.length < 1) {
          throw new TypeError("Failed to execute 'getContentUri': 1 argument required, but only 0 present.");
        }
        const volume = toText(volumeName);
        if (volume === '') throw new TypeError("Failed to execute 'getContentUri': the volume name is empty");
        return nativeClassCallValue('@media', 'getContentUri', [key, volume]);
      },
      enumerable: true,
    });
    return Object.freeze(o);
  }

  class MediaStore {
    constructor() {
      throw new TypeError('Illegal constructor: MediaStore only has static members');
    }
    static get VOLUME_EXTERNAL() { return constant().VOLUME_EXTERNAL; }
    static get VOLUME_EXTERNAL_PRIMARY() { return constant().VOLUME_EXTERNAL_PRIMARY; }
    static get MediaColumns() { return constant().columns; }
  }
  const statics = {
    Images: Object.freeze({ Media: collection('images', true) }),
    Video: Object.freeze({ Media: collection('video', true) }),
    Audio: Object.freeze({ Media: collection('audio', true) }),
    Downloads: collection('downloads', true),
    Files: collection('files', false),
  };
  for (const [name, value] of Object.entries(statics)) {
    Object.defineProperty(MediaStore, name, { value, enumerable: true });
  }
  define(globalThis, 'MediaStore', MediaStore);
})
