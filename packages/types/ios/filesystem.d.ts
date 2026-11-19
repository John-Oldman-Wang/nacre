// File reading and writing.
//
// Everything returns a Promise: JS runs on the main thread, so a synchronous read would freeze
// the UI.
// Paths are absolute path strings; build them yourself using the four directory constants as
// prefixes.

/** The result of `stat`. */
interface FileStat {
  /** The size in bytes. */
  readonly size: number;
  readonly isDirectory: boolean;
  /** A timestamp in milliseconds; `new Date(modified)` works directly. */
  readonly modified: number;
}

/**
 * The `Error` rejected with on failure.
 *
 * `name` borrows the standard `DOMException` names; anything the mapping does not cover becomes
 * `'FileError'`, and then the raw values `code` / `domain` tell them apart.
 */
interface FileSystemError extends Error {
  name: 'NotFoundError' | 'NotAllowedError' | 'InvalidModificationError'
      | 'QuotaExceededError' | 'NoModificationAllowedError' | 'TypeMismatchError'
      | 'FileError';
  /** The raw value of `NSError.code`. */
  code: number;
  /** Usually `'NSCocoaErrorDomain'`. */
  domain: string;
}

declare class FileSystem extends NSObject {
  /** Only the runtime provides it; use `application.fileSystem`. */
  private constructor();

  /** Backed up. User data goes here. */
  readonly documents: string;
  /** **Gets cleared** when the system is short of space. */
  readonly caches: string;
  /** Backed up. The app's own data goes here. */
  readonly applicationSupport: string;
  /** The system may delete it at any time. */
  readonly temporary: string;
  /**
   * Where the project's `assets/` directory is in the app bundle. Read-only: writing into it is
   * refused on a real device.
   */
  readonly assets: string;

  readText(path: string): Promise<string>;
  readBytes(path: string): Promise<ArrayBuffer>;
  writeText(path: string, text: string): Promise<void>;
  /** To write an `ArrayBuffer`, wrap it first with `new Blob([buffer])`. */
  writeBytes(path: string, blob: Blob): Promise<void>;
  exists(path: string): Promise<boolean>;
  /** Deletes a directory along with everything in it. */
  remove(path: string): Promise<void>;
  /** Creates intermediate directories automatically; no error if it already exists. */
  makeDirectory(path: string): Promise<void>;
  /** Names only, without paths. */
  readDirectory(path: string): Promise<string[]>;
  stat(path: string): Promise<FileStat>;
  move(from: string, to: string): Promise<void>;
  copy(from: string, to: string): Promise<void>;
}
