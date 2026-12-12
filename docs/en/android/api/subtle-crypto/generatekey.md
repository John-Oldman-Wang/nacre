---
type: reference
web: SubtleCrypto.generateKey()
---

# `SubtleCrypto`: `generateKey()` method

The **`generateKey()`** method generates a random key (AES, HMAC) or asymmetric key pair (RSA, EC, Ed25519, X25519). The key bytes come from the system's random source, the same one as [`crypto.getRandomValues()`](../crypto/getrandomvalues.md).

## Syntax

```
generateKey(algorithm, extractable, keyUsages)
```

### Parameters

**`algorithm`**

The key to generate, an object:

- AES: `{ name: 'AES-GCM', length }`; `name` can also be `'AES-CBC'`, `'AES-CTR'` or `'AES-KW'`. `length` is the key length in bits, which can only be 128, 192 or 256
- HMAC: `{ name: 'HMAC', hash, length }`. `hash` is the digest algorithm, one of `'SHA-1'`, `'SHA-256'`, `'SHA-384'`, `'SHA-512'`. `length` is optional, in bits, and must be a multiple of 8; when left out it is the digest algorithm's block size: 512 for SHA-1 and SHA-256, 1024 for SHA-384 and SHA-512
- RSA: `{ name, modulusLength, publicExponent, hash }`, where `name` is `'RSASSA-PKCS1-v1_5'`, `'RSA-PSS'` or `'RSA-OAEP'`. `modulusLength` is the modulus size in bits (at least 512, commonly 2048); `publicExponent` is a `Uint8Array`, only `new Uint8Array([1, 0, 1])` (65537) is supported; `hash` is one of the four digest algorithms
- EC: `{ name, namedCurve }`, where `name` is `'ECDSA'` or `'ECDH'`, and `namedCurve` is `'P-256'`, `'P-384'` or `'P-521'`
- Ed25519, X25519: `'Ed25519'` / `'X25519'`, or `{ name: 'Ed25519' }` / `{ name: 'X25519' }`

**`extractable`**

Whether [`exportKey()`](exportkey.md) and [`wrapKey()`](wrapkey.md) can get at the key bytes. Converted with `Boolean()`. Pass `false` when you don't need to export the key. For an asymmetric key pair, this controls `privateKey`; `publicKey.extractable` is always `true`.

**`keyUsages`**

What the key can be used for, an array of strings. It cannot be empty for symmetric keys or the private key of a pair; public keys may have no usages (for instance, `ECDH` `publicKey.usages` is always `[]`). The usages each kind of key can have:

| Key | Allowed usages |
| --- | --- |
| AES-GCM, AES-CBC, AES-CTR | `'encrypt'`, `'decrypt'`, `'wrapKey'`, `'unwrapKey'` |
| AES-KW | `'wrapKey'`, `'unwrapKey'` |
| HMAC | `'sign'`, `'verify'` |
| RSASSA-PKCS1-v1_5, RSA-PSS | Private: `'sign'`; public: `'verify'` |
| RSA-OAEP | Private: `'decrypt'`, `'unwrapKey'`; public: `'encrypt'`, `'wrapKey'` |
| ECDSA | Private: `'sign'`; public: `'verify'` |
| ECDH | Private: `'deriveBits'`, `'deriveKey'`; public: none (always `[]`) |
| Ed25519 | Private: `'sign'`; public: `'verify'` |
| X25519 | Private: `'deriveBits'`, `'deriveKey'`; public: none (always `[]`) |
| PBKDF2, HKDF | `'deriveBits'`, `'deriveKey'` |

When generating a key pair, `keyUsages` is split between the public key and the private key according to what each side allows; for example `['sign', 'verify']` gives `['sign']` on `privateKey` and `['verify']` on `publicKey`. A usage listed twice counts once.

### Return value

A `Promise` that resolves with a new [`CryptoKey`](../crypto-key.md) for symmetric keys, or `{ publicKey, privateKey }` for RSA, EC, Ed25519 and X25519 key pairs.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`SyntaxError`**

- A usage this kind of key can't have: `an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- `keyUsages` is an empty array for a secret key: `keyUsages cannot be empty for a secret key`
- The private key receives no usages when generating a pair, such as passing only `['verify']` for ECDSA: `private key usages cannot be empty for ECDSA`

Usages are checked before the length: when both are wrong, the result is a `SyntaxError`.

**`OperationError`**

- An AES `length` other than 128, 192, 256: `an AES key is 128, 192 or 256 bits long, not 100`
- An HMAC `length` of 0: `an HMAC key cannot be 0 bits long`
- An RSA `modulusLength` below 256: `modulusLength must be at least 256 bits`

**`NotSupportedError`**

- An HMAC `length` that isn't a multiple of 8: `an HMAC key length must be a multiple of 8 bits, not 260`
- An RSA `modulusLength` from 256 to 511: `modulusLength under 512 bits is not supported`
- An RSA `publicExponent` other than 65537 (`[1, 0, 1]`): `only publicExponent 65537 ([1, 0, 1]) is supported for generateKey`
- An unknown EC `namedCurve`: `the namedCurve "secp256k1" is not supported`
- An algorithm that can't generate keys, such as `'PBKDF2'` or `'SHA-256'`: `the algorithm "PBKDF2" is not supported for generateKey`
- A `hash` that isn't one of the four: `the algorithm "SHA-224" is not supported for digest`

**`TypeError`**

- A missing required member (such as no `length` for AES, no `modulusLength`/`publicExponent`/`hash` for RSA, or no `namedCurve` for EC): `AES-GCM: the "length" member is required`
- A `publicExponent` that isn't a `Uint8Array`: `RSA-PSS: "publicExponent" must be a Uint8Array`; or an empty/zero `publicExponent`: `publicExponent must not be zero`
- An out-of-range `length` or `modulusLength`: `AES-GCM: "length" must be between 0 and 65535, got 65536`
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
| An RSA `publicExponent` other than `[1, 0, 1]` (65537) | Allowed | `NotSupportedError` |
| An RSA `modulusLength` under 512 | Allowed | `NotSupportedError` for 256 to 511; `OperationError` under 256 |

## See also

- [`importKey()`](importkey.md): making a key from existing bytes
- [`exportKey()`](exportkey.md)
- [`CryptoKey`](../crypto-key.md)
