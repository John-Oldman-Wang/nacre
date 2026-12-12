---
type: reference
web: SubtleCrypto.sign()
---

# `SubtleCrypto`：`sign()` 方法

**`sign()`** 方法用 HMAC、RSA（RSASSA-PKCS1-v1_5、RSA-PSS）、ECDSA 或 Ed25519 密钥给一段数据算签名。拿着对应验证密钥的人能用 [`verify()`](verify.md) 核对数据没有被改过、确实来自有这个密钥的人；没有签名密钥的人造不出对得上的签名。

## 语法

```
sign(algorithm, key, data)
```

### 参数

**`algorithm`**

签名算法和它的参数：

- **HMAC**：`'HMAC'`，或者 `{ name: 'HMAC' }`。摘要算法由密钥决定
- **RSASSA-PKCS1-v1_5**：`'RSASSA-PKCS1-v1_5'`，或者 `{ name: 'RSASSA-PKCS1-v1_5' }`。摘要算法由密钥决定
- **RSA-PSS**：`{ name: 'RSA-PSS', saltLength }`，`saltLength` 是随机盐的字节数（非负整数，常用与摘要相同长度如 32）。摘要算法由密钥决定
- **ECDSA**：`{ name: 'ECDSA', hash }`，`hash` 是摘要算法（`'SHA-1'`、`'SHA-256'`、`'SHA-384'`、`'SHA-512'` 之一，可与曲线独立）
- **Ed25519**：`'Ed25519'`，或者 `{ name: 'Ed25519' }`

**`key`**

用来签名的 [`CryptoKey`](../crypto-key.md)（HMAC 密钥，或 RSA / ECDSA / Ed25519 私钥），用途里要有 `'sign'`，算法要和 `algorithm` 相同。

**`data`**

要签名的数据：`ArrayBuffer`、类型数组或 `DataView`，可以是空的。字节在调用的那一刻复制。

### 返回值

`Promise`，完成时得到签名，一个 `ArrayBuffer`：

- **HMAC**：长度是密钥的摘要算法的长度（SHA-1 是 20 字节，SHA-256 是 32 字节，SHA-384 是 48 字节，SHA-512 是 64 字节）。同一个密钥、同一段数据，签名每次都一样
- **RSASSA-PKCS1-v1_5、RSA-PSS**：长度等于 RSA 模长的字节数（2048 位密钥是 256 字节）。RSA-PSS 因为含随机盐，每次签名不同
- **ECDSA**：IEEE P1363 裸格式 `r || s`（不是 ASN.1 DER），长度是两倍坐标字节数（P-256 是 64 字节，P-384 是 96 字节，P-521 是 132 字节），每次签名随机
- **Ed25519**：64 字节

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`InvalidAccessError`**

- 密钥算法不对，或者用了非对称公钥而不是私钥：`the key is an AES-GCM key and cannot be used with HMAC`、`a private key is required to sign`、`ECDSA sign requires a private key`、`Ed25519 sign requires a private key`
- 密钥的用途里没有 `'sign'`：`the key's usages do not include "sign"`

**`OperationError`**

- RSA 模长对于所选摘要或 `saltLength` 太小：`the RSA modulus is too small for this hash`、`saltLength is too large for this key`

**`NotSupportedError`**

算法不支持，例如 `'Ed448'`：`the algorithm "Ed448" is not supported for sign`。

**`TypeError`**

- `data` 不是字节：`data must be an ArrayBuffer, a typed array or a DataView`
- `key` 不是 `CryptoKey`：`key must be a CryptoKey`

## 示例

```js
async function main() {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode('Jefe'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode('what do ya want for nothing?'));
  console.log(Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join(''));
}
main();
```

**结果**：输出 `5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`verify()`](verify.md)
- [`generateKey()`](generatekey.md)、[`importKey()`](importkey.md)：得到 HMAC 密钥
