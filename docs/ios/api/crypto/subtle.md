---
type: reference
web: Crypto.subtle
---

# `Crypto`：`subtle` 属性

**`subtle`** 属性是 [`SubtleCrypto`](../subtle-crypto.md) 的唯一实例：算摘要、加密和解密、签名、推导密钥的入口。

## 值

一个 `SubtleCrypto`。可读：是；可写：否。每次读都是同一个对象，App 启动时就有。

## 示例

```js
async function main() {
  console.log(crypto.subtle === crypto.subtle, crypto.subtle instanceof SubtleCrypto);
  const hash = await crypto.subtle.digest('SHA-1', new Uint8Array(0));
  console.log(hash.byteLength);
}
main();
```

**结果**：依次输出 `true true`、`20`。

## 和 Web 的差别

支持的算法比浏览器少，见 [`SubtleCrypto`](../subtle-crypto.md#和-web-的差别)。

## 参见

- [`SubtleCrypto`](../subtle-crypto.md)
- [`CryptoKey`](../crypto-key.md)
