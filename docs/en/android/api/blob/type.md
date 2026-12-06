---
type: reference
web: Blob.type
---

# `Blob`: `type` property

The **`type`** property is the content type of the `Blob`, such as `'image/png'`.

## Value

A string.

- Read-only. Assigning to it throws `TypeError`.
- For a `Blob` created with [`new Blob()`](constructor.md), it's `options.type`, defaulting to an empty string.
- For a `Blob` from [`res.blob()`](../response/blob.md) or [`req.blob()`](../request/blob.md), it's the type in the `Content-Type` header, normalized and lowercased; for example, `Text/Plain; Charset="UTF-8"` gives `'text/plain;charset=utf-8'`. It's an empty string when there is no `Content-Type` or it can't be parsed.
- When a `Blob` is used as the request body of [`fetch()`](../fetch/fetch.md), if `type` isn't empty and no `Content-Type` is written, it becomes the request's `Content-Type`.

## Examples

```js
async function main() {
  const bytes = new Uint8Array([0, 255, 16, 128]);
  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const res = await fetch('https://httpbin.org/post', { method: 'POST', body: blob });
  const echo = await res.json();
  console.log(echo.headers['Content-Type']);
}
main();
```

**Result**: prints `application/octet-stream`.

## Differences from the web

For a `Blob` from `res.blob()` or `req.blob()`, `type` is the same as on the web.

## See also

- [`size`](size.md)
