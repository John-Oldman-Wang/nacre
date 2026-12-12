---
type: reference
web: SubtleCrypto.exportKey()
---

# `SubtleCrypto`: `exportKey()` method

The **`exportKey()`** method exports a [`CryptoKey`](../crypto-key.md) as bytes or a JWK object, to store it or hand it to someone else. Only keys that were generated or imported with `extractable` set to `true` can be exported.

## Syntax

```
exportKey(format, key)
```

### Parameters

**`format`**

`'raw'`, `'spki'`, `'pkcs8'` or `'jwk'`.

**`key`**

The key to export (AES, HMAC, RSA, EC, Ed25519 or X25519), whose `extractable` is `true`.

### Return value

A `Promise` that resolves with:

- `'raw'`: the key bytes, a new `ArrayBuffer` (secret keys, EC public keys, and Ed25519 / X25519 public keys)
- `'spki'`: DER-encoded `SubjectPublicKeyInfo` public key as an `ArrayBuffer` (RSA, EC, Ed25519 and X25519 public keys)
- `'pkcs8'`: DER-encoded `PrivateKeyInfo` private key as an `ArrayBuffer` (RSA, EC, Ed25519 and X25519 private keys)
- `'jwk'`: a plain object containing `ext`, `key_ops`, `kty` and the algorithm's key fields: `alg` and `k` for secret keys; `alg`, `n`, `e` (plus `d`, `p`, `q`, `dp`, `dq`, `qi` for private keys) for RSA; `crv`, `x`, `y` (plus `d` for private keys) for EC; `crv`, `x` (plus `d` for private keys) for OKP (`Ed25519`, `X25519`)

Importing the exported JWK again with [`importKey()`](importkey.md) gives the same key.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`InvalidAccessError`**

- The key isn't extractable: `the key is not extractable`
- Key type and format mismatch (such as `'spki'` or `'raw'` on a private key, or `'pkcs8'` on a public key): `only a public key can be exported as spki`, `only a private key can be exported as pkcs8`

**`NotSupportedError`**

- A PBKDF2 or HKDF key: `a PBKDF2 key cannot be exported`
- The format isn't supported by that algorithm (such as `'spki'` for AES or `'raw'` for RSA): `an AES-GCM key cannot be exported as "spki"`

**`TypeError`**

- `key` isn't a `CryptoKey`: `key must be a CryptoKey`
- The format isn't one of the four names: `"pem" is not a key format; expected one of: raw, spki, pkcs8, jwk`

## Examples

```js
async function main() {
  const bytes = new Uint8Array(16).fill(0x0b);
  const key = await crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, true, ['verify', 'sign']);
  console.log(JSON.stringify(await crypto.subtle.exportKey('jwk', key)));
  console.log((await crypto.subtle.exportKey('raw', key)).byteLength);
}
main();
```

**Result**: logs `{"alg":"HS256","ext":true,"k":"CwsLCwsLCwsLCwsLCwsLCw","key_ops":["sign","verify"],"kty":"oct"}`, then `16`. `key_ops` follows the fixed order `sign`, `verify`, whatever order was given on import.

## Differences from the web

Same as the web.

## See also

- [`importKey()`](importkey.md)
- [`wrapKey()`](wrapkey.md): exporting and encrypting in one step
- [`extractable`](../crypto-key/extractable.md)
