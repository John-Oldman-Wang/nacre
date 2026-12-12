---
type: reference
web: CryptoKey.type
---

# `CryptoKey`：`type` 属性

**`type`** 属性是密钥的种类。

## 值

字符串。可读：是；可写：否，给它赋值抛 `TypeError`。

- `'secret'`：对称密钥（AES、HMAC、PBKDF2、HKDF），加密和解密、签名和验证用的是同一个。
- `'public'`：非对称密钥对的公钥（RSA、EC、Ed25519、X25519），用来加密、验证签名、包装密钥，或者作为 `ECDH` / `X25519` 协商时的对方公钥。
- `'private'`：非对称密钥对的私钥（RSA、EC、Ed25519、X25519），用来解密、签名、解开密钥或派生秘密。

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
