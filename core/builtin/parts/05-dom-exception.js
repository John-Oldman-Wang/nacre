// DOMException, and ctx.makeError, the single entry point through which the runtime creates errors.
//
// Error rules: a wrong argument type is TypeError, out of range is RangeError; an error whose
// meaning has a name on the Web is a DOMException (with the Web's name); an error whose meaning is
// platform-specific is created by the platform (NSError on iOS). Native Promise rejections, native
// synchronous errors and the built-in scripts' own errors all go through ctx.makeError, so the same
// name gives the same class whichever path it comes out of.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const { define, native } = ctx;

  // Web IDL's table of error names: name -> legacy numeric code. Names without a legacy code have
  // 0. Only names in this table become DOMExceptions; other names are the platform's business
  const NAMES = new Map([
    ['IndexSizeError', 1], ['HierarchyRequestError', 3], ['WrongDocumentError', 4],
    ['InvalidCharacterError', 5], ['NoModificationAllowedError', 7], ['NotFoundError', 8],
    ['NotSupportedError', 9], ['InUseAttributeError', 10], ['InvalidStateError', 11],
    ['SyntaxError', 12], ['InvalidModificationError', 13], ['NamespaceError', 14],
    ['InvalidAccessError', 15], ['TypeMismatchError', 17], ['SecurityError', 18],
    ['NetworkError', 19], ['AbortError', 20], ['URLMismatchError', 21],
    ['QuotaExceededError', 22], ['TimeoutError', 23], ['InvalidNodeTypeError', 24],
    ['DataCloneError', 25], ['EncodingError', 0], ['NotReadableError', 0],
    ['UnknownError', 0], ['ConstraintError', 0], ['DataError', 0],
    ['TransactionInactiveError', 0], ['ReadOnlyError', 0], ['VersionError', 0],
    ['OperationError', 0], ['NotAllowedError', 0], ['OptOutError', 0],
  ]);

  const CONSTANTS = [
    ['INDEX_SIZE_ERR', 1], ['DOMSTRING_SIZE_ERR', 2], ['HIERARCHY_REQUEST_ERR', 3],
    ['WRONG_DOCUMENT_ERR', 4], ['INVALID_CHARACTER_ERR', 5], ['NO_DATA_ALLOWED_ERR', 6],
    ['NO_MODIFICATION_ALLOWED_ERR', 7], ['NOT_FOUND_ERR', 8], ['NOT_SUPPORTED_ERR', 9],
    ['INUSE_ATTRIBUTE_ERR', 10], ['INVALID_STATE_ERR', 11], ['SYNTAX_ERR', 12],
    ['INVALID_MODIFICATION_ERR', 13], ['NAMESPACE_ERR', 14], ['INVALID_ACCESS_ERR', 15],
    ['VALIDATION_ERR', 16], ['TYPE_MISMATCH_ERR', 17], ['SECURITY_ERR', 18],
    ['NETWORK_ERR', 19], ['ABORT_ERR', 20], ['URL_MISMATCH_ERR', 21],
    ['QUOTA_EXCEEDED_ERR', 22], ['TIMEOUT_ERR', 23], ['INVALID_NODE_TYPE_ERR', 24],
    ['DATA_CLONE_ERR', 25],
  ];

  // Non-nullable string: null and undefined give an empty string (our conversion rule, not the
  // Web's 'null')
  const text = (value) => (value === undefined || value === null ? '' : String(value));

  class DOMException extends Error {
    #name;
    #message;
    constructor(message, name) {
      super();
      this.#message = text(message);
      this.#name = name === undefined ? 'Error' : text(name);
    }
    get name() { return this.#name; }
    get message() { return this.#message; }
    get code() { return NAMES.get(this.#name) ?? 0; }
  }
  for (const key of ['name', 'message', 'code']) {
    Object.defineProperty(DOMException.prototype, key, {
      ...Object.getOwnPropertyDescriptor(DOMException.prototype, key), enumerable: true,
    });
  }
  // Web IDL constants: one copy on the class and one on the prototype, read-only, enumerable,
  // non-configurable
  for (const [key, value] of CONSTANTS) {
    const desc = { value, writable: false, enumerable: true, configurable: false };
    Object.defineProperty(DOMException, key, desc);
    Object.defineProperty(DOMException.prototype, key, desc);
  }
  Object.defineProperty(DOMException.prototype, Symbol.toStringTag, {
    value: 'DOMException', writable: false, enumerable: false, configurable: true,
  });

  // Creates an error. detail is the raw value from native ({ domain, code }); omitted if there is
  // none.
  //   TypeError / RangeError     -> those two classes
  //   names in the Web IDL table -> DOMException, with the raw value built into a platform error
  //   and attached as cause
  //   other names                -> created by the platform (ctx.makePlatformError); if the
  //                              platform provides none, an Error with name set
  function makeError(name, message, detail) {
    const msg = text(message);
    if (name === 'TypeError') return new TypeError(msg);
    if (name === 'RangeError') return new RangeError(msg);
    const hasDetail = detail !== null && typeof detail === 'object' &&
                      typeof detail.domain === 'string' && detail.domain !== '';
    if (NAMES.has(name)) {
      const error = new DOMException(msg, name);
      if (hasDetail && typeof ctx.makePlatformError === 'function') {
        define(error, 'cause', ctx.makePlatformError(undefined, msg, detail));
      }
      return error;
    }
    if (typeof ctx.makePlatformError === 'function') {
      return ctx.makePlatformError(name, msg, detail);
    }
    const error = new Error(msg);
    if (typeof name === 'string' && name !== '' && name !== 'Error') define(error, 'name', name);
    return error;
  }

  ctx.DOMException = DOMException;
  ctx.makeError = makeError;
  // The engine calls this function to create errors when native rejects a Promise or reports an
  // error synchronously
  native.setErrorFactory((name, message, detail) => makeError(name, message, detail));
  define(globalThis, 'DOMException', DOMException);
});
