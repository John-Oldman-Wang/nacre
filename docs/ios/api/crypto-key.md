---
type: reference
web: CryptoKey
---

# `CryptoKey`

**`CryptoKey`** 表示 [`crypto.subtle`](crypto/subtle.md) 用的一个密钥。它带着密钥的字节，但 JS 读不到这些字节：只能读到它是什么算法、能不能导出、能用来做什么。

密钥由 [`SubtleCrypto`](subtle-crypto.md) 的方法创建：[`generateKey()`](subtle-crypto/generatekey.md) 随机生成，[`importKey()`](subtle-crypto/importkey.md) 从字节或 JWK 导入，[`deriveKey()`](subtle-crypto/derivekey.md) 从别的密钥推出，[`unwrapKey()`](subtle-crypto/unwrapkey.md) 解开包装过的密钥。只有 `extractable` 是 `true` 的密钥能用 [`exportKey()`](subtle-crypto/exportkey.md) 拿到字节。

密钥的属性创建之后不变。每个方法只接受算法对得上、用途里有这个操作的密钥。

`CryptoKey` 能用 [`structuredClone()`](web-globals/structuredclone.md) 复制：得到一个新的 `CryptoKey`，属性和密钥的字节都相同，不可导出的复制出来还是不可导出。

**继承关系**：`CryptoKey`

## 构造函数

不能用 `new` 创建：`new CryptoKey()` 抛 `TypeError: Illegal constructor`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`type`](crypto-key/type.md) <small>只读</small> | 密钥的种类：`'secret'`、`'public'` 或 `'private'` |
| [`extractable`](crypto-key/extractable.md) <small>只读</small> | 能不能导出 |
| [`algorithm`](crypto-key/algorithm.md) <small>只读</small> | 算法和它的参数，比如 `{ name: 'AES-GCM', length: 256 }` |
| [`usages`](crypto-key/usages.md) <small>只读</small> | 能用来做什么，比如 `['encrypt', 'decrypt']` |

## 示例

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['verify', 'sign']);
  console.log(key instanceof CryptoKey, key.type, key.extractable);
  console.log(JSON.stringify(key.algorithm), key.usages.join(','));
}
main();
```

**结果**：依次输出 `true secret false`、`{"name":"HMAC","hash":{"name":"SHA-256"},"length":512} sign,verify`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`SubtleCrypto`](subtle-crypto.md)：创建和使用密钥的方法
