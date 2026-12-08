// Receiving rich content (Android 12 and later): a keyboard sending an image, pasting, dragging
// in. View's receiveContentMimeTypes, the receivecontent event and performReceiveContent(); and
// application.contentResolver, which reads the content:// addresses such content comes as.
//
// On Android 11 the View members are missing; contentResolver is there on every version.

/**
 * Where a piece of content came from: `'app'` (the App's own call to `performReceiveContent()`),
 * `'clipboard'` (pasting), `'inputMethod'` (the keyboard), `'dragAndDrop'`, `'autofill'`,
 * `'processText'` (a text action from the selection menu).
 */
type ReceiveContentSource = 'app' | 'clipboard' | 'inputMethod' | 'dragAndDrop' | 'autofill' | 'processText';

interface ReceiveContentEventInit extends EventInit {
  clip: ClipData;
  source: ReceiveContentSource;
  isPlainTextRequested?: boolean;
  linkUri?: string | null;
}

/**
 * A view was handed a piece of content. Dispatched on the spot, not cancelable: what the listener
 * leaves in `remaining` goes to the view's own handling (a text field inserts text, and drops what
 * it cannot insert).
 */
interface ReceiveContentEvent extends Event {
  /** The content. Items with a `uri` are usually `content://` addresses: read them with `application.contentResolver`. */
  readonly clip: ClipData;
  readonly source: ReceiveContentSource;
  /** The user chose "paste as plain text". */
  readonly isPlainTextRequested: boolean;
  /** The web address the content came with (a keyboard's GIF search, for example); `null` when none. */
  readonly linkUri: string | null;
  /**
   * What is left for the view's own handling. Starts as `clip`; write `null` when the listener
   * took everything, or another `ClipData` for part of it. Writing anything else throws a
   * `TypeError`.
   */
  remaining: ClipData | null;
}

interface ReceiveContentEventConstructor extends Function {
  readonly prototype: ReceiveContentEvent;
  /** `init.clip` and `init.source` are required, otherwise `TypeError`. */
  new (type: string, init: ReceiveContentEventInit): ReceiveContentEvent;
}

/** Not defined on Android 11, where the system cannot hand views content: check `typeof ReceiveContentEvent !== 'undefined'`. */
declare var ReceiveContentEvent: ReceiveContentEventConstructor | undefined;

interface ViewEventMap {
  /** The view was handed a piece of content. Only comes while `receiveContentMimeTypes` is not empty. */
  'receivecontent': ReceiveContentEvent;
}

interface View {
  /**
   * The MIME types (`'image/*'`, `'image/gif'`) this view takes beyond what it handles itself. Not
   * empty: `receivecontent` is dispatched, and a keyboard offers to send these. Defaults to `[]`.
   * Read back as a frozen copy. Not a list, or an empty string in it, throws a `TypeError`; a type
   * starting with `*` logs a warning and leaves the value as it was. Android 12 and later.
   */
  receiveContentMimeTypes?: readonly string[];
  /**
   * Hands the view a piece of content as if the user had (an App's own "paste" button): dispatches
   * `receivecontent` first when `receiveContentMimeTypes` is not empty, then the view's own
   * handling takes what is left. Returns what nobody took, or `null`. `source` defaults to
   * `'app'`. Throws an `InvalidStateError` `DOMException` while the view is not attached. Android
   * 12 and later.
   */
  performReceiveContent?(options: {
    clip: ClipData;
    source?: ReceiveContentSource;
    isPlainTextRequested?: boolean;
    linkUri?: string | null;
  }): ClipData | null;
}

/**
 * Reads content other Apps share by address (`content://`, also `android.resource://` and
 * `file://`): `application.contentResolver`. Cannot be constructed.
 */
declare class ContentResolver {
  private constructor();
  /** The MIME type of what is at `uri`, or `null` when the provider does not say. */
  getType(uri: string): string | null;
  /**
   * Reads what is at `uri` on a background thread. Resolves with a `Blob` whose `type` is
   * `getType(uri)` (empty when unknown). Rejects with a `DOMException` whose `cause` is the Java
   * exception: `NotFoundError` when there is nothing there, `NotAllowedError` when this App may not
   * read it, `NotReadableError` when reading fails otherwise. Rejects with a `RangeError` when
   * there is not enough memory.
   */
  read(uri: string): Promise<Blob>;
}

interface Application {
  /** Reads content by address. The same object every time. */
  readonly contentResolver: ContentResolver;
}
