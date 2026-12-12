---
type: reference
web: SubtleCrypto
---

# `SubtleCrypto`

**`SubtleCrypto`** represents the entry point for cryptographic operations: computing digests, encrypting and decrypting, signing and verifying, deriving new keys from a password or a key, and generating, importing, exporting and wrapping keys. Its only instance is [`crypto.subtle`](crypto/subtle.md).

Every method returns a `Promise`. The work happens in the background and doesn't freeze the UI: while PBKDF2 runs 600,000 iterations, timers running at the same time keep firing.

The keys used in operations are [`CryptoKey`](crypto-key.md) objects, obtained from [`generateKey()`](subtle-crypto/generatekey.md), [`importKey()`](subtle-crypto/importkey.md), [`deriveKey()`](subtle-crypto/derivekey.md) and [`unwrapKey()`](subtle-crypto/unwrapkey.md). Data to encrypt and key bytes are an `ArrayBuffer`, a typed array or a `DataView`; text is first turned into bytes with [`TextEncoder`](text-encoder.md).

**Inheritance**: `SubtleCrypto`

## Constructor

It can't be created with `new`: `new SubtleCrypto()` throws `TypeError: Illegal constructor`. The only instance is `crypto.subtle`.

## Instance methods

Digests:

| Method | Description |
| --- | --- |
| [`digest()`](subtle-crypto/digest.md) | Computes the SHA-1, SHA-256, SHA-384 or SHA-512 digest of some data |

Encryption and decryption:

| Method | Description |
| --- | --- |
| [`encrypt()`](subtle-crypto/encrypt.md) | Encrypts with AES-GCM, AES-CBC, AES-CTR or RSA-OAEP |
| [`decrypt()`](subtle-crypto/decrypt.md) | Decrypts the result of `encrypt()` |

Signing and verifying:

| Method | Description |
| --- | --- |
| [`sign()`](subtle-crypto/sign.md) | Computes an HMAC, RSASSA-PKCS1-v1_5, RSA-PSS, ECDSA or Ed25519 signature of some data |
| [`verify()`](subtle-crypto/verify.md) | Checks whether a signature matches the data |

Keys:

| Method | Description |
| --- | --- |
| [`generateKey()`](subtle-crypto/generatekey.md) | Generates a random key (AES, HMAC) or key pair (RSA, EC, Ed25519, X25519) |
| [`importKey()`](subtle-crypto/importkey.md) | Turns bytes or a JWK object into a `CryptoKey` |
| [`exportKey()`](subtle-crypto/exportkey.md) | Exports a `CryptoKey` as bytes or a JWK object |
| [`deriveBits()`](subtle-crypto/derivebits.md) | Derives bytes from a key with PBKDF2, HKDF, ECDH or X25519 |
| [`deriveKey()`](subtle-crypto/derivekey.md) | Derives a new AES or HMAC key from a key with PBKDF2, HKDF, ECDH or X25519 |
| [`wrapKey()`](subtle-crypto/wrapkey.md) | Exports a key, then encrypts it with another key |
| [`unwrapKey()`](subtle-crypto/unwrapkey.md) | Decrypts the result of `wrapKey()`, then imports it as a `CryptoKey` |

## Algorithms

An algorithm is written as a string (`'SHA-256'`), or as an object with a `name` (`{ name: 'AES-GCM', iv }`) that also carries the parameters the algorithm needs. Names are case-insensitive: `'aes-gcm'` is the same as `'AES-GCM'`.

| Algorithm | What it does | Used by |
| --- | --- | --- |
| `SHA-1`, `SHA-256`, `SHA-384`, `SHA-512` | Digests | `digest()`; also the `hash` parameter of HMAC, PBKDF2, HKDF, RSA and ECDSA |
| `AES-GCM` | Encrypts and detects tampering: if the data was changed, decryption fails | `encrypt()`, `decrypt()`, `wrapKey()`, `unwrapKey()` |
| `AES-CBC` | Encrypts | Same as above |
| `AES-CTR` | Encrypts; the ciphertext is as long as the plaintext | Same as above |
| `AES-KW` | Encrypts another key | `wrapKey()`, `unwrapKey()` |
| `HMAC` | Symmetric signing | `sign()`, `verify()` |
| `RSASSA-PKCS1-v1_5` | RSA PKCS#1 v1.5 asymmetric signing | `generateKey()`, `importKey()`, `exportKey()`, `wrapKey()`, `unwrapKey()`, `sign()`, `verify()` |
| `RSA-PSS` | RSA-PSS asymmetric signing | Same as above |
| `RSA-OAEP` | RSA-OAEP asymmetric encryption and key wrapping | `generateKey()`, `importKey()`, `exportKey()`, `encrypt()`, `decrypt()`, `wrapKey()`, `unwrapKey()` |
| `ECDSA` | Elliptic curve asymmetric signing (P-256, P-384, P-521) | `generateKey()`, `importKey()`, `exportKey()`, `wrapKey()`, `unwrapKey()`, `sign()`, `verify()` |
| `ECDH` | Elliptic curve key agreement (P-256, P-384, P-521) | `generateKey()`, `importKey()`, `exportKey()`, `wrapKey()`, `unwrapKey()`, `deriveBits()`, `deriveKey()` |
| `Ed25519` | Edwards-curve asymmetric signing | `generateKey()`, `importKey()`, `exportKey()`, `wrapKey()`, `unwrapKey()`, `sign()`, `verify()` |
| `X25519` | Curve25519 key agreement | `generateKey()`, `importKey()`, `exportKey()`, `wrapKey()`, `unwrapKey()`, `deriveBits()`, `deriveKey()` |
| `PBKDF2` | Derives keys from a password; deliberately slow, for storing passwords and making keys from them | `deriveBits()`, `deriveKey()` |
| `HKDF` | Derives several keys for different purposes from one random key | `deriveBits()`, `deriveKey()` |

