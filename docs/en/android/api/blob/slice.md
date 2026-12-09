---
type: reference
web: Blob.slice()
---

# `Blob`: `slice()` method

The **`slice()`** method takes a range of bytes from a `Blob` and gives a new `Blob`. The original `Blob` doesn't change.

## Syntax

```
slice()
slice(start)
slice(start, end)
slice(start, end, contentType)
```

### Parameters

**`start`** <small>optional</small>

The byte to start at, counting from 0. This byte is included. Omitted or `undefined` means 0.

- A negative number counts back from the end: `-2` is the second-to-last byte.
- Values out of range are clamped to the ends: larger than [`size`](size.md) gives an empty `Blob`; more negative than `-size` starts at 0.

**`end`** <small>optional</small>

The byte to stop at. This byte isn't included. Omitted or `undefined` means [`size`](size.md). Negative and out-of-range values are handled the same way as `start`. If `start` comes after `end`, the result is an empty `Blob`.

`start` and `end` are first converted to numbers with `Number()`, then rounded to integers:

| Value passed | Treated as |
| --- | --- |
| A fraction | The nearest integer; exactly halfway between two integers goes to the even one: `1.5` and `2.5` are both `2`, `-1.5` is `-2` |
| `NaN`, a string that doesn't convert to a number (`'abc'`), `{}` | `0` |
| `null` | `0` |
| `true`, `false` | `1`, `0` |
| `Infinity`, `-Infinity` | Clamped to the end, to the start |

**`contentType`** <small>optional</small>

The [`type`](type.md) of the new `Blob`. It is first converted to a string with `String()`, then lowercased: `'Text/HTML'` gives `'text/html'`.

- If the string contains any character other than printable ASCII (space to `~`, U+0020 to U+007E), `type` is the empty string `''`. Line breaks, `é`, and Chinese characters all count.
- Omitted or `undefined` gives an empty `type`. **It doesn't carry over the `type` of the original `Blob`**; to keep it, pass it in yourself: `blob.slice(0, 10, blob.type)`.
- Passing `null` gives `'null'`.

### Return value

A new [`Blob`](../blob.md) whose contents are bytes `start` through `end - 1` of the original `Blob`.

- Each call gives a new `Blob`.
- The result is a plain `Blob`: calling it on an instance of a `Blob` subclass doesn't give an instance of that subclass.
- A sliced `Blob` is like any other `Blob`: you can read it ([`arrayBuffer()`](arraybuffer.md), [`text()`](text.md), [`stream()`](stream.md)), slice it again, and give it to [`fetch()`](../fetch.md) as a request body.
- Slicing works on bytes. If a slice cuts through a multi-byte character, [`text()`](text.md) decodes the incomplete part as the replacement character U+FFFD.

### Exceptions

**`TypeError`**

- `start` or `end` is a `Symbol` or a `BigInt`.
- `contentType` is a `Symbol`.
- It is called on an object that isn't a `Blob`, with `call()` or the like.

**`RangeError`**

There isn't enough memory for the sliced contents: `message` starts with `out of memory`.

## Examples

### Taking part of some text

```js
async function main() {
  const blob = new Blob(['abcdef'], { type: 'text/plain' });
  console.log(await blob.slice(1, 3).text());
  console.log(await blob.slice(-2).text());
  console.log(blob.slice(4, 2).size);
  console.log(JSON.stringify(blob.slice().type));
}
main();
```

**Result**

- Prints `bc`: bytes 1 and 2.
- Prints `ef`: the last 2 bytes.
- Prints `0`: the start comes after the end, so the result is an empty `Blob`.
- Prints `""`: without `contentType`, `type` is the empty string.

### Uploading in chunks

```js
async function upload(blob) {
  const chunkSize = 1024 * 1024;
  for (let offset = 0; offset < blob.size; offset += chunkSize) {
    const chunk = blob.slice(offset, offset + chunkSize, 'application/octet-stream');
    await fetch('https://example.com/upload?offset=' + offset, { method: 'PUT', body: chunk });
  }
}
```

**Effect**: sends `blob` 1 MB at a time, one request per chunk. When the last chunk is shorter than 1 MB, `offset + chunkSize` is past `size` and is clamped to the end.

## Differences from the web

Same as the web.

## See also

- [`stream()`](stream.md)
- [`fetch()`](../fetch.md): sending a `Blob` as a request body
