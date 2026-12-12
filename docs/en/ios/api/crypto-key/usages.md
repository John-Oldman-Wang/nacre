---
type: reference
web: CryptoKey.usages
---

# `CryptoKey`: `usages` property

The **`usages`** property is what the key can be used for.

## Value

An array of strings. Readable: yes; writable: no, assigning to it throws `TypeError`. Every read gives the same array; changing it doesn't change what the key can do.

Each entry is one of the following, in this order, each name at most once, whatever the order and repeats given at creation:

| Usage | Operation allowed |
| --- | --- |
| `'encrypt'` | [`encrypt()`](../subtle-crypto/encrypt.md) |
| `'decrypt'` | [`decrypt()`](../subtle-crypto/decrypt.md) |
| `'sign'` | [`sign()`](../subtle-crypto/sign.md) |
| `'verify'` | [`verify()`](../subtle-crypto/verify.md) |
| `'deriveKey'` | [`deriveKey()`](../subtle-crypto/derivekey.md) |
| `'deriveBits'` | [`deriveBits()`](../subtle-crypto/derivebits.md) |
| `'wrapKey'` | Being the `wrappingKey` of [`wrapKey()`](../subtle-crypto/wrapkey.md) |
| `'unwrapKey'` | Being the `unwrappingKey` of [`unwrapKey()`](../subtle-crypto/unwrapkey.md) |

An operation not in the usages rejects with `InvalidAccessError`, for example `the key's usages do not include "decrypt"`.

## Examples

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['decrypt', 'encrypt', 'decrypt']);
  console.log(key.usages.join(','));
}
main();
```

**Result**: logs `encrypt,decrypt`.

## Differences from the web

Same as the web.

## See also

- [`CryptoKey`](../crypto-key.md)
