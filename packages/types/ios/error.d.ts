/**
 * An iOS error (`NSError`). Cannot be created with `new`; only the runtime produces it, in two
 * cases:
 *
 * - The error's meaning is specific to iOS (for example, Face ID is locked out): it is thrown
 *   directly, and `name` is the category's name, such as `'BiometryLockoutError'`; `'NSError'`
 *   when no category matches.
 * - The error's meaning exists on the Web: a `DOMException` is thrown instead, with this error on
 *   its `cause`; in that case this error's `name` is `'NSError'`.
 */
declare class NSError extends Error {
  private constructor();
  readonly name: string;
  /** The system error domain, such as `'NSCocoaErrorDomain'` or `'kCLErrorDomain'`. */
  readonly domain: string;
  /** The error's number within its domain. */
  readonly code: number;
}
