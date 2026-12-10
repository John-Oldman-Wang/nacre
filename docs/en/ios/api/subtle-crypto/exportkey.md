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

`'raw'` or `'jwk'`.

**`key`**

The AES or HMAC key to export, whose `extractable` is `true`.

### Return value

A `Promise` that resolves with:

- `'raw'`: the key bytes, a new `ArrayBuffer`
- `'jwk'`: a plain object with its keys in alphabetical order: `alg`, `ext` (which is `key.extractable`), `k` (the key bytes in base64url), `key_ops` (which is `key.usages`), `kty` (always `'oct'`). `alg` is "A + bits + mode", such as `'A128GCM'`, `'A256CBC'` or `'A192KW'`, and `'HS1'`, `'HS256'`, `'HS384'` or `'HS512'` for HMAC

Importing the exported JWK again with [`importKey()`](importkey.md) gives the same key.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`InvalidAccessError`**

The key isn't extractable: `the key is not extractable`.

**`NotSupportedError`**

- A PBKDF2 or HKDF key: `a PBKDF2 key cannot be exported`
- The format is `'spki'` or `'pkcs8'`: `an AES-GCM key can only be exported as raw or jwk`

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

| Case | Browser | Here |
| --- | --- | --- |
| Formats `'spki'`, `'pkcs8'` | Available | `NotSupportedError` |

## See also

- [`importKey()`](importkey.md)
- [`wrapKey()`](wrapkey.md): exporting and encrypting in one step
- [`extractable`](../crypto-key/extractable.md)
