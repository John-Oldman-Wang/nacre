// Error classes: DOMException (core, shared by both platforms, per Web IDL) and NSError (iOS).
//
// The rule: a wrong argument type throws TypeError, out of range throws RangeError; if the Web has
// a name for what went wrong, throw a DOMException with the Web's name and the iOS original
// attached as cause (an NSError); if the meaning is iOS-specific, throw an NSError whose name is
// our category name and whose domain / code are its own fields.
// What each capability throws is tested in its own step; here only the two classes themselves are
// tested, plus one path that really reaches native

// The Web's legacy numeric codes, per the Web IDL table
const LEGACY_CODES = {
  IndexSizeError: 1, HierarchyRequestError: 3, WrongDocumentError: 4, InvalidCharacterError: 5,
  NoModificationAllowedError: 7, NotFoundError: 8, NotSupportedError: 9, InUseAttributeError: 10,
  InvalidStateError: 11, SyntaxError: 12, InvalidModificationError: 13, NamespaceError: 14,
  InvalidAccessError: 15, TypeMismatchError: 17, SecurityError: 18, NetworkError: 19,
  AbortError: 20, URLMismatchError: 21, QuotaExceededError: 22, TimeoutError: 23,
  InvalidNodeTypeError: 24, DataCloneError: 25,
  // Names without a legacy numeric code get 0
  NotAllowedError: 0, OperationError: 0, NotReadableError: 0, EncodingError: 0, Error: 0,
};

