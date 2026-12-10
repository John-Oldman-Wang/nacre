// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// The pasteboard (clipboard), and what pattern detection on it returns (the DDMatch family from
// the DataDetection framework).

/** The event object for each event name on the pasteboard. */
interface UIPasteboardEventMap {
  /** The pasteboard's content changed. */
  'change': UIPasteboardChangeEvent;
}

/**
 * The pasteboard's `change`: its content changed. Fires for changes this app makes; changes made by
 * other apps while this app was in the background are not announced, compare `changeCount` instead.
 */
declare class UIPasteboardChangeEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIPasteboardChangeEvent, 'typesAdded' | 'typesRemoved'>>);
  /** The types (UTIs) that appeared on the pasteboard with this change. Empty when none. */
  readonly typesAdded: readonly string[];
  /** The types (UTIs) that left the pasteboard with this change. Empty when none. */
  readonly typesRemoved: readonly string[];
}

/**
 * A value in one item on the pasteboard, as read. Which JS type it is follows the native class of
 * the value, so writing it back keeps its kind:
 *
 * | JS | Native |
 * | --- | --- |
 * | `string` | `NSString` |
 * | `number`, `boolean` | `NSNumber` |
 * | `Date` | `NSDate` |
 * | `Blob` | `NSData` |
 * | `URL` | `NSURL` |
 * | `UIImage` | `UIImage` |
 * | `UIColor` | `UIColor` |
 * | `NSAttributedString` | `NSAttributedString` |
 * | arrays and plain objects of the first four rows | `NSArray`, `NSDictionary` |
 */
type UIPasteboardValue =
  | UIPasteboardPropertyList
  | URL
  | UIImage
  | UIColor
  | NSAttributedString;

/**
 * A property list value: what may sit inside arrays and dictionaries on the pasteboard.
 */
type UIPasteboardPropertyList =
  | string
  | number
  | boolean
  | Date
  | Blob
  | UIPasteboardPropertyList[]
  | { [key: string]: UIPasteboardPropertyList };

/**
 * One item on the pasteboard: the same content in one or more representations, keyed by type
 * (a uniform type identifier such as `'public.utf8-plain-text'`, `'public.png'`, `'public.url'`).
 *
 * When writing, the key `'automatic'` lets the system pick the types for a `string`, `URL`,
 * `UIImage`, `UIColor` or `NSAttributedString` value. Reading never gives this key back: you get
 * the types the system picked.
 */
type UIPasteboardItem = { [type: string]: UIPasteboardValue };

/** One item as written. A key whose value is `undefined` counts as not written. */
type UIPasteboardItemInit = { readonly [type: string]: UIPasteboardValue | undefined };

/** What `setItems` accepts besides the items. */
interface UIPasteboardSetItemsOptions {
  /** After this moment the items are removed from the pasteboard. `null` or absent: they stay. */
  expirationDate?: Date | null;
  /**
   * `true` keeps the items on this device: they do not go to the user's other devices through
   * Universal Clipboard. Defaults to `false`.
   */
  localOnly?: boolean;
}

/**
 * The patterns the pasteboard can detect without handing over its content. The first three are
 * about the whole text; the rest find matches anywhere in it.
 *
 * | Name | Detected | Value from `detectValuesForPatterns` |
 * | --- | --- | --- |
 * | `'probableWebURL'` | The text is likely a web address ("Paste and Go") | `string` |
 * | `'probableWebSearch'` | The text is likely a search term ("Paste and Search") | `string` |
 * | `'number'` | The text is a number | `number` |
 * | `'link'` | Web links | `DDMatchLink[]` |
 * | `'phoneNumber'` | Phone numbers | `DDMatchPhoneNumber[]` |
 * | `'emailAddress'` | Email addresses | `DDMatchEmailAddress[]` |
 * | `'postalAddress'` | Postal addresses | `DDMatchPostalAddress[]` |
 * | `'calendarEvent'` | Dates and date ranges | `DDMatchCalendarEvent[]` |
 * | `'shipmentTrackingNumber'` | Parcel tracking numbers | `DDMatchShipmentTrackingNumber[]` |
 * | `'flightNumber'` | Flight numbers | `DDMatchFlightNumber[]` |
 * | `'moneyAmount'` | Amounts of money | `DDMatchMoneyAmount[]` |
 */
type UIPasteboardDetectionPattern =
  | 'probableWebURL'
  | 'probableWebSearch'
  | 'number'
  | 'link'
  | 'phoneNumber'
  | 'emailAddress'
  | 'postalAddress'
  | 'calendarEvent'
  | 'shipmentTrackingNumber'
  | 'flightNumber'
  | 'moneyAmount';

