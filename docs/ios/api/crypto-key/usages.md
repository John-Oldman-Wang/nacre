---
type: reference
web: CryptoKey.usages
---

# `CryptoKey`：`usages` 属性

**`usages`** 属性是密钥能用来做什么。

## 值

字符串数组。可读：是；可写：否，给它赋值抛 `TypeError`。每次读得到的是同一个数组；改这个数组不改变密钥能做什么。

每一项是下面之一，按这个顺序排列，每个名字只出现一次，和创建时写的顺序、重复无关：

| 用途 | 允许的操作 |
| --- | --- |
| `'encrypt'` | [`encrypt()`](../subtle-crypto/encrypt.md) |
| `'decrypt'` | [`decrypt()`](../subtle-crypto/decrypt.md) |
| `'sign'` | [`sign()`](../subtle-crypto/sign.md) |
| `'verify'` | [`verify()`](../subtle-crypto/verify.md) |
| `'deriveKey'` | [`deriveKey()`](../subtle-crypto/derivekey.md) |
| `'deriveBits'` | [`deriveBits()`](../subtle-crypto/derivebits.md) |
| `'wrapKey'` | 作为 [`wrapKey()`](../subtle-crypto/wrapkey.md) 的 `wrappingKey` |
| `'unwrapKey'` | 作为 [`unwrapKey()`](../subtle-crypto/unwrapkey.md) 的 `unwrappingKey` |

用途里没有的操作被拒绝成 `InvalidAccessError`，例如 `the key's usages do not include "decrypt"`。

## 示例

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['decrypt', 'encrypt', 'decrypt']);
  console.log(key.usages.join(','));
}
main();
```

**结果**：输出 `encrypt,decrypt`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`CryptoKey`](../crypto-key.md)
