---
type: reference
web: Blob.stream()
---

# `Blob`: `stream()` method

The **`stream()`** method returns a stream for reading the contents of a `Blob` one chunk at a time.

## Syntax

```
stream()
```

### Parameters

None.

### Return value

A [`ReadableStream`](../readable-stream.md) whose chunks are each a `Uint8Array`.

- Each call gives a new stream, read independently of the others. Can be called any number of times.
- The whole contents come as one chunk: after reading that chunk, the next read reports the end. An empty `Blob` gives no chunks at all; the first read reports the end.
- Each chunk is a copy of the contents. Modifying it doesn't affect this `Blob`.
- After the stream has been read to the end or [`cancel()`](../readable-stream/cancel.md)ed, the `Blob` itself can still be read as usual.

### Exceptions

**`TypeError`**

It is called on an object that isn't a `Blob`, with `call()` or the like.

If something goes wrong while reading, the stream goes into an error state and the reader's `read()` rejects:

**`RangeError`**

There isn't enough memory: `message` starts with `out of memory`.

## Examples

```js
async function main() {
  const blob = new Blob(['prefix-', 'suffix']);
  const decoder = new TextDecoder();
  let text = '';
  for await (const chunk of blob.stream()) {
    text += decoder.decode(chunk, { stream: true });
  }
  text += decoder.decode();
  console.log(text);
}
main();
```

**Result**: prints `prefix-suffix`.

## Differences from the web

The spec doesn't say how large each chunk is. Browsers give the contents in several chunks (Chrome uses 64 KB per chunk); here the whole contents are one chunk.

## See also

- [`ReadableStream`](../readable-stream.md)
- [`slice()`](slice.md): slice out a range first, then read it
- [`arrayBuffer()`](arraybuffer.md)
