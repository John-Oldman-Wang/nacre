// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// The pasteboard (clipboard).

/** The event object for each event name on the pasteboard. */
interface UIPasteboardEventMap {
  /** The pasteboard's content changed. */
  'change': Event;
}

/**
 * The system pasteboard. Cannot be created with `new`; use `UIPasteboard.generalPasteboard`.
 *
 * For now only strings can be read and written.
 *
 * ```js
 * UIPasteboard.generalPasteboard.string = 'Order 20261112';
 * ```
 */
declare class UIPasteboard extends NSObject {
  private constructor();
  /** The pasteboard shared by the whole system. */
  static readonly generalPasteboard: UIPasteboard;

  addEventListener<K extends keyof UIPasteboardEventMap>(
    type: K,
    callback: ((event: UIPasteboardEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIPasteboardEventMap>(
    type: K,
    callback: ((event: UIPasteboardEventMap[K]) => void) | null,
  ): void;

  /**
   * The text on the pasteboard. `null` when there is no text.
   *
   * **Reading it actually fetches the content**: when the content comes from another app, the
   * system may first show a prompt letting the user decide whether to allow it. To only find out
   * whether there is text, use `hasStrings`.
   */
  get string(): string | null;
  set string(value: string | null);
  /**
   * Whether the pasteboard holds text. Only a query: it does not fetch the content and does not
   * trigger the system prompt.
   */
  readonly hasStrings: boolean;
  /**
   * A counter that goes up by one each time the content changes. Two different reads mean the
   * content changed in between, including changes made by other apps while this app was in the
   * background.
   */
  readonly changeCount: number;
}