When unsure which encryption algorithm to pick, use AES-GCM: it keeps data both unreadable and unmodified.

## Key formats

The first argument of `importKey()`, `exportKey()`, `wrapKey()` and `unwrapKey()`:

| Format | What it is |
| --- | --- |
| `'raw'` | The key's own bytes (secret keys, uncompressed EC public keys, and Ed25519 / X25519 public keys) |
| `'spki'` | DER-encoded `SubjectPublicKeyInfo` public key (RSA, EC, Ed25519, X25519) |
| `'pkcs8'` | DER-encoded `PrivateKeyInfo` private key (RSA, EC, Ed25519, X25519) |
| `'jwk'` | A JSON Web Key (JWK): a plain object supporting secret (`kty: 'oct'`), RSA (`'RSA'`), EC (`'EC'`) and OKP (`'OKP'`) keys, such as `{ kty: 'oct', k: '…', alg: 'A256GCM', ext: true, key_ops: ['encrypt', 'decrypt'] }` |

## What you get on error

The methods never throw synchronously; on error the returned `Promise` rejects. Arguments of the wrong type (a missing argument, a string where bytes are expected) give a `TypeError`; everything else is a [`DOMException`](dom-exception.md), told apart by `name`:

| `name` | When |
| --- | --- |
| `NotSupportedError` | The algorithm or format isn't supported: an unknown algorithm name, or one this method can't use |
| `SyntaxError` | Wrong usages: `sign` for an AES key, an empty array of usages |
| `InvalidAccessError` | The key can't be used this way: the usage isn't in its usages, the algorithm doesn't match, exporting a non-extractable key |
| `DataError` | The imported key data is wrong: the wrong length, JWK fields that don't match |
| `OperationError` | The operation failed: data changed or the wrong key when decrypting, a parameter with a wrong value (IV length, derived length) |

## Examples

The code below computes the SHA-256 digest of `'abc'`, then encrypts and decrypts a sentence with a newly generated AES-GCM key. It needs no UI and runs as is at the top level of `main.js`.

```js
async function main() {
  const subtle = crypto.subtle;
  const encoder = new TextEncoder();

  // 1. Digest: the result is 32 bytes, written as 64 hex characters
  const hash = await subtle.digest('SHA-256', encoder.encode('abc'));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  console.log(hex);

  // 2. Generate a key, encrypt with a random 12-byte IV
  const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode('你好'));
  console.log(sealed.byteLength);

  // 3. Decrypt with the same key and IV
  const opened = await subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
  console.log(new TextDecoder().decode(opened));
}
main();
```

**Result**: logs `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`, then `22` (6 bytes of plaintext plus a 16-byte tag), then `你好`.

## Differences from the web

The methods, parameters, result formats and error names are the same as in browsers. The differences are listed below.

| Case | Browser | Here |
| --- | --- | --- |
| `generateKey()` with RSA `publicExponent` other than `[1, 0, 1]` (65537) | Allowed | `NotSupportedError` (keys with other exponents can still be imported) |
| `generateKey()` with RSA `modulusLength` under 512 | Allowed | `NotSupportedError` for 256 to 511; `OperationError` under 256 |
| An AES-GCM `iv` shorter than 12 bytes | Allowed | `NotSupportedError` |
| An AES-GCM `tagLength` other than 128 | Allowed | `NotSupportedError` |
| An HMAC key `length` that isn't a multiple of 8 | Allowed | `NotSupportedError` |

## See also

- [`CryptoKey`](crypto-key.md): the keys used in operations
- [`crypto`](crypto.md): random numbers, for IVs and salts
- [`TextEncoder`](text-encoder.md), [`TextDecoder`](text-decoder.md): converting between text and bytes
- [`DOMException`](dom-exception.md): the error object on failure
