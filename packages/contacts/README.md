# `@nacrejs/contacts`

Nacre's contact picker: lets the user pick contacts from their address book. **The `CNContactPickerViewController` family of classes exists only when this package is installed.**

It uses the system picker. The picker runs in the system's own process, and the app only gets the contacts the user picks, so **no contacts permission is needed**: a project that installs this package doesn't write a usage description in `nacre.config.json`, and `requires.infoPlist` in the manifest is empty.

```
packages/contacts/
├─ index.d.ts                  types: the picker, the read-only contact values, and name formatting
├─ nacre-ios.json              manifest: this is a capability package, the name of its framework, and that it requires no keys from the project
└─ NacreContacts.xcframework/  the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/Contacts/`. `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/contacts.md). Install it, add one type reference line, and it's ready to use.

## What this package doesn't do

Reading the whole address book, creating and editing contacts, and change notifications for the address book. All three need `CNContactStore`, and using it requires the project to write `NSContactsUsageDescription`, while the point of this package is to need no permission.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreContacts.framework` isn't embedded; the build product doesn't contain it and doesn't link the system Contacts or ContactsUI |
| Runtime | There are no global classes such as `CNContactPickerViewController` or `CNContact` |
| Type checking | Using these classes reports `Cannot find name` |
