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

`'raw'`、`'spki'`、`'pkcs8'` 或 `'jwk'`。

**`key`**

要导出的密钥（AES、HMAC、RSA、EC、Ed25519 或 X25519），`extractable` 是 `true`。

### 返回值

`Promise`，完成时得到：

- `'raw'`：密钥的字节，一个新的 `ArrayBuffer`（支持对称密钥、EC 公钥，以及 Ed25519 / X25519 公钥）
- `'spki'`：DER 编码的 `SubjectPublicKeyInfo` 公钥，一个 `ArrayBuffer`（支持 RSA、EC、Ed25519 和 X25519 公钥）
- `'pkcs8'`：DER 编码的 `PrivateKeyInfo` 私钥，一个 `ArrayBuffer`（支持 RSA、EC、Ed25519 和 X25519 私钥）
- `'jwk'`：一个普通对象，包含 `ext`、`key_ops`、`kty` 以及对应算法的字段：对称密钥含 `alg`、`k`；RSA 含 `alg`、`n`、`e`（私钥另含 `d`、`p`、`q`、`dp`、`dq`、`qi`）；EC 含 `crv`、`x`、`y`（私钥另含 `d`）；OKP（`Ed25519`、`X25519`）含 `crv`、`x`（私钥另含 `d`）

导出的 JWK 再用 [`importKey()`](importkey.md) 导入，得到一样的密钥。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`InvalidAccessError`**

- 密钥不可导出：`the key is not extractable`
- 密钥种类与格式不匹配（例如私钥用 `'spki'` 或 `'raw'`，公钥用 `'pkcs8'`）：`only a public key can be exported as spki`、`only a private key can be exported as pkcs8`

**`NotSupportedError`**

- PBKDF2、HKDF 的密钥：`a PBKDF2 key cannot be exported`
- 算法不支持该格式（例如 AES 用 `'spki'`、RSA 用 `'raw'`）：`an AES-GCM key cannot be exported as "spki"`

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

和 Web 相同。

## 参见

- [`importKey()`](importkey.md)
- [`wrapKey()`](wrapkey.md)：导出的同时加密
- [`extractable`](../crypto-key/extractable.md)
