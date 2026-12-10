---
type: reference
web: SubtleCrypto.generateKey()
---

# `SubtleCrypto`: `generateKey()` method

The **`generateKey()`** method generates a random AES or HMAC key. The key bytes come from the system's random source, the same one as [`crypto.getRandomValues()`](../crypto/getrandomvalues.md).

## Syntax

```
generateKey(algorithm, extractable, keyUsages)
```

### Parameters

**`algorithm`**

The key to generate, an object:

- AES: `{ name: 'AES-GCM', length }`; `name` can also be `'AES-CBC'`, `'AES-CTR'` or `'AES-KW'`. `length` is the key length in bits, which can only be 128, 192 or 256
- HMAC: `{ name: 'HMAC', hash, length }`. `hash` is the digest algorithm, one of `'SHA-1'`, `'SHA-256'`, `'SHA-384'`, `'SHA-512'`. `length` is optional, in bits, and must be a multiple of 8; when left out it is the digest algorithm's block size: 512 for SHA-1 and SHA-256, 1024 for SHA-384 and SHA-512

**`extractable`**

Whether [`exportKey()`](exportkey.md) and [`wrapKey()`](wrapkey.md) can get at the key bytes. Converted with `Boolean()`. Pass `false` when you don't need to export the key.

**`keyUsages`**

What the key can be used for, an array of strings that can't be empty. The usages each kind of key can have:

| Key | Allowed usages |
| --- | --- |
| AES-GCM, AES-CBC, AES-CTR | `'encrypt'`, `'decrypt'`, `'wrapKey'`, `'unwrapKey'` |
| AES-KW | `'wrapKey'`, `'unwrapKey'` |
| HMAC | `'sign'`, `'verify'` |
| PBKDF2, HKDF | `'deriveBits'`, `'deriveKey'` |

A usage listed twice counts once.

### Return value

A `Promise` that resolves with a new [`CryptoKey`](../crypto-key.md).

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`SyntaxError`**

- A usage this kind of key can't have: `an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- `keyUsages` is an empty array: `keyUsages cannot be empty for a secret key`

Usages are checked before the length: when both are wrong, the result is a `SyntaxError`.

**`OperationError`**

- An AES `length` other than 128, 192, 256: `an AES key is 128, 192 or 256 bits long, not 100`
- An HMAC `length` of 0: `an HMAC key cannot be 0 bits long`

**`NotSupportedError`**

- An HMAC `length` that isn't a multiple of 8: `an HMAC key length must be a multiple of 8 bits, not 260`
- An algorithm that can't generate keys, such as `'PBKDF2'` or `'SHA-256'`: `the algorithm "PBKDF2" is not supported for generateKey`
- A `hash` that isn't one of the four: `the algorithm "SHA-224" is not supported for digest`

**`TypeError`**

- No `length` for AES, or no `hash` for HMAC: `AES-GCM: the "length" member is required`
- A `length` that isn't a number from 0 to 65535 (AES) or 0 to 4294967295 (HMAC): `AES-GCM: "length" must be between 0 and 65535, got 65536`
- `keyUsages` isn't an array: `keyUsages must be an array`
- A usage that isn't one of the eight names: `"foo" is not a key usage; expected one of: encrypt, decrypt, sign, verify, deriveKey, deriveBits, wrapKey, unwrapKey`

## Examples

### Generating an AES-GCM key

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  console.log(key.type, key.extractable, JSON.stringify(key.algorithm), key.usages.join(','));
}
main();
```

**Result**: logs `secret false {"name":"AES-GCM","length":256} encrypt,decrypt`.

### The default length of an HMAC key

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', key);
  console.log(raw.byteLength);
}
main();
```

**Result**: logs `64`: the block size of SHA-256 is 512 bits.

## Differences from the web

| Case | Browser | Here |
| --- | --- | --- |
| An HMAC `length` that isn't a multiple of 8 | Allowed | `NotSupportedError` |
| The RSA-OAEP, RSA-PSS, RSASSA-PKCS1-v1_5, ECDSA, ECDH, Ed25519 and X25519 algorithms | Available | `NotSupportedError` |

## See also

- [`importKey()`](importkey.md): making a key from existing bytes
- [`exportKey()`](exportkey.md)
- [`CryptoKey`](../crypto-key.md)
