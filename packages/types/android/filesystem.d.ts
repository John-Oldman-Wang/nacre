// File reading and writing: application.fileSystem, of class FileSystem.
//
// Everything returns a Promise; reads and writes happen on a background thread. Paths are absolute
// path strings: build them from the directory paths (fs.files + '/notes.txt'). A path that is not a
// non-empty string starting with '/' throws a TypeError on the spot instead of returning a Promise.

/** The result of `stat`. */
interface FileStat {
  /** The size, in bytes. */
  readonly size: number;
  readonly isDirectory: boolean;
  /**
   * When it was last modified, a timestamp in milliseconds (`new Date(modified)` works). `null` in
   * `assets`.
   */
  readonly modified: number | null;
}

/**
 * The `DOMException` a failed operation rejects with. `'OperationError'` when nothing more
 * specific matches.
 *
 * `cause` is an `Error` for the Java exception: its `name` is the exception's class name (such as
 * `'NoSuchFileException'`), its `message` Java's description.
 */
interface FileSystemError extends DOMException {
  readonly name: 'NotFoundError' | 'NotAllowedError' | 'InvalidModificationError'
      | 'QuotaExceededError' | 'NoModificationAllowedError' | 'TypeMismatchError'
      | 'OperationError';
  readonly cause: Error;
}

declare class FileSystem {
  /** Only the runtime provides it; use `application.fileSystem`. */
  private constructor();

  /**
   * The app's files directory, without a trailing `/`. The system does not delete it; included in
   * backups by default.
   */
  readonly files: string;
  /** The system does not delete it; not included in backups. */
  readonly noBackupFiles: string;
  /** **Gets deleted** by the system when storage runs low. */
  readonly cache: string;
  /**
   * Where the project's `assets/` is: the fixed prefix `'/android_asset/app'`. Read-only: writing,
   * copying or moving into it, and removing or moving out of it, reject with a
   * `NoModificationAllowedError`; reading and copying out of it work.
   */
  readonly assets: string;

  readText(path: string): Promise<string>;
  readBytes(path: string): Promise<ArrayBuffer>;
  /** Replaces the whole file. */
  writeText(path: string, text: string): Promise<void>;
  /** Replaces the whole file. To write an `ArrayBuffer`, wrap it first with `new Blob([buffer])`. */
  writeBytes(path: string, blob: Blob): Promise<void>;
  exists(path: string): Promise<boolean>;
  stat(path: string): Promise<FileStat>;
  /** Creates intermediate directories too; no error if the directory already exists. */
  makeDirectory(path: string): Promise<void>;
  /** The names of the entries, without paths, in no particular order. */
  readDirectory(path: string): Promise<string[]>;
  /** Removes a directory along with everything in it. */
  remove(path: string): Promise<void>;
  /** Rejects with an `InvalidModificationError` when something already exists at `to`. */
  move(from: string, to: string): Promise<void>;
  /**
   * Copies a directory along with everything in it. Rejects with an `InvalidModificationError` when
   * something already exists at `to`.
   */
  copy(from: string, to: string): Promise<void>;
}

interface Application {
  /** File reading and writing. The same object on each read. */
  readonly fileSystem: FileSystem;
}
