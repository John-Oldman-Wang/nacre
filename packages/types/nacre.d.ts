// The Nacre runtime's own API that both platforms share: the Web standards, the event model,
// console and native modules. Each platform declares the rest itself: application and the native
// symbols. iOS's are in ios.d.ts (UIView, UIColor…, and Application in ios/application.d.ts),
// Android's in android.d.ts.
//
// The one-to-one correspondence is with the built-in scripts (core/builtin/parts/ and each
// platform's own parts); after a change, run ios/scripts/check-api.sh and
// android/scripts/check-types.mjs to check it.

// ---------------------------------------------------------------------------
// Things this runtime does **not** have
// ---------------------------------------------------------------------------
//
// Anything DOM is absent: window, document, location, history. On iOS (V8 14.9.207.39 lite),
// WebAssembly is absent too: lite mode does not include it.
//
// `Intl` is partial: V8 is built without ICU, so the runtime provides Intl.NumberFormat,
// Intl.DateTimeFormat, Intl.PluralRules and Intl.getCanonicalLocales itself, and the toLocaleString
// family of numbers and dates goes through them. TypeScript's ES lib declares all of Intl and we
// cannot subtract from the lib, so the other members (Collator, RelativeTimeFormat and so on)
// appear in the types but do not exist at runtime.
declare namespace Intl {
  /**
   * @deprecated Left from when Nacre had no Intl at all; it declares nothing that exists.
   */
  interface NacreNotAvailable {}
}

// ---------------------------------------------------------------------------
// URL
// ---------------------------------------------------------------------------
//
// The WHATWG URL. The most important difference from browsers: **there is no base**. On iOS it is
// parsed on top of NSURLComponents, with a few more known differences, see docs/api/url.md.
//
//   new URL('/x')                    // throws TypeError
//   new URL('/x', 'https://a.com')   // works
//
// Relative URLs resolve in a browser because the current document provides a base. This runtime
// does not load JS over HTTP and has no location, so there is no base to construct.

declare class URL {
  /** When base is omitted, url must be absolute; otherwise a TypeError is thrown. */
  constructor(url: string | URL, base?: string | URL);
  href: string;
  /** Read-only. Anything other than http(s) is always 'null' (the string). */
  readonly origin: string;
  /** Includes the colon, e.g. 'https:'. */
  protocol: string;
  username: string;
  password: string;
  /** hostname[:port]; the default port is omitted. */
  host: string;
  hostname: string;
  /** The default port (80 for http, 443 for https…) reads as an empty string. */
  port: string;
  pathname: string;
  /** Includes the question mark; an empty string when empty. */
  search: string;
  /** Bound both ways with search: change this and search changes with it. */
  readonly searchParams: URLSearchParams;
  /** Includes the hash sign; an empty string when empty. */
  hash: string;
  toString(): string;
  toJSON(): string;
  /** The non-throwing version, saving a try/catch. */
  static canParse(url: string | URL, base?: string | URL): boolean;
  /** Returns null when it cannot be parsed; does not throw. */
  static parse(url: string | URL, base?: string | URL): URL | null;
}

type URLSearchParamsInit =
  | string
  | URLSearchParams
  | readonly (readonly [string, string])[]
  | Record<string, string>;

declare class URLSearchParams {
  constructor(init?: URLSearchParamsInit);
  readonly size: number;
  append(name: string, value: string): void;
  /** If value is given, only entries matching both name and value are deleted. */
  delete(name: string, value?: string): void;
  /** With several values under one name, returns the first; returns null if there is none. */
  get(name: string): string | null;
  getAll(name: string): string[];
  has(name: string, value?: string): boolean;
  /**
   * Replaces the first entry with this name and deletes the others with the same name, keeping the
   * position.
   */
  set(name: string, value: string): void;
  /** Sorts by name, keeping the original order among entries with the same name. */
  sort(): void;
  forEach(
    callback: (value: string, name: string, parent: URLSearchParams) => void,
    thisArg?: unknown,
  ): void;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  entries(): IterableIterator<[string, string]>;
  [Symbol.iterator](): IterableIterator<[string, string]>;
  /** application/x-www-form-urlencoded encoding. Note that a space is '+', not '%20'. */
  toString(): string;
}

// ---------------------------------------------------------------------------
// Headers
// ---------------------------------------------------------------------------

type HeadersInit =
  | Headers
  | readonly (readonly [string, string])[]
  | Record<string, string>;

/**
 * A collection of HTTP headers. Names are case-insensitive; a name can have several values.
 *
 * The browser's forbidden-header checks are not applied (`Host`, `Cookie` and `Origin` can all be
 * set): those exist to keep untrusted pages from forging requests, while JS here has the same
 * standing as native code.
 */
declare class Headers {
  constructor(init?: HeadersInit);
  append(name: string, value: string): void;
  set(name: string, value: string): void;
  delete(name: string): void;
  has(name: string): boolean;
  /**
   * Multiple values under one name are joined into one string with ', '; returns null if there is
   * none.
   */
  get(name: string): string | null;
  /** Set-Cookie cannot be combined, so there is a separate method that returns an array. */
  getSetCookie(): string[];
  /** Iterates sorted by name; Set-Cookie is not combined, each one is yielded separately. */
  entries(): IterableIterator<[string, string]>;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  [Symbol.iterator](): IterableIterator<[string, string]>;
  forEach(
    callback: (value: string, name: string, parent: Headers) => void,
    thisArg?: unknown,
  ): void;
}

// ---------------------------------------------------------------------------
// fetch
// ---------------------------------------------------------------------------
//
// No CORS, no same-origin policy, no credentials: those were designed by browsers for untrusted
// pages, while JS here has the same standing as native code.
//
// The response content can be read while it downloads: response.body is a ReadableStream. Only
// the reading half exists: you cannot create a stream with new, and a request body cannot be a
// stream.

/**
 * Values that can be a request or response body. Strings are sent as UTF-8; the bytes of a
 * `Blob`, an `ArrayBuffer` or a typed array are sent as-is; a `URLSearchParams` sends its
 * serialized string.
 *
 * There is no `FormData` and no `ReadableStream`.
 */
type BodyInit = string | Blob | ArrayBuffer | ArrayBufferView | URLSearchParams;

interface RequestInit {
  method?: string;
  headers?: HeadersInit;
  /** When no `Content-Type` header is given, a default one is added based on the kind of body. */
  body?: BodyInit | null;
  /**
   * Abort signal. Once aborted, the in-flight request is canceled and the Promise rejects with an
   * AbortError.
   *
   * When the first argument is a `Request`: if omitted, the request's signal is kept; if given,
   * this one wins; `null` removes it. Anything that is neither an `AbortSignal` nor `null` throws a
   * `TypeError`.
   */
  signal?: AbortSignal | null;
}

