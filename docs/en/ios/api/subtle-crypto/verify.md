---
type: reference
web: SubtleCrypto.verify()
---

# `SubtleCrypto`: `verify()` method

The **`verify()`** method checks whether a signature (HMAC, RSASSA-PKCS1-v1_5, RSA-PSS, ECDSA or Ed25519) matches some data.

## Syntax

```
verify(algorithm, key, signature, data)
```

### Parameters

**`algorithm`**

The signing algorithm and its parameters, the same as for [`sign()`](sign.md#parameters): `'HMAC'`, `'RSASSA-PKCS1-v1_5'`, `{ name: 'RSA-PSS', saltLength }`, `{ name: 'ECDSA', hash }` or `'Ed25519'`.

**`key`**

The verification [`CryptoKey`](../crypto-key.md): the HMAC key (or another with the same bytes), or the RSA / ECDSA / Ed25519 public key, whose usages include `'verify'`.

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

- Wrong key algorithm, or a private key passed instead of a public key: `the key is an AES-GCM key and cannot be used with HMAC`, `a public key is required to verify`, `ECDSA verify requires a public key`, `Ed25519 verify requires a public key`
- The key's usages don't include `'verify'`: `the key's usages do not include "verify"`

**`NotSupportedError`**

An unsupported algorithm, such as `'Ed448'`: `the algorithm "Ed448" is not supported for verify`.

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
