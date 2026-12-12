---
type: reference
web: SubtleCrypto.deriveKey()
---

# `SubtleCrypto`: `deriveKey()` method

The **`deriveKey()`** method derives a new AES or HMAC key from a key with PBKDF2, HKDF, ECDH or X25519. The most common use is deriving a key to encrypt data from a user's password or a shared secret.

## Syntax

```
deriveKey(algorithm, baseKey, derivedKeyAlgorithm, extractable, keyUsages)
```

### Parameters

**`algorithm`**

The derivation algorithm and its parameters, an object:

- **PBKDF2**: `{ name: 'PBKDF2', hash, salt, iterations }`
- **HKDF**: `{ name: 'HKDF', hash, salt, info }`
- **ECDH**: `{ name: 'ECDH', public }`
- **X25519**: `{ name: 'X25519', public }`

**`algorithm.hash`** (PBKDF2, HKDF)

The digest algorithm: `'SHA-1'`, `'SHA-256'`, `'SHA-384'`, `'SHA-512'`.

**`algorithm.salt`** (PBKDF2, HKDF)

The salt, as bytes; can be empty. Use a random salt with PBKDF2 (16 bytes or more, from `crypto.getRandomValues()`) and store it with the result: the same password with a different salt derives something different.

**`algorithm.iterations`** (PBKDF2)

How many times the computation repeats, at least 1. More iterations make derivation slower, and so make guessing the password slower too. 600,000 is common with SHA-256.

**`algorithm.info`** (HKDF)

A description of the purpose, as bytes; can be empty. The same key with a different `info` derives unrelated keys: for example one for `'encryption'` and one for `'signing'`.

**`algorithm.public`** (ECDH, X25519)

The peer's `ECDH` public [`CryptoKey`](../crypto-key.md) on the same curve, or `X25519` public `CryptoKey`.

**`baseKey`**

The starting point: a PBKDF2 or HKDF key, or an `ECDH` or `X25519` private key, whose algorithm is the same as `algorithm.name` and whose usages include `'deriveKey'`.

**`derivedKeyAlgorithm`**

The key to derive:

- AES: `{ name: 'AES-GCM', length }`; `name` can also be `'AES-CBC'`, `'AES-CTR'` or `'AES-KW'`, and `length` is 128, 192 or 256
- HMAC: `{ name: 'HMAC', hash, length }`; `length` is optional and defaults to the digest algorithm's block size (512 bits for SHA-256)

**`extractable`**

Whether the new key can be exported, converted with `Boolean()`.

**`keyUsages`**

The new key's usages, with the same rules as for [`generateKey()`](generatekey.md#parameters).

### Return value

A `Promise` that resolves with the new [`CryptoKey`](../crypto-key.md). The same inputs always derive the same key.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`OperationError`**

- `derivedKeyAlgorithm` is PBKDF2 or HKDF: `a PBKDF2 key has no length of its own, so deriveKey cannot make one; use deriveBits and importKey`
- An AES `length` other than 128, 192, 256: `an AES key is 128, 192 or 256 bits long, not 100`
- Wrong derivation parameter values, the same as for [`deriveBits()`](derivebits.md#exceptions)

**`InvalidAccessError`**

The key's usages don't include `'deriveKey'`: `the key's usages do not include "deriveKey"`. A key with only `'deriveBits'` can't be used with `deriveKey()`.

**`SyntaxError`**, **`NotSupportedError`**, **`TypeError`**

For mistakes in the new key's usages or algorithm, the same as for [`generateKey()`](generatekey.md#exceptions); for mistakes in the derivation parameters, the same as for [`deriveBits()`](derivebits.md#exceptions). An HMAC `length` of 0: `TypeError: an HMAC key cannot be 0 bits long`.

## Examples

Deriving an AES-GCM key from a password. The salt is random; store it with the encrypted data, so that the same password and salt derive the same key next time.

```js
async function main() {
  const encoder = new TextEncoder();
  const password = await crypto.subtle.importKey('raw', encoder.encode('correct horse battery staple'), 'PBKDF2', false, ['deriveKey']);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    password,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**Result**: logs `{"name":"AES-GCM","length":256}`. Derivation takes a while, and the UI stays responsive meanwhile.

## Differences from the web

Same as the web.

## See also

- [`deriveBits()`](derivebits.md)
- [`importKey()`](importkey.md): importing a password
- [`encrypt()`](encrypt.md)
