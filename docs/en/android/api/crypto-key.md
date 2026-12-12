---
type: reference
web: CryptoKey
---

# `CryptoKey`

**`CryptoKey`** represents a key used by [`crypto.subtle`](crypto/subtle.md). It holds the key bytes, but JS can't read them: it can only read the key's algorithm, whether it can be exported, and what it can be used for.

Keys are created by the methods of [`SubtleCrypto`](subtle-crypto.md): [`generateKey()`](subtle-crypto/generatekey.md) generates a random one, [`importKey()`](subtle-crypto/importkey.md) imports one from bytes or a JWK, [`deriveKey()`](subtle-crypto/derivekey.md) derives one from another key, and [`unwrapKey()`](subtle-crypto/unwrapkey.md) opens a wrapped one. Only keys whose `extractable` is `true` give up their bytes through [`exportKey()`](subtle-crypto/exportkey.md).

A key's properties don't change after it is created. Each method only accepts a key whose algorithm matches and whose usages include the operation.

A `CryptoKey` can be copied with [`structuredClone()`](web-globals/structuredclone.md): the result is a new `CryptoKey` with the same properties and key bytes; a non-extractable key stays non-extractable.

**Inheritance**: `CryptoKey`

## Constructor

It can't be created with `new`: `new CryptoKey()` throws `TypeError: Illegal constructor`.

## Instance properties

| Property | Description |
| --- | --- |
| [`type`](crypto-key/type.md) <small>Read-only</small> | The kind of key: `'secret'`, `'public'` or `'private'` |
| [`extractable`](crypto-key/extractable.md) <small>Read-only</small> | Whether the key can be exported |
| [`algorithm`](crypto-key/algorithm.md) <small>Read-only</small> | The algorithm and its parameters, such as `{ name: 'AES-GCM', length: 256 }` |
| [`usages`](crypto-key/usages.md) <small>Read-only</small> | What the key can be used for, such as `['encrypt', 'decrypt']` |

## Examples

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['verify', 'sign']);
  console.log(key instanceof CryptoKey, key.type, key.extractable);
  console.log(JSON.stringify(key.algorithm), key.usages.join(','));
}
main();
```

**Result**: logs `true secret false`, then `{"name":"HMAC","hash":{"name":"SHA-256"},"length":512} sign,verify`.

## Differences from the web

Same as the web.

## See also

- [`SubtleCrypto`](subtle-crypto.md): the methods that create and use keys
