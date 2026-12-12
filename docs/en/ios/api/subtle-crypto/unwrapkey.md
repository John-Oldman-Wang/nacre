---
type: reference
web: SubtleCrypto.unwrapKey()
---

# `SubtleCrypto`: `unwrapKey()` method

The **`unwrapKey()`** method decrypts a key produced by [`wrapKey()`](wrapkey.md) and imports it as a [`CryptoKey`](../crypto-key.md), in one step.

## Syntax

```
unwrapKey(format, wrappedKey, unwrappingKey, unwrapAlgorithm, unwrappedKeyAlgorithm, extractable, keyUsages)
```

### Parameters

**`format`**

The format used when wrapping: `'raw'`, `'spki'`, `'pkcs8'` or `'jwk'`.

**`wrappedKey`**

The result of `wrapKey()`: an `ArrayBuffer`, a typed array or a `DataView`.

**`unwrappingKey`**

The key to decrypt with; its usages must include `'unwrapKey'` and its algorithm must be the same as `unwrapAlgorithm` (RSA-OAEP requires a private key).

**`unwrapAlgorithm`**

The algorithm and parameters used when wrapping, the same as the `wrapAlgorithm` of [`wrapKey()`](wrapkey.md#parameters):

- **AES-KW**: `'AES-KW'`. Made for encrypting keys; the result is 8 bytes longer than the original. It only wraps keys in the `'raw'` format that are at least 16 bytes long and a multiple of 8 bytes (all AES keys are)
- **AES-GCM**, **AES-CBC**, **AES-CTR**: the same parameters as for [`encrypt()`](encrypt.md#parameters). Any format works; with `'jwk'`, the JWK's JSON text (UTF-8) is what gets encrypted
- **RSA-OAEP**: `{ name: 'RSA-OAEP', label }` or `'RSA-OAEP'`. `label` must match what was used when wrapping

**`unwrappedKeyAlgorithm`**, **`extractable`**, **`keyUsages`**

How the unwrapped key is imported: the same as the last three arguments of [`importKey()`](importkey.md#parameters).

### Return value

A `Promise` that resolves with the unwrapped [`CryptoKey`](../crypto-key.md).

### Exceptions

The returned `Promise` rejects in these cases; the method itself never throws synchronously:

**`OperationError`**

- The ciphertext was changed, or `unwrappingKey` is wrong: `the operation failed` for AES-KW and AES-GCM
- An AES-KW `wrappedKey` shorter than 24 bytes or not a multiple of 8: `the data is not something AES-KW wrapped`
- Otherwise the same as for [`decrypt()`](decrypt.md#exceptions)

**`DataError`**

- With `'jwk'`, the decrypted bytes aren't JSON: `the unwrapped key is not JSON`
- They are JSON but not an object, such as a number: `the unwrapped key is not a JSON object`
- The object or array has no `kty`: `the unwrapped JWK has no kty`
- Importing the unwrapped key fails, the same as for [`importKey()`](importkey.md#exceptions)

**`InvalidAccessError`**

- The usages of `unwrappingKey` don't include `'unwrapKey'`: `the key's usages do not include "unwrapKey"`
- The algorithm of `unwrappingKey` differs from `unwrapAlgorithm`: `the key is an AES-GCM key and cannot be used with AES-KW`

**`SyntaxError`**, **`NotSupportedError`**, **`TypeError`**

The same as for [`importKey()`](importkey.md#exceptions) and [`decrypt()`](decrypt.md#exceptions). A missing argument: `SubtleCrypto.unwrapKey: 7 arguments required, but only 6 present`.

## Examples

```js
async function main() {
  const kek = await crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const wrapped = await crypto.subtle.wrapKey('raw', key, kek, 'AES-KW');

  const again = await crypto.subtle.unwrapKey('raw', wrapped, kek, 'AES-KW', 'AES-GCM', false, ['decrypt']);
  console.log(JSON.stringify(again.algorithm), again.extractable, again.usages.join(','));
}
main();
```

**Result**: logs `{"name":"AES-GCM","length":256} false decrypt`. Data encrypted with `key` can be decrypted with the unwrapped key.

## Differences from the web

The same as for [`wrapKey()`](wrapkey.md#differences-from-the-web).

## See also

- [`wrapKey()`](wrapkey.md)
- [`importKey()`](importkey.md)
