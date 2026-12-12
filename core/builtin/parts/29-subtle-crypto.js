// crypto.subtle: the Web Cryptography API (W3C).
//
// Upper-layer API, as on the Web. The algorithms: SHA-1, SHA-256, SHA-384 and SHA-512 digests,
// HMAC, AES-GCM, AES-CBC, AES-CTR, AES-KW, PBKDF2, HKDF, RSASSA-PKCS1-v1_5, RSA-PSS, RSA-OAEP,
// ECDSA, ECDH, Ed25519 and X25519; key formats 'raw', 'spki', 'pkcs8' and 'jwk'.
//
// Everything the standard specifies is in this file: Web IDL argument conversion, normalizing
// algorithms, checking usages and parameters, JWK, the CryptoKey and SubtleCrypto classes, and
// which error comes when. The platform only gives a few stateless operations through one native
// entry point, cryptoOp(op, hash, iterations, length, inputs): the key bytes, IV and data go in,
// the result comes back as an ArrayBuffer through a promise, and the work runs off the main
// thread. Native code keeps no key: the key bytes live in a CryptoKey's private field and are
// handed over for every operation. A failure in native code rejects with OperationError.
//
// The operations (op, then inputs):
//   digest            [data]                       hash
//   hmac              [key, data]                  hash
//   aes-cbc-encrypt   [key, iv, data]              no padding: data is whole blocks
//   aes-cbc-decrypt   [key, iv, data]              no padding: PKCS#7 is added and checked here
//   aes-ctr           [key, counter, data]         the counter's low 64 bits never wrap in one call
//   aes-gcm-encrypt   [key, iv, aad, plaintext]    returns ciphertext + 16-byte tag
//   aes-gcm-decrypt   [key, iv, aad, ciphertext + tag]
//   aes-kw-wrap       [kek, data]                  RFC 3394
//   aes-kw-unwrap     [kek, data]
//   pbkdf2                [password, salt]             hash, iterations, length (bytes)
//   hkdf                  [ikm, salt, info]            hash, length (bytes)
//   rsa-generate          []                           modulusLength in iterations
//   rsa-public            [spki, block]
//   rsa-private           [pkcs8, block]
//   ec-generate           []                           namedCurve in hash
//   ec-sign               [rawD, data]                 "<curve>|<hash>" in hash
//   ec-verify             [x963Pub, sig, data]         "<curve>|<hash>" in hash
//   ec-ecdh               [rawD, peerX963]             namedCurve in hash
//   okp-ed25519-generate  []                           returns pubLen(4B) || pub32 || seed32
//   okp-ed25519-sign      [seed32, data]               returns 64-byte signature
//   okp-ed25519-verify    [pub32, sig, data]           returns [1] or [0]
//   okp-x25519-generate   []                           returns pubLen(4B) || pub32 || priv32
//   okp-x25519-derive     [priv32, peerPub32]          returns 32-byte shared secret
//
// Parameter combinations one platform's system crypto cannot do reject with NotSupportedError on
// both platforms: an AES-GCM IV shorter than 12 bytes, an AES-GCM tag that is not 128 bits, and an
// HMAC key length that is not a whole number of bytes.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, native, subtleAsymmetric, subtleOkp } = ctx;

  // Taken now, before any user code runs: what this file relies on must not change under it
  const stringify = JSON.stringify;
  const parseJSON = JSON.parse;
  const utf8Encode = native.utf8Encode;
  const decoder = new TextDecoder();
  const decode = TextDecoder.prototype.decode;
  const utf8Decode = (bytes) => Reflect.apply(decode, decoder, [bytes]);
  const getter = (proto, name) => Object.getOwnPropertyDescriptor(proto, name).get;
  const TypedArray = Object.getPrototypeOf(Uint8Array.prototype);
  const typedArrayTag = getter(TypedArray, Symbol.toStringTag);
  const typedArrayBuffer = getter(TypedArray, 'buffer');
  const typedArrayOffset = getter(TypedArray, 'byteOffset');
  const typedArrayLength = getter(TypedArray, 'byteLength');
  const dataViewBuffer = getter(DataView.prototype, 'buffer');
  const dataViewOffset = getter(DataView.prototype, 'byteOffset');
  const dataViewLength = getter(DataView.prototype, 'byteLength');
  const arrayBufferLength = getter(ArrayBuffer.prototype, 'byteLength');
  const arrayBufferDetached = getter(ArrayBuffer.prototype, 'detached');
  const typedArraySlice = TypedArray.slice;
  const typedArraySet = TypedArray.set;
  const typedArraySubarray = TypedArray.subarray;

  function namedError(name, message) {
    return new ctx.DOMException(message, name);
  }

  // "an AES-GCM key", "an HMAC key", "a PBKDF2 key": the article goes by how the name is read
  const withArticle = (name) => (/^(AES|HMAC|HKDF)/.test(name) ? 'an ' : 'a ') + name;

  function tag(cls, name) {
    Object.defineProperty(cls.prototype, Symbol.toStringTag, {
      value: name, writable: false, enumerable: false, configurable: true,
    });
  }

  // ---------- Web IDL conversions ----------

  function isArrayBuffer(value) {
    try {
      Reflect.apply(arrayBufferLength, value, []);
      return true;
    } catch {
      return false;
    }
  }

  // The bytes a BufferSource covers, or undefined when the value is not one. A SharedArrayBuffer
  // and views over one are not BufferSources
  function viewOf(value) {
    if (typeof value !== 'object' || value === null) return undefined;
    let buffer;
    let offset;
    let length;
    if (Reflect.apply(typedArrayTag, value, []) !== undefined) {
      buffer = Reflect.apply(typedArrayBuffer, value, []);
      offset = Reflect.apply(typedArrayOffset, value, []);
      length = Reflect.apply(typedArrayLength, value, []);
    } else if (isArrayBuffer(value)) {
      buffer = value;
      offset = 0;
      length = Reflect.apply(arrayBufferLength, value, []);
    } else {
      try {
        buffer = Reflect.apply(dataViewBuffer, value, []);
      } catch {
        return undefined;
      }
      offset = Reflect.apply(dataViewOffset, value, []);
      length = Reflect.apply(dataViewLength, value, []);
    }
    if (!isArrayBuffer(buffer)) {
      throw new TypeError('a SharedArrayBuffer cannot be used here; copy the bytes into an ArrayBuffer');
    }
    if (Reflect.apply(arrayBufferDetached, buffer, [])) return new Uint8Array(0);
    return new Uint8Array(buffer, offset, length);
  }

  function isBufferSource(value) {
    try {
      return viewOf(value) !== undefined;
    } catch {
      return false;
    }
  }

  // "Get a copy of the bytes held by the buffer source"
  function copyBytes(value, what) {
    const view = viewOf(value);
    if (view === undefined) {
      throw new TypeError(what + ' must be an ArrayBuffer, a typed array or a DataView');
    }
    return Reflect.apply(typedArraySlice, view, []);
  }

  // [EnforceRange] integers: a value that is not finite, or outside the type's range after
  // truncation, is a TypeError. Unary plus is Web IDL's ToNumber: it throws for a BigInt or Symbol
  function enforceRange(value, max, what) {
    let n = +value;
    if (!Number.isFinite(n)) throw new TypeError(what + ' must be a finite number, got ' + n);
    n = Math.trunc(n);
    if (n < 0 || n > max) throw new TypeError(what + ' must be between 0 and ' + max + ', got ' + n);
    return n === 0 ? 0 : n;
  }
  const OCTET = 0xff;
  const UNSIGNED_SHORT = 0xffff;
  const UNSIGNED_LONG = 0xffffffff;

  function dictionaryObject(value, what) {
    if (value === undefined || value === null) return {};
    if (typeof value !== 'object' && typeof value !== 'function') {
      throw new TypeError(what + ' must be an object');
    }
    return value;
  }

  // sequence<T>: an iterable object; a string is iterable but not an object, so it is rejected
  function sequence(value, what, convert) {
    if ((typeof value !== 'object' && typeof value !== 'function') || value === null) {
      throw new TypeError(what + ' must be an array');
    }
    const method = value[Symbol.iterator];
    if (typeof method !== 'function') throw new TypeError(what + ' must be an array');
    const out = [];
    for (const item of { [Symbol.iterator]: () => Reflect.apply(method, value, []) }) {
      out.push(convert(item));
    }
    return out;
  }

  const USAGES = ['encrypt', 'decrypt', 'sign', 'verify', 'deriveKey', 'deriveBits', 'wrapKey',
                  'unwrapKey'];
  function toUsages(value) {
    return sequence(value, 'keyUsages', (item) => {
      const usage = `${item}`;
      if (!USAGES.includes(usage)) {
        throw new TypeError('"' + usage + '" is not a key usage; expected one of: ' +
                            USAGES.join(', '));
      }
      return usage;
    });
  }
  // The usages in the standard's order, each once
  function normalizeUsages(usages) {
    return USAGES.filter((usage) => usages.includes(usage));
  }

  const FORMATS = ['raw', 'spki', 'pkcs8', 'jwk'];
  function toFormat(value) {
    const format = `${value}`;
    if (!FORMATS.includes(format)) {
      throw new TypeError('"' + format + '" is not a key format; expected one of: ' +
                          FORMATS.join(', '));
    }
    return format;
  }

  // The JsonWebKey dictionary. Members are read in the dictionary's (alphabetical) order
  const JWK_STRINGS = ['alg', 'crv', 'd', 'dp', 'dq', 'e', 'k', 'kty', 'n', 'p', 'q', 'qi', 'use',
                       'x', 'y'];
  const JWK_MEMBERS = [...JWK_STRINGS, 'ext', 'key_ops', 'oth'].sort();
  function toJsonWebKey(value) {
    const source = dictionaryObject(value, 'the JWK');
    const jwk = {};
    for (const member of JWK_MEMBERS) {
      const v = source[member];
      if (v === undefined) continue;
      if (member === 'ext') {
        jwk.ext = !!v;
      } else if (member === 'key_ops') {
        jwk.key_ops = sequence(v, 'key_ops', (item) => `${item}`);
      } else if (member === 'oth') {
        jwk.oth = sequence(v, 'oth', (item) => {
          const prime = dictionaryObject(item, 'an entry of oth');
          const out = {};
          for (const name of ['d', 'r', 't']) {
            if (prime[name] !== undefined) out[name] = `${prime[name]}`;
          }
          return out;
        });
      } else {
        jwk[member] = `${v}`;
      }
    }
    return jwk;
  }

  // ---------- base64url (RFC 4648 section 5, no padding: JWA section 6.4) ----------

  const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const BASE64URL_VALUE = new Map();
  for (let i = 0; i < BASE64URL.length; i++) BASE64URL_VALUE.set(BASE64URL[i], i);

  function base64urlEncode(bytes) {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
      out += BASE64URL[(n >> 18) & 63] + BASE64URL[(n >> 12) & 63];
      if (i + 1 < bytes.length) out += BASE64URL[(n >> 6) & 63];
      if (i + 2 < bytes.length) out += BASE64URL[n & 63];
    }
    return out;
  }

  // undefined when the text is not base64url
  function base64urlDecode(text) {
    if (text.length % 4 === 1) return undefined;
    const out = new Uint8Array(Math.floor(text.length * 3 / 4));
    let bits = 0;
    let count = 0;
    let at = 0;
    for (const c of text) {
      const v = BASE64URL_VALUE.get(c);
      if (v === undefined) return undefined;
      bits = (bits << 6) | v;
      count += 6;
      if (count >= 8) {
        count -= 8;
        out[at++] = (bits >> count) & 0xff;
      }
    }
    return out;
  }

  const HASH_BLOCK = { 'SHA-1': 512, 'SHA-256': 512, 'SHA-384': 1024, 'SHA-512': 1024 };
  const HASH_LENGTH = { 'SHA-1': 20, 'SHA-256': 32, 'SHA-384': 48, 'SHA-512': 64 };
  const HMAC_ALG = { 'SHA-1': 'HS1', 'SHA-256': 'HS256', 'SHA-384': 'HS384', 'SHA-512': 'HS512' };

  const asym = subtleAsymmetric({
    namedError, withArticle, op, randomBytes, copyBytes,
    asBytes: (b) => asBytes(b), bufferOf: (b) => bufferOf(b), concat,
    makeKey: (...args) => makeKey(...args), base64urlEncode, base64urlDecode,
    checkUsagesAllowed: (u, a, n) => checkUsagesAllowed(u, a, n),
    bigOf: (b) => bigOf(b), HASH_LENGTH, typedArraySlice, typedArraySet, typedArraySubarray,
  });

  const okp = subtleOkp({
    namedError, withArticle, op, randomBytes, DOMException: ctx.DOMException,
    asBytes: (b) => asBytes(b), bufferOf: (b) => bufferOf(b), concat,
    makeKey: (...args) => makeKey(...args), base64urlEncode, base64urlDecode,
    checkUsagesAllowed: (u, a, n) => checkUsagesAllowed(u, a, n),
    typedArraySlice, typedArraySubarray, asym,
  });

  // ---------- Algorithm dictionaries ----------
  //
  // For each dictionary: its members (in the alphabetical order Web IDL reads them), their types
  // and whether they are required. 'hash' is a HashAlgorithmIdentifier, normalized for digest
  const DICTIONARIES = {
    Algorithm: [],
    AesKeyGenParams: [['length', 'unsigned short', true]],
    AesDerivedKeyParams: [['length', 'unsigned short', true]],
    AesCbcParams: [['iv', 'BufferSource', true]],
    AesCtrParams: [['counter', 'BufferSource', true], ['length', 'octet', true]],
    AesGcmParams: [['additionalData', 'BufferSource', false], ['iv', 'BufferSource', true],
                   ['tagLength', 'octet', false]],
    HmacImportParams: [['hash', 'hash', true], ['length', 'unsigned long', false]],
    HmacKeyGenParams: [['hash', 'hash', true], ['length', 'unsigned long', false]],
    Pbkdf2Params: [['hash', 'hash', true], ['iterations', 'unsigned long', true],
                   ['salt', 'BufferSource', true]],
    HkdfParams: [['hash', 'hash', true], ['info', 'BufferSource', true],
                 ['salt', 'BufferSource', true]],
    ...asym.DICTIONARIES,
    ...okp.DICTIONARIES,
  };
  const MAX = { 'octet': OCTET, 'unsigned short': UNSIGNED_SHORT, 'unsigned long': UNSIGNED_LONG };

  // Which algorithms each operation has, and the dictionary its parameters are read as
  const AES = ['AES-CTR', 'AES-CBC', 'AES-GCM', 'AES-KW'];
  const SHA = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];
  const REGISTRY = {
    encrypt: { 'AES-CTR': 'AesCtrParams', 'AES-CBC': 'AesCbcParams', 'AES-GCM': 'AesGcmParams',
               ...asym.REGISTRY.encrypt },
    decrypt: { 'AES-CTR': 'AesCtrParams', 'AES-CBC': 'AesCbcParams', 'AES-GCM': 'AesGcmParams',
               ...asym.REGISTRY.decrypt },
    sign: { 'HMAC': 'Algorithm', ...asym.REGISTRY.sign, ...okp.REGISTRY.sign },
    verify: { 'HMAC': 'Algorithm', ...asym.REGISTRY.verify, ...okp.REGISTRY.verify },
    digest: Object.fromEntries(SHA.map((name) => [name, 'Algorithm'])),
    generateKey: { ...Object.fromEntries(AES.map((name) => [name, 'AesKeyGenParams'])),
                   'HMAC': 'HmacKeyGenParams', ...asym.REGISTRY.generateKey, ...okp.REGISTRY.generateKey },
    importKey: { ...Object.fromEntries(AES.map((name) => [name, 'Algorithm'])),
                 'HMAC': 'HmacImportParams', 'PBKDF2': 'Algorithm', 'HKDF': 'Algorithm',
                 ...asym.REGISTRY.importKey, ...okp.REGISTRY.importKey },
    deriveBits: { 'PBKDF2': 'Pbkdf2Params', 'HKDF': 'HkdfParams', ...asym.REGISTRY.deriveBits,
                  ...okp.REGISTRY.deriveBits },
    getKeyLength: { ...Object.fromEntries(AES.map((name) => [name, 'AesDerivedKeyParams'])),
                    'HMAC': 'HmacImportParams', 'PBKDF2': 'Algorithm', 'HKDF': 'Algorithm' },
    wrapKey: { 'AES-KW': 'Algorithm' },
    unwrapKey: { 'AES-KW': 'Algorithm' },
  };
  const EXPORTABLE = [...AES, 'HMAC', ...asym.ASYM_ALGS, ...okp.OKP_ALGS];

  // "Normalize an algorithm": a string is { name }; the name is matched without regard to case
  // and replaced by the standard's spelling; the members are converted and BufferSources copied
  function normalize(algorithm, op) {
    if ((typeof algorithm !== 'object' && typeof algorithm !== 'function') || algorithm === null) {
      return normalize({ name: `${algorithm}` }, op);
    }
    const given = algorithm.name;
    if (given === undefined) throw new TypeError('the algorithm needs a name');
    const name = `${given}`;
    const registered = REGISTRY[op];
    const upper = name.toUpperCase();
    const found = Object.keys(registered).find((candidate) => candidate.toUpperCase() === upper);
    if (found === undefined) {
      throw namedError('NotSupportedError', 'the algorithm "' + name + '" is not supported' +
                       (op === 'getKeyLength' ? ' as a derived key' : ' for ' + op));
    }
    // Converted as the operation's dictionary: name first, then its own members
    const members = DICTIONARIES[registered[found]];
    const raw = {};
    void algorithm.name;
    for (const [member, type, required] of members) {
      const v = algorithm[member];
      if (v === undefined) {
        if (required) {
          throw new TypeError(found + ': the "' + member + '" member is required');
        }
        continue;
      }
      if (type === 'BufferSource') {
        if (!isBufferSource(v)) {
          throw new TypeError(found + ': "' + member +
                              '" must be an ArrayBuffer, a typed array or a DataView');
        }
        raw[member] = v;
      } else if (type === 'BigInteger') {
        if (typeof v !== 'object' || v === null ||
            Reflect.apply(typedArrayTag, v, []) !== 'Uint8Array') {
          throw new TypeError(found + ': "' + member + '" must be a Uint8Array');
        }
        raw[member] = v;
      } else if (type === 'DOMString') {
        raw[member] = `${v}`;
      } else if (type === 'CryptoKey') {
        raw[member] = toKey(v, found + ': "' + member + '"');
      } else if (type === 'hash') {
        if ((typeof v !== 'object' && typeof v !== 'function') || v === null) {
          raw[member] = `${v}`;
        } else {
          raw[member] = v;
        }
      } else {
        raw[member] = enforceRange(v, MAX[type], found + ': "' + member + '"');
      }
    }
    const result = { name: found };
    for (const [member, type] of members) {
      if (!(member in raw)) continue;
      if (type === 'BufferSource' || type === 'BigInteger') {
        result[member] = copyBytes(raw[member], member);
      } else if (type === 'hash') {
        result[member] = normalize(raw[member], 'digest').name;
      } else {
        result[member] = raw[member];
      }
    }
    return result;
  }

  // ---------- CryptoKey ----------

  // The key's algorithm as JS sees it (key.algorithm): a new object built from the internal one
  function algorithmObject(internal) {
    if (internal.name === 'HMAC') {
      return { name: 'HMAC', hash: { name: internal.hash }, length: internal.length };
    }
    if (AES.includes(internal.name)) return { name: internal.name, length: internal.length };
    if (asym.RSA_ALGS.includes(internal.name)) {
      return {
        name: internal.name,
        modulusLength: internal.modulusLength,
        publicExponent: Reflect.apply(typedArraySlice, internal.publicExponent, []),
        hash: { name: internal.hash },
      };
    }
    if (asym.EC_ALGS.includes(internal.name)) {
      return { name: internal.name, namedCurve: internal.namedCurve };
    }
    return { name: internal.name };
  }

  let allowKey = false;
  let makeKey;
  let isKey;
  let keyParts;
  class CryptoKey {
    #type;
    #extractable;
    #algorithm;
    #usages;
    #internal;
    #allowed;
    #data;

    constructor() {
      if (!allowKey) throw new TypeError('Illegal constructor');
    }

    static #check(self) {
      if (typeof self !== 'object' || self === null || !(#data in self)) {
        throw new TypeError('Illegal invocation');
      }
    }

    get type() {
      CryptoKey.#check(this);
      return this.#type;
    }

    get extractable() {
      CryptoKey.#check(this);
      return this.#extractable;
    }

    get algorithm() {
      CryptoKey.#check(this);
      return this.#algorithm;
    }

    get usages() {
      CryptoKey.#check(this);
      return this.#usages;
    }

    static {
      // internal is the algorithm the operations use ({ name, length, hash }); data the key bytes
      makeKey = (internal, extractable, usages, data, type = 'secret') => {
        allowKey = true;
        let key;
        try {
          key = new CryptoKey();
        } finally {
          allowKey = false;
        }
        key.#type = type;
        key.#extractable = extractable;
        key.#internal = Object.freeze({ ...internal });
        key.#algorithm = algorithmObject(internal);
        // What the operations check (#allowed) is kept apart from the array key.usages gives out,
        // which the caller can change
        key.#allowed = Object.freeze(normalizeUsages(usages));
        key.#usages = key.#allowed.slice();
        key.#data = data;
        return key;
      };
      isKey = (value) => typeof value === 'object' && value !== null && #data in value;
      keyParts = (key) => ({
        type: key.#type,
        extractable: key.#extractable,
        internal: key.#internal,
        usages: key.#allowed,
        data: key.#data,
      });
    }
  }
  tag(CryptoKey, 'CryptoKey');
  for (const name of ['type', 'extractable', 'algorithm', 'usages']) {
    Object.defineProperty(CryptoKey.prototype, name, {
      ...Object.getOwnPropertyDescriptor(CryptoKey.prototype, name), enumerable: true,
    });
  }

  function toKey(value, what) {
    if (!isKey(value)) throw new TypeError(what + ' must be a CryptoKey');
    return keyParts(value);
  }

  function checkUsage(key, usage) {
    if (!key.usages.includes(usage)) {
      throw namedError('InvalidAccessError', 'the key\'s usages do not include "' + usage + '"');
    }
  }

  function checkName(algorithm, key) {
    if (algorithm.name !== key.internal.name) {
      throw namedError('InvalidAccessError', 'the key is ' + withArticle(key.internal.name) +
                       ' key and cannot be used with ' + algorithm.name);
    }
  }

  function checkUsagesAllowed(usages, allowed, name) {
    const wrong = usages.find((usage) => !allowed.includes(usage));
    if (wrong !== undefined) {
      throw namedError('SyntaxError', withArticle(name) + ' key cannot be used for "' + wrong +
                       '"; allowed: ' + allowed.join(', '));
    }
  }

  // ---------- Calling native code ----------

  function op(name, inputs, hash = '', iterations = 0, length = 0) {
    return native.cryptoOp(name, hash, iterations, length, inputs);
  }

  const asBytes = (buffer) => new Uint8Array(buffer);

  function concat(parts) {
    let total = 0;
    for (const part of parts) total += part.length;
    const out = new Uint8Array(total);
    let at = 0;
    for (const part of parts) {
      Reflect.apply(typedArraySet, out, [part, at]);
      at += part.length;
    }
    return out;
  }

  const bufferOf = (bytes) =>
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? bytes.buffer : Reflect.apply(typedArraySlice, bytes, []).buffer;

  function randomBytes(length) {
    const out = new Uint8Array(length);
    // getRandomValues takes at most 65536 bytes per call
    for (let at = 0; at < length; at += 65536) {
      const part = Reflect.apply(typedArraySubarray, out, [at, Math.min(length, at + 65536)]);
      if (!native.randomFill(part)) throw namedError('OperationError', 'the system random source failed');
    }
    return out;
  }

  // ---------- AES ----------

  const AES_SUFFIX = { 'AES-CTR': 'CTR', 'AES-CBC': 'CBC', 'AES-GCM': 'GCM', 'AES-KW': 'KW' };
  const aesUsages = (name) =>
    (name === 'AES-KW' ? ['wrapKey', 'unwrapKey'] : ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey']);

  function checkAesLength(length, error) {
    if (length !== 128 && length !== 192 && length !== 256) {
      throw namedError(error, 'an AES key is 128, 192 or 256 bits long, not ' + length);
    }
  }

  // The JWK checks shared by AES and HMAC: kty, k, use, key_ops, ext
  function jwkBytes(jwk, usages, extractable, use) {
    if (jwk.kty !== 'oct') {
      throw namedError('DataError', 'the JWK\'s kty must be "oct" for a secret key');
    }
    if (jwk.k === undefined) throw namedError('DataError', 'the JWK has no k');
    const data = base64urlDecode(jwk.k);
    if (data === undefined) throw namedError('DataError', 'the JWK\'s k is not base64url');
    return {
      data,
      check() {
        if (usages.length > 0 && jwk.use !== undefined && jwk.use !== use) {
          throw namedError('DataError', 'the JWK\'s use is "' + jwk.use + '", expected "' + use + '"');
        }
        if (jwk.key_ops !== undefined) {
          if (new Set(jwk.key_ops).size !== jwk.key_ops.length) {
            throw namedError('DataError', 'the JWK\'s key_ops has duplicates');
          }
          const missing = usages.find((usage) => !jwk.key_ops.includes(usage));
          if (missing !== undefined) {
            throw namedError('DataError', 'the JWK\'s key_ops do not include "' + missing + '"');
          }
        }
        if (jwk.ext === false && extractable) {
          throw namedError('DataError', 'the JWK is not extractable (ext is false)');
        }
      },
    };
  }

  const aes = {
    generateKey(algorithm, extractable, usages) {
      checkUsagesAllowed(usages, aesUsages(algorithm.name), algorithm.name);
      checkAesLength(algorithm.length, 'OperationError');
      return makeKey({ name: algorithm.name, length: algorithm.length }, extractable, usages,
                     randomBytes(algorithm.length / 8));
    },
    importKey(format, keyData, algorithm, extractable, usages) {
      checkUsagesAllowed(usages, aesUsages(algorithm.name), algorithm.name);
      let data;
      if (format === 'raw') {
        data = keyData;
        checkAesLength(data.length * 8, 'DataError');
      } else if (format === 'jwk') {
        const parsed = jwkBytes(keyData, usages, extractable, 'enc');
        data = parsed.data;
        checkAesLength(data.length * 8, 'DataError');
        const alg = 'A' + data.length * 8 + AES_SUFFIX[algorithm.name];
        if (keyData.alg !== undefined && keyData.alg !== alg) {
          throw namedError('DataError', 'the JWK\'s alg is "' + keyData.alg + '", expected "' + alg + '"');
        }
        parsed.check();
      } else {
        throw namedError('NotSupportedError', withArticle(algorithm.name) +
                         ' key can only be imported as raw or jwk');
      }
      return makeKey({ name: algorithm.name, length: data.length * 8 }, extractable, usages, data);
    },
    exportKey(format, key) {
      if (format === 'raw') return bufferOf(Reflect.apply(typedArraySlice, key.data, []));
      if (format === 'jwk') {
        return {
          alg: 'A' + key.internal.length + AES_SUFFIX[key.internal.name],
          ext: key.extractable,
          k: base64urlEncode(key.data),
          key_ops: key.usages.slice(),
          kty: 'oct',
        };
      }
      throw namedError('NotSupportedError', withArticle(key.internal.name) +
                       ' key can only be exported as raw or jwk');
    },
    getKeyLength(algorithm) {
      checkAesLength(algorithm.length, 'OperationError');
      return algorithm.length;
    },
  };

  const GCM_TAG_LENGTHS = [32, 64, 96, 104, 112, 120, 128];
  function gcmTagLength(algorithm) {
    const tagLength = algorithm.tagLength === undefined ? 128 : algorithm.tagLength;
    if (!GCM_TAG_LENGTHS.includes(tagLength)) {
      throw namedError('OperationError', 'tagLength must be one of ' + GCM_TAG_LENGTHS.join(', '));
    }
    if (tagLength !== 128) {
      throw namedError('NotSupportedError', 'only 128-bit AES-GCM tags are supported');
    }
    if (algorithm.iv.length < 12) {
      throw namedError('NotSupportedError', 'an AES-GCM IV must be at least 12 bytes');
    }
    return tagLength;
  }

  function cbcIv(algorithm) {
    if (algorithm.iv.length !== 16) {
      throw namedError('OperationError', 'an AES-CBC IV is 16 bytes, not ' + algorithm.iv.length);
    }
  }

  function checkCounter(algorithm) {
    if (algorithm.counter.length !== 16) {
      throw namedError('OperationError', 'an AES-CTR counter is 16 bytes, not ' +
                       algorithm.counter.length);
    }
    if (algorithm.length === 0 || algorithm.length > 128) {
      throw namedError('OperationError', 'the AES-CTR length must be between 1 and 128');
    }
  }

  function bigOf(bytes) {
    let n = 0n;
    for (const b of bytes) n = (n << 8n) | BigInt(b);
    return n;
  }

  function bytesOf(n) {
    const out = new Uint8Array(16);
    for (let i = 15; i >= 0; i--) {
      out[i] = Number(n & 0xffn);
      n >>= 8n;
    }
    return out;
  }

  // AES-CTR: only the counter's low `length` bits count up. The systems' AES-CTR counts with 64
  // or 128 bits, so the data is cut where the low min(length, 64) bits roll over, and the next
  // counter block is worked out here. A message can roll over at most once
  async function aesCtr(algorithm, key, data) {
    checkCounter(algorithm);
    const blocks = Math.ceil(data.length / 16);
    if (algorithm.length < 53 && blocks > 2 ** algorithm.length) {
      throw namedError('OperationError', 'the data is too long for a ' + algorithm.length +
                       '-bit counter: the counter would repeat');
    }
    if (data.length === 0) return new ArrayBuffer(0);
    const counter = bigOf(algorithm.counter);
    const bits = BigInt(Math.min(algorithm.length, 64));
    const low = counter & ((1n << bits) - 1n);
    const room = (1n << bits) - low;
    if (BigInt(blocks) <= room) {
      return op('aes-ctr', [key.data, algorithm.counter, data]);
    }
    const mask = (1n << BigInt(algorithm.length)) - 1n;
    const next = (counter & ~mask) | ((counter + room) & mask);
    const split = Number(room) * 16;
    const first = op('aes-ctr', [key.data, algorithm.counter,
      Reflect.apply(typedArraySubarray, data, [0, split])]);
    const second = op('aes-ctr', [key.data, bytesOf(next),
      Reflect.apply(typedArraySubarray, data, [split])]);
    const parts = await Promise.all([first, second]);
    return bufferOf(concat(parts.map(asBytes)));
  }

  const cipher = {
    async 'AES-CBC'(encrypt, algorithm, key, data) {
      cbcIv(algorithm);
      if (encrypt) {
        const pad = 16 - (data.length % 16);
        const padded = new Uint8Array(data.length + pad);
        Reflect.apply(typedArraySet, padded, [data]);
        padded.fill(pad, data.length);
        return op('aes-cbc-encrypt', [key.data, algorithm.iv, padded]);
      }
      if (data.length === 0 || data.length % 16 !== 0) {
        throw namedError('OperationError', 'AES-CBC ciphertext is a whole number of 16-byte blocks');
      }
      const plain = asBytes(await op('aes-cbc-decrypt', [key.data, algorithm.iv, data]));
      const pad = plain[plain.length - 1];
      let bad = pad === 0 || pad > 16 ? 1 : 0;
      for (let i = 1; i <= 16; i++) {
        if (i <= pad && plain[plain.length - i] !== pad) bad = 1;
      }
      if (bad) throw namedError('OperationError', 'the AES-CBC padding is not valid');
      return bufferOf(Reflect.apply(typedArraySlice, plain, [0, plain.length - pad]));
    },
    async 'AES-CTR'(encrypt, algorithm, key, data) {
      return aesCtr(algorithm, key, data);
    },
    async 'AES-GCM'(encrypt, algorithm, key, data) {
      const tagLength = gcmTagLength(algorithm);
      const aad = algorithm.additionalData ?? new Uint8Array(0);
      if (encrypt) return op('aes-gcm-encrypt', [key.data, algorithm.iv, aad, data]);
      if (data.length < tagLength / 8) {
        throw namedError('OperationError', 'the AES-GCM ciphertext is shorter than its tag');
      }
      return op('aes-gcm-decrypt', [key.data, algorithm.iv, aad, data]);
    },
    'RSA-OAEP': asym.rsaOaepCrypt,
  };

  const keyWrap = {
    async wrap(key, data) {
      if (data.length % 8 !== 0 || data.length < 16) {
        throw namedError('OperationError',
          'AES-KW wraps at least 16 bytes, in multiples of 8; the key is ' + data.length + ' bytes');
      }
      return op('aes-kw-wrap', [key.data, data]);
    },
    async unwrap(key, data) {
      if (data.length % 8 !== 0 || data.length < 24) {
        throw namedError('OperationError', 'the data is not something AES-KW wrapped');
      }
      return op('aes-kw-unwrap', [key.data, data]);
    },
  };

  // ---------- HMAC ----------

  function wholeBytes(length) {
    if (length % 8 !== 0) {
      throw namedError('NotSupportedError', 'an HMAC key length must be a multiple of 8 bits, not ' +
                       length);
    }
  }

  const hmac = {
    generateKey(algorithm, extractable, usages) {
      checkUsagesAllowed(usages, ['sign', 'verify'], 'HMAC');
      let length;
      if (algorithm.length === undefined) {
        length = HASH_BLOCK[algorithm.hash];
      } else if (algorithm.length === 0) {
        throw namedError('OperationError', 'an HMAC key cannot be 0 bits long');
      } else {
        length = algorithm.length;
      }
      wholeBytes(length);
      return makeKey({ name: 'HMAC', hash: algorithm.hash, length }, extractable, usages,
                     randomBytes(length / 8));
    },
    importKey(format, keyData, algorithm, extractable, usages) {
      if (algorithm.length === 0) throw namedError('DataError', 'an HMAC key cannot be 0 bits long');
      checkUsagesAllowed(usages, ['sign', 'verify'], 'HMAC');
      let data;
      if (format === 'raw') {
        data = keyData;
      } else if (format === 'jwk') {
        const parsed = jwkBytes(keyData, usages, extractable, 'sig');
        data = parsed.data;
        const alg = HMAC_ALG[algorithm.hash];
        if (keyData.alg !== undefined && keyData.alg !== alg) {
          throw namedError('DataError', 'the JWK\'s alg is "' + keyData.alg + '", expected "' + alg + '"');
        }
        parsed.check();
      } else {
        throw namedError('NotSupportedError', 'an HMAC key can only be imported as raw or jwk');
      }
      let length = data.length * 8;
      if (length === 0) throw namedError('DataError', 'the HMAC key is empty');
      if (algorithm.length !== undefined) {
        if (algorithm.length > length) {
          throw namedError('DataError', 'the length ' + algorithm.length +
                           ' is longer than the key (' + length + ' bits)');
        }
        if (algorithm.length <= length - 8) {
          throw namedError('DataError', 'the length ' + algorithm.length +
                           ' leaves out more than the last byte of the key (' + length + ' bits)');
        }
        length = algorithm.length;
      }
      wholeBytes(length);
      return makeKey({ name: 'HMAC', hash: algorithm.hash, length }, extractable, usages, data);
    },
    exportKey(format, key) {
      if (format === 'raw') return bufferOf(Reflect.apply(typedArraySlice, key.data, []));
      if (format === 'jwk') {
        return {
          alg: HMAC_ALG[key.internal.hash],
          ext: key.extractable,
          k: base64urlEncode(key.data),
          key_ops: key.usages.slice(),
          kty: 'oct',
        };
      }
      throw namedError('NotSupportedError', 'an HMAC key can only be exported as raw or jwk');
    },
    getKeyLength(algorithm) {
      if (algorithm.length === undefined) return HASH_BLOCK[algorithm.hash];
      if (algorithm.length !== 0) return algorithm.length;
      throw new TypeError('an HMAC key cannot be 0 bits long');
    },
    sign(key, data) {
      return op('hmac', [key.data, data], key.internal.hash);
    },
    async verify(key, signature, data) {
      const mac = asBytes(await op('hmac', [key.data, data], key.internal.hash));
      if (mac.length !== signature.length) return false;
      // Every byte is compared, whatever the first difference
      let diff = 0;
      for (let i = 0; i < mac.length; i++) diff |= mac[i] ^ signature[i];
      return diff === 0;
    },
  };

  // ---------- PBKDF2 and HKDF ----------

  function derivedLength(length) {
    if (length === null || length % 8 !== 0) {
      throw namedError('OperationError', 'the length must be a multiple of 8 bits' +
                       (length === null ? ', and it cannot be null' : ', not ' + length));
    }
  }

  function kdfImport(name) {
    return (format, keyData, algorithm, extractable, usages) => {
      if (format !== 'raw') {
        throw namedError('NotSupportedError', withArticle(name) + ' key can only be imported as raw');
      }
      checkUsagesAllowed(usages, ['deriveKey', 'deriveBits'], name);
      if (extractable !== false) {
        throw namedError('SyntaxError', withArticle(name) + ' key cannot be extractable');
      }
      return makeKey({ name }, false, usages, keyData);
    };
  }

  const pbkdf2 = {
    importKey: kdfImport('PBKDF2'),
    async deriveBits(algorithm, key, length) {
      derivedLength(length);
      if (algorithm.iterations === 0) {
        throw namedError('OperationError', 'PBKDF2 needs at least 1 iteration');
      }
      if (length === 0) return new ArrayBuffer(0);
      return op('pbkdf2', [key.data, algorithm.salt], algorithm.hash, algorithm.iterations,
                length / 8);
    },
    getKeyLength: () => null,
  };

  const hkdf = {
    importKey: kdfImport('HKDF'),
    async deriveBits(algorithm, key, length) {
      derivedLength(length);
      if (length > 255 * HASH_LENGTH[algorithm.hash] * 8) {
        throw namedError('OperationError', 'HKDF with ' + algorithm.hash + ' derives at most ' +
                         255 * HASH_LENGTH[algorithm.hash] * 8 + ' bits');
      }
      if (length === 0) return new ArrayBuffer(0);
      return op('hkdf', [key.data, algorithm.salt, algorithm.info], algorithm.hash, 0, length / 8);
    },
    getKeyLength: () => null,
  };

  const ALGORITHMS = {
    'AES-CTR': aes, 'AES-CBC': aes, 'AES-GCM': aes, 'AES-KW': aes,
    'HMAC': hmac, 'PBKDF2': pbkdf2, 'HKDF': hkdf,
    ...asym.ALGORITHMS,
    ...okp.ALGORITHMS,
  };

  const SIGNERS = {
    'HMAC': (_alg, key, data) => hmac.sign(key, data),
    ...asym.SIGNERS,
    ...okp.SIGNERS,
  };

  const VERIFIERS = {
    'HMAC': (_alg, key, signature, data) => hmac.verify(key, signature, data),
    ...asym.VERIFIERS,
    ...okp.VERIFIERS,
  };

  // ---------- The steps shared by several methods ----------

  function importKeyInternal(format, keyData, algorithm, extractable, usages) {
    return ALGORITHMS[algorithm.name].importKey(format, keyData, algorithm, extractable, usages);
  }

  function exportKeyInternal(format, key) {
    if (!EXPORTABLE.includes(key.internal.name)) {
      throw namedError('NotSupportedError', withArticle(key.internal.name) + ' key cannot be exported');
    }
    if (!key.extractable) {
      throw namedError('InvalidAccessError', 'the key is not extractable');
    }
    return ALGORITHMS[key.internal.name].exportKey(format, key);
  }

  // Secret and private keys must be good for something; public keys may have empty usages
  function checkNotEmpty(result) {
    const checkOne = (key) => {
      const parts = keyParts(key);
      if (parts.type !== 'public' && parts.usages.length === 0) {
        throw namedError('SyntaxError', 'keyUsages cannot be empty for a ' + parts.type + ' key');
      }
    };
    if (isKey(result)) checkOne(result);
    else checkOne(result.privateKey);
    return result;
  }

  // The bytes unwrapped from a JWK: any that are not a JSON object reject with DataError
  function parseJwk(bytes) {
    let json;
    try {
      json = parseJSON(utf8Decode(bytes));
    } catch {
      throw namedError('DataError', 'the unwrapped key is not JSON');
    }
    if (typeof json !== 'object' || json === null) {
      throw namedError('DataError', 'the unwrapped key is not a JSON object');
    }
    let jwk;
    try {
      jwk = toJsonWebKey(json);
    } catch (err) {
      throw namedError('DataError', 'the unwrapped key is not a JWK: ' + err.message);
    }
    if (jwk.kty === undefined) throw namedError('DataError', 'the unwrapped JWK has no kty');
    return jwk;
  }

  function arity(given, needed, method) {
    if (given < needed) {
      throw new TypeError('SubtleCrypto.' + method + ': ' + needed + ' arguments required, but only ' +
                          given + ' present');
    }
  }

  // ---------- SubtleCrypto ----------
  //
  // Every method is an async function: argument conversion and the checks run before the first
  // await, and whatever they throw becomes a rejection, as Web IDL specifies for methods that
  // return a promise
  let allowSubtle = false;
  class SubtleCrypto {
    #brand = true;

    constructor() {
      if (!allowSubtle) throw new TypeError('Illegal constructor');
    }

    static #check(self) {
      if (typeof self !== 'object' || self === null || !(#brand in self)) {
        throw new TypeError('Illegal invocation');
      }
    }

    async encrypt(algorithm, key, data) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 3, 'encrypt');
      return crypt(true, algorithm, key, data);
    }

    async decrypt(algorithm, key, data) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 3, 'decrypt');
      return crypt(false, algorithm, key, data);
    }

    async sign(algorithm, key, data) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 3, 'sign');
      const normalized = normalize(algorithm, 'sign');
      const k = toKey(key, 'key');
      const bytes = copyBytes(data, 'data');
      checkName(normalized, k);
      checkUsage(k, 'sign');
      return SIGNERS[normalized.name](normalized, k, bytes);
    }

    async verify(algorithm, key, signature, data) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 4, 'verify');
      const normalized = normalize(algorithm, 'verify');
      const k = toKey(key, 'key');
      const sig = copyBytes(signature, 'signature');
      const bytes = copyBytes(data, 'data');
      checkName(normalized, k);
      checkUsage(k, 'verify');
      return VERIFIERS[normalized.name](normalized, k, sig, bytes);
    }

    async digest(algorithm, data) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 2, 'digest');
      const normalized = normalize(algorithm, 'digest');
      const bytes = copyBytes(data, 'data');
      return op('digest', [bytes], normalized.name);
    }

    async generateKey(algorithm, extractable, keyUsages) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 3, 'generateKey');
      const normalized = normalize(algorithm, 'generateKey');
      const usages = toUsages(keyUsages);
      const key = await ALGORITHMS[normalized.name].generateKey(normalized, !!extractable, usages);
      return checkNotEmpty(key);
    }

    async deriveKey(algorithm, baseKey, derivedKeyType, extractable, keyUsages) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 5, 'deriveKey');
      const normalized = normalize(algorithm, 'deriveBits');
      const base = toKey(baseKey, 'baseKey');
      const importAlgorithm = normalize(derivedKeyType, 'importKey');
      const lengthAlgorithm = normalize(derivedKeyType, 'getKeyLength');
      const exportable = !!extractable;
      const usages = toUsages(keyUsages);
      checkName(normalized, base);
      checkUsage(base, 'deriveKey');
      const length = ALGORITHMS[lengthAlgorithm.name].getKeyLength(lengthAlgorithm);
      if (length === null) {
        // The standard reaches the same OperationError through deriveBits with a null length
        throw namedError('OperationError', withArticle(lengthAlgorithm.name) +
                         ' key has no length of its own, so deriveKey cannot make one; use deriveBits and importKey');
      }
      const secret = asBytes(await ALGORITHMS[normalized.name].deriveBits(normalized, base, length));
      return checkNotEmpty(await importKeyInternal('raw', secret, importAlgorithm, exportable, usages));
    }

    async deriveBits(algorithm, baseKey, length = null) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 2, 'deriveBits');
      const normalized = normalize(algorithm, 'deriveBits');
      const base = toKey(baseKey, 'baseKey');
      const bits = length === null || length === undefined
        ? null : enforceRange(length, UNSIGNED_LONG, 'length');
      checkName(normalized, base);
      checkUsage(base, 'deriveBits');
      return ALGORITHMS[normalized.name].deriveBits(normalized, base, bits);
    }

    async importKey(format, keyData, algorithm, extractable, keyUsages) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 5, 'importKey');
      const f = toFormat(format);
      // (BufferSource or JsonWebKey): bytes are a BufferSource, any other object a JsonWebKey
      let data;
      if (isBufferSource(keyData)) {
        if (f === 'jwk') throw new TypeError('a jwk key must be given as an object, not bytes');
        data = copyBytes(keyData, 'keyData');
      } else {
        if (keyData !== undefined && keyData !== null &&
            typeof keyData !== 'object' && typeof keyData !== 'function') {
          throw new TypeError('keyData must be bytes or a JWK object');
        }
        const jwk = toJsonWebKey(keyData);
        if (f !== 'jwk') throw new TypeError('a ' + f + ' key must be given as bytes, not an object');
        data = jwk;
      }
      const normalized = normalize(algorithm, 'importKey');
      const exportable = !!extractable;
      const usages = toUsages(keyUsages);
      return checkNotEmpty(await importKeyInternal(f, data, normalized, exportable, usages));
    }

    async exportKey(format, key) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 2, 'exportKey');
      const f = toFormat(format);
      return exportKeyInternal(f, toKey(key, 'key'));
    }

    async wrapKey(format, key, wrappingKey, wrapAlgorithm) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 4, 'wrapKey');
      const f = toFormat(format);
      const k = toKey(key, 'key');
      const wrapping = toKey(wrappingKey, 'wrappingKey');
      const [normalized, useWrap] = wrapNormalize(wrapAlgorithm, 'wrapKey', 'encrypt');
      checkName(normalized, wrapping);
      checkUsage(wrapping, 'wrapKey');
      const exported = exportKeyInternal(f, k);
      const bytes = f === 'jwk' ? utf8Encode(stringify(exported)) : asBytes(exported);
      if (useWrap) return keyWrap.wrap(wrapping, bytes);
      return cipher[normalized.name](true, normalized, wrapping, bytes);
    }

    async unwrapKey(format, wrappedKey, unwrappingKey, unwrapAlgorithm, unwrappedKeyAlgorithm,
                    extractable, keyUsages) {
      SubtleCrypto.#check(this);
      arity(arguments.length, 7, 'unwrapKey');
      const f = toFormat(format);
      const wrapped = copyBytes(wrappedKey, 'wrappedKey');
      const unwrapping = toKey(unwrappingKey, 'unwrappingKey');
      const [normalized, useWrap] = wrapNormalize(unwrapAlgorithm, 'unwrapKey', 'decrypt');
      const importAlgorithm = normalize(unwrappedKeyAlgorithm, 'importKey');
      const exportable = !!extractable;
      const usages = toUsages(keyUsages);
      checkName(normalized, unwrapping);
      checkUsage(unwrapping, 'unwrapKey');
      const bytes = asBytes(useWrap
        ? await keyWrap.unwrap(unwrapping, wrapped)
        : await cipher[normalized.name](false, normalized, unwrapping, wrapped));
      const keyData = f === 'jwk' ? parseJwk(bytes) : bytes;
      return checkNotEmpty(await importKeyInternal(f, keyData, importAlgorithm, exportable, usages));
    }
  }
  tag(SubtleCrypto, 'SubtleCrypto');

  // wrapKey / unwrapKey take a key-wrapping algorithm, or else an encryption algorithm
  function wrapNormalize(algorithm, wrapOp, cryptOp) {
    try {
      return [normalize(algorithm, wrapOp), true];
    } catch (err) {
      if (!(err instanceof ctx.DOMException) || err.name !== 'NotSupportedError') throw err;
    }
    return [normalize(algorithm, cryptOp), false];
  }

  async function crypt(encrypt, algorithm, key, data) {
    const normalized = normalize(algorithm, encrypt ? 'encrypt' : 'decrypt');
    const k = toKey(key, 'key');
    const bytes = copyBytes(data, 'data');
    checkName(normalized, k);
    checkUsage(k, encrypt ? 'encrypt' : 'decrypt');
    return cipher[normalized.name](encrypt, normalized, k, bytes);
  }

  allowSubtle = true;
  const subtle = new SubtleCrypto();
  allowSubtle = false;

  // crypto.subtle: a getter on Crypto.prototype that always gives the same object
  const Crypto = globalThis.Crypto;
  Object.defineProperty(Crypto.prototype, 'subtle', {
    get: function subtle_() {
      if (!(this instanceof Crypto)) throw new TypeError('Illegal invocation');
      return subtle;
    },
    enumerable: true,
    configurable: true,
  });
  Object.defineProperty(Object.getOwnPropertyDescriptor(Crypto.prototype, 'subtle').get, 'name', {
    value: 'get subtle',
  });

  // structuredClone copies a CryptoKey: a new key with the same type, extractable, algorithm,
  // usages and key bytes
  ctx.serializable.set(CryptoKey.prototype, (value) => {
    if (!isKey(value)) return undefined;
    const parts = keyParts(value);
    return makeKey(parts.internal, parts.extractable, parts.usages,
                   Reflect.apply(typedArraySlice, parts.data, []), parts.type);
  });

  define(globalThis, 'CryptoKey', CryptoKey);
  define(globalThis, 'SubtleCrypto', SubtleCrypto);
})