/** What `detectValuesForPatterns` finds, keyed by pattern. A pattern that was not found is absent. */
interface UIPasteboardDetectedValues {
  probableWebURL?: string;
  probableWebSearch?: string;
  number?: number;
  link?: DDMatchLink[];
  phoneNumber?: DDMatchPhoneNumber[];
  emailAddress?: DDMatchEmailAddress[];
  postalAddress?: DDMatchPostalAddress[];
  calendarEvent?: DDMatchCalendarEvent[];
  shipmentTrackingNumber?: DDMatchShipmentTrackingNumber[];
  flightNumber?: DDMatchFlightNumber[];
  moneyAmount?: DDMatchMoneyAmount[];
}

/**
 * A pasteboard. Cannot be created with `new`: use the system-wide `UIPasteboard.generalPasteboard`,
 * or a pasteboard of this app's own from `pasteboardWithName` / `pasteboardWithUniqueName`.
 *
 * ```js
 * UIPasteboard.generalPasteboard.string = 'Order 20261112';
 * ```
 *
 * **Reading content another app put there may show the system's paste prompt** and block until
 * the user answers. The queries (`hasStrings`, `hasURLs`, `hasImages`, `hasColors`,
 * `numberOfItems`, `pasteboardTypes`, `changeCount`) and `detectPatternsForPatterns` do not.
 */
declare class UIPasteboard extends NSObject {
  private constructor();
  /** The pasteboard shared by the whole system. */
  static readonly generalPasteboard: UIPasteboard;
  /**
   * A pasteboard of this app's own, by name. `null` when there is none by that name and `create`
   * is not `true`. Other apps cannot read it.
   */
  static pasteboardWithName(name: string, options?: { create?: boolean }): UIPasteboard | null;
  /** A new pasteboard of this app's own with a name nobody has used. */
  static pasteboardWithUniqueName(): UIPasteboard;
  /** Removes a pasteboard of this app's own and everything on it. */
  static removePasteboardWithName(name: string): void;

