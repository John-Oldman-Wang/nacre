# `@nacrejs/example-module`

An example native module. It serves two purposes:

- A working example for [Writing your own native module](../../docs/en/guides/native-modules.md). The native half is written in Swift and uses only the runtime's public interface (`import Nacre`).
- The module the acceptance suite calls (`acceptance/src/steps/native-modules.js`). That's why most of its methods hand values straight back, fail on purpose, or settle on a background thread.

```
packages/example-module/
├─ index.js                          the package's own JS: ordinary npm package code that wraps the module's methods as functions
├─ index.d.ts                        types
├─ nacre-ios.json                    manifest: the framework's name and which system frameworks the app must link
└─ NacreExampleModule.xcframework/   the prebuilt framework (a build product, not committed)
```

The native half's source is `ios/Capabilities/ExampleModule/ExampleModule.swift`, a target (`NacreExampleModule`) in the runtime project. Third-party modules don't have this layer: their native code is built into an xcframework in their own project and shipped in their own package, and their manifest has no `target`.

## What it registers

The module name is `example`.

| | Names |
| --- | --- |
| Synchronous methods | `echo`, `echoAll`, `argumentCount`, `typeOf`, `isMainThread`, `add`, `bytes`, `cachedByte`, `sha256`, `fail`, `failWithNSError`, `unsupported`, `nonFinite`, `emit`, `emitUnsupported` |
| Asynchronous methods | `echoAsync`, `echoLater`, `threads`, `failLater`, `bytesAsync`, `cachedBytesAsync`, `nestedBytesAsync`, `settleTwice`, `resolveThenReject`, `drop`, `unsupportedAsync`, `emitLater` |
| Events | `tick`, `data` |

What each method does is described in the comment just above it in the source.

## Usage

```js
import { sha256 } from '@nacrejs/example-module';

const digest = sha256(new Uint8Array([97, 98, 99]));
console.log(digest.byteLength);
```

**Result** (not verified in the simulator): the console prints `32`.

You can also skip the package's JS and get the module by name: `application.nativeModules.get('example')`; see the [API reference](../../docs/en/api/native-modules.md).
