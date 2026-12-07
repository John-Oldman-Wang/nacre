// The clipboard: application.clipboardManager (ClipboardManager), and the two value classes
// ClipData and ClipDescription.
//
// ClipData and ClipDescription are values: frozen, and every read of primaryClip gives a new
// ClipData. The MIME types are worked out from the items.

/** One item on the clipboard. At least one of the three is not `null`. */
interface ClipDataItem {
  /** The text. Always there when `htmlText` is: the plain version for receivers that do not read HTML. */
  readonly text: string | null;
  /** The text as HTML. */
  readonly htmlText: string | null;
  /** A link. */
  readonly uri: string | null;
}

/** What goes into `new ClipData()`. */
interface ClipDataInit {
  /** A label the user can see (what it is). Defaults to `null`. */
  label?: string | null;
  /**
   * The items, at least one. Each has `text`, `htmlText` or `uri`; `htmlText` needs `text` too.
   * Otherwise a `TypeError`.
   */
  items: readonly { text?: string | null; htmlText?: string | null; uri?: string | null }[];
  /**
   * Marks it as sensitive (a password, a code): from Android 13 the system does not show its content
   * in the "copied" preview. Defaults to `false`.
   */
  isSensitive?: boolean;
}

/** What a clip is: its label, MIME types and flags. Comes with a `ClipData`; JS cannot `new` it. */
declare class ClipDescription {
  private constructor();
  /** The label; `null` when there is none. */
  readonly label: string | null;
  /**
   * The MIME types of the items, in order of first appearance: `'text/plain'`, `'text/html'`,
   * `'text/uri-list'`; content another app copied may have others. Frozen.
   */
  readonly mimeTypes: readonly string[];
  /**
   * When it was put on the clipboard, in milliseconds since 1970. `null` for a clip that has not
   * been on the clipboard.
   */
  readonly timestamp: number | null;
  /**
   * Whether the first item carries styled text. Known only for what is on the clipboard, from
   * Android 12; otherwise `null`.
   */
  readonly isStyledText: boolean | null;
  /** Marked as sensitive. */
  readonly isSensitive: boolean;
  /** Copied on another device and synced over. */
  readonly isRemoteDevice: boolean;
}

/**
 * What is on the clipboard: a description and one or more items.
 *
 * ```js
 * application.clipboardManager.primaryClip = new ClipData({ label: 'Order number', items: [{ text: 'A-1024' }] });
 * ```
 */
declare class ClipData {
  constructor(init: ClipDataInit);
  readonly description: ClipDescription;
  /** The items. Frozen. */
  readonly items: readonly ClipDataItem[];
}

/** The event object for each event name on the clipboard manager. */
interface ClipboardManagerEventMap {
  /** What is on the clipboard changed (by this app or another). Dispatched on the next turn. */
  'primaryclipchange': Event;
}

/** The system clipboard. There is one; use `application.clipboardManager`. */
declare class ClipboardManager extends EventTarget {
  /** Only the runtime provides it; use `application.clipboardManager`. */
  private constructor();
  /**
   * What is on the clipboard, `null` when it is empty. Reading fetches the content: from Android 12,
   * when another app copied it, the system shows a "pasted" notice; while the app does not have
   * focus it reads `null`. Writing a `ClipData` puts it on the clipboard (anything else is a
   * `TypeError`); writing `null` clears it.
   */
  get primaryClip(): ClipData | null;
  set primaryClip(value: ClipData | null | undefined);
  /** What is on the clipboard without fetching the content (no notice); `null` when it is empty. */
  readonly primaryClipDescription: ClipDescription | null;

  addEventListener<K extends keyof ClipboardManagerEventMap>(
    type: K,
    callback: ((event: ClipboardManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ClipboardManagerEventMap>(
    type: K,
    callback: ((event: ClipboardManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface Application {
  /** The system clipboard. The same object on each read. */
  readonly clipboardManager: ClipboardManager;
}
