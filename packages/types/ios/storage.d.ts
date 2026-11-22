// Local storage: NSUserDefaults.
//
// It stores plist values: strings, finite numbers, booleans, arrays, plain objects. Writing null
// deletes. Anything that cannot be stored throws on the spot instead of being silently dropped.

/** The values that can be stored in UserDefaults. */
type StorageValue =
  | string
  | number
  | boolean
  | readonly StorageValue[]
  | { readonly [key: string]: StorageValue };

/** The event object for each event name on local storage. */
interface NSUserDefaultsEventMap {
  'change': Event;
}

declare class NSUserDefaults extends NSObject {
  /** Only the runtime provides it; use `application.storage`. */
  private constructor();

  /**
   * `null` when the key does not exist. Keys registered with `registerDefaults` give the registered
   * value.
   */
  get(key: string): StorageValue | null;
  /** Passing `null` deletes the key; passing `undefined` throws. */
  set(key: string, value: StorageValue | null): void;
  remove(key: string): void;
  has(key: string): boolean;
  /**
   * Registers "what to read when nothing was written". Only affects reads and writes nothing to
   * disk; must be registered again on every launch.
   */
  registerDefaults(table: { readonly [key: string]: StorageValue }): void;

  /**
   * Typed getters. They **behave differently** from `get`: they apply plist type coercion.
   * If the string `'42'` was stored, `integerForKey` gives `42` while `get` gives `'42'`.
   */
  stringForKey(key: string): string | null;
  /** `0`, not `null`, when the key does not exist or cannot be converted to a number. */
  integerForKey(key: string): number;
  /** Same as above, gives `0`. */
  doubleForKey(key: string): number;
  /** Same as above, gives `false`. */
  boolForKey(key: string): boolean;
  /** `null` when what is stored is not an array. */
  arrayForKey(key: string): readonly StorageValue[] | null;
  dictionaryForKey(key: string): { readonly [key: string]: StorageValue } | null;
  /** `null` when what is stored is not "an array of only strings". */
  stringArrayForKey(key: string): readonly string[] | null;

  /**
   * `change`: any key was changed by this process. **It does not say which key**: the iOS
   * notification does not either.
   *
   * Limits: changes from other processes and iCloud are not received. Exactly the opposite of the
   * Web's `storage` event, which fires only when **another tab** makes a change, not for your own.
   */
  addEventListener<K extends keyof NSUserDefaultsEventMap>(
    type: K,
    callback: ((event: NSUserDefaultsEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof NSUserDefaultsEventMap>(
    type: K,
    callback: ((event: NSUserDefaultsEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
