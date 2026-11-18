# `@nacrejs/local-authentication`

Nacre's Face ID / Touch ID authentication: the global `LAContext` class. **It exists only when this package is installed.**

```
packages/local-authentication/
├─ index.d.ts                             types: LAContext, LAPolicy, LABiometryType, LAError
├─ nacre-ios.json                         manifest: this is a capability package, the name of its framework, and which keys the project must write
└─ NacreLocalAuthentication.xcframework/  the prebuilt framework (a build product, not committed)
```

The source is in `ios/Capabilities/LocalAuthentication/`.

## Usage

See the [API reference](../../docs/api/la-context.md). Three steps: install this package; write `NSFaceIDUsageDescription` in `ios.infoPlist` in `nacre.config.json`; add one type reference line at the top of the entry file.

## What it requires from the project

The manifest declares `requires.infoPlist: ["NSFaceIDUsageDescription"]`. This is the sentence in the system prompt the first time Face ID is used. Only the person writing the app can write it, so the package doesn't ship the text; it only states the requirement. If the package is installed and the key is missing, generating `ios/` fails with an error and stops:

```
nacre: @nacrejs/local-authentication needs NSFaceIDUsageDescription in Info.plist: a sentence shown to the user explaining why the app needs this permission. Put it in ios.infoPlist in nacre.config.json
```

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreLocalAuthentication.framework` isn't embedded, and the app binary doesn't link the system LocalAuthentication framework |
| Runtime | `typeof LAContext` is `'undefined'` |
| Type checking | `new LAContext()` reports `Cannot find name 'LAContext'` |
