---
type: reference
web: SubtleCrypto.digest()
---

# `SubtleCrypto`: `digest()` method

The **`digest()`** method computes the digest of some data: a fixed-length run of bytes that comes out completely different if a single byte of the data changes.

## Syntax

```
digest(algorithm, data)
```

### Parameters

**`algorithm`**

The digest algorithm: `'SHA-1'`, `'SHA-256'`, `'SHA-384'`, `'SHA-512'`, or written as `{ name: 'SHA-256' }`. Names are case-insensitive. SHA-1 no longer stops someone from deliberately making two pieces of data with the same digest; use it only to talk to older systems.

**`data`**

The data to digest: an `ArrayBuffer`, a typed array or a `DataView`; it can be empty. The bytes are copied at the moment of the call, so changing the original array afterwards doesn't affect the result.

### Return value

A `Promise` that resolves with an `ArrayBuffer`: 20 bytes for SHA-1, 32 for SHA-256, 48 for SHA-384 and 64 for SHA-512.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`NotSupportedError`**

The algorithm isn't one of the four above, for example `'SHA-224'` or `'MD5'`: `the algorithm "SHA-224" is not supported for digest`.

**`TypeError`**

- `data` isn't bytes, for example a string or a plain array: `data must be an ArrayBuffer, a typed array or a DataView`
- `algorithm` is an object without a `name`: `the algorithm needs a name`
- An argument is missing: `SubtleCrypto.digest: 2 arguments required, but only 1 present`

## Examples

### The SHA-256 of some text

```js
async function main() {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc'));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  console.log(hex);
}
main();
```

**Result**: logs `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`.

### Digest lengths

```js
async function main() {
  const empty = new Uint8Array(0);
  for (const name of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
    const hash = await crypto.subtle.digest(name, empty);
    console.log(name, hash.byteLength);
  }
}
main();
```

**Result**: logs `SHA-1 20`, `SHA-256 32`, `SHA-384 48` and `SHA-512 64`, in that order.

## Differences from the web

Same as the web.

## See also

- [`sign()`](sign.md): to stop others from forging data, use HMAC with a key, not a digest
- [`TextEncoder`](../text-encoder.md): turning text into bytes
