---
type: reference
web: CryptoKey.extractable
---

# `CryptoKey`：`extractable` 属性

**`extractable`** 属性表示能不能用 [`exportKey()`](../subtle-crypto/exportkey.md) 和 [`wrapKey()`](../subtle-crypto/wrapkey.md) 拿到密钥的字节。

## 值

布尔值。可读：是；可写：否，给它赋值抛 `TypeError`。由创建密钥时的 `extractable` 参数决定，之后不变。

- `true`：可以导出。
- `false`：不能导出，`exportKey()` 和 `wrapKey()` 被拒绝成 `InvalidAccessError`（`the key is not extractable`）。密钥照常能用来加密、签名、推导。

PBKDF2 和 HKDF 的密钥总是 `false`。

## 示例

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
  console.log(key.extractable);
  try {
    await crypto.subtle.exportKey('raw', key);
  } catch (err) {
    console.log(/** @type {DOMException} */ (err).name);
  }
}
main();
```

**结果**：依次输出 `false`、`InvalidAccessError`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`CryptoKey`](../crypto-key.md)
