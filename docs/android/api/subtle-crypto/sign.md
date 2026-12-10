---
type: reference
web: SubtleCrypto.sign()
---

# `SubtleCrypto`：`sign()` 方法

**`sign()`** 方法用一个 HMAC 密钥给一段数据算签名。拿着同一个密钥的人能用 [`verify()`](verify.md) 核对数据没有被改过、确实来自有这个密钥的人；没有密钥的人造不出对得上的签名。

## 语法

```
sign(algorithm, key, data)
```

### 参数

**`algorithm`**

`'HMAC'`，或者 `{ name: 'HMAC' }`。用哪个摘要算法由密钥决定。

**`key`**

HMAC 的 [`CryptoKey`](../crypto-key.md)，用途里要有 `'sign'`。

**`data`**

要签名的数据：`ArrayBuffer`、类型数组或 `DataView`，可以是空的。字节在调用的那一刻复制。

### 返回值

`Promise`，完成时得到签名，一个 `ArrayBuffer`。长度是密钥的摘要算法的长度：SHA-1 是 20 字节，SHA-256 是 32 字节，SHA-384 是 48 字节，SHA-512 是 64 字节。同一个密钥、同一段数据，签名每次都一样。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`InvalidAccessError`**

- 密钥不是 HMAC 的：`the key is an AES-GCM key and cannot be used with HMAC`
- 密钥的用途里没有 `'sign'`：`the key's usages do not include "sign"`

**`NotSupportedError`**

算法不是 HMAC，例如 `'ECDSA'`：`the algorithm "ECDSA" is not supported for sign`。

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

| 情况 | 浏览器 | 这里 |
| --- | --- | --- |
| 算法 RSASSA-PKCS1-v1_5、RSA-PSS、ECDSA、Ed25519 | 有 | `NotSupportedError` |

## 参见

- [`verify()`](verify.md)
- [`generateKey()`](generatekey.md)、[`importKey()`](importkey.md)：得到 HMAC 密钥
