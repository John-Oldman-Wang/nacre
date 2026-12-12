---
type: reference
web: SubtleCrypto.importKey()
---

# `SubtleCrypto`：`importKey()` 方法

**`importKey()`** 方法把密钥的字节或一个 JWK 对象变成 [`CryptoKey`](../crypto-key.md)。从服务器拿到的密钥、自己存下来的密钥、用来推导的密码，都要先导入才能用。

## 语法

```
importKey(format, keyData, algorithm, extractable, keyUsages)
```

### 参数

**`format`**

`'raw'`、`'spki'`、`'pkcs8'` 或 `'jwk'`：

- `'raw'`、`spki`、`pkcs8`：`keyData` 是密钥或 DER 编码的字节，`ArrayBuffer`、类型数组或 `DataView`
- `'jwk'`：`keyData` 是一个 JWK 对象

**`keyData`**

密钥内容。按 `algorithm` 和 `format` 分：

- AES：`'raw'` 为 16、24 或 32 字节（128、192、256 位）；`'jwk'` 的 `kty` 是 `'oct'`
- HMAC：`'raw'` 为任意非空字节；`'jwk'` 的 `kty` 是 `'oct'`
- PBKDF2 / HKDF：只能用 `'raw'`，密码或输入密钥材料可以是空的
- RSA（`'RSASSA-PKCS1-v1_5'`、`'RSA-PSS'`、`'RSA-OAEP'`）：`'spki'`（DER 公钥，支持包括 `3` 在内的任意合法指数）、`'pkcs8'`（DER 私钥）或 `'jwk'`（`kty: 'RSA'`，公钥带 `n`、`e`，私钥另带 `d`、`p`、`q`、`dp`、`dq`、`qi`）
- EC（`'ECDSA'`、`'ECDH'`）：`'raw'`（未压缩公钥 `0x04 || x || y`，分别为 65、97、133 字节）、`'spki'`（DER 公钥）、`'pkcs8'`（DER 私钥）或 `'jwk'`（`kty: 'EC'`，带 `crv`、`x`、`y`，私钥另带 `d`）
- Ed25519、X25519：`'raw'`（32 字节公钥）、`'spki'`（DER 公钥，OID `1.3.101.112` / `1.3.101.110`）、`'pkcs8'`（DER 私钥）或 `'jwk'`（`kty: 'OKP'`，`crv: 'Ed25519' | 'X25519'`，带 `x`，私钥另带 `d`）

JWK 对象还要满足：`alg`（若存在）与算法、长度/摘要/曲线对得上（对称密钥如 `'A128GCM'`、`'HS256'`；RSA 如 `'RS256'`、`'PS256'`、`'RSA-OAEP-256'`；ECDSA 为 `'ES256'`、`'ES384'`、`'ES512'`）；`use`（若存在）在用途非空时 AES、RSA-OAEP、ECDH 和 X25519 需为 `'enc'`，HMAC、RSASSA-PKCS1-v1_5、RSA-PSS、ECDSA 和 Ed25519 需为 `'sig'`；`key_ops`（若存在）需包含 `keyUsages` 每一项且无重复；`ext` 为 `false` 时 `extractable` 不能为 `true`。

**`algorithm`**

密钥的算法：

- AES：`'AES-GCM'`、`'AES-CBC'`、`'AES-CTR'`、`'AES-KW'`，或者写成 `{ name }`
- HMAC：`{ name: 'HMAC', hash, length }`。`hash` 必填。`length` 可选，位：只用密钥的前 `length` 位，要是 8 的倍数，比密钥短的部分不能超过一个字节
- RSA：`{ name: 'RSASSA-PKCS1-v1_5' | 'RSA-PSS' | 'RSA-OAEP', hash }`，`hash` 必填
- EC：`{ name: 'ECDSA' | 'ECDH', namedCurve }`，`namedCurve` 为 `'P-256'`、`'P-384'` 或 `'P-521'`
- Ed25519、X25519：`'Ed25519'`、`'X25519'`，或者写成 `{ name }`
- PBKDF2、HKDF：`'PBKDF2'`、`'HKDF'`

