// Type definitions for @nacrejs/contacts.
//
// Contact picker: lets the user pick contacts from their address book. The picker is system UI
// running in the system's own process; the app only gets the contact (or contacts) the user picked,
// **no contacts permission is needed**, and nothing has to be written in Info.plist.
//
// These classes come with this package: **without this package installed, these types do not
// exist**, and neither do the classes.
// To use them, add this line at the top of your entry file:
//
//     /// <reference types="@nacrejs/contacts" />
//
// NSObject, UIViewController and Event used here are global types declared by @nacrejs/types. This
// file does not reference it itself (for the reason, see packages/keychain/index.d.ts); the
// relationship between the two packages is stated in peerDependencies.

/**
 * Contact field names, matching the `CNContact…Key` constants in `CNContact.h`.
 *
 * Used in two places: `displayedPropertyKeys` (which fields the contact detail shows) and
 * `isKeyAvailable()`. More are listed here than the members `CNContact` can already read: fields
 * not made into members can still be shown on the detail page.
 */
type CNContactKey =
  | 'identifier'
  | 'namePrefix' | 'givenName' | 'middleName' | 'familyName' | 'previousFamilyName'
  | 'nameSuffix' | 'nickname'
  | 'organizationName' | 'departmentName' | 'jobTitle'
  | 'phoneticGivenName' | 'phoneticMiddleName' | 'phoneticFamilyName'
  | 'phoneticOrganizationName'
  | 'birthday' | 'nonGregorianBirthday' | 'note'
  | 'imageData' | 'thumbnailImageData' | 'imageDataAvailable' | 'contactType'
  | 'phoneNumbers' | 'emailAddresses' | 'postalAddresses' | 'dates' | 'urlAddresses'
  | 'contactRelations' | 'socialProfiles' | 'instantMessageAddresses';

/**
 * Which set of fields to use when joining the name into one line.
 *
 * - `fullName`: the name
 * - `phoneticFullName`: the phonetic name (the reading fields used for Japanese readings, Chinese
 *   pinyin)
 */
type CNContactFormatterStyle = 'fullName' | 'phoneticFullName';

/**
 * A phone number. A read-only value; cannot be constructed with `new`.
 *
 * `stringValue` is the original text the user entered in Contacts, not normalized: it may contain
 * spaces, parentheses, a country code.
 */
declare class CNPhoneNumber extends NSObject {
  private constructor();
  readonly stringValue: string;
}

/**
 * A labeled value. A contact can have several phone numbers and email addresses, each with a label
 * (mobile, home, work…). A read-only value; cannot be constructed with `new`.
 *
 * ```js
 * for (const item of contact.phoneNumbers) {
 *   const label = item.label === null ? '' : CNLabeledValue.localizedStringForLabel(item.label);
 *   console.log(label, item.value.stringValue);
 * }
 * ```
 */
declare class CNLabeledValue<T = string | CNPhoneNumber> extends NSObject {
  private constructor();
  /**
   * Convert a label into its human-readable form in the current language. Built-in system labels
   * are stored as a token (mobile is `'_$!<Mobile>!$_'`); labels the user made up are returned as
   * is.
   */
  static localizedStringForLabel(label: string): string;

  /** This entry's identifier on this device. */
  readonly identifier: string;
  /**
   * The raw label; convert it with `localizedStringForLabel()` before showing it. `null` when there
   * is no label.
   */
  readonly label: string | null;
  /** A `CNPhoneNumber` for phone numbers, a string for email addresses. */
  readonly value: T;
}

/**
 * A contact. A read-only value; cannot be constructed with `new`, only handed back by the picker.
 *
 * To show the name on one line use `CNContactFormatter.stringFromContact()`, do not join it
 * yourself: whether the given name or family name comes first depends on the language.
 */
declare class CNContact extends NSObject {
  private constructor();
  /** This contact's identifier on this device. */
  readonly identifier: string;
  /** Given name. An empty string if not filled in. */
  readonly givenName: string;
  /** Family name. An empty string if not filled in. */
  readonly familyName: string;
  /** Company or organization. An empty string if not filled in. */
  readonly organizationName: string;
  /** Phone numbers, in the order in Contacts. An empty array if none. */
  readonly phoneNumbers: CNLabeledValue<CNPhoneNumber>[];
  /** Email addresses, in the order in Contacts. An empty array if none. */
  readonly emailAddresses: CNLabeledValue<string>[];

  /**
   * Whether this contact carries a given field. Reading a field it does not carry throws
   * `TypeError`.
   *
   * @throws {TypeError} Unknown field name.
   */
  isKeyAvailable(key: CNContactKey): boolean;
}

