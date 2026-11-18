# `@nacrejs/app-tracking-transparency`

Nacre's tracking authorization and advertising identifier: `ATTrackingManager` and `ASIdentifierManager`, from the system's AppTrackingTransparency and AdSupport frameworks. **These two classes exist only when this package is installed.**

```
packages/app-tracking-transparency/
├─ index.d.ts                                 types: the two classes and the authorization status
├─ nacre-ios.json                             manifest: the name of the framework, and which usage description the project must write
└─ NacreAppTrackingTransparency.xcframework/  the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/AppTrackingTransparency/`: `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/app-tracking-transparency.md). Three steps:

1. Install this package.
2. Write `NSUserTrackingUsageDescription` in `ios.infoPlist` in `nacre.config.json`; its value is the sentence shown in the system prompt.
3. Add the line `/// <reference types="@nacrejs/app-tracking-transparency" />` at the top of the entry file.

## What it requires from the project

The manifest declares `requires.infoPlist: ["NSUserTrackingUsageDescription"]`. If this package is installed and `nacre.config.json` doesn't have this sentence, generating the project fails with an error that names the key.

The project writes the text, and the package doesn't ship one: only the person writing the app knows why this app tracks users, and it needs one sentence for each language the app supports.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreAppTrackingTransparency.framework` isn't embedded, and the app doesn't link AppTrackingTransparency or AdSupport |
| Runtime | There is no global `ATTrackingManager` or `ASIdentifierManager` |
| Type checking | Using either name reports `Cannot find name` |

The three rows of this table are **not verified in the simulator**; the mechanism is the same as in `@nacrejs/keychain`, where all three rows were verified by running them.