const CONSTANTS = {
  INDEX_SIZE_ERR: 1, DOMSTRING_SIZE_ERR: 2, HIERARCHY_REQUEST_ERR: 3, WRONG_DOCUMENT_ERR: 4,
  INVALID_CHARACTER_ERR: 5, NO_DATA_ALLOWED_ERR: 6, NO_MODIFICATION_ALLOWED_ERR: 7,
  NOT_FOUND_ERR: 8, NOT_SUPPORTED_ERR: 9, INUSE_ATTRIBUTE_ERR: 10, INVALID_STATE_ERR: 11,
  SYNTAX_ERR: 12, INVALID_MODIFICATION_ERR: 13, NAMESPACE_ERR: 14, INVALID_ACCESS_ERR: 15,
  VALIDATION_ERR: 16, TYPE_MISMATCH_ERR: 17, SECURITY_ERR: 18, NETWORK_ERR: 19, ABORT_ERR: 20,
  URL_MISMATCH_ERR: 21, QUOTA_EXCEEDED_ERR: 22, TIMEOUT_ERR: 23, INVALID_NODE_TYPE_ERR: 24,
  DATA_CLONE_ERR: 25,
};

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepErrors(ctx) {
  const { assert } = ctx;
  console.log('--- 错误的类：DOMException 和 NSError ---');

  // ---- DOMException: on the global, built on Error ----
  assert('DOMException：全局上有这个类', typeof DOMException, 'function');
  if (typeof DOMException !== 'function') return;
  assert('DOMException：原型接在 Error.prototype 上',
         Object.getPrototypeOf(DOMException.prototype), Error.prototype);
  assert('DOMException：不带 new 调用抛 TypeError',
         // @ts-expect-error deliberately without new
         thrown(() => DOMException('x')), 'TypeError');

  // ---- Construction ----
  const plain = new DOMException();
  assert('DOMException：不带参数，message 是空串', plain.message, '');
  assert('DOMException：不带参数，name 是 Error', plain.name, 'Error');
  assert('DOMException：不带参数，code 是 0', plain.code, 0);
  const aborted = new DOMException('stopped', 'AbortError');
  assert('DOMException：message', aborted.message, 'stopped');
  assert('DOMException：name', aborted.name, 'AbortError');
  assert('DOMException：是 Error 的实例', aborted instanceof Error, true);
  assert('DOMException：是 DOMException 的实例', aborted instanceof DOMException, true);
  assert('DOMException：toString 是「名字: 信息」', String(aborted), 'AbortError: stopped');
  assert('DOMException：Object.prototype.toString 认得出',
         Object.prototype.toString.call(aborted), '[object DOMException]');
  assert('DOMException：有调用栈', typeof aborted.stack, 'string');
  // Arguments follow our conversion rules: for a non-nullable string, null and undefined give an
  // empty string
  assert('DOMException：message 传 null 给空串', new DOMException(/** @type {any} */ (null)).message, '');
  assert('DOMException：message 传数按字符串转', new DOMException(/** @type {any} */ (5)).message, '5');
  assert('DOMException：name 传 undefined 是 Error', new DOMException('m', undefined).name, 'Error');
  assert('DOMException：不认识的名字照收', new DOMException('m', 'MyError').name, 'MyError');
  assert('DOMException：不认识的名字 code 是 0', new DOMException('m', 'MyError').code, 0);

  // ---- Legacy numeric codes ----
  const wrongCodes = Object.entries(LEGACY_CODES)
    .filter(([name, code]) => new DOMException('', name).code !== code)
    .map(([name]) => name);
  assert('DOMException：每个名字的老数字码照 Web IDL 的表', wrongCodes.join(', '), '');
  const wrongConstants = Object.entries(CONSTANTS)
    .filter(([key, value]) => /** @type {any} */ (DOMException)[key] !== value ||
                              /** @type {any} */ (aborted)[key] !== value)
    .map(([key]) => key);
  assert('DOMException：25 个常量在类上和实例上都有', wrongConstants.join(', '), '');

  // ---- The three fields are read-only getters on the prototype ----
  assert('DOMException：name 在原型上',
         typeof Object.getOwnPropertyDescriptor(DOMException.prototype, 'name')?.get, 'function');
  assert('DOMException：实例自己没有 name', Object.prototype.hasOwnProperty.call(aborted, 'name'), false);
  assert('DOMException：写 name 抛 TypeError',
         thrown(() => { /** @type {any} */ (aborted).name = 'X'; }), 'TypeError');
  assert('DOMException：写 message 抛 TypeError',
         thrown(() => { /** @type {any} */ (aborted).message = 'X'; }), 'TypeError');
  assert('DOMException：写 code 抛 TypeError',
         thrown(() => { /** @type {any} */ (aborted).code = 1; }), 'TypeError');
  assert('DOMException：写完值没变', aborted.name + ' ' + aborted.message + ' ' + aborted.code,
         'AbortError stopped 20');

  // ---- Can be subclassed (as on the Web) ----
  class AppError extends DOMException {
    constructor() { super('app', 'NotAllowedError'); }
  }
  const sub = new AppError();
  assert('DOMException：子类 instanceof DOMException', sub instanceof DOMException, true);
  assert('DOMException：子类的 name', sub.name, 'NotAllowedError');

  // ---- Thrown by the runtime itself: structuredClone can't clone functions ----
  let cloneError = null;
  try {
    structuredClone(() => 1);
  } catch (err) {
    cloneError = err;
  }
  assert('运行时抛的 DataCloneError 是 DOMException', cloneError instanceof DOMException, true);
  assert('运行时抛的 DataCloneError：code 是 25', cloneError && /** @type {any} */ (cloneError).code, 25);

  // ---- NSError: iOS's error, can't be new'd ----
  assert('NSError：全局上有这个类', typeof NSError, 'function');
  if (typeof NSError !== 'function') return;
  assert('NSError：原型接在 Error.prototype 上', Object.getPrototypeOf(NSError.prototype), Error.prototype);
  assert('NSError：不能 new', thrown(() => new /** @type {any} */ (NSError)()), 'TypeError');

  // Take a path that really reaches native: read a file that doesn't exist. The Web has a name for
  // this (NotFoundError), so it's a DOMException with the system's original on cause
  let missing = null;
  try {
    await application.fileSystem.readText(application.fileSystem.documents + '/no-such-file-for-errors.txt');
  } catch (err) {
    missing = err;
  }
  assert('原生拒绝：读不存在的文件是 DOMException', missing instanceof DOMException, true);
  const notFound = /** @type {DOMException} */ (missing);
  assert('原生拒绝：name 是 NotFoundError', notFound && notFound.name, 'NotFoundError');
  assert('原生拒绝：code 是 Web 的老数字码 8', notFound && notFound.code, 8);
  const cause = notFound && /** @type {any} */ (notFound).cause;
  assert('原生拒绝：cause 是 NSError', cause instanceof NSError, true);
  if (!(cause instanceof NSError)) return;
  assert('NSError：cause 的 name 是 NSError', cause.name, 'NSError');
  assert('NSError：domain 是系统的错误域', cause.domain, 'NSCocoaErrorDomain');
  assert('NSError：code 是数', typeof cause.code, 'number');
  assert('NSError：message 是系统给的说明', cause.message.length > 0, true);
  assert('NSError：没有 userInfo', 'userInfo' in cause, false);
  assert('NSError：domain 在原型上',
         typeof Object.getOwnPropertyDescriptor(NSError.prototype, 'domain')?.get, 'function');
  assert('NSError：写 domain 抛 TypeError',
         thrown(() => { /** @type {any} */ (cause).domain = 'x'; }), 'TypeError');
  assert('NSError：写 code 抛 TypeError',
         thrown(() => { /** @type {any} */ (cause).code = 1; }), 'TypeError');
  console.log('  · 实测：读不存在的文件 cause = ' + cause.domain + ' ' + cause.code + '：' + cause.message);
}
