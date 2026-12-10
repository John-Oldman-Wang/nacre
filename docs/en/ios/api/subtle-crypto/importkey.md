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

`'raw'` or `'jwk'`:

- `'raw'`: `keyData` is the key bytes, an `ArrayBuffer`, a typed array or a `DataView`
- `'jwk'`: `keyData` is a JWK object

**`keyData`**

The key. By `algorithm`:

- AES: 16, 24 or 32 bytes (128, 192, 256 bits)
- HMAC: any length, but not empty
- PBKDF2: the password's bytes; can be empty. Turn text into bytes with `TextEncoder` first. `'raw'` only
- HKDF: the input key material; can be empty. `'raw'` only

A JWK object must satisfy: `kty` is `'oct'`; `k` is the key bytes in base64url (no `=`, no `+` or `/`); `alg`, if present, matches the algorithm and length (`'A128GCM'` for 128-bit AES-GCM, `'A128CBC'`, `'A128CTR'`, `'A128KW'` for CBC, CTR, KW, and `'HS1'`, `'HS256'`, `'HS384'`, `'HS512'` for HMAC); `use`, if present, is `'enc'` for AES and `'sig'` for HMAC; `key_ops`, if present, contains every entry of `keyUsages` and has no duplicates; when `ext` is `false`, `extractable` can't be `true`.

**`algorithm`**

The key's algorithm:

- AES: `'AES-GCM'`, `'AES-CBC'`, `'AES-CTR'`, `'AES-KW'`, or written as `{ name }`
- HMAC: `{ name: 'HMAC', hash, length }`. `hash` is required. `length` is optional, in bits: only the first `length` bits of the key are used; it must be a multiple of 8 and can't be shorter than the key by more than one byte
- PBKDF2, HKDF: `'PBKDF2'`, `'HKDF'`

**`extractable`**

Whether the key can be exported, converted with `Boolean()`. PBKDF2 and HKDF keys must be `false`.

**`keyUsages`**

The key's usages; can't be empty. The usages each kind of key can have are the same as for [`generateKey()`](generatekey.md#parameters); PBKDF2 and HKDF keys can have `'deriveBits'` and `'deriveKey'`.

### Return value

A `Promise` that resolves with a [`CryptoKey`](../crypto-key.md). The bytes of `keyData` are copied, so changing the original array afterwards doesn't affect the key.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`DataError`**

- An AES key that isn't 16, 24 or 32 bytes: `an AES key is 128, 192 or 256 bits long, not 160`
- An empty HMAC key: `the HMAC key is empty`
- An HMAC `length` of 0, longer than the key, or shorter than it by more than a byte: `the length 168 is longer than the key (160 bits)`
- A JWK `kty` other than `'oct'`: `the JWK's kty must be "oct" for a secret key`
- A JWK without `k`: `the JWK has no k`; a `k` that isn't base64url: `the JWK's k is not base64url`
- A JWK whose `alg`, `use`, `key_ops` or `ext` doesn't match the arguments, for example: `the JWK's alg is "A256GCM", expected "A128GCM"`

**`SyntaxError`**

- A usage this kind of key can't have: `an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- `keyUsages` is an empty array: `keyUsages cannot be empty for a secret key`
- `extractable` is `true` for PBKDF2 or HKDF: `a PBKDF2 key cannot be extractable`

**`NotSupportedError`**

- The format is `'spki'` or `'pkcs8'`: `an AES-GCM key can only be imported as raw or jwk`
- `'jwk'` for PBKDF2 or HKDF: `a PBKDF2 key can only be imported as raw`
- An HMAC `length` that isn't a multiple of 8: `an HMAC key length must be a multiple of 8 bits, not 156`
- An unknown algorithm: `the algorithm "RSA-OAEP" is not supported for importKey`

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
| Formats `'spki'`, `'pkcs8'` | Available | `NotSupportedError` |
| An HMAC `length` that isn't a multiple of 8 | Allowed | `NotSupportedError` |
| RSA, EC, Ed25519 and X25519 algorithms | Available | `NotSupportedError` |

## See also

- [`exportKey()`](exportkey.md)
- [`generateKey()`](generatekey.md)
- [`unwrapKey()`](unwrapkey.md): importing an encrypted key