/**
 * The item the user selected in the contact detail: which value of which field of which contact.
 * A read-only value; cannot be constructed with `new`.
 */
declare class CNContactProperty extends NSObject {
  private constructor();
  /** Which contact this item belongs to. */
  readonly contact: CNContact;
  /** Field name, e.g. `'phoneNumbers'`. */
  readonly key: CNContactKey | (string & {});
  /**
   * The selected value. A `CNPhoneNumber` for phone numbers; a string for email addresses, URLs and
   * the like; other types (addresses, dates) are not exposed yet and give `null`.
   */
  readonly value: string | CNPhoneNumber | null;
  /**
   * When the selection is one entry of a labeled value, that entry's identifier; otherwise `null`.
   */
  readonly identifier: string | null;
  /**
   * When the selection is one entry of a labeled value, that entry's label (raw); otherwise `null`.
   */
  readonly label: string | null;
}

/**
 * Join a contact's name into one line. Whether the given name or family name comes first, and
 * whether there is a space between, is decided by the system from the name's script and the user's
 * settings.
 *
 * Class methods only; cannot be constructed with `new`.
 */
declare class CNContactFormatter extends NSObject {
  private constructor();
  /**
   * `style` is required. `null` when the contact has no name to join (for a contact with only a
   * company filled in, `fullName` gives the company name).
   *
   * @throws {TypeError} The first argument is not a `CNContact`, or `style` is wrong.
   */
  static stringFromContact(
    contact: CNContact,
    options: { style: CNContactFormatterStyle },
  ): string | null;
}

/** The picker's own event names. */
type CNContactPickerEventType =
  | 'cancel' | 'contactselect' | 'contactsselect' | 'contactpropertyselect';

/** Event object of `contactselect`. */
declare interface CNContactPickerContactEvent extends Event {
  /** The contact the user selected. */
  readonly contact: CNContact;
}

/** Event object of `contactsselect`. */
declare interface CNContactPickerContactsEvent extends Event {
  /** The contacts the user checked. */
  readonly contacts: CNContact[];
}

/** Event object of `contactpropertyselect`. */
declare interface CNContactPickerContactPropertyEvent extends Event {
  /** The item the user selected in the contact detail. */
  readonly contactProperty: CNContactProperty;
}

/**
 * The system contact picker.
 *
 * It is a page, shown with `presentViewController()`; when the user picks or cancels, the system
 * closes it by itself. **Use a picker once**; create a new one for each pick.
 *
 * **Which event you listen to decides the picker's mode**, so listen to only one of the three
 * "selected" events:
 *
 * | Listen to | Mode |
 * | --- | --- |
 * | `contactselect` | Single selection: tapping a contact hands it back |
 * | `contactsselect` | Multiple selection: check several, tap "Done" to hand them back together |
 * | `contactpropertyselect` | Tap a contact, then one item in its details (a phone number, an email) |
 *
 * ```js
 * const picker = new CNContactPickerViewController();
 * picker.addEventListener('contactselect', (e) => {
 *   console.log(CNContactFormatter.stringFromContact(e.contact, { style: 'fullName' }));
 * });
 * vc.presentViewController(picker, { animated: true });
 * ```
 */
declare class CNContactPickerViewController extends UIViewController {
  constructor();

  /**
   * Which fields the contact detail shows. Default `null`, showing all.
   *
   * @throws {TypeError} Unknown field name.
   */
  displayedPropertyKeys: CNContactKey[] | null;

  addEventListener(
    type: 'contactselect',
    callback: EventListener<CNContactPickerContactEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'contactsselect',
    callback: EventListener<CNContactPickerContactsEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'contactpropertyselect',
    callback: EventListener<CNContactPickerContactPropertyEvent> | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(
    type: CNContactPickerEventType | UIPresentationEventType
        | UIViewControllerAppearanceEventType | 'traitchange',
    callback: EventListener | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: 'contactselect',
    callback: EventListener<CNContactPickerContactEvent> | null,
  ): void;
  removeEventListener(
    type: 'contactsselect',
    callback: EventListener<CNContactPickerContactsEvent> | null,
  ): void;
  removeEventListener(
    type: 'contactpropertyselect',
    callback: EventListener<CNContactPickerContactPropertyEvent> | null,
  ): void;
  removeEventListener(
    type: CNContactPickerEventType | UIPresentationEventType
        | UIViewControllerAppearanceEventType | 'traitchange',
    callback: EventListener | null,
  ): void;
}
