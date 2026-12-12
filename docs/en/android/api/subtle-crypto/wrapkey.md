---
type: reference
web: SubtleCrypto.wrapKey()
---

# `SubtleCrypto`: `wrapKey()` method

The **`wrapKey()`** method exports a key and encrypts it with another key, in one step. The encrypted key can safely be stored or sent; when it's needed, [`unwrapKey()`](unwrapkey.md) opens it.

## Syntax

```
wrapKey(format, key, wrappingKey, wrapAlgorithm)
```

### Parameters

**`format`**

The format `key` is exported in first: `'raw'`, `'spki'`, `'pkcs8'` or `'jwk'`, as for [`exportKey()`](exportkey.md).

**`key`**

The key to wrap; its `extractable` must be `true`.

**`wrappingKey`**

The key to encrypt with; its usages must include `'wrapKey'` and its algorithm must be the same as `wrapAlgorithm` (RSA-OAEP requires a public key).

**`wrapAlgorithm`**

The encryption algorithm:

- **AES-KW**: `'AES-KW'`. Made for encrypting keys; the result is 8 bytes longer than the original. It only wraps keys in the `'raw'` format that are at least 16 bytes long and a multiple of 8 bytes (all AES keys are)
- **AES-GCM**, **AES-CBC**, **AES-CTR**: the same parameters as for [`encrypt()`](encrypt.md#parameters). Any format works; with `'jwk'`, the JWK's JSON text (UTF-8) is what gets encrypted
- **RSA-OAEP**: `{ name: 'RSA-OAEP', label }` or `'RSA-OAEP'`. The exported bytes must fit within the RSA-OAEP plaintext limit (the same as for [`encrypt()`](encrypt.md#parameters))

### Return value

A `Promise` that resolves with the encrypted key, an `ArrayBuffer`.

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`InvalidAccessError`**

- `key` isn't extractable: `the key is not extractable`
- The usages of `wrappingKey` don't include `'wrapKey'`: `the key's usages do not include "wrapKey"`
- The algorithm of `wrappingKey` differs from `wrapAlgorithm`: `the key is an AES-GCM key and cannot be used with AES-KW`

**`OperationError`**

- AES-KW given fewer than 16 bytes, or not a multiple of 8: `AES-KW wraps at least 16 bytes, in multiples of 8; the key is 20 bytes`
- Otherwise the same as for [`encrypt()`](encrypt.md#exceptions)

**`NotSupportedError`**, **`TypeError`**

The same as for [`exportKey()`](exportkey.md#exceptions) and [`encrypt()`](encrypt.md#exceptions).

## Examples

```js
async function main() {
  const kek = await crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const wrapped = await crypto.subtle.wrapKey('raw', key, kek, 'AES-KW');
  console.log(wrapped.byteLength);
}
main();
```

**Result**: logs `40`: a 32-byte key grows by 8 bytes when wrapped.

## Differences from the web

Same as the web.

## See also

- [`unwrapKey()`](unwrapkey.md)
- [`exportKey()`](exportkey.md)
