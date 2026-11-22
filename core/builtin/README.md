# Built-in scripts shared by both platforms

`parts/` holds the Web-standard built-in scripts. Each platform merges them with its own built-in scripts and runs them **sorted by file name** (the number at the front of the name sets the order). Each file is a function expression, called once with the same `ctx`.

They need two things from the platform: native entry points (functions on `ctx.native`, implemented in C++), and helpers that the platform's own built-in scripts put on `ctx` first. iOS provides all of them today; a new platform that provides what this table lists can run these files without changing a character.

| File | Global names it defines | Native entry points it needs (`native.*`) | Needs on `ctx` |
| --- | --- | --- | --- |
| `05-dom-exception.js` | `DOMException`; puts `DOMException` and `makeError`, the single entry point for creating errors, on `ctx` (platform-specific errors are created by `ctx.makePlatformError`, which the platform provides; without it they are an `Error` with a `name`) | `setErrorFactory` (the engine uses it to create errors when rejecting a Promise or throwing synchronously) | `define`, `native` |
| `05-events.js` | `CustomEvent`, `MessageEvent`, `CloseEvent`, `ErrorEvent`, `PromiseRejectionEvent`; puts `defineEventClass`, which defines event classes, and the registry `eventClasses` on `ctx` (the platform's event classes use it too; when native code dispatches an event, the class is looked up here by name) | Nothing | `Event`, `define` |
| `06-websocket.js` | `WebSocket` | Nothing (it goes through the bridge: `WebSocket` is a native class) | `EventTarget`, `constructNative`, `defineNativeClass`, `finalCheck`, `kSubscribe`, `nativeCall`, `nativeCallAsync`, `nativeGet`, `nativeSet`, `ownOne`, `requireNative`, `subscribeNative`, `toInteger`, `toTextOrNull`, `application` |
| `22-url.js` | `URL`, `URLSearchParams`, `Headers` | `parseURL` | `define`, `has`, `native` |
| `23-fetch.js` | `fetch`, `Request`, `Response`, `Blob`, `AbortController`, `AbortSignal`, `ReadableStream`, `ReadableStreamDefaultReader` | `createBlob`, `fetchStart`, `fetchCancel`, `fetchReadBody`, `fetchRelease`, `readObjectAsync` | `Event`, `EventTarget`, `URL`, `URLSearchParams`, `define`, `defineNativeClass`, `finalCheck`, `has`, `kHandle`, `nativeGet`, `requireNative`, `native` |
| `24-timer.js` | `setTimeout`, `setInterval`, `clearTimeout`, `clearInterval`, `queueMicrotask`, `performance`, `Performance` | `addTimer`, `removeTimer`, `now`, `timeOrigin` | `define`, `native` |
| `25-crypto.js` | `crypto`, `Crypto` | `randomFill` | `define`, `native` |
| `26-intl.js` | `Intl` (number formatting) | Nothing (it uses the class-method channel `nativeClassCallValue`; the platform must recognize the class names it uses) | `define`, `nativeClassCallValue`; puts things on `ctx.intl` for the next file |
| `27-intl-date.js` | The `Intl.DateTimeFormat` family | Nothing | `define`, `ctx.intl` |
| `28-web-globals.js` | `TextEncoder`, `TextDecoder`, `atob`, `btoa`, `structuredClone` | `utf`, `base`, `structuredClone` | `define`, `kHandle`, `kListeners`, `native`; optionally `ctx.platformCloneClasses` (the platform's own pure-JS classes, which `structuredClone` must refuse to clone) |

Ordering: everything on `ctx` must be in place before the files that use it. On iOS they are put there by `00-core` (events, `define`, `native`), `05-ns-error` (`makePlatformError`, which creates an `NSError`), `01-bridge` (the bridge helpers and argument conversion), `02-struct` (`platformCloneClasses`) and `21-application` (`application`). `22-url` puts `URL` and `URLSearchParams` on `ctx` itself for `23-fetch`. `25-globals.js` (iOS's own) runs after `25-crypto.js` and puts `Event`, `EventTarget` and `application` on the global object.

The table was written from the code. When a file starts using a different native entry point or `ctx` member, update this table in the same change.