/**
 * An immutable block of bytes. **The bytes stay on the native side and JS only holds a handle**,
 * so getting a Blob does not push its contents into the V8 heap.
 *
 * It is designed for cases like video segments: fetch a segment as a Blob and hand it to the
 * player, and the bytes never enter JS.
 */
declare class Blob {
  constructor(parts?: readonly (string | ArrayBuffer | ArrayBufferView)[],
              options?: { type?: string });
  readonly size: number;
  readonly type: string;
  /** Zero-copy: the native memory is handed to V8 directly. */
  arrayBuffer(): Promise<ArrayBuffer>;
  /** UTF-8 decoding in the background. */
  text(): Promise<string>;
  /**
   * The bytes from `start` up to (not including) `end`, as a new `Blob`. Negative indexes count
   * from the end; indexes past either end are clamped; a `start` after `end` gives an empty `Blob`.
   * Indexes are rounded to integers, halves to the even one; `NaN` is 0.
   *
   * `contentType` is the new `Blob`'s `type`, lowercased; it becomes `''` when it is not all
   * printable ASCII. Without it the type is `''`: it is not taken from this `Blob`.
   *
   * The result is always a plain `Blob`, even when this one is an instance of a subclass.
   */
  slice(start?: number, end?: number, contentType?: string): Blob;
  /** The content as a stream. Each call gives a new stream. */
  stream(): ReadableStream<Uint8Array<ArrayBuffer>>;
}

/**
 * Abort signal. It is an EventTarget and dispatches an 'abort' event when aborted.
 *
 * Cannot be constructed directly; use `new AbortController().signal`, `AbortSignal.abort()` or
 * `AbortSignal.timeout(ms)`.
 */
declare class AbortSignal extends EventTarget {
  private constructor();
  readonly aborted: boolean;
  /** Why it was aborted. Defaults to an Error whose name is 'AbortError'. */
  readonly reason: unknown;
  /** Throws reason if already aborted. */
  throwIfAborted(): void;
  /** A signal that is already aborted. */
  static abort(reason?: unknown): AbortSignal;
  /** Aborts automatically when the time is up; reason's name is 'TimeoutError'. */
  static timeout(ms: number): AbortSignal;
}

declare class AbortController {
  constructor();
  readonly signal: AbortSignal;
  /** Abort. Calling it again does nothing. */
  abort(reason?: unknown): void;
}

/** The result of `read()`: a chunk of data, or "no more". */
type ReadableStreamReadResult<T> =
  | { done: false; value: T }
  | { done: true; value: undefined };

/**
 * A stream of data that can be read chunk by chunk. For now it has only one source:
 * `response.body`, where each chunk is a `Uint8Array`.
 *
 * Cannot be created with `new` (throws `TypeError`). There is no `pipeTo`, `pipeThrough` or `tee`.
 */
declare class ReadableStream<R = Uint8Array<ArrayBuffer>> {
  private constructor();
  /** A reader holds it, or it has already been read in full by a method like `text()`. */
  readonly locked: boolean;
  /**
   * Discard the rest of the content. A stream from the network stops the request.
   * Rejects (`TypeError`) while the stream is locked: in that case use the reader's `cancel()`.
   */
  cancel(reason?: unknown): Promise<void>;
  /** Get a reader and lock the stream. Throws `TypeError` if already locked. */
  getReader(): ReadableStreamDefaultReader<R>;
  /**
   * The iterator used by `for await (const chunk of stream)`. The stream is locked during the
   * loop; an early `break` cancels the stream unless `preventCancel: true` is given.
   */
  values(options?: { preventCancel?: boolean }): AsyncIterableIterator<R>;
  [Symbol.asyncIterator](options?: { preventCancel?: boolean }): AsyncIterableIterator<R>;
}

/**
 * A reader for a stream. Obtained from `stream.getReader()`; creating one with `new` works too,
 * with the same effect.
 */
declare class ReadableStreamDefaultReader<R = Uint8Array<ArrayBuffer>> {
  constructor(stream: ReadableStream<R>);
  /**
   * Fulfills when the stream ends; rejects when the stream errors; rejects (`TypeError`) after
   * `releaseLock()`. For a stream from the network, the end is only known after `read()` reaches
   * `done`.
   */
  readonly closed: Promise<undefined>;
  /**
   * Read the next chunk. Waits if no data is available yet; after the stream ends, `done` is
   * `true`. Rejects with `AbortError` if the request is aborted, and with `TypeError` if the
   * network fails.
   */
  read(): Promise<ReadableStreamReadResult<R>>;
  /** Discard the rest of the content. A pending `read()` finishes with `done: true`. */
  cancel(reason?: unknown): Promise<void>;
  /**
   * Release the lock so the stream can be given to another reader. A pending `read()` rejects
   * (`TypeError`).
   */
  releaseLock(): void;
}

/**
 * The four ways to read a body. Each body can be read only once; a second read rejects.
 *
 * This is an interface, not a class: as on the Web, `Body` is not a global class, just the set of
 * members `Request` and `Response` share, merged into them by the declarations below.
 */
interface Body {
  /**
   * The content has been read (or canceled). Merely getting a reader without reading does not
   * count.
   */
  readonly bodyUsed: boolean;
  /** Zero-copy: the native memory is handed to V8 directly, without copying. */
  arrayBuffer(): Promise<ArrayBuffer>;
  /** UTF-8 decoding in the background, one copy. */
  text(): Promise<string>;
  /** text() followed by JSON.parse. */
  json(): Promise<any>;
  /** Zero-copy, and the bytes never enter the V8 heap: the first choice for large responses. */
  blob(): Promise<Blob>;
}

declare class Response {
  constructor(body?: BodyInit | null,
              init?: { status?: number; statusText?: string; headers?: HeadersInit });
  readonly status: number;
  readonly statusText: string;
  readonly url: string;
  readonly headers: Headers;
  /**
   * true only for 2xx.
   *
   * **404 and 500 do not make fetch reject**: the server answered normally, it is just that the
   * answer is an error. fetch rejects only when the network layer fails (DNS failure, cannot
   * connect, canceled). This is the Web's semantics, and the most commonly misunderstood one.
   */
  readonly ok: boolean;
  /**
   * Redirects are handled by the system and we cannot see the steps in between, so this is always
   * false.
   */
  readonly redirected: boolean;
  /** There is no CORS, so this is always 'basic'. */
  readonly type: string;
  /**
   * A stream of the content, for reading it while it downloads. Every read returns the same
   * object.
   *
   * It is `null` for responses without content: the response to a `HEAD` request, responses with
   * status 204, 205 or 304, and a `new Response()` created without a body.
   *
   * It is mutually exclusive with the four ways to read: once the stream has been read or locked,
   * `text()` and the other methods reject; after `text()` or another of them has been called, the
   * stream is locked.
   */
  readonly body: ReadableStream<Uint8Array<ArrayBuffer>> | null;
}

