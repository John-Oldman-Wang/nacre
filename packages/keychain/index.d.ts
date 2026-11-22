// Type definitions for @nacrejs/keychain.
//
// Keychain is a capability split out of the core, and its types travel with it: **without this
// package installed, these types do not exist**: `application.keychain` does not exist in the
// editor and tsc reports an error if you use it, matching the runtime (the property does not
// exist).
//
// To use it, add this line at the top of your entry file:
//
//     /// <reference types="@nacrejs/keychain" />
//
// NSObject and Application used here are global types declared by @nacrejs/types. **This file does
// not reference it itself**: an entry file using Nacre already references @nacrejs/types, so all
// global types are in the same program; a triple-slash reference here would make TypeScript search
// for node_modules upward from this file's real path, which fails when the package is linked in
// through file: or a workspace (TS2688, observed in practice). The relationship between the two
// packages is stated in peerDependencies.

// Keychain: secure storage for tokens and passwords.
//
// Same shape as storage, but everything is a Promise: Keychain reads and writes go through
// securityd's XPC and can block while the device is locked, and JS runs on the main thread.

/**
 * When stored items can be read, and whether they survive moving to a new device.
 *
 * **It cannot be changed once stored**; to change it, `remove` and then `set` again.
 *
 * `kSecAttrAccessibleAlways` and `AlwaysThisDeviceOnly` are not here: they are deprecated since iOS
 * 12.
 */
type KeychainAccessible =
  /** Readable while the device is unlocked. Migrates to a new device with backups. */
  | 'whenUnlocked'
  /** Same as above, but **does not migrate**. This is what you get when accessible is omitted. */
  | 'whenUnlockedThisDeviceOnly'
  /**
   * Readable at all times after the first unlock following boot, even while locked. Background
   * tasks need this. Migrates.
   */
  | 'afterFirstUnlock'
  /** Same as above, but does not migrate. */
  | 'afterFirstUnlockThisDeviceOnly'
  /** Requires the device to have a passcode set, otherwise storing fails. Does not migrate. */
  | 'whenPasscodeSetThisDeviceOnly';

interface KeychainWriteOptions {
  /** Default `'whenUnlockedThisDeviceOnly'`. */
  accessible?: KeychainAccessible;
}

/**
 * The `DOMException` rejected with on errors (wrong arguments are `TypeError`). Errors that cannot
 * be mapped are `'OperationError'`. The system's original `OSStatus` value is in `cause.code`, and
 * `cause.domain` is `'NSOSStatusErrorDomain'`.
 */
interface KeychainError extends DOMException {
  readonly name: 'NotAllowedError' | 'SecurityError' | 'TypeMismatchError'
      | 'InvalidModificationError' | 'OperationError';
  readonly cause?: NSError;
}

declare class Keychain {
  /** Only the runtime provides it; use `application.keychain`. */
  private constructor();

  /** Gives `null` when the key does not exist; does not reject. */
  get(key: string): Promise<string | null>;
  /** Gives `null` when the key does not exist. */
  getBytes(key: string): Promise<ArrayBuffer | null>;
  set(key: string, value: string, options?: KeychainWriteOptions): Promise<void>;
  setBytes(key: string, blob: Blob, options?: KeychainWriteOptions): Promise<void>;
  /** Succeeds even if it did not exist. */
  remove(key: string): Promise<void>;
  has(key: string): Promise<boolean>;
  keys(): Promise<string[]>;
  /** Delete all entries this app stored. */
  clear(): Promise<void>;
}

// application.keychain.
//
// This property comes with the Keychain capability: **it exists only when the capability package is
// installed**; otherwise `'keychain' in application` is false. So it is declared here, next to the
// Keychain class, and added to Application through TypeScript declaration merging, rather than in
// the Application class in nacre.d.ts, which would make the core types know about Keychain.
interface Application {
  /** Secure storage for tokens and passwords. Everything is a Promise. */
  readonly keychain: Keychain;
}
