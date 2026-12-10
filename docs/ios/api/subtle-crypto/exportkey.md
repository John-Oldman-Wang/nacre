---
type: reference
web: SubtleCrypto.exportKey()
---

# `SubtleCrypto`：`exportKey()` 方法

**`exportKey()`** 方法把一个 [`CryptoKey`](../crypto-key.md) 导出成字节或 JWK 对象，用来保存或交给别人。只有生成或导入时 `extractable` 是 `true` 的密钥能导出。

## 语法

```
exportKey(format, key)
```

### 参数

**`format`**

`'raw'` 或 `'jwk'`。

**`key`**

要导出的 AES 或 HMAC 密钥，`extractable` 是 `true`。

### 返回值

`Promise`，完成时得到：

- `'raw'`：密钥的字节，一个新的 `ArrayBuffer`
- `'jwk'`：一个普通对象，键按字母顺序排列：`alg`、`ext`（就是 `key.extractable`）、`k`（base64url 写的密钥字节）、`key_ops`（就是 `key.usages`）、`kty`（总是 `'oct'`）。`alg` 是 `'A128GCM'`、`'A256CBC'`、`'A192KW'` 这样的「A + 位数 + 模式」，HMAC 是 `'HS1'`、`'HS256'`、`'HS384'`、`'HS512'`

导出的 JWK 再用 [`importKey()`](importkey.md) 导入，得到一样的密钥。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`InvalidAccessError`**

密钥不可导出：`the key is not extractable`。

**`NotSupportedError`**

- PBKDF2、HKDF 的密钥：`a PBKDF2 key cannot be exported`
- 格式是 `'spki'` 或 `'pkcs8'`：`an AES-GCM key can only be exported as raw or jwk`

**`TypeError`**

- `key` 不是 `CryptoKey`：`key must be a CryptoKey`
- 格式不是那四个名字之一：`"pem" is not a key format; expected one of: raw, spki, pkcs8, jwk`

## 示例

```js
async function main() {
  const bytes = new Uint8Array(16).fill(0x0b);
  const key = await crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, true, ['verify', 'sign']);
  console.log(JSON.stringify(await crypto.subtle.exportKey('jwk', key)));
  console.log((await crypto.subtle.exportKey('raw', key)).byteLength);
}
main();
```

**结果**：依次输出 `{"alg":"HS256","ext":true,"k":"CwsLCwsLCwsLCwsLCwsLCw","key_ops":["sign","verify"],"kty":"oct"}`、`16`。`key_ops` 按 `sign`、`verify` 的固定顺序排，和导入时写的顺序无关。

## 和 Web 的差别

| 情况 | 浏览器 | 这里 |
| --- | --- | --- |
| 格式 `'spki'`、`'pkcs8'` | 有 | `NotSupportedError` |

## 参见

- [`importKey()`](importkey.md)
- [`wrapKey()`](wrapkey.md)：导出的同时加密
- [`extractable`](../crypto-key/extractable.md)