**`extractable`**

能不能导出，照 `Boolean()` 转换。PBKDF2 和 HKDF 的密钥必须是 `false`。

**`keyUsages`**

密钥的用途。对称密钥和私钥不能为空；公钥可以是空数组 `[]`。每种密钥能有的用途和 [`generateKey()`](generatekey.md#参数) 相同，PBKDF2 和 HKDF 能有 `'deriveBits'`、`'deriveKey'`。

### 返回值

`Promise`，完成时得到 [`CryptoKey`](../crypto-key.md)。`keyData` 的字节被复制了一份，之后改原来的数组不影响密钥。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`DataError`**

- AES 密钥不是 16、24、32 字节：`an AES key is 128, 192 or 256 bits long, not 160`
- HMAC 密钥是空的：`the HMAC key is empty`
- HMAC 的 `length` 是 0、比密钥长，或者比密钥短了一个字节以上：`the length 168 is longer than the key (160 bits)`
- DER 或点格式不合法、曲线不匹配、点不在曲线上、RSA 模长小于 256：`not an RSA SPKI`、`EC JWK point is not on P-256`
- JWK 的 `kty`、`k`、`crv`、`alg`、`use`、`key_ops`、`ext` 或参数对不上，例如：`the JWK's alg is "A256GCM", expected "A128GCM"`

**`SyntaxError`**

- 用途不是这种密钥能有的：`an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- 对称密钥或私钥的 `keyUsages` 是空数组：`keyUsages cannot be empty for a private key`
- PBKDF2、HKDF 的 `extractable` 是 `true`：`a PBKDF2 key cannot be extractable`

**`NotSupportedError`**

- 算法与格式不匹配（例如对称密钥用 `'spki'`、RSA 用 `'raw'`、PBKDF2 用 `'jwk'`）：`an AES-GCM key cannot be imported as "spki"`
- HMAC 的 `length` 不是 8 的倍数：`an HMAC key length must be a multiple of 8 bits, not 156`
- 曲线或算法不认识：`the namedCurve "secp256k1" is not supported`、`the algorithm "Ed448" is not supported for importKey`

**`TypeError`**

- 格式不是 `'raw'`、`'spki'`、`'pkcs8'`、`'jwk'`：`"pem" is not a key format; expected one of: raw, spki, pkcs8, jwk`
- `'jwk'` 给了字节：`a jwk key must be given as an object, not bytes`
- `'raw'` 给了对象：`a raw key must be given as bytes, not an object`
- JWK 的 `key_ops` 不是数组：`key_ops must be an array`

## 示例

### 导入 AES 密钥的字节

```js
async function main() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**结果**：输出 `{"name":"AES-GCM","length":256}`。

### 导入密码，用来推导

```js
async function main() {
  const password = new TextEncoder().encode('correct horse battery staple');
  const key = await crypto.subtle.importKey('raw', password, 'PBKDF2', false, ['deriveKey']);
  console.log(key.algorithm.name, key.extractable);
}
main();
```

**结果**：输出 `PBKDF2 false`。

### 导入 JWK

```js
async function main() {
  const jwk = { kty: 'oct', k: 'K34VFiiu0qar9xWICc9PPA', alg: 'A128CBC' };
  const key = await crypto.subtle.importKey('jwk', jwk, 'AES-CBC', true, ['encrypt', 'decrypt']);
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**结果**：输出 `{"name":"AES-CBC","length":128}`。

## 和 Web 的差别

| 情况 | 浏览器 | 这里 |
| --- | --- | --- |
| HMAC 的 `length` 不是 8 的倍数 | 可以 | `NotSupportedError` |

## 参见

- [`exportKey()`](exportkey.md)
- [`generateKey()`](generatekey.md)
- [`unwrapKey()`](unwrapkey.md)：导入一个加密过的密钥