  addEventListener<K extends keyof UIPasteboardEventMap>(
    type: K,
    callback: ((event: UIPasteboardEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIPasteboardEventMap>(
    type: K,
    callback: ((event: UIPasteboardEventMap[K]) => void) | null,
  ): void;

  /** The pasteboard's name. */
  readonly name: string;
  /** Whether the content survives the app quitting. Always `true` since iOS 10. */
  readonly isPersistent: boolean;
  /**
   * A counter that goes up by one each time the content changes. Two different reads mean the
   * content changed in between, including changes made by other apps while this app was in the
   * background.
   */
  readonly changeCount: number;
  /** How many items are on the pasteboard. Only a query. */
  readonly numberOfItems: number;
  /** The types (UTIs) of the first item. Only a query. */
  readonly pasteboardTypes: string[];

  /**
   * The text of the first item that has text. `null` when there is no text. Writing replaces the
   * whole pasteboard with one item; writing `null` clears it.
   *
   * **Reading it actually fetches the content**: when the content comes from another app, the
   * system may first show a prompt letting the user decide whether to allow it. To only find out
   * whether there is text, use `hasStrings`.
   */
  get string(): string | null;
  set string(value: string | null);
  /** The text of every item that has text. Writing puts one item per string. */
  get strings(): string[] | null;
  set strings(value: readonly string[] | null);
  /**
   * The web address of the first item that has one, as a string. Writing also takes a `URL`; a
   * string that is not a valid URL throws `TypeError`.
   */
  get URL(): string | null;
  set URL(value: string | URL | null);
  /** The web address of every item that has one. Writing puts one item per address. */
  get URLs(): string[] | null;
  set URLs(value: readonly (string | URL)[] | null);
  /** The image of the first item that has one. */
  image: UIImage | null;
  /** The image of every item that has one. Writing puts one item per image. */
  get images(): UIImage[] | null;
  set images(value: readonly UIImage[] | null);
  /**
   * The color of the first item that has one, as a color string. An invalid color string does not
   * throw: a warning is logged and the pasteboard is left alone.
   */
  get color(): string | null;
  set color(value: ColorValue | null);
  /** The color of every item that has one. Writing puts one item per color. */
  get colors(): string[] | null;
  set colors(value: readonly ColorValue[] | null);

  /**
   * Whether the pasteboard holds text. Only a query: it does not fetch the content and does not
   * trigger the system prompt.
   */
  readonly hasStrings: boolean;
  /** Whether the pasteboard holds a web address. Only a query. */
  readonly hasURLs: boolean;
  /** Whether the pasteboard holds an image. Only a query. */
  readonly hasImages: boolean;
  /** Whether the pasteboard holds a color. Only a query. */
  readonly hasColors: boolean;

  /**
   * All items, each a table of type → value. Writing replaces everything on the pasteboard.
   * Values that cannot be put on a pasteboard throw `DataCloneError`.
   */
  get items(): UIPasteboardItem[];
  set items(value: readonly UIPasteboardItemInit[]);
  /** Replaces everything on the pasteboard, with an expiry time or kept on this device. */
  setItems(items: readonly UIPasteboardItemInit[], options?: UIPasteboardSetItemsOptions | null): void;
  /** Appends items after those already on the pasteboard. */
  addItems(items: readonly UIPasteboardItemInit[]): void;

  /** Replaces the pasteboard with one item holding `value` as the given type. */
  setValue(value: UIPasteboardPropertyList | URL, options: { forPasteboardType: string }): void;
  /** Replaces the pasteboard with one item holding these bytes as the given type. */
  setData(data: Blob, options: { forPasteboardType: string }): void;
  /** The first item's value for a type. `null` when the first item has no such type. */
  valueForPasteboardType(type: string): UIPasteboardValue | null;
  /**
   * The values for a type in the given items (indexes; `null` or absent means every item). `null`
   * when none of them has the type.
   */
  valuesForPasteboardType(
    type: string,
    options?: { inItemSet?: readonly number[] | null },
  ): UIPasteboardValue[] | null;
  /** The first item's bytes for a type. `null` when the first item has no such type. */
  dataForPasteboardType(type: string): Blob | null;
  /**
   * The bytes for a type in the given items (indexes; `null` means every item). `null` when none
   * of them has the type.
   */
  dataForPasteboardType(type: string, options: { inItemSet: readonly number[] | null }): Blob[] | null;
  /**
   * Without `inItemSet`: whether the first item has any of these types. With it: whether the given
   * items (indexes; `null` means every item) do. Only a query.
   */
  containsPasteboardTypes(types: readonly string[], options?: { inItemSet?: readonly number[] | null }): boolean;
  /** The types of the given items (indexes; `null` means every item). Only a query. */
  pasteboardTypesForItemSet(itemSet: readonly number[] | null): string[][] | null;
  /** The indexes of the items that have any of these types, ascending. Only a query. */
  itemSetWithPasteboardTypes(types: readonly string[]): number[] | null;

  /**
   * Which of the patterns the first item matches, without handing over the content and without the
   * paste prompt.
   */
  detectPatternsForPatterns(patterns: readonly UIPasteboardDetectionPattern[]): Promise<UIPasteboardDetectionPattern[]>;
  /** Which of the patterns each of the given items (indexes; `null` means every item) matches. */
  detectPatternsForPatterns(
    patterns: readonly UIPasteboardDetectionPattern[],
    options: { inItemSet: readonly number[] | null },
  ): Promise<UIPasteboardDetectionPattern[][]>;
  /**
   * The values the first item matches for each pattern. This hands over content, so content from
   * another app may show the paste prompt.
   */
  detectValuesForPatterns(patterns: readonly UIPasteboardDetectionPattern[]): Promise<UIPasteboardDetectedValues>;
  /** The values each of the given items (indexes; `null` means every item) matches. */
  detectValuesForPatterns(
    patterns: readonly UIPasteboardDetectionPattern[],
    options: { inItemSet: readonly number[] | null },
  ): Promise<UIPasteboardDetectedValues[]>;
}

/** Something pattern detection found in a piece of text. Cannot be created with `new`. */
declare class DDMatch extends NSObject {
  protected constructor();
  /** The stretch of text that matched. */
  readonly matchedString: string;
}

/** A web link. */
declare class DDMatchLink extends DDMatch {
  private constructor();
  /** The address, as a string. */
  readonly URL: string;
}

/** A phone number. */
declare class DDMatchPhoneNumber extends DDMatch {
  private constructor();
  readonly phoneNumber: string;
  /** What kind of number it is (home, work…), when the text says. */
  readonly label: string | null;
}

/** An email address. */
declare class DDMatchEmailAddress extends DDMatch {
  private constructor();
  readonly emailAddress: string;
  /** What kind of address it is (home, work…), when the text says. */
  readonly label: string | null;
}

/** A postal address. Each part is `null` when the text does not have it. */
declare class DDMatchPostalAddress extends DDMatch {
  private constructor();
  readonly street: string | null;
  readonly city: string | null;
  readonly state: string | null;
  readonly postalCode: string | null;
  readonly country: string | null;
}

/** A date or a date range. Has a start, an end, or both. */
declare class DDMatchCalendarEvent extends DDMatch {
  private constructor();
  readonly isAllDay: boolean;
  readonly startDate: Date | null;
  /** The start's time zone, as an IANA name like `'Asia/Shanghai'`. */
  readonly startTimeZone: string | null;
  readonly endDate: Date | null;
  /** The end's time zone, as an IANA name. */
  readonly endTimeZone: string | null;
}

/** A parcel tracking number. */
declare class DDMatchShipmentTrackingNumber extends DDMatch {
  private constructor();
  readonly carrier: string;
  readonly trackingNumber: string;
}

/** A flight number. */
declare class DDMatchFlightNumber extends DDMatch {
  private constructor();
  readonly airline: string;
  readonly flightNumber: string;
}

/** An amount of money. */
declare class DDMatchMoneyAmount extends DDMatch {
  private constructor();
  /** The ISO 4217 currency code, like `'USD'`. */
  readonly currency: string;
  readonly amount: number;
}