declare class Request {
  constructor(input: string | URL | Request, init?: RequestInit);
  readonly url: string;
  readonly method: string;
  readonly headers: Headers;
  /**
   * The signal used to cancel this request: the one given at construction. Without one, it is an
   * `AbortSignal` that never aborts, and every read returns the same object. When this `Request`
   * is given to `fetch()`, the request is canceled as soon as the signal aborts.
   */
  readonly signal: AbortSignal;
  /**
   * An independent copy whose body can be read too, sharing the same `signal`. Throws `TypeError`
   * if the body has already been read.
   */
  clone(): Request;
}

/**
 * Send an HTTP request.
 *
 * The URL must be absolute: without location there is no base, so `fetch('/api')` rejects.
 */
// Declaration merging: merge Body's members into these two classes
interface Response extends Body {}
interface Request extends Body {}

declare function fetch(input: string | URL | Request, init?: RequestInit): Promise<Response>;

// ---------------------------------------------------------------------------
// Timers
// ---------------------------------------------------------------------------
//
// A Web API, not designed by Nacre. It is provided because it is a foundation of the ecosystem:
// downleveled async/await code, debounce and test frameworks all assume it exists. For a Promise
// form, wrap it in one line:
//
//   await new Promise(r => setTimeout(r, 100));
//
// It returns a number, not Node's Timeout object, so there is no .unref() and the like.

/**
 * Run once after a delay. The returned id is for clearTimeout.
 *
 * Scheduling details: timers due at the same moment run in registration order; one wakeup
 * occupies the main thread for at most about 8ms, after which it yields so the UI gets a chance to
 * render, and the rest run in the next round.
 *
 * Note that on iOS timers **do not fire** once the app goes to the background: this is not
 * throttling, they stop. That is how iOS works.
 */
declare function setTimeout(
  handler: (...args: any[]) => void,
  delay?: number,
  ...args: any[]
): number;

/** Cancel. An unknown id is silently ignored. */
declare function clearTimeout(id?: number): void;

/**
 * Run repeatedly at an interval.
 *
 * The interval is not guaranteed to be exact: it runs late while JS occupies the main thread.
 * When it falls far behind, it does not fire a burst to catch up; it restarts the timing instead.
 */
declare function setInterval(
  handler: (...args: any[]) => void,
  delay?: number,
  ...args: any[]
): number;

/** Cancel. An unknown id is silently ignored. */
declare function clearInterval(id?: number): void;

/**
 * Queue a microtask. Not a timer: it runs at the current task's microtask checkpoint, without
 * waiting for the next turn of the event loop.
 */
declare function queueMicrotask(callback: () => void): void;

// ---------------------------------------------------------------------------
// High-resolution time
// ---------------------------------------------------------------------------

/**
 * High-resolution clock. There is only one instance, the global `performance`.
 *
 * Matches the object of the same name on the Web and in Node, but has only `now()` and
 * `timeOrigin`, not the `mark()` / `measure()` group.
 */
declare class Performance {
  private constructor();
  /**
   * Milliseconds elapsed since the runtime started, with a fractional part. Monotonically
   * increasing and unaffected by changes to the system time. Use it only for the difference
   * between two calls; it is not a date.
   */
  now(): number;
  /** The moment corresponding to zero for `now()`, as a Unix timestamp in milliseconds. */
  readonly timeOrigin: number;
  toJSON(): { timeOrigin: number };
}

declare const performance: Performance;

// ---------------------------------------------------------------------------
// Cryptography: random numbers and crypto.subtle
// ---------------------------------------------------------------------------

/** The arrays `crypto.getRandomValues()` accepts: the nine integer typed arrays. */
type IntegerTypedArray =
  | Int8Array | Uint8Array | Uint8ClampedArray
  | Int16Array | Uint16Array
  | Int32Array | Uint32Array
  | BigInt64Array | BigUint64Array;

/**
 * Cryptographically strong random numbers and the Web Cryptography API. There is only one
 * instance, the global `crypto`.
 *
 * Matches the object of the same name on the Web and in Node.
 */
declare class Crypto {
  private constructor();
  /**
   * Fill `array` with random values and return it as-is. The randomness comes from the system and
   * can be used to generate keys and tokens; `Math.random()` cannot.
   *
   * At most 65536 bytes per call; more throws `QuotaExceededError`. A floating-point array or a
   * `DataView` throws `TypeMismatchError`.
   */
  getRandomValues<T extends IntegerTypedArray>(array: T): T;
  /** A randomly generated version 4 UUID, lowercase, like `3f2b8c1e-…`. */
  randomUUID(): string;
}

declare const crypto: Crypto;

interface Crypto {
  /**
   * Encryption, signatures, digests and key derivation: the Web Cryptography API. Always the same
   * object.
   */
  readonly subtle: SubtleCrypto;
}

/** Bytes: an `ArrayBuffer`, or a typed array or `DataView` over one (only the bytes it covers). */
type BufferSource = ArrayBuffer | ArrayBufferView;

/** An algorithm: its name (case-insensitive) or a dictionary with the name and its parameters. */
type AlgorithmIdentifier = Algorithm | string;
/** A hash function: `'SHA-1'`, `'SHA-256'`, `'SHA-384'` or `'SHA-512'`. */
type HashAlgorithmIdentifier = AlgorithmIdentifier;

/** What a key may be used for. */
type KeyUsage =
  | 'encrypt' | 'decrypt' | 'sign' | 'verify'
  | 'deriveKey' | 'deriveBits' | 'wrapKey' | 'unwrapKey';
/**
 * How key material is written. `'raw'` is the bytes (secret keys, EC public keys and Ed25519 /
 * X25519 public keys), `'spki'` is SubjectPublicKeyInfo (DER public keys), `'pkcs8'` is
 * PrivateKeyInfo (DER private keys), and `'jwk'` is a JSON Web Key.
 */
type KeyFormat = 'raw' | 'spki' | 'pkcs8' | 'jwk';
/** The kind of key: `'secret'` for symmetric keys, `'public'` or `'private'` for asymmetric key pairs. */
type KeyType = 'secret' | 'public' | 'private';

