---
type: reference
web: SubtleCrypto.deriveBits()
---

# `SubtleCrypto`: `deriveBits()` method

The **`deriveBits()`** method derives bytes from a key with PBKDF2, HKDF, ECDH or X25519. The same inputs always derive the same bytes.

To get a key you can encrypt or sign with directly, use [`deriveKey()`](derivekey.md).

## Syntax

```
deriveBits(algorithm, baseKey, length)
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

The peer's public key: an `ECDH` public [`CryptoKey`](../crypto-key.md) on the same curve (`P-256`, `P-384` or `P-521`) as `baseKey`, or an `X25519` public `CryptoKey`.

**`baseKey`**

The starting point: a PBKDF2 or HKDF key, or an `ECDH` or `X25519` private key, whose algorithm matches `algorithm.name` and whose usages include `'deriveBits'`.

**`length`**

How many bits to derive. For PBKDF2 and HKDF, required and must be a multiple of 8 (0 gives an empty result; HKDF derives at most 255 times the digest length, 65280 bits for SHA-256). For ECDH and X25519, may be omitted or `null` to return the full shared secret (256 bits for P-256 and X25519, 384 for P-384, 528 for P-521), or any length up to that limit.

### Return value

A `Promise` that resolves with an `ArrayBuffer` of `length / 8` bytes. Derivation happens in the background and doesn't freeze the UI even with many PBKDF2 iterations.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`OperationError`**

- `length` isn't a multiple of 8 (PBKDF2, HKDF): `the length must be a multiple of 8 bits, not 12`
- `length` is `null` or missing (PBKDF2, HKDF): `the length must be a multiple of 8 bits, and it cannot be null`
- A PBKDF2 `iterations` of 0: `PBKDF2 needs at least 1 iteration`
- An HKDF `length` over the limit: `HKDF with SHA-256 derives at most 65280 bits`
- An ECDH or X25519 `length` longer than the shared secret: `ECDH shared secret is shorter than 512 bits`, `X25519 shared secret is shorter than 512 bits`
- An X25519 key agreement producing an all-zero shared secret (low-order peer public key): `the operation failed`

**`InvalidAccessError`**

- The key's algorithm differs from `algorithm.name`: `the key is a PBKDF2 key and cannot be used with HKDF`
- The key's usages don't include `'deriveBits'`: `the key's usages do not include "deriveBits"`
- For ECDH or X25519, `baseKey` isn't a private key or `public` isn't a matching public key: `ECDH requires a private baseKey`, `ECDH public must be a public ECDH key on the same curve`, `X25519 requires a private baseKey`, `X25519 public must be a public X25519 key`

**`NotSupportedError`**

- An algorithm other than PBKDF2, HKDF, ECDH and X25519, such as `'X448'`: `the algorithm "X448" is not supported for deriveBits`
- A `hash` that isn't one of the four: `the algorithm "SHA-224" is not supported for digest`

**`TypeError`**

- A missing `salt`, `iterations`, `info` or `hash`: `PBKDF2: the "salt" member is required`
- A negative or non-numeric `iterations` or `length`: `length must be between 0 and 4294967295, got -8`

## Examples

```js
async function main() {
  const encoder = new TextEncoder();
  const password = await crypto.subtle.importKey('raw', encoder.encode('password'), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-1', salt: encoder.encode('salt'), iterations: 2 }, password, 160);
  console.log(Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join(''));
}
main();
```

**Result**: logs `ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957`.

## Differences from the web

Same as the web.

## See also

- [`deriveKey()`](derivekey.md)
- [`importKey()`](importkey.md): importing a password or key material
