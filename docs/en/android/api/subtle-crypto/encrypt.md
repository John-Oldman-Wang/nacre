---
type: reference
web: SubtleCrypto.encrypt()
---

# `SubtleCrypto`: `encrypt()` method

The **`encrypt()`** method encrypts some data with an AES or RSA-OAEP key.

## Syntax

```
encrypt(algorithm, key, data)
```

### Parameters

**`algorithm`**

The algorithm and its parameters, an object. Four algorithms:

- **AES-GCM**: `{ name: 'AES-GCM', iv, additionalData, tagLength }`
- **AES-CBC**: `{ name: 'AES-CBC', iv }`
- **AES-CTR**: `{ name: 'AES-CTR', counter, length }`
- **RSA-OAEP**: `{ name: 'RSA-OAEP', label }` (or `{ name: 'RSA-OAEP' }` / `'RSA-OAEP'`)

**`algorithm.iv`** (AES-GCM, AES-CBC)

The initialization vector (IV), as bytes. Every piece of data encrypted with the same key needs a different IV; generate it with `crypto.getRandomValues()`. The IV isn't secret: store it with the ciphertext, since decryption needs the same one. An AES-GCM IV is at least 12 bytes, and exactly 12 is recommended; an AES-CBC IV is exactly 16 bytes.

**`algorithm.additionalData`** (AES-GCM, optional)

Additional data, as bytes. It isn't encrypted but is covered by the check: if decryption is given different additional data than encryption was, decryption fails. Use it to tie a ciphertext to its context, such as a record's ID. Leaving it out is the same as empty.

**`algorithm.tagLength`** (AES-GCM, optional)

The length of the authentication tag, in bits. It can only be 128, which is also the default.

**`algorithm.counter`** (AES-CTR)

The initial counter block, exactly 16 bytes. As with an IV, each piece of data under the same key needs counters that don't overlap.

**`algorithm.length`** (AES-CTR)

How many bits of the counter block count up (the low end), 1 to 128. The other bits stay fixed. When the data has more blocks (16 bytes each) than 2 to the power of `length`, the counter would repeat, and the call is rejected.

**`algorithm.label`** (RSA-OAEP, optional)

Label bytes (`ArrayBuffer`, typed array or `DataView`). They aren't encrypted but are integrity-checked, so decryption must provide the exact same label; omitting it is the same as empty.

**`key`**

The [`CryptoKey`](../crypto-key.md) to encrypt with: its algorithm must be the same as `algorithm.name`, and its usages must include `'encrypt'`; RSA-OAEP requires a public key.

**`data`**

The data to encrypt: an `ArrayBuffer`, a typed array or a `DataView`; it can be empty. The bytes are copied at the moment of the call.

### Return value

A `Promise` that resolves with the ciphertext, an `ArrayBuffer`:

- AES-GCM: the plaintext's length plus 16 bytes; the last 16 bytes are the tag.
- AES-CBC: the plaintext padded with PKCS#7 to a multiple of 16 bytes, by at least 1 byte and at most 16.
- AES-CTR: as long as the plaintext.
- RSA-OAEP: the RSA modulus size in bytes (256 bytes for a 2048-bit key); plaintext length is limited to `k - 2 * hLen - 2` bytes (for example, up to 190 bytes for 2048-bit SHA-256).

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`TypeError`**

- A required parameter is missing, for example no `iv`: `AES-GCM: the "iv" member is required`
- `iv`, `counter` or `data` isn't bytes: `AES-GCM: "iv" must be an ArrayBuffer, a typed array or a DataView`
- `tagLength` or `length` isn't a number from 0 to 255: `AES-CTR: "length" must be between 0 and 255, got 256`
- `key` isn't a `CryptoKey`: `key must be a CryptoKey`

**`InvalidAccessError`**

- The key's algorithm differs from `algorithm.name`: `the key is an AES-CBC key and cannot be used with AES-GCM`
- The key's usages don't include `'encrypt'`: `the key's usages do not include "encrypt"`
- A private key passed for RSA-OAEP: `RSA-OAEP encrypt requires a public key`

**`OperationError`**

- An AES-CBC IV that isn't 16 bytes: `an AES-CBC IV is 16 bytes, not 15`
- An AES-CTR counter that isn't 16 bytes: `an AES-CTR counter is 16 bytes, not 15`
- An AES-CTR `length` of 0 or more than 128: `the AES-CTR length must be between 1 and 128`
- AES-CTR data so long the counter would repeat: `the data is too long for a 1-bit counter: the counter would repeat`
- An AES-GCM `tagLength` that isn't one of 32, 64, 96, 104, 112, 120, 128: `tagLength must be one of 32, 64, 96, 104, 112, 120, 128`
- RSA-OAEP plaintext too long: `the data is too long for RSA-OAEP with this key and hash`

**`NotSupportedError`**

- An AES-GCM IV shorter than 12 bytes: `an AES-GCM IV must be at least 12 bytes`
- An AES-GCM `tagLength` that is a valid value other than 128: `only 128-bit AES-GCM tags are supported`
- An unsupported algorithm: `the algorithm "AES-KW" is not supported for encrypt`

## Examples

### Encrypting a sentence with AES-GCM

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode('hello');
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  console.log(data.byteLength, sealed.byteLength);
}
main();
```

**Result**: logs `5 21`. The ciphertext is 16 bytes longer than the plaintext: the tag. The ciphertext differs on every run, because the key and the IV are random.

### Tying a ciphertext to its context with additional data

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const params = { name: 'AES-GCM', iv, additionalData: encoder.encode('record-42') };
  const sealed = await crypto.subtle.encrypt(params, key, encoder.encode('secret'));
  try {
    await crypto.subtle.decrypt({ ...params, additionalData: encoder.encode('record-43') }, key, sealed);
  } catch (err) {
    console.log(/** @type {DOMException} */ (err).name);
  }
}
main();
```

**Result**: logs `OperationError`. The additional data doesn't match, so decryption fails.

## Differences from the web

| Case | Browser | Here |
| --- | --- | --- |
| An AES-GCM `iv` shorter than 12 bytes | Allowed | `NotSupportedError` |
| An AES-GCM `tagLength` other than 128 | Allowed | `NotSupportedError` |

## See also

- [`decrypt()`](decrypt.md)
- [`generateKey()`](generatekey.md), [`importKey()`](importkey.md): getting a key to encrypt with
- [`getRandomValues()`](../crypto/getrandomvalues.md): generating an IV
