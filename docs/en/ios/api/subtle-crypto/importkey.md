---
type: reference
web: SubtleCrypto.importKey()
---

# `SubtleCrypto`: `importKey()` method

The **`importKey()`** method turns key bytes or a JWK object into a [`CryptoKey`](../crypto-key.md). A key from a server, a key you stored yourself, and a password to derive from all have to be imported before use.

## Syntax

```
importKey(format, keyData, algorithm, extractable, keyUsages)
```

### Parameters

**`format`**

`'raw'`, `'spki'`, `'pkcs8'` or `'jwk'`:

- `'raw'`, `'spki'`, `'pkcs8'`: `keyData` is the key or DER-encoded bytes, an `ArrayBuffer`, a typed array or a `DataView`
- `'jwk'`: `keyData` is a JWK object

**`keyData`**

The key material, depending on `algorithm` and `format`:

- AES: `'raw'` is 16, 24 or 32 bytes (128, 192, 256 bits); `'jwk'` uses `kty: 'oct'`
- HMAC: `'raw'` is any non-empty byte sequence; `'jwk'` uses `kty: 'oct'`
- PBKDF2 / HKDF: `'raw'` only; the password or input key material may be empty
- RSA (`'RSASSA-PKCS1-v1_5'`, `'RSA-PSS'`, `'RSA-OAEP'`): `'spki'` (DER public key; any valid public exponent such as `3` is supported), `'pkcs8'` (DER private key) or `'jwk'` (`kty: 'RSA'` with `n` and `e`, plus `d`, `p`, `q`, `dp`, `dq`, `qi` for a private key)
- EC (`'ECDSA'`, `'ECDH'`): `'raw'` (uncompressed public key `0x04 || x || y`, 65, 97 or 133 bytes), `'spki'` (DER public key), `'pkcs8'` (DER private key) or `'jwk'` (`kty: 'EC'` with `crv`, `x`, `y`, plus `d` for a private key)
- Ed25519, X25519: `'raw'` (32-byte public key), `'spki'` (DER public key, OID `1.3.101.112` / `1.3.101.110`), `'pkcs8'` (DER private key) or `'jwk'` (`kty: 'OKP'`, `crv: 'Ed25519' | 'X25519'`, `x`, plus `d` for a private key)

A JWK object must also satisfy: `alg`, if present, matches the algorithm and length/hash/curve (such as `'A128GCM'`, `'HS256'`, `'RS256'`, `'PS256'`, `'RSA-OAEP-256'`, or `'ES256'`, `'ES384'`, `'ES512'` for ECDSA); `use`, if present and usages are non-empty, is `'enc'` for AES, RSA-OAEP, ECDH and X25519, or `'sig'` for HMAC, RSASSA-PKCS1-v1_5, RSA-PSS, ECDSA and Ed25519; `key_ops`, if present, contains every item of `keyUsages` with no duplicates; when `ext` is `false`, `extractable` cannot be `true`.

**`algorithm`**

The key's algorithm:

- AES: `'AES-GCM'`, `'AES-CBC'`, `'AES-CTR'`, `'AES-KW'`, or written as `{ name }`
- HMAC: `{ name: 'HMAC', hash, length }`. `hash` is required. `length` is optional, in bits: only the first `length` bits of the key are used; it must be a multiple of 8 and can't be shorter than the key by more than one byte
- RSA: `{ name: 'RSASSA-PKCS1-v1_5' | 'RSA-PSS' | 'RSA-OAEP', hash }`. `hash` is required
- EC: `{ name: 'ECDSA' | 'ECDH', namedCurve }`, where `namedCurve` is `'P-256'`, `'P-384'` or `'P-521'`
- Ed25519, X25519: `'Ed25519'`, `'X25519'`, or `{ name }`
- PBKDF2, HKDF: `'PBKDF2'`, `'HKDF'`

**`extractable`**

Whether the key can be exported, converted with `Boolean()`. PBKDF2 and HKDF keys must be `false`.

**`keyUsages`**

The key's usages. It cannot be empty for secret or private keys; public keys may pass `[]`. The usages each kind of key can have are the same as for [`generateKey()`](generatekey.md#parameters); PBKDF2 and HKDF keys can have `'deriveBits'` and `'deriveKey'`.

### Return value

A `Promise` that resolves with a [`CryptoKey`](../crypto-key.md). The bytes of `keyData` are copied, so changing the original array afterwards doesn't affect the key.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`DataError`**

- An AES key that isn't 16, 24 or 32 bytes: `an AES key is 128, 192 or 256 bits long, not 160`
- An empty HMAC key: `the HMAC key is empty`
- An HMAC `length` of 0, longer than the key, or shorter than it by more than a byte: `the length 168 is longer than the key (160 bits)`
- Invalid DER or point bytes, curve mismatch, point not on curve, or RSA modulus below 256 bits: `not an RSA SPKI`, `EC JWK point is not on P-256`
- A JWK whose `kty`, `k`, `crv`, `alg`, `use`, `key_ops` or `ext` doesn't match the arguments, for example: `the JWK's alg is "A256GCM", expected "A128GCM"`

**`SyntaxError`**

- A usage this kind of key can't have: `an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- `keyUsages` is an empty array for a secret or private key: `keyUsages cannot be empty for a private key`
- `extractable` is `true` for PBKDF2 or HKDF: `a PBKDF2 key cannot be extractable`

**`NotSupportedError`**

- A format not valid for that algorithm (such as `'spki'` for AES, `'raw'` for RSA or `'jwk'` for PBKDF2): `an AES-GCM key cannot be imported as "spki"`
- An HMAC `length` that isn't a multiple of 8: `an HMAC key length must be a multiple of 8 bits, not 156`
- An unknown curve or algorithm: `the namedCurve "secp256k1" is not supported`, `the algorithm "Ed448" is not supported for importKey`

**`TypeError`**

- A format other than `'raw'`, `'spki'`, `'pkcs8'`, `'jwk'`: `"pem" is not a key format; expected one of: raw, spki, pkcs8, jwk`
- Bytes given for `'jwk'`: `a jwk key must be given as an object, not bytes`
- An object given for `'raw'`: `a raw key must be given as bytes, not an object`
- A JWK `key_ops` that isn't an array: `key_ops must be an array`

## Examples

### Importing the bytes of an AES key

```js
async function main() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**Result**: logs `{"name":"AES-GCM","length":256}`.

### Importing a password to derive from

```js
async function main() {
  const password = new TextEncoder().encode('correct horse battery staple');
  const key = await crypto.subtle.importKey('raw', password, 'PBKDF2', false, ['deriveKey']);
  console.log(key.algorithm.name, key.extractable);
}
main();
```

**Result**: logs `PBKDF2 false`.

### Importing a JWK

```js
async function main() {
  const jwk = { kty: 'oct', k: 'K34VFiiu0qar9xWICc9PPA', alg: 'A128CBC' };
  const key = await crypto.subtle.importKey('jwk', jwk, 'AES-CBC', true, ['encrypt', 'decrypt']);
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**Result**: logs `{"name":"AES-CBC","length":128}`.

## Differences from the web

| Case | Browser | Here |
| --- | --- | --- |
| An HMAC `length` that isn't a multiple of 8 | Allowed | `NotSupportedError` |

## See also

- [`exportKey()`](exportkey.md)
- [`generateKey()`](generatekey.md)
- [`unwrapKey()`](unwrapkey.md): importing an encrypted key
