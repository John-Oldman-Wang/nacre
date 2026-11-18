# `@nacrejs/core-location`

Nacre's location capability: the location while the app is in use. **`CLLocationManager` exists only when this package is installed.**

```
packages/core-location/
├─ index.d.ts                       types: CLLocationManager, CLLocation, CLLocationCoordinate2D
├─ nacre-ios.json                   manifest: this is a capability package, the name of its framework, and which key the project must write
└─ NacreCoreLocation.xcframework/   the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/CoreLocation/`: `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/cl-location-manager.md). Three steps:

1. Install this package.
2. Write `NSLocationWhenInUseUsageDescription` in `ios.infoPlist` in `nacre.config.json`: the system shows this sentence in the prompt that asks the user for location access. If it's missing, generating the project fails with an error.
3. Add the line `/// <reference types="@nacrejs/core-location" />` at the top of the entry file.

## Why it is a package

An app that uses location must write a user-facing sentence in its own Info.plist. Apple's upload check scans the symbols in the binary: if location were in the core, every app using Nacre would have to write this sentence, even if it didn't use location.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreCoreLocation.framework` isn't embedded; the build product doesn't contain it and doesn't link CoreLocation |
| Runtime | There is no global `CLLocationManager`, `CLLocation` or `CLLocationCoordinate2D` |
| Type checking | `new CLLocationManager()` reports `Cannot find name 'CLLocationManager'` |
