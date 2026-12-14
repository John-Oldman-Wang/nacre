// AndroidKeyStore: application.keyStore (class KeyStore). The native side is KeyStoreDomain.kt.
//
// Exposes hardware-backed (default TEE when available; StrongBox and biometric binding are not
// required) non-exportable AES-GCM key management and encryption/decryption. Ciphertext can be
// stored by JS in application.storage or application.fileSystem while keys remain inside
// AndroidKeyStore.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. application.keyStore is added to the existing Application (21-application.js)
// without changing that file.
(function (ctx) {
  'use strict';

  const {
    Application,
    DOMException,
    application,
    define,
    defineNativeClass,
    describeValue,
    kHandle,
    nativeCallAsync,
    nativeCallObject,
    nativeOnly,
  } = ctx;

  const isObject = (v) => v !== null && (typeof v === 'object' || typeof v === 'function');
  const failed = (method) => "Failed to execute '" + method + "' on 'KeyStore'";

  function rejecting(fn) {
    try {
      return fn();
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function requireKeyStore(self, what) {
    if (!isObject(self) || !(self instanceof KeyStore) || self[kHandle] === undefined) {
      throw new TypeError(what + ': Illegal invocation');
    }
    return self;
  }

  function checkAlias(alias, count, what) {
    if (count < 1) throw new TypeError(what + ': alias is required');
    if (typeof alias !== 'string' || alias === '') {
      throw new TypeError(what + ': alias must be a non-empty string, got ' + describeValue(alias));
    }
    return alias;
  }

  function checkOptions(options, what) {
    if (options === undefined || options === null) return {};
    if (!isObject(options) || Array.isArray(options)) {
      throw new TypeError(what + ': options must be an object, got ' + describeValue(options));
    }
    return options;
  }

  function toBlob(value, label, what) {
    if (!(value instanceof ArrayBuffer) && !ArrayBuffer.isView(value)) {
      throw new TypeError(what + ': ' + label + ' must be an ArrayBuffer or ArrayBufferView, got ' +
                          describeValue(value));
    }
    return new globalThis.Blob([value]);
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

  class KeyStore {
    constructor() {
      nativeOnly(new.target);
    }

    generateKey(alias, options) {
      return rejecting(() => {
        const what = failed('generateKey');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        const o = checkOptions(options, what);

        let keySize = 256;
        if (o.keySize !== undefined) {
          if (typeof o.keySize !== 'number' || !Number.isFinite(o.keySize)) {
            throw new TypeError(what + ': options.keySize must be a number, got ' + describeValue(o.keySize));
          }
          if (o.keySize !== 128 && o.keySize !== 192 && o.keySize !== 256) {
            throw new RangeError(what + ': options.keySize must be 128, 192 or 256, got ' + o.keySize);
          }
          keySize = o.keySize;
        }

        let overwrite = false;
        if (o.overwrite !== undefined) {
          if (typeof o.overwrite !== 'boolean') {
            throw new TypeError(what + ': options.overwrite must be a boolean, got ' + describeValue(o.overwrite));
          }
          overwrite = o.overwrite;
        }

        return nativeCallAsync(self, 'generateKey', [name, keySize, overwrite]).then((r) => {
          settled(r);
        });
      });
    }

    hasKey(alias) {
      return rejecting(() => {
        const what = failed('hasKey');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        return nativeCallAsync(self, 'hasKey', [name]).then(settled);
      });
    }

    deleteKey(alias) {
      return rejecting(() => {
        const what = failed('deleteKey');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        return nativeCallAsync(self, 'deleteKey', [name]).then((r) => {
          settled(r);
        });
      });
    }

    aliases() {
      return rejecting(() => {
        const what = failed('aliases');
        const self = requireKeyStore(this, what);
        return nativeCallAsync(self, 'aliases', []).then(settled);
      });
    }

    getKeyInfo(alias) {
      return rejecting(() => {
        const what = failed('getKeyInfo');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        return nativeCallAsync(self, 'getKeyInfo', [name]).then((r) => {
          const info = settled(r);
          return info === null ? null : Object.freeze(info);
        });
      });
    }

    encrypt(alias, data, options) {
      return rejecting(() => {
        const what = failed('encrypt');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        if (arguments.length < 2) throw new TypeError(what + ': data is required');
        const dataBlob = toBlob(data, 'data', what);
        const o = checkOptions(options, what);
        const aadBlob = o.aad === undefined ? null : toBlob(o.aad, 'options.aad', what);
        return nativeCallAsync(self, 'encrypt', [name, dataBlob, aadBlob]).then((r) => {
          const buf = settled(r);
          return Object.freeze({
            iv: new Uint8Array(buf.slice(0, 12)),
            ciphertext: new Uint8Array(buf.slice(12)),
          });
        });
      });
    }

    decrypt(alias, ciphertext, options) {
      return rejecting(() => {
        const what = failed('decrypt');
        const self = requireKeyStore(this, what);
        const name = checkAlias(alias, arguments.length, what);
        if (arguments.length < 2) throw new TypeError(what + ': ciphertext is required');
        const cipherBlob = toBlob(ciphertext, 'ciphertext', what);
        if (arguments.length < 3 || options === undefined || options === null) {
          throw new TypeError(what + ': options with iv is required');
        }
        const o = checkOptions(options, what);
        if (o.iv === undefined) throw new TypeError(what + ': options.iv is required');
        if (!(o.iv instanceof ArrayBuffer) && !ArrayBuffer.isView(o.iv)) {
          throw new TypeError(what + ': options.iv must be an ArrayBuffer or ArrayBufferView, got ' +
                              describeValue(o.iv));
        }
        if (o.iv.byteLength !== 12) {
          throw new RangeError(what + ': options.iv must be 12 bytes, got ' + o.iv.byteLength);
        }
        const ivBlob = new globalThis.Blob([o.iv]);
        const aadBlob = o.aad === undefined ? null : toBlob(o.aad, 'options.aad', what);
        return nativeCallAsync(self, 'decrypt', [name, cipherBlob, ivBlob, aadBlob]).then((r) => {
          return new Uint8Array(settled(r));
        });
      });
    }
  }
  defineNativeClass('KeyStore', KeyStore);

  let instance = null;
  Object.defineProperty(Application.prototype, 'keyStore', {
    get() {
      if (instance === null) instance = nativeCallObject(application, 'keyStore', []);
      return instance;
    },
    enumerable: true,
    configurable: true,
  });
})
