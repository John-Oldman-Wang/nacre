// The JS half of the contact picker.
//
// This is **the capability package's own part**: it isn't in the core but ships with
// NacreContacts.framework (Builtin/parts/). It is written like the core parts, with the whole file
// one function expression, and the runtime calls it once with the same ctx after all of the core
// parts have run.
(function (ctx) {
  'use strict';

  const {
    Event,
    constructNative,
    defineNativeClass,
    describeValue,
    dispatchEventOn,
    finalCheck,
    internalEventHandlers,
    kSubscribe,
    nativeCall,
    nativeCallObjectArray,
    nativeClassCallValue,
    nativeClassNames,
    nativeGet,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    ownAll,
    requireNative,
    toText,
  } = ctx;

  // ---- Read-only values: contacts and what they contain ----
  //
  // CNContact, CNLabeledValue, CNPhoneNumber and CNContactProperty can't be new'd: they only come
  // back from the picker. Creating and editing contacts isn't in this package (that would read and
  // write the whole contact store, and so would need permission)
  function valueOnly(newTarget) {
    finalCheck(newTarget);   // If it's subclassing, report the subclassing first
    throw new TypeError(
      'Illegal constructor: ' + (nativeClassNames.get(newTarget) || 'this class') +
      ' is a read-only value handed over by CNContactPickerViewController, not created by new');
  }

  // Before reading a field of a contact, ask whether it carries it. A contact the system returns
  // doesn't necessarily carry every field, and reading one that wasn't fetched throws an exception
  // on the system side; here it is reported as a clear TypeError
  function contactKey(contact, key) {
    requireNative(contact, key);
    if (!nativeCall(contact, 'isKeyAvailable:', [key])) {
      throw new TypeError(
        'CNContact.' + key + ' is not available on this contact; ' +
        'check contact.isKeyAvailable("' + key + '") first');
    }
  }

  defineNativeClass('CNPhoneNumber', class CNPhoneNumber extends NSObject {
    constructor() { valueOnly(new.target); }

    // The raw text the user entered in Contacts, not normalized: it may contain spaces, parentheses,
    // a country code
    get stringValue() { requireNative(this, 'stringValue'); return nativeGet(this, 'stringValue'); }
  });

  // A labeled value: a contact can have several phone numbers and several email addresses, each
  // with a label (mobile, home, work…)
  defineNativeClass('CNLabeledValue', class CNLabeledValue extends NSObject {
    constructor() { valueOnly(new.target); }

    // Label -> how it reads for people in the current language. Built-in system labels are stored as
    // a token (mobile is _$!<Mobile>!$_); labels the user made up come back as they are
    static localizedStringForLabel(label) {
      return nativeClassCallValue('CNLabeledValue', 'localizedStringForLabel:', [toText(label)]);
    }

    get identifier() { requireNative(this, 'identifier'); return nativeGet(this, 'identifier'); }
    // The raw label. null when there is no label
    get label() { requireNative(this, 'label'); return nativeGet(this, 'label'); }
    // An email address is a string, a phone number is a CNPhoneNumber. Strings go through the scalar
    // channel, objects through the object channel; the ownership edge is recorded on this item, so
    // two reads give the same object
    get value() {
      requireNative(this, 'value');
      const text = nativeGet(this, 'value');
      return text !== null ? text : nativeGetOwned(this, 'value');
    }
  });

  defineNativeClass('CNContact', class CNContact extends NSObject {
    constructor() { valueOnly(new.target); }

    // This contact's identifier on this device
    get identifier() { requireNative(this, 'identifier'); return nativeGet(this, 'identifier'); }
    // Given name, family name, organization. Empty strings when not filled in
    get givenName() { contactKey(this, 'givenName'); return nativeGet(this, 'givenName'); }
    get familyName() { contactKey(this, 'familyName'); return nativeGet(this, 'familyName'); }
    get organizationName() {
      contactKey(this, 'organizationName');
      return nativeGet(this, 'organizationName');
    }
    // Phone numbers and email addresses. Ownership edges: the contact holds each of its items, so two
    // reads give the same objects
    get phoneNumbers() {
      contactKey(this, 'phoneNumbers');
      return ownAll(this, 'phoneNumbers', nativeGetObjectArray(this, 'phoneNumbers'));
    }
    get emailAddresses() {
      contactKey(this, 'emailAddresses');
      return ownAll(this, 'emailAddresses', nativeGetObjectArray(this, 'emailAddresses'));
    }

    // Whether this contact carries a given field. Native code decides whether the field name is
    // known; unknown names throw
    isKeyAvailable(key) {
      return nativeCall(this, 'isKeyAvailable:', [key]);
    }
  });

  // The item the user selected in a contact's details: which value of which field of which contact
  defineNativeClass('CNContactProperty', class CNContactProperty extends NSObject {
    constructor() { valueOnly(new.target); }

    get contact() { return nativeGetOwned(this, 'contact'); }
    // Field name: 'phoneNumbers', 'emailAddresses'…
    get key() { requireNative(this, 'key'); return nativeGet(this, 'key'); }
    // String values (email, URL) are strings, a phone number is a CNPhoneNumber; other types
    // (addresses, dates) aren't exposed yet and are null
    get value() {
      requireNative(this, 'value');
      const text = nativeGet(this, 'value');
      return text !== null ? text : nativeGetOwned(this, 'value');
    }
    // When the selection is one item of a labeled value, that item's identifier and label;
    // otherwise null
    get identifier() { requireNative(this, 'identifier'); return nativeGet(this, 'identifier'); }
    get label() { requireNative(this, 'label'); return nativeGet(this, 'label'); }
  });

  // ---- Joining a name into one line ----
  //
  // Whether the given or family name comes first, and whether there is a space between, is decided
  // by the system from the name's script and the user's settings.
  // In ObjC this class can be instantiated; here only the class method is exposed, which is enough
  // and means one less object to manage
  defineNativeClass('CNContactFormatter', class CNContactFormatter extends NSObject {
    constructor() {
      finalCheck(new.target);
      throw new TypeError(
        'Illegal constructor: CNContactFormatter has no instances here; ' +
        'use CNContactFormatter.stringFromContact(contact, { style })');
    }

    // = +stringFromContact:style:. style is required; null when the contact has no name to join
    static stringFromContact(contact, options) {
      const o = options === undefined || options === null ? {} : options;
      return nativeClassCallValue('CNContactFormatter', 'stringFromContact:style:',
                                  [contact, o.style]);
    }
  });

  // ---- The picker ----
  //
  // The system UI for choosing contacts. It is a page, presented with the page's
  // presentViewController(); when the user selects or cancels, the system dismisses it by itself.
  //
  // In ObjC the result comes through delegate methods, and **which methods the delegate implements
  // decides the picker's mode**. There is no delegate here: results are events on the picker, and
  // the events listened to decide the mode
  //   contactselect          single selection, returned as soon as a contact is tapped
  //   contactsselect         multiple selection, returned together when Done is tapped
  //   contactpropertyselect  tap a contact to open its details, then tap an item in them
  //   cancel                 the user closed it without selecting

  // The same table as the four names on the native side (NacreContacts.mm); change both together
  const PICKER_EVENTS = ['cancel', 'contactselect', 'contactsselect',
                         'contactpropertyselect'];

  // A list of field names. Native code decides whether the names are known; this only checks that
  // it is an array
  function keyList(value) {
    if (value === null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(
        'displayedPropertyKeys must be an array of contact key names or null, got ' +
        describeValue(value));
    }
    return Array.from(value);
  }

  defineNativeClass('CNContactPickerViewController',
                    class CNContactPickerViewController extends UIViewController {
    constructor() {
      super();
      constructNative(this, new.target, 'CNContactPickerViewController', []);
    }

    // These four events belong to this package; other names go to the page (modal, appear and
    // disappear, appearance changes). Names neither side knows aren't rejected and are treated as
    // custom events
    [kSubscribe](type, on) {
      super[kSubscribe](type, on);
    }

    // Which fields the contact details show. null shows all
    get displayedPropertyKeys() {
      requireNative(this, 'displayedPropertyKeys');
      return nativeGet(this, 'displayedPropertyKeys');
    }
    set displayedPropertyKeys(value) {
      requireNative(this, 'displayedPropertyKeys');
      nativeSet(this, 'displayedPropertyKeys',
                value === null || value === undefined ? null : keyList(value));
    }
  });

  // The selected things are native objects, brought over by native code in runtime-internal events
  // (starting with @); the event object is built here and then dispatched to listeners. Each of the
  // three kinds of selection has its own event class
  const eventClasses = {
    contact: ctx.defineEventClass('CNContactPickerContactEvent', Event, { contact: ['CNContact?', null] }),
    contacts: ctx.defineEventClass('CNContactPickerContactsEvent', Event, { contacts: ['array', () => []] }),
    contactProperty: ctx.defineEventClass('CNContactPickerContactPropertyEvent', Event,
                                          { contactProperty: ['CNContactProperty?', null] }),
  };
  function dispatch(picker, type, field, value) {
    dispatchEventOn(picker, new eventClasses[field](type, { [field]: value }));
  }
  internalEventHandlers.set('@contactpicker:contact', (picker, contact) => {
    dispatch(picker, 'contactselect', 'contact', contact);
  });
  internalEventHandlers.set('@contactpicker:property', (picker, property) => {
    dispatch(picker, 'contactpropertyselect', 'contactProperty', property);
  });
  // Multiple selection: the event outlet can carry only one object at a time, so native code keeps
  // the list of contacts and it is fetched here
  internalEventHandlers.set('@contactpicker:contacts', (picker) => {
    dispatch(picker, 'contactsselect', 'contacts',
             nativeCallObjectArray(picker, 'nacre:takeSelectedContacts', []));
  });
})
