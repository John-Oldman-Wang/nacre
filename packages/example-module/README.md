# `@nacrejs/example-module`

An example native module. It serves two purposes:

- A working example for [Writing your own native module](../../docs/en/ios/guides/native-modules.md). The native half is written in Swift for iOS and in Kotlin for Android, and uses only the runtime's public interface (`import Nacre` on iOS, `nacre.runtime.NativeModule` and its companions on Android).
- The module the acceptance suites call (`acceptance/src/steps/native-modules.js` and `acceptance-android/src/steps/native-modules.js`). That's why most of its methods hand values straight back, fail on purpose, or settle on a background thread.

```
packages/example-module/
├─ index.js                          the package's own JS: ordinary npm package code that wraps the module's methods as functions
├─ index.d.ts                        types
├─ nacre-ios.json                    iOS manifest: the framework's name and which system frameworks the app must link
├─ nacre-android.json                Android manifest: the library's Maven coordinates and where to find it
├─ NacreExampleModule.xcframework/   the prebuilt iOS framework (a build product, not committed)
└─ maven/                            the prebuilt Android library, a local Maven repository (a build product, not committed)
```

The native half's source is `ios/Capabilities/ExampleModule/ExampleModule.swift`, a target (`NacreExampleModule`) in the runtime project, and `android/example-module/`, a project (`:example-module`) in the Android runtime's Gradle build; `android/scripts/build-example-module.sh` builds `maven/`. Third-party modules don't have this layer: their native code is built in their own project and shipped in their own package, and their manifests have no `target` or `project`.

## What it registers

The module name is `example`.

| | Names |
| --- | --- |
| Synchronous methods | `echo`, `echoAll`, `argumentCount`, `typeOf`, `isMainThread`, `add`, `bytes`, `cachedByte`, `sha256`, `fail`, `unsupported`, `nonFinite`, `emit`, `emitUnsupported` |
| Asynchronous methods | `echoAsync`, `echoLater`, `threads`, `failLater`, `bytesAsync`, `cachedBytesAsync`, `nestedBytesAsync`, `settleTwice`, `resolveThenReject`, `drop`, `unsupportedAsync`, `emitLater` |
| Events | `tick`, `data` |
| iOS only | `failWithNSError`, and `simulate…` methods the acceptance suite uses to stand in for the system |
| Android only | synchronous `numbers`, `failWithException`, `packageName`, `currentActivity`, `gc`; asynchronous `rejectWithException`, `throwInHandler` |

What each method does is described in the comment just above it in the source.

## Usage

```js
import { sha256 } from '@nacrejs/example-module';

const digest = sha256(new Uint8Array([97, 98, 99]));
console.log(digest.byteLength);
```

**Result** (not verified in the simulator): the console prints `32`.

You can also skip the package's JS and get the module by name: `application.nativeModules.get('example')`; see the [API reference](../../docs/en/ios/api/native-modules.md).