/** A pair of asymmetric keys returned by `generateKey()` for RSA, EC, Ed25519 and X25519 algorithms. */
interface CryptoKeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

/** The base of the algorithm dictionaries. */
interface Algorithm {
  name: string;
}

/** `generateKey()` for AES-GCM, AES-CBC, AES-CTR and AES-KW. */
interface AesKeyGenParams extends Algorithm {
  /** The key length in bits: 128, 192 or 256. */
  length: number;
}

/** The target of `deriveKey()` for AES. */
interface AesDerivedKeyParams extends Algorithm {
  /** The key length in bits: 128, 192 or 256. */
  length: number;
}

/** `encrypt()` / `decrypt()` with AES-CBC. Pads with PKCS#7. */
interface AesCbcParams extends Algorithm {
  /** The initialization vector: 16 bytes. */
  iv: BufferSource;
}

/** `encrypt()` / `decrypt()` with AES-CTR. */
interface AesCtrParams extends Algorithm {
  /** The initial counter block: 16 bytes. */
  counter: BufferSource;
  /** How many of the counter's low bits count up, 1 to 128. The bits above them stay. */
  length: number;
}

/** `encrypt()` / `decrypt()` with AES-GCM. */
interface AesGcmParams extends Algorithm {
  /** The initialization vector: at least 12 bytes. 12 is the usual length. */
  iv: BufferSource;
  /** Data that is authenticated but not encrypted. */
  additionalData?: BufferSource;
  /**
   * The authentication tag's length in bits. Only 128, the default, is supported; the other values
   * the standard allows reject with `NotSupportedError`.
   */
  tagLength?: number;
}

/** `generateKey()` for HMAC. */
interface HmacKeyGenParams extends Algorithm {
  hash: HashAlgorithmIdentifier;
  /**
   * The key length in bits, a multiple of 8. Without it the key is one block of the hash: 512 for
   * SHA-1 and SHA-256, 1024 for SHA-384 and SHA-512.
   */
  length?: number;
}

/** `importKey()` for HMAC, and the target of `deriveKey()`. */
interface HmacImportParams extends Algorithm {
  hash: HashAlgorithmIdentifier;
  /** The key length in bits, a multiple of 8. Without it, the length of the key material. */
  length?: number;
}

/** `deriveBits()` / `deriveKey()` with PBKDF2. */
interface Pbkdf2Params extends Algorithm {
  hash: HashAlgorithmIdentifier;
  salt: BufferSource;
  /** At least 1. */
  iterations: number;
}

/** `deriveBits()` / `deriveKey()` with HKDF. */
interface HkdfParams extends Algorithm {
  hash: HashAlgorithmIdentifier;
  salt: BufferSource;
  info: BufferSource;
}

/** `generateKey()` for `RSASSA-PKCS1-v1_5`, `RSA-PSS` and `RSA-OAEP`. */
interface RsaHashedKeyGenParams extends Algorithm {
  /** The modulus length in bits (at least 512). */
  modulusLength: number;
  /** Only `new Uint8Array([1, 0, 1])` (65537) is supported. */
  publicExponent: Uint8Array;
  hash: HashAlgorithmIdentifier;
}

/** `importKey()` and `unwrapKey()` target for `RSASSA-PKCS1-v1_5`, `RSA-PSS` and `RSA-OAEP`. */
interface RsaHashedImportParams extends Algorithm {
  hash: HashAlgorithmIdentifier;
}

/** `sign()` / `verify()` with `RSA-PSS`. */
interface RsaPssParams extends Algorithm {
  /** Salt length in bytes. */
  saltLength: number;
}

/** `encrypt()` / `decrypt()` / `wrapKey()` / `unwrapKey()` with `RSA-OAEP`. */
interface RsaOaepParams extends Algorithm {
  label?: BufferSource;
}

/** `generateKey()` for `ECDSA` and `ECDH`. */
interface EcKeyGenParams extends Algorithm {
  /** `'P-256'`, `'P-384'` or `'P-521'`. */
  namedCurve: string;
}

/** `importKey()` and `unwrapKey()` target for `ECDSA` and `ECDH`. */
interface EcKeyImportParams extends Algorithm {
  /** `'P-256'`, `'P-384'` or `'P-521'`. */
  namedCurve: string;
}

/** `sign()` / `verify()` with `ECDSA`. */
interface EcdsaParams extends Algorithm {
  hash: HashAlgorithmIdentifier;
}

/** `deriveBits()` / `deriveKey()` with `ECDH` or `X25519`. */
interface EcdhKeyDeriveParams extends Algorithm {
  /** The peer's public `ECDH` or `X25519` key. */
  public: CryptoKey;
}

/** `key.algorithm`: the algorithm the key belongs to. */
interface KeyAlgorithm {
  name: string;
}

/** `key.algorithm` of an AES key. */
interface AesKeyAlgorithm extends KeyAlgorithm {
  /** In bits. */
  length: number;
}

/** `key.algorithm` of an HMAC key. */
interface HmacKeyAlgorithm extends KeyAlgorithm {
  hash: KeyAlgorithm;
  /** In bits. */
  length: number;
}

/** `key.algorithm` of an RSA key. */
interface RsaHashedKeyAlgorithm extends KeyAlgorithm {
  modulusLength: number;
  publicExponent: Uint8Array;
  hash: KeyAlgorithm;
}

/** `key.algorithm` of an EC key. */
interface EcKeyAlgorithm extends KeyAlgorithm {
  namedCurve: string;
}

/** One of the extra primes of a multi-prime RSA private key in a JSON Web Key. */
interface RsaOtherPrimesInfo {
  r?: string;
  d?: string;
  t?: string;
}

/** A JSON Web Key (RFC 7517). For a secret key, `kty` is `'oct'` and `k` is the key in base64url. */
interface JsonWebKey {
  kty?: string;
  use?: string;
  key_ops?: string[];
  alg?: string;
  ext?: boolean;
  crv?: string;
  x?: string;
  y?: string;
  d?: string;
  n?: string;
  e?: string;
  p?: string;
  q?: string;
  dp?: string;
  dq?: string;
  qi?: string;
  oth?: RsaOtherPrimesInfo[];
  k?: string;
}

/**
 * A key. The key material stays inside: it can only be read with `exportKey()`, and only when
 * `extractable` is `true`.
 *
 * Cannot be created with `new`: comes from `generateKey()`, `importKey()`, `deriveKey()` or
 * `unwrapKey()`. `structuredClone()` copies it.
 */
