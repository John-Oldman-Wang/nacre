# `@nacrejs/types`

TypeScript type definitions for the Nacre runtime.

This is a **types-only** package, with no runtime code at all. The runtime injects Nacre's APIs into `globalThis`; this package only declares them, so the editor knows what exists and marks mistakes in red as you type.

## Install

```bash
npm install -D @nacrejs/types
```

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "lib": ["ESNext"],        // no DOM: there is no window, document or location
    "types": ["@nacrejs/types"] // or include this directory directly in the repository
  }
}
```

JS projects can use it too: just turn on `allowJs` and `checkJs`.

## What this runtime doesn't have

With a new runtime, what trips people up most isn't what's there but what isn't. Inspecting `globalThis` at runtime confirms these don't exist:

| Missing | Why |
| --- | --- |
| Members of `Intl` other than `NumberFormat` and `DateTimeFormat` (`Collator`, `RelativeTimeFormat`…) | The V8 lite build doesn't include ICU. The runtime provides numbers and dates itself; the rest isn't done yet |
| `DOMException`, `FormData`, `ReadableStream`, `crypto.subtle` | They come from the WHATWG / HTML / W3C specs, not ECMAScript, and the runtime doesn't provide them yet. `TextEncoder` / `TextDecoder`, `atob` / `btoa` and `structuredClone` are already provided (`TextDecoder` only handles UTF-8, and `structuredClone` has no `transfer` yet) |
| `WebAssembly` | Not included in lite mode |
| Anything from the DOM | There is no `window`, `document`, `location` or `history` |

On the other hand, the new ECMAScript features are essentially all there: `Float16Array`, the `Iterator` helper methods, `DisposableStack` and `SuppressedError` are all present, so `lib` is `ESNext`.

> `Intl` is a special case: its types come with TypeScript's ES lib and can't be removed from `lib`, so **the types have all of `Intl`, while the runtime only has `Intl.NumberFormat` and `Intl.DateTimeFormat`**. Using a member that isn't done yet, such as `Intl.Collator`, passes type checking and throws `TypeError` at runtime. A few `Intl.NumberFormat` options aren't supported either: they are valid in the types and throw `RangeError` at construction. For the list, see [the `Intl` documentation](../../docs/api/intl.md#不支持的选项).

## Two layers of API

| | Lower layer | Upper layer |
| --- | --- | --- |
| What it is | Native symbols exposed as they are: `UIView`, `UIColor`, `NSObject` | Defined by Nacre: `application`, `console` |
| Defined by | Apple; we only map it without loss | Us |
| File | `ios.d.ts` | `nacre.d.ts` |

The lower layer promises **capability parity**, not identical API shapes: whatever iOS can do, JS must be able to do too, but how that is expressed in JS is up to us. Two rules are settled:

```ts
// The method name is the first part of the selector, plus an options object whose keys are the ObjC selector parts as written
view.insertSubview(box, { atIndex: 0 });        // insertSubview:atIndex:
view.convertPoint(p, { toView: other });        // convertPoint:toView:

// Enum values are strings: the ObjC constant without its type prefix, starting lowercase
label.textAlignment = 'center';                 // NSTextAlignmentCenter
```

## Structs are read-only

```ts
view.frame = new CGRect(40, 100, 200, 120);
view.frame.x;          // 40
view.frame.origin.x;   // 40, matching ObjC's {CGPoint origin; CGSize size;}
view.frame.x = 10;     // TypeError
```

In ObjC, `view.frame.x = 10` is a compile error (it would change the returned temporary copy). Representing structs as writable objects would make it **silently do nothing**, so writing throws here instead. To change one, assign a whole new value.

## Kept in step with the runtime

These definitions, `ios/Runtime/Builtin/nacre.js` and `ios/Runtime/NacreRuntime.mm` are three faces of the same API. `ios/scripts/check-api.sh` checks that the three agree; run it whenever any of them changes.
