// Local storage: application.storage, of class SharedPreferences.
//
// Values are stored as JSON in the runtime's own file and read back with the type they were stored
// with: strings, finite numbers, booleans, arrays and plain objects. Anything else throws a
// `DataCloneError` `DOMException` on the spot, and the old value stays. Reads and writes are
// synchronous: when `set` returns, a read already sees the new value; the system writes to disk in
// the background.

/** The values that can be stored. */
type StorageValue =
  | string
  | number
  | boolean
  | readonly StorageValue[]
  | { readonly [key: string]: StorageValue };

interface SharedPreferencesChangeEventInit extends EventInit {
  key?: string | null;
}

/** A key was written or removed, or everything was cleared. */
declare class SharedPreferencesChangeEvent extends Event {
  constructor(type: string, init?: SharedPreferencesChangeEventInit);
  /** The key that changed; `null` when everything was cleared, and if not given. */
  readonly key: string | null;
}

/** The event object for each event name on local storage. */
interface SharedPreferencesEventMap {
  /**
   * A key was written or removed, or everything was cleared, by anyone in this process. Not
   * dispatched when the value written is the same as the stored one. Dispatched on the next turn.
   */
  'change': SharedPreferencesChangeEvent;
}

/** Local storage. There is one; use `application.storage`. */
declare class SharedPreferences extends EventTarget {
  /** Only the runtime provides it; use `application.storage`. */
  private constructor();
  /**
   * The stored value, with the type it was stored with; `null` when the key does not exist. Arrays
   * and objects are new copies on each read.
   */
  get(key: string): StorageValue | null;
  /**
   * Stores a value. `null` removes the key; `undefined` throws a `TypeError`. A value that cannot be
   * stored throws a `DataCloneError` `DOMException`.
   */
  set(key: string, value: StorageValue | null): void;
  /** Removing a key that does not exist does nothing. */
  remove(key: string): void;
  has(key: string): boolean;
  /** All keys, in no particular order. A new array on each call. */
  keys(): string[];
  /** Removes every key. */
  clear(): void;

  addEventListener<K extends keyof SharedPreferencesEventMap>(
    type: K,
    callback: ((event: SharedPreferencesEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof SharedPreferencesEventMap>(
    type: K,
    callback: ((event: SharedPreferencesEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface Application {
  /** Local storage. The same object on each read. */
  readonly storage: SharedPreferences;
}
