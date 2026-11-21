// File reading and writing
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    defineNativeClass, nativeCallAsync, nativeGet, nativeOnly,
  } = ctx;

  // ---------- File reading and writing ----------
  //
  // All Promises. Not because of the "async is always a Promise" principle, but because **JS runs
  // on the main thread**: reading a file synchronously would freeze the UI. The storage above can
  // be synchronous because UserDefaults is an in-memory cache.
  //
  // This class name isn't an ObjC class name: on iOS the "read and write files" capability is
  // spread over NSFileManager / NSData / NSString, and no single native object can serve as it
  // directly, so this upper-layer object is our own. Underneath it uses
  // NSFileManager.defaultManager.
  function filePath(value, what) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(what + ': path must be a non-empty string');
    }
    return value;
  }

  defineNativeClass('FileSystem', class FileSystem {
    constructor() { nativeOnly(new.target); }

    // Four directory constants, as absolute paths. JS joins paths itself; that is plain string
    // processing
    /** Backed up; put user data here */
    get documents() { return nativeGet(this, 'documents'); }
    /** **Gets cleared** when the system runs low on space */
    get caches() { return nativeGet(this, 'caches'); }
    /** Backed up; put the app's own data here */
    get applicationSupport() { return nativeGet(this, 'applicationSupport'); }
    /** The system may delete it at any time */
    get temporary() { return nativeGet(this, 'temporary'); }
    /**
     * Where the project's assets/ is inside the app bundle. A read-only directory: writes are
     * rejected on a real device
     */
    get assets() { return nativeGet(this, 'assets'); }

    readText(path) {
      return nativeCallAsync(this, 'readText', [filePath(path, 'readText')]);
    }
    readBytes(path) {
      return nativeCallAsync(this, 'readBytes', [filePath(path, 'readBytes')]);
    }
    writeText(path, text) {
      const p = filePath(path, 'writeText');
      if (typeof text !== 'string') {
        throw new TypeError('writeText: the second argument must be a string');
      }
      return nativeCallAsync(this, 'writeText', [p, text]).then(() => undefined);
    }
    /**
     * The second argument takes a Blob. To write an ArrayBuffer, wrap it first with new
     * Blob([buffer])
     */
    writeBytes(path, blob) {
      const p = filePath(path, 'writeBytes');
      if (!(blob instanceof Blob)) {
        throw new TypeError('writeBytes: the second argument must be a Blob');
      }
      return nativeCallAsync(this, 'writeBytes', [p, blob]).then(() => undefined);
    }
    exists(path) {
      return nativeCallAsync(this, 'exists', [filePath(path, 'exists')]);
    }
    /** A directory is removed together with its contents */
    remove(path) {
      return nativeCallAsync(this, 'remove', [filePath(path, 'remove')]).then(() => undefined);
    }
    /** Intermediate directories are created automatically; no error if it already exists */
    makeDirectory(path) {
      return nativeCallAsync(this, 'makeDirectory', [filePath(path, 'makeDirectory')])
        .then(() => undefined);
    }
    /** Names only, without paths */
    readDirectory(path) {
      return nativeCallAsync(this, 'readDirectory', [filePath(path, 'readDirectory')]);
    }
    /** { size, isDirectory, modified }, where modified is a timestamp in milliseconds */
    stat(path) {
      return nativeCallAsync(this, 'stat', [filePath(path, 'stat')]);
    }
    move(from, to) {
      return nativeCallAsync(this, 'move', [filePath(from, 'move'), filePath(to, 'move')])
        .then(() => undefined);
    }
    copy(from, to) {
      return nativeCallAsync(this, 'copy', [filePath(from, 'copy'), filePath(to, 'copy')])
        .then(() => undefined);
    }
  });


  // What this part provides to the others
  Object.assign(ctx, { filePath });
})
