---
type: reference
web: SubtleCrypto.sign()
---

# `SubtleCrypto`: `sign()` method

The **`sign()`** method computes a signature of some data with an HMAC key. Anyone holding the same key can use [`verify()`](verify.md) to check that the data wasn't changed and really comes from someone with the key; without the key, no one can produce a matching signature.

## Syntax

```
sign(algorithm, key, data)
```

### Parameters

**`algorithm`**

`'HMAC'`, or `{ name: 'HMAC' }`. The key decides which digest algorithm is used.

**`key`**

An HMAC [`CryptoKey`](../crypto-key.md) whose usages include `'sign'`.

**`data`**

The data to sign: an `ArrayBuffer`, a typed array or a `DataView`; it can be empty. The bytes are copied at the moment of the call.

### Return value

A `Promise` that resolves with the signature, an `ArrayBuffer`. Its length is that of the key's digest algorithm: 20 bytes for SHA-1, 32 for SHA-256, 48 for SHA-384 and 64 for SHA-512. The same key and the same data always give the same signature.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`InvalidAccessError`**

- The key isn't an HMAC key: `the key is an AES-GCM key and cannot be used with HMAC`
- The key's usages don't include `'sign'`: `the key's usages do not include "sign"`

**`NotSupportedError`**

The algorithm isn't HMAC, for example `'ECDSA'`: `the algorithm "ECDSA" is not supported for sign`.

**`TypeError`**

- `data` isn't bytes: `data must be an ArrayBuffer, a typed array or a DataView`
- `key` isn't a `CryptoKey`: `key must be a CryptoKey`

## Examples

```js
async function main() {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode('Jefe'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode('what do ya want for nothing?'));
  console.log(Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join(''));
}
main();
```

**Result**: logs `5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843`.

## Differences from the web

| Case | Browser | Here |
| --- | --- | --- |
| The RSASSA-PKCS1-v1_5, RSA-PSS, ECDSA and Ed25519 algorithms | Available | `NotSupportedError` |

## See also

- [`verify()`](verify.md)
- [`generateKey()`](generatekey.md), [`importKey()`](importkey.md): getting an HMAC key