declare class CryptoKey {
  private constructor();
  readonly type: KeyType;
  /** Whether `exportKey()` and `wrapKey()` may read the key material. */
  readonly extractable: boolean;
  /** The algorithm and its parameters. Always the same object; changing it changes nothing. */
  readonly algorithm: KeyAlgorithm;
  /** What the key may be used for. Always the same array; changing it changes nothing. */
  readonly usages: KeyUsage[];
}

/**
 * The Web Cryptography API: `crypto.subtle`. Cannot be created with `new`.
 *
 * Algorithms: SHA-1, SHA-256, SHA-384 and SHA-512 digests, HMAC, AES-GCM, AES-CBC, AES-CTR, AES-KW,
 * PBKDF2, HKDF, RSASSA-PKCS1-v1_5, RSA-PSS, RSA-OAEP, ECDSA (`P-256`, `P-384`, `P-521`), ECDH
 * (`P-256`, `P-384`, `P-521`), Ed25519 and X25519.
 *
 * Every method returns a promise, and every error comes back as a rejection: a wrong argument type
 * as `TypeError`, the rest as a `DOMException` (`NotSupportedError`, `SyntaxError`,
 * `InvalidAccessError`, `DataError`, `OperationError`). The work runs off the main thread.
 */
declare class SubtleCrypto {
  private constructor();
  encrypt(
    algorithm: AlgorithmIdentifier | AesCbcParams | AesCtrParams | AesGcmParams | RsaOaepParams,
    key: CryptoKey,
    data: BufferSource,
  ): Promise<ArrayBuffer>;
  decrypt(
    algorithm: AlgorithmIdentifier | AesCbcParams | AesCtrParams | AesGcmParams | RsaOaepParams,
    key: CryptoKey,
    data: BufferSource,
  ): Promise<ArrayBuffer>;
  sign(
    algorithm: AlgorithmIdentifier | RsaPssParams | EcdsaParams,
    key: CryptoKey,
    data: BufferSource,
  ): Promise<ArrayBuffer>;
  verify(
    algorithm: AlgorithmIdentifier | RsaPssParams | EcdsaParams,
    key: CryptoKey,
    signature: BufferSource,
    data: BufferSource,
  ): Promise<boolean>;
  digest(algorithm: AlgorithmIdentifier, data: BufferSource): Promise<ArrayBuffer>;
  generateKey(
    algorithm: 'Ed25519' | 'X25519' | { name: 'Ed25519' | 'X25519' } | RsaHashedKeyGenParams | EcKeyGenParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKeyPair>;
  generateKey(
    algorithm: AesKeyGenParams | HmacKeyGenParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKey>;
  generateKey(
    algorithm: AlgorithmIdentifier | AesKeyGenParams | HmacKeyGenParams | RsaHashedKeyGenParams | EcKeyGenParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKey | CryptoKeyPair>;
  deriveKey(
    algorithm: AlgorithmIdentifier | Pbkdf2Params | HkdfParams | EcdhKeyDeriveParams,
    baseKey: CryptoKey,
    derivedKeyType: AlgorithmIdentifier | AesDerivedKeyParams | HmacImportParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKey>;
  /** `length` is in bits, a multiple of 8 (or up to the field size in bits for `ECDH` and `X25519`). */
  deriveBits(
    algorithm: AlgorithmIdentifier | Pbkdf2Params | HkdfParams | EcdhKeyDeriveParams,
    baseKey: CryptoKey,
    length?: number | null,
  ): Promise<ArrayBuffer>;
  importKey(
    format: 'jwk',
    keyData: JsonWebKey,
    algorithm: AlgorithmIdentifier | HmacImportParams | RsaHashedImportParams | EcKeyImportParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKey>;
  importKey(
    format: Exclude<KeyFormat, 'jwk'>,
    keyData: BufferSource,
    algorithm: AlgorithmIdentifier | HmacImportParams | RsaHashedImportParams | EcKeyImportParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKey>;
  exportKey(format: 'jwk', key: CryptoKey): Promise<JsonWebKey>;
  exportKey(format: Exclude<KeyFormat, 'jwk'>, key: CryptoKey): Promise<ArrayBuffer>;
  wrapKey(
    format: KeyFormat,
    key: CryptoKey,
    wrappingKey: CryptoKey,
    wrapAlgorithm: AlgorithmIdentifier | AesCbcParams | AesCtrParams | AesGcmParams | RsaOaepParams,
  ): Promise<ArrayBuffer>;
  unwrapKey(
    format: KeyFormat,
    wrappedKey: BufferSource,
    unwrappingKey: CryptoKey,
    unwrapAlgorithm: AlgorithmIdentifier | AesCbcParams | AesCtrParams | AesGcmParams | RsaOaepParams,
    unwrappedKeyAlgorithm: AlgorithmIdentifier | HmacImportParams | RsaHashedImportParams | EcKeyImportParams,
    extractable: boolean,
    keyUsages: readonly KeyUsage[],
  ): Promise<CryptoKey>;
}

// ---------------------------------------------------------------------------
// Converting between text and bytes: TextEncoder / TextDecoder
// ---------------------------------------------------------------------------
//
// The two Web standard classes (WHATWG Encoding). V8 implements only the language itself; the
// runtime adds these two. **UTF-8 only**: giving `TextDecoder` another encoding throws a
// `RangeError` at construction.

/** The result of `encodeInto()`. */
interface TextEncoderEncodeIntoResult {
  /**
   * How many UTF-16 code units of the source string were consumed (a character such as an emoji
   * counts as two).
   */
  read: number;
  /** How many bytes were written into the destination array. */
  written: number;
}

/**
 * Encode a string as UTF-8 bytes.
 *
 * Matches the class of the same name on the Web and in Node. A lone surrogate (half an emoji) is
 * encoded as the three bytes of U+FFFD.
 */
declare class TextEncoder {
  constructor();
  /** Always `'utf-8'`. */
  readonly encoding: string;
  /** Encode `input` into a new `Uint8Array`. Without an argument you get an empty array. */
  encode(input?: string): Uint8Array;
  /**
   * Encode `source` into `destination`, writing from its start as much as fits. If a whole
   * character does not fit, it stops before that character rather than writing half of it.
   *
   * Allocates no new array, which suits writing into the same buffer again and again.
   */
  encodeInto(source: string, destination: Uint8Array): TextEncoderEncodeIntoResult;
}

/** The second argument of `new TextDecoder()`. */
interface TextDecoderOptions {
  /**
   * Throw a `TypeError` on an invalid byte sequence instead of replacing it with U+FFFD. Defaults
   * to `false`.
   */
  fatal?: boolean;
  /** Keep a leading BOM (U+FEFF). Defaults to `false`, i.e. it is removed. */
  ignoreBOM?: boolean;
}

/** The second argument of `decode()`. */
interface TextDecodeOptions {
  /**
   * More data follows this chunk. Bytes at the end that do not yet make up a whole character are
   * kept for the next call. Omit it for the last chunk (or call `decode()` once more with no
   * arguments) to flush what is left. Defaults to `false`.
   */
  stream?: boolean;
}

/**
 * Decode UTF-8 bytes into a string.
 *
 * Matches the class of the same name on the Web and in Node, but **only does UTF-8**: `label`
 * accepts only `'utf-8'` and its aliases (`'utf8'`, `'unicode-1-1-utf-8'` and so on,
 * case-insensitive); any other encoding throws a `RangeError`.
 */
declare class TextDecoder {
  constructor(label?: string, options?: TextDecoderOptions);
  /** Always `'utf-8'`. */
  readonly encoding: string;
  /** The `fatal` given at construction. */
  readonly fatal: boolean;
  /** The `ignoreBOM` given at construction. */
  readonly ignoreBOM: boolean;
  /**
   * Decode a chunk of bytes. `input` is an `ArrayBuffer` or any view (`Uint8Array`, `DataView`, a
   * subview with an offset all work; it reads the range the view covers); without it you get an
   * empty string.
   *
   * Invalid byte sequences are replaced with U+FFFD (when `fatal` is true, a `TypeError` is
   * thrown instead).
   */
  decode(input?: ArrayBuffer | SharedArrayBuffer | ArrayBufferView, options?: TextDecodeOptions): string;
}

// ---------------------------------------------------------------------------
// Base64: btoa / atob
// ---------------------------------------------------------------------------

/**
 * Encode a string in which "each character is one byte" as Base64.
 *
 * If the string has characters with code points above 0xFF (Chinese characters, emoji), it throws
 * an `Error` whose `name` is `'InvalidCharacterError'`. To encode arbitrary text, first convert it
 * to UTF-8 bytes with `TextEncoder`.
 */
declare function btoa(data: string): string;

/**
 * Decode Base64 and return a string in which "each character is one byte" (0–255).
 *
 * ASCII whitespace in the input is removed first, and trailing `=` may be omitted. Invalid input
 * throws an `Error` whose `name` is `'InvalidCharacterError'`.
 */
declare function atob(data: string): string;

// ---------------------------------------------------------------------------
// Deep copy: structuredClone
// ---------------------------------------------------------------------------

/** The second argument of `structuredClone()`. */
interface StructuredSerializeOptions {
  /**
   * Transfer is not supported yet. Omit it or pass an empty array; a non-empty one throws
   * `DataCloneError`.
   */
  transfer?: readonly never[];
}

/**
 * Deep-copy a value (the HTML standard's structured clone).
 *
 * Supports primitives, plain objects, arrays, `Date`, `RegExp`, `Map`, `Set`, `ArrayBuffer`,
 * typed arrays, `DataView`, the `Error` family, `BigInt`, and circular references.
 *
 * What cannot be cloned throws an `Error` whose `name` is `'DataCloneError'`: functions, `Symbol`,
 * `WeakMap`, native objects (such as views), `Blob`, structs, and instances of the runtime's own
 * classes.
 */
declare function structuredClone<T = any>(value: T, options?: StructuredSerializeOptions): T;

// ---------------------------------------------------------------------------
// Event model
// ---------------------------------------------------------------------------
//
// Borrows the W3C names and basic semantics, but not passive, signal, composed or the capture
// phase. For now there is only the target phase; events do not bubble.

interface EventInit {
  /**
   * Whether it can be canceled with preventDefault(). Defaults to false.
   *
   * Events dispatched from native notifications are **always false**: the runtime deliberately
   * dispatches them on the next turn, by which time the sender has long since returned, so there
   * is no "default action" left to block.
   */
  cancelable?: boolean;
}

declare class Event {
  constructor(type: string, options?: EventInit);
  /** The event name, all lowercase. */
  readonly type: string;
  readonly cancelable: boolean;
  /** The object it was dispatched to. null if never dispatched. */
  readonly target: EventTarget | null;
  /** There is no propagation, so this is always the same as target. */
  readonly currentTarget: EventTarget | null;
  readonly defaultPrevented: boolean;
  /** Silently has no effect when cancelable is false, as in the standard. */
  preventDefault(): void;
  /**
   * There is no propagation for now, so this does nothing; it is kept so that adding bubbling later
   * does not break existing code.
   */
  stopPropagation(): void;
  stopImmediatePropagation(): void;
}

interface ErrorEventInit extends EventInit {
  message?: string;
  error?: unknown;
  filename?: string;
  lineno?: number;
  colno?: number;
}

/**
 * The Web standard error class: for errors whose meaning has a name on the Web (aborted, timed
 * out, not allowed, not found…), both what the runtime throws and what Promises reject with are
 * this. Use `name` to tell which one it is.
 *
 * The original value from native code (an `NSError` on iOS) is on `cause`.
 */
declare class DOMException extends Error {
  constructor(message?: string, name?: string);
  /** The name of the category, e.g. `'AbortError'`, `'NotFoundError'`. `'Error'` if not given. */
  readonly name: string;
  readonly message: string;
  /** The Web's legacy numeric code, e.g. 20 for `AbortError`. 0 for names without a legacy code. */
  readonly code: number;

  static readonly INDEX_SIZE_ERR: 1;
  static readonly DOMSTRING_SIZE_ERR: 2;
  static readonly HIERARCHY_REQUEST_ERR: 3;
  static readonly WRONG_DOCUMENT_ERR: 4;
  static readonly INVALID_CHARACTER_ERR: 5;
  static readonly NO_DATA_ALLOWED_ERR: 6;
  static readonly NO_MODIFICATION_ALLOWED_ERR: 7;
  static readonly NOT_FOUND_ERR: 8;
  static readonly NOT_SUPPORTED_ERR: 9;
  static readonly INUSE_ATTRIBUTE_ERR: 10;
  static readonly INVALID_STATE_ERR: 11;
  static readonly SYNTAX_ERR: 12;
  static readonly INVALID_MODIFICATION_ERR: 13;
  static readonly NAMESPACE_ERR: 14;
  static readonly INVALID_ACCESS_ERR: 15;
  static readonly VALIDATION_ERR: 16;
  static readonly TYPE_MISMATCH_ERR: 17;
  static readonly SECURITY_ERR: 18;
  static readonly NETWORK_ERR: 19;
  static readonly ABORT_ERR: 20;
  static readonly URL_MISMATCH_ERR: 21;
  static readonly QUOTA_EXCEEDED_ERR: 22;
  static readonly TIMEOUT_ERR: 23;
  static readonly INVALID_NODE_TYPE_ERR: 24;
  static readonly DATA_CLONE_ERR: 25;
  readonly INDEX_SIZE_ERR: 1;
  readonly DOMSTRING_SIZE_ERR: 2;
  readonly HIERARCHY_REQUEST_ERR: 3;
  readonly WRONG_DOCUMENT_ERR: 4;
  readonly INVALID_CHARACTER_ERR: 5;
  readonly NO_DATA_ALLOWED_ERR: 6;
  readonly NO_MODIFICATION_ALLOWED_ERR: 7;
  readonly NOT_FOUND_ERR: 8;
  readonly NOT_SUPPORTED_ERR: 9;
  readonly INUSE_ATTRIBUTE_ERR: 10;
  readonly INVALID_STATE_ERR: 11;
  readonly SYNTAX_ERR: 12;
  readonly INVALID_MODIFICATION_ERR: 13;
  readonly NAMESPACE_ERR: 14;
  readonly INVALID_ACCESS_ERR: 15;
  readonly VALIDATION_ERR: 16;
  readonly TYPE_MISMATCH_ERR: 17;
  readonly SECURITY_ERR: 18;
  readonly NETWORK_ERR: 19;
  readonly ABORT_ERR: 20;
  readonly URL_MISMATCH_ERR: 21;
  readonly QUOTA_EXCEEDED_ERR: 22;
  readonly TIMEOUT_ERR: 23;
  readonly INVALID_NODE_TYPE_ERR: 24;
  readonly DATA_CLONE_ERR: 25;
}

/**
 * An uncaught exception. Listen on application; preventDefault() suppresses the runtime's default
 * log.
 */
declare class ErrorEvent extends Event {
  constructor(type: string, options?: ErrorEventInit);
  readonly message: string;
  /** The value that was thrown. Usually an Error, but JS allows throwing anything. */
  readonly error: unknown;
  readonly filename: string;
  readonly lineno: number;
  /** Column number. The runtime always gives 0. */
  readonly colno: number;
}

interface PromiseRejectionEventInit extends EventInit {
  reason?: unknown;
  promise?: Promise<unknown>;
}

/** An unhandled Promise rejection. preventDefault() likewise suppresses the default log. */
declare class PromiseRejectionEvent extends Event {
  constructor(type: string, options?: PromiseRejectionEventInit);
  readonly reason: unknown;
  readonly promise: Promise<unknown> | undefined;
}

interface AddEventListenerOptions {
  /** Removed automatically after firing once. */
  once?: boolean;
}

type EventListener<E extends Event = Event> = (event: E) => void;

/**
 * The base class of everything that dispatches events; native classes inherit from it too
 * (on iOS, NSObject extends EventTarget).
 *
 * Not part of ECMAScript: inspecting globalThis shows it is not among the built-ins; the runtime
 * injects it.
 */
declare class EventTarget {
  constructor();
  addEventListener(
    type: string,
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
  /** Dispatched synchronously. Returns false if a listener called preventDefault(). */
  dispatchEvent(event: Event): boolean;
}

// ---------------------------------------------------------------------------
// Native modules: application.nativeModules
// ---------------------------------------------------------------------------

/**
 * Values a native module hands back: the kinds JSON can represent, plus binary data.
 *
 * Binary data is an `ArrayBuffer` in JS; on the native side it is `NSData` on iOS and `ByteArray` on
 * Android.
 */
type NativeModuleValue =
  | null
  | boolean
  | number
  | string
  | ArrayBuffer
  | NativeModuleValue[]
  | { [key: string]: NativeModuleValue };

/**
 * Values that can be passed to a native module. Two things are looser than for values handed
 * back: binary data can be an `ArrayBuffer` or a view of one (`Uint8Array`, `DataView` and so on;
 * only the range the view covers is passed); and `undefined` may appear: as an argument or an
 * array element it becomes `null`, and as an object member it is the same as leaving the member
 * out.
 *
 * Any other value (functions, `NaN` and infinities, `BigInt`, `Symbol`, `Date`, `Map`, class
 * instances, native objects, circular references) throws a `TypeError`; nothing is silently turned
 * into something else.
 */
type NativeModuleArgument =
  | null
  | undefined
  | boolean
  | number
  | string
  | ArrayBuffer
  | ArrayBufferView
  | readonly NativeModuleArgument[]
  | { readonly [key: string]: NativeModuleArgument };

/**
 * An error reported by a native module: thrown by a synchronous method, or the rejection value of
 * an asynchronous one.
 *
 * `name` is the name native code gave (`'Error'` if none); when it is `'TypeError'` or
 * `'RangeError'`, the object is an instance of that class.
 */
interface NativeModuleError extends Error {
  /** The error code native code gave. The property is absent if native code gave none. */
  readonly code?: number;
  /** The iOS error domain. Present only on iOS, when the error came from iOS or a third-party SDK. */
  readonly domain?: string;
}

interface CustomEventInit<T = any> extends EventInit {
  detail?: T;
}

/**
 * An event carrying custom data (Web standard). Events from native modules are also this; `detail`
 * is the data native code gave, or `null` if none.
 */
declare class CustomEvent<T = any> extends Event {
  constructor(type: string, init?: CustomEventInit<T>);
  /** `null` if not given. */
  readonly detail: T;
}

/**
 * A native module: a set of methods and events, registered by name, from the app's own or a third
 * party's native code.
 *
 * Cannot be created with `new`; get one with `application.nativeModules.get(name)`.
 */
declare class NativeModule extends EventTarget {
  private constructor();
  /** The name it was registered under. */
  readonly name: string;
  /** The methods this module has. Both arrays are sorted by name and frozen. */
  readonly methods: {
    readonly sync: readonly string[];
    readonly async: readonly string[];
  };
  /** The events this module dispatches. Sorted by name and frozen. */
  readonly events: readonly string[];
  /**
   * Call a synchronous method and get the return value right away. If native code reports an
   * error, it is thrown here.
   *
   * A method that does not exist, a method that is asynchronous, or an argument containing a value
   * that cannot be passed all throw a `TypeError`.
   */
  call(method: string, ...args: NativeModuleArgument[]): NativeModuleValue;
  /**
   * Call an asynchronous method. If native code reports an error, the Promise rejects.
   *
   * A method that does not exist, a method that is synchronous, or an argument containing a value
   * that cannot be passed throw a `TypeError` **right away** rather than returning a rejected
   * Promise.
   */
  callAsync(method: string, ...args: NativeModuleArgument[]): Promise<NativeModuleValue>;

  /**
   * Native code dispatches the events listed in `events`; other names are not rejected and are
   * treated as custom events (received only when you `dispatchEvent` them yourself); names
   * starting with `@` are reserved for the runtime and throw a `TypeError`. Each module defines
   * its own event names, so there is no event map: every event object is a `CustomEvent`, and
   * `detail` is the data native code gave.
   */
  addEventListener(
    type: string,
    callback: ((event: CustomEvent<NativeModuleValue>) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(type: string, callback: ((event: CustomEvent<NativeModuleValue>) => void) | null): void;
}

/** The registered native modules. There is only one instance, `application.nativeModules`. */
declare class NativeModules {
  private constructor();
  /** Which modules are registered, sorted by name. Each read reflects the current state. */
  readonly names: readonly string[];
  /** Whether this name has been registered. */
  has(name: string): boolean;
  /**
   * Get a module. The same name returns the same object every time.
   *
   * A name that has not been registered throws a `TypeError` whose message lists the registered
   * ones.
   */
  get(name: string): NativeModule;
}

// application.nativeModules. Both platforms have it, so it is declared here and merged into each
// platform's Application class (ios/application.d.ts, android/application.d.ts). In the
// implementation another part attaches it to the prototype too (section 10 of check-api.sh
// checks it this way).
interface Application {
  /** The app's own and third-party native modules. */
  readonly nativeModules: NativeModules;
}

// ---------------------------------------------------------------------------
// console
// ---------------------------------------------------------------------------

interface Console {
  debug(...data: unknown[]): void;
  log(...data: unknown[]): void;
  info(...data: unknown[]): void;
  warn(...data: unknown[]): void;
  error(...data: unknown[]): void;
}

/**
 * Convention: console.* never throws into JS.
 *
 * Not done yet: dedicated formatting for Map / Set / Date / RegExp / TypedArray, circular
 * reference detection, depth and length truncation, the %s placeholder, table / group / count /
 * time.
 */
declare const console: Console;

interface MessageEventInit<T = any> extends EventInit {
  data?: T;
  origin?: string;
  lastEventId?: string;
  source?: null;
  ports?: never[];
}

/**
 * A message was received (Web standard). The WebSocket `message` event is this: `data` is a string
 * for a text message or a `Blob` for a binary message (the bytes do not enter the V8 heap);
 * `origin` is the origin of the connection's address.
 */
declare class MessageEvent<T = any> extends Event {
  constructor(type: string, init?: MessageEventInit<T>);
  /** `null` if not given. */
  readonly data: T;
  /** An empty string if not given. */
  readonly origin: string;
  /** An empty string if not given. */
  readonly lastEventId: string;
  /** Always `null` in the runtime. */
  readonly source: null;
  /** Always an empty (frozen) array in the runtime. */
  readonly ports: readonly never[];
}

interface CloseEventInit extends EventInit {
  code?: number;
  reason?: string;
  wasClean?: boolean;
}

/** The connection closed (Web standard). The WebSocket `close` event is this. */
declare class CloseEvent extends Event {
  constructor(type: string, init?: CloseEventInit);
  /**
   * The close code. 1000 for a normal close; 1006 when the connection dropped abnormally. 0 if not
   * given.
   */
  readonly code: number;
  /** An empty string if not given. */
  readonly reason: string;
  /**
   * `true` only if the closing handshake completed. `false` if the connection dropped. `false` if
   * not given.
   */
  readonly wasClean: boolean;
}

/** The event object for each event name on WebSocket. */
interface WebSocketEventMap {
  'open': Event;
  /** `data` is a string for a text message or a `Blob` for a binary message. */
  'message': MessageEvent<string | Blob>;
  /** Only `message`: the description the system gave. */
  'error': ErrorEvent;
  'close': CloseEvent;
}

/**
 * A full-duplex, long-lived connection.
 *
 * ```js
 * const ws = new WebSocket('wss://example.com/quotes', {
 *   headers: { Authorization: 'Bearer ' + token },
 * });
 * ws.addEventListener('open', () => ws.send('subscribe'));
 * ws.addEventListener('message', (e) => {
 *   console.log(e.data);
 * });
 * ws.close(1000, 'bye');
 * ```
 *
 * Shaped like the Web's, with **two additions**:
 *
 * | | |
 * | --- | --- |
 * | `headers` | The browser's constructor cannot set headers: a limitation of the Web, not the protocol |
 * | `ping()` | A protocol-level ping; the peer **must** reply with a Pong, no server app support needed |
 *
 * **No `bufferedAmount`**: `NSURLSessionWebSocketTask` has no equivalent. We could count "messages
 * sent but not yet completed" ourselves, but that is not the same definition as the Web's "bytes
 * queued", and the same name with a different meaning is worse than not having it.
 */
declare class WebSocket extends EventTarget {
  constructor(
    url: string,
    options?: {
      /** Subprotocols. The one the server selected can be read from `protocol`. */
      protocols?: string[];
      /** Headers for the handshake request. **The Web cannot do this.** */
      headers?: Record<string, string>;
    },
  );

  static readonly CONNECTING: number;
  static readonly OPEN: number;
  static readonly CLOSING: number;
  static readonly CLOSED: number;

  addEventListener<K extends keyof WebSocketEventMap>(
    type: K,
    callback: ((event: WebSocketEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof WebSocketEventMap>(
    type: K,
    callback: ((event: WebSocketEventMap[K]) => void) | null,
  ): void;

  /**
   * Send a message. The returned Promise fulfills **once it has been sent**, without waiting for
   * the peer to acknowledge.
   *
   * `ArrayBuffer` and TypedArray are wrapped in a `Blob` before sending.
   */
  send(data: string | Blob | ArrayBuffer | ArrayBufferView): Promise<boolean>;
  /**
   * A protocol-level ping. Fulfills when the pong comes back; rejects if the connection is dead.
   */
  ping(): Promise<boolean>;
  /** Close. Calling it while already closing or closed does nothing. */
  close(code?: number, reason?: string): void;

  readonly url: string;
  /** `0` CONNECTING / `1` OPEN / `2` CLOSING / `3` CLOSED. */
  readonly readyState: number;
  /** The subprotocol the server selected. An empty string if none. */
  readonly protocol: string;
  /**
   * The maximum size of one message in bytes; receiving a larger one fails. **The Web does not have
   * this.**
   */
  maximumMessageSize: number;
}
