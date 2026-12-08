---
type: reference
native: "android.content.Context#getContentResolver"
---

# `Application`: `contentResolver` property

The read-only **`contentResolver`** property is the app's [`ContentResolver`](../content-resolver.md): reading content by an address such as `content://…`, for example an image sent by the keyboard.

## Value

A `ContentResolver`.

- Readable: yes. Every read returns the same object; `application.contentResolver === application.contentResolver` is `true`.
- Writable: no.
- It exists on every Android version. It can be read at the top level of `main.js`, with no need to wait for an activity.

## Examples

```js
const resolver = application.contentResolver;
console.log(resolver instanceof ContentResolver, resolver === application.contentResolver);
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getContentResolver()`.

## See also

- [`ContentResolver`](../content-resolver.md)
