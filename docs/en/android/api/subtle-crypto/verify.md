---
type: reference
web: SubtleCrypto.verify()
---

# `SubtleCrypto`: `verify()` method

The **`verify()`** method checks whether an HMAC signature matches some data.

## Syntax

```
verify(algorithm, key, signature, data)
```

### Parameters

**`algorithm`**

`'HMAC'`, or `{ name: 'HMAC' }`.

**`key`**

The HMAC key used to compute the signature, or another [`CryptoKey`](../crypto-key.md) with the same bytes, whose usages include `'verify'`.

**`signature`**

The signature to check: an `ArrayBuffer`, a typed array or a `DataView`.

**`data`**

The data the signature is for.

The bytes of `signature` and `data` are copied at the moment of the call; changing the original arrays afterwards doesn't affect the result.

### Return value

A `Promise` that resolves with a boolean: `true` if the signature matches the data, `false` otherwise. A wrong signature isn't an error and doesn't reject. A signature of a different length (a truncated one, for example) gives `false`.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`InvalidAccessError`**

- The key isn't an HMAC key: `the key is an AES-GCM key and cannot be used with HMAC`
- The key's usages don't include `'verify'`: `the key's usages do not include "verify"`

**`NotSupportedError`**

The algorithm isn't HMAC: `the algorithm "ECDSA" is not supported for verify`.

**`TypeError`**

- `signature` or `data` isn't bytes: `signature must be an ArrayBuffer, a typed array or a DataView`
- An argument is missing: `SubtleCrypto.verify: 4 arguments required, but only 3 present`

## Examples

```js
async function main() {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const data = encoder.encode('amount=10');
  const signature = await crypto.subtle.sign('HMAC', key, data);
  console.log(await crypto.subtle.verify('HMAC', key, signature, data));
  console.log(await crypto.subtle.verify('HMAC', key, signature, encoder.encode('amount=99')));
}
main();
```

**Result**: logs `true`, then `false`.

## Differences from the web

The same as for [`sign()`](sign.md#differences-from-the-web).

## See also

- [`sign()`](sign.md)
