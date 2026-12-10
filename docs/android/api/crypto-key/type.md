---
type: reference
web: CryptoKey.type
---

# `CryptoKey`：`type` 属性

**`type`** 属性是密钥的种类。

## 值

字符串。可读：是；可写：否，给它赋值抛 `TypeError`。

`crypto.subtle` 现在的算法（AES、HMAC、PBKDF2、HKDF）都只有一个密钥，加密和解密、签名和验证用的是同一个，所以总是 `'secret'`。

## 示例

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt']);
  console.log(key.type);
}
main();
```

**结果**：输出 `secret`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`CryptoKey`](../crypto-key.md)
