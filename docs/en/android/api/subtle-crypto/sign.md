---
type: reference
web: SubtleCrypto.sign()
---

# `SubtleCrypto`: `sign()` method

The **`sign()`** method computes a signature of some data with an HMAC, RSA (`RSASSA-PKCS1-v1_5`, `RSA-PSS`), ECDSA or Ed25519 key. Anyone holding the matching verification key can use [`verify()`](verify.md) to check that the data wasn't changed and comes from someone with the signing key; without that key, no one can produce a matching signature.

## Syntax

```
sign(algorithm, key, data)
```

### Parameters

**`algorithm`**

The signing algorithm and its parameters:

- **HMAC**: `'HMAC'`, or `{ name: 'HMAC' }`. The key decides which digest algorithm is used
- **RSASSA-PKCS1-v1_5**: `'RSASSA-PKCS1-v1_5'`, or `{ name: 'RSASSA-PKCS1-v1_5' }`. The key decides which digest algorithm is used
- **RSA-PSS**: `{ name: 'RSA-PSS', saltLength }`, where `saltLength` is the random salt size in bytes (a non-negative integer, often the digest size such as 32). The key decides the digest algorithm
- **ECDSA**: `{ name: 'ECDSA', hash }`, where `hash` is `'SHA-1'`, `'SHA-256'`, `'SHA-384'` or `'SHA-512'` (independent of the curve)
- **Ed25519**: `'Ed25519'`, or `{ name: 'Ed25519' }`

**`key`**

The [`CryptoKey`](../crypto-key.md) to sign with (an HMAC key, or an RSA, ECDSA or Ed25519 private key), whose algorithm matches and whose usages include `'sign'`.

**`data`**

The data to sign: an `ArrayBuffer`, a typed array or a `DataView`; it can be empty. The bytes are copied at the moment of the call.

### Return value

A `Promise` that resolves with the signature, an `ArrayBuffer`:

- **HMAC**: the digest length (20 bytes for SHA-1, 32 for SHA-256, 48 for SHA-384, 64 for SHA-512). The same key and data always give the same signature
- **RSASSA-PKCS1-v1_5, RSA-PSS**: the RSA modulus size in bytes (256 bytes for a 2048-bit key). RSA-PSS signatures vary each time due to the random salt
- **ECDSA**: IEEE P1363 raw `r || s` format (not ASN.1 DER), twice the curve coordinate size (64 bytes for P-256, 96 for P-384, 132 for P-521); signatures are randomized
- **Ed25519**: 64 bytes

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`InvalidAccessError`**

- Wrong key algorithm, or a public key passed instead of a private key: `the key is an AES-GCM key and cannot be used with HMAC`, `a private key is required to sign`, `ECDSA sign requires a private key`, `Ed25519 sign requires a private key`
- The key's usages don't include `'sign'`: `the key's usages do not include "sign"`

**`OperationError`**

- RSA modulus is too small for the digest or `saltLength`: `the RSA modulus is too small for this hash`, `saltLength is too large for this key`

**`NotSupportedError`**

An unsupported algorithm, such as `'Ed448'`: `the algorithm "Ed448" is not supported for sign`.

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

Same as the web.

## See also

- [`verify()`](verify.md)
- [`generateKey()`](generatekey.md), [`importKey()`](importkey.md): getting an HMAC key
