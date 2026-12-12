---
type: reference
web: CryptoKey.algorithm
---

# `CryptoKey`：`algorithm` 属性

**`algorithm`** 属性是密钥的算法和它的参数。

## 值

一个普通对象。可读：是；可写：否，给它赋值抛 `TypeError`。每次读得到的是同一个对象；改这个对象的内容不影响密钥。

| 密钥 | 值 |
| --- | --- |
| AES | `{ name, length }`：`name` 是 `'AES-GCM'`、`'AES-CBC'`、`'AES-CTR'`、`'AES-KW'`，`length` 是 128、192、256（位） |
| HMAC | `{ name: 'HMAC', hash: { name }, length }`：`hash.name` 是摘要算法，`length` 是密钥的长度（位） |
| RSA | `{ name, modulusLength, publicExponent, hash: { name } }`：`name` 是 `'RSASSA-PKCS1-v1_5'`、`'RSA-PSS'` 或 `'RSA-OAEP'`，`publicExponent` 是 `Uint8Array`（如 65537 为 `Uint8Array([1, 0, 1])`） |
| EC | `{ name, namedCurve }`：`name` 是 `'ECDSA'` 或 `'ECDH'`，`namedCurve` 是 `'P-256'`、`'P-384'` 或 `'P-521'` |
| Ed25519、X25519 | `{ name: 'Ed25519' }`、`{ name: 'X25519' }` |
| PBKDF2、HKDF | `{ name: 'PBKDF2' }`、`{ name: 'HKDF' }` |

`name` 总是标准的写法：创建时写 `'aes-gcm'`，这里读到的是 `'AES-GCM'`。

## 示例

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'hmac', hash: 'sha-384' }, false, ['sign']);
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**结果**：输出 `{"name":"HMAC","hash":{"name":"SHA-384"},"length":1024}`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`CryptoKey`](../crypto-key.md)
