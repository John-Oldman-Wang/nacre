// File I/O: application.fileSystem, whose class is FileSystem. The native side
// is FileSystemDomain.kt.
//
// The functions are the same as on iOS (names, parameters, return values, errors); all return a
// Promise, and reads and writes happen on a background thread. The directories follow Android:
// files, noBackupFiles, cache, plus the read-only assets (the project's assets/, a fixed prefix the
// reading functions recognize). Paths must be absolute: anything that is not a non-empty string
// starting with / throws TypeError on the spot instead of returning a Promise.
//
// On error native resolves with {"@error": {name, message, exception, detail}}, and here it is
// turned into a DOMException rejection: name is the Web name, and cause is an Error whose name is
// the Java exception's class name and whose message is Java's description.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Members are added to the existing Application (21-application.js), without
// changing that file.
(function (ctx) {
  'use strict';

  const {
    Application,
    DOMException,
    define,
    defineNativeClass,
    nativeCallAsync,
    nativeCallObject,
    nativeGet,
    nativeOnly,
  } = ctx;

  function filePath(value, what) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(what + ': path must be a non-empty string');
    }
    if (!value.startsWith('/')) {
      throw new TypeError(what + ": path must be absolute (start with '/'), got '" + value + "'");
    }
    return value;
  }

  function settled(result) {
    if (result !== null && typeof result === 'object' && !(result instanceof ArrayBuffer) &&
        Object.prototype.hasOwnProperty.call(result, '@error')) {
      const { name, message, exception, detail } = result['@error'];
      const error = new DOMException(message, name);
      const cause = new Error(detail);
      define(cause, 'name', exception);
      define(error, 'cause', cause);
      throw error;
    }
    return result;
  }
  const nothing = () => undefined;

  class FileSystem {
    constructor() { nativeOnly(new.target); }

    // Absolute path of the directory, without a trailing /. Does not change while the app runs Not
    // deleted by the system; included in auto backup by default
    get files() { return nativeGet(this, 'files'); }
    // Not deleted by the system; not included in backups
    get noBackupFiles() { return nativeGet(this, 'noBackupFiles'); }
    // Deleted by the system when storage runs low
    get cache() { return nativeGet(this, 'cache'); }
    // The project's assets/: read-only
    get assets() { return nativeGet(this, 'assets'); }

    readText(path) {
      return nativeCallAsync(this, 'readText', [filePath(path, 'readText')]).then(settled);
    }
    readBytes(path) {
      return nativeCallAsync(this, 'readBytes', [filePath(path, 'readBytes')]).then(settled);
    }
    writeText(path, text) {
      const p = filePath(path, 'writeText');
      if (typeof text !== 'string') {
        throw new TypeError('writeText: the second argument must be a string');
      }
      return nativeCallAsync(this, 'writeText', [p, text]).then(settled).then(nothing);
    }
    // The second argument takes a Blob. To write an ArrayBuffer, new Blob([buffer]) first
    writeBytes(path, blob) {
      const p = filePath(path, 'writeBytes');
      if (!(blob instanceof Blob)) {
        throw new TypeError('writeBytes: the second argument must be a Blob');
      }
      return nativeCallAsync(this, 'writeBytes', [p, blob]).then(settled).then(nothing);
    }
    exists(path) {
      return nativeCallAsync(this, 'exists', [filePath(path, 'exists')]).then(settled);
    }
    // { size (bytes), isDirectory, modified (millisecond timestamp; null in assets) }
    stat(path) {
      return nativeCallAsync(this, 'stat', [filePath(path, 'stat')]).then(settled);
    }
    // Creates intermediate directories too; no error if the directory already exists
    makeDirectory(path) {
      return nativeCallAsync(this, 'makeDirectory', [filePath(path, 'makeDirectory')]).then(settled).then(nothing);
    }
    // Names of the entries in the directory, in no particular order
    readDirectory(path) {
      return nativeCallAsync(this, 'readDirectory', [filePath(path, 'readDirectory')]).then(settled);
    }
    // A directory is removed together with its contents
    remove(path) {
      return nativeCallAsync(this, 'remove', [filePath(path, 'remove')]).then(settled).then(nothing);
    }
    // Rejected when something already exists at the destination; does not overwrite
    move(from, to) {
      return nativeCallAsync(this, 'move', [filePath(from, 'move'), filePath(to, 'move')])
        .then(settled).then(nothing);
    }
    // A directory is copied together with its contents; rejected when something already exists at
    // the destination
    copy(from, to) {
      return nativeCallAsync(this, 'copy', [filePath(from, 'copy'), filePath(to, 'copy')])
        .then(settled).then(nothing);
    }
  }
  defineNativeClass('FileSystem', FileSystem);

  // One per process, requested from native on first read
  let fileSystem = null;
  Object.defineProperty(Application.prototype, 'fileSystem', {
    get() {
      if (fileSystem === null) fileSystem = nativeCallObject(this, 'fileSystem', []);
      return fileSystem;
    },
    enumerable: true,
    configurable: true,
  });
})
