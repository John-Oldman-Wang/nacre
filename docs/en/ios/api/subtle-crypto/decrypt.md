---
type: reference
web: SubtleCrypto.decrypt()
---

# `SubtleCrypto`: `decrypt()` method

The **`decrypt()`** method decrypts a ciphertext produced by [`encrypt()`](encrypt.md).

## Syntax

```
decrypt(algorithm, key, data)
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

Label bytes. Must match the label used during encryption; omitting it is the same as empty.

Every part of `algorithm` must be the same as when encrypting: the same IV or counter, the same additional data or label.

**`key`**

The key used to encrypt (or another [`CryptoKey`](../crypto-key.md) with the same bytes), or the matching private key for RSA-OAEP: its algorithm must be the same as `algorithm.name`, and its usages must include `'decrypt'`.

**`data`**

The ciphertext: an `ArrayBuffer`, a typed array or a `DataView`. An AES-GCM ciphertext carries its 16-byte tag at the end. The bytes are copied at the moment of the call.

### Return value

A `Promise` that resolves with the plaintext, an `ArrayBuffer`. AES-CBC padding has been removed.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`OperationError`**

- AES-GCM: the ciphertext, IV or additional data differs in any way from encryption, or the key is wrong: `the operation failed`. You never get a wrong plaintext
- RSA-OAEP: wrong ciphertext, length, `label` or private key: `the operation failed`
- AES-GCM: a ciphertext shorter than 16 bytes: `the AES-GCM ciphertext is shorter than its tag`
- AES-CBC: a ciphertext length of 0 or not a multiple of 16: `AES-CBC ciphertext is a whole number of 16-byte blocks`
- AES-CBC: the decrypted padding is wrong, usually because of the wrong key or IV: `the AES-CBC padding is not valid`
- Wrong parameter values, the same as for [`encrypt()`](encrypt.md#exceptions)

AES-CBC and AES-CTR don't check whether the data was changed: with the wrong key or ciphertext, AES-CTR still returns some bytes, and AES-CBC usually fails because the padding is wrong, but not always. To detect tampering, use AES-GCM, or sign separately with [`sign()`](sign.md).

**`TypeError`**, **`InvalidAccessError`**, **`NotSupportedError`**

The same as for [`encrypt()`](encrypt.md#exceptions), except that the usage needed is `'decrypt'`: `the key's usages do not include "decrypt"`; passing a public key to RSA-OAEP also rejects with `InvalidAccessError`: `RSA-OAEP decrypt requires a private key`.

## Examples

### Encrypting and decrypting

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-CBC', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(16));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, new TextEncoder().encode('hello'));
  const opened = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, sealed);
  console.log(sealed.byteLength, new TextDecoder().decode(opened));
}
main();
```

**Result**: logs `16 hello`. The 5-byte plaintext is padded to 16 bytes.

### Detecting a modified ciphertext

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode('pay 10')));
  sealed[0] ^= 1;
  try {
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
  } catch (err) {
    console.log(/** @type {DOMException} */ (err).name);
  }
}
main();
```

**Result**: logs `OperationError`.

## Differences from the web

The same as for [`encrypt()`](encrypt.md#differences-from-the-web).

## See also

- [`encrypt()`](encrypt.md)
