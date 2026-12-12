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

`'raw'` 或 `'jwk'`：

- `'raw'`：`keyData` 是密钥的字节，`ArrayBuffer`、类型数组或 `DataView`
- `'jwk'`：`keyData` 是一个 JWK 对象

**`keyData`**

密钥。按 `algorithm` 分：

- AES：16、24 或 32 字节（128、192、256 位）
- HMAC：任意长度，不能是空的
- PBKDF2：密码的字节，可以是空的。文字先用 `TextEncoder` 转成字节。只能用 `'raw'`
- HKDF：输入的密钥材料，可以是空的。只能用 `'raw'`

JWK 对象要满足：`kty` 是 `'oct'`；`k` 是 base64url 写的密钥字节（不带 `=`，不用 `+` 和 `/`）；有 `alg` 时要和算法、长度对得上（AES-GCM 128 位是 `'A128GCM'`，CBC、CTR、KW 是 `'A128CBC'`、`'A128CTR'`、`'A128KW'`，HMAC 是 `'HS1'`、`'HS256'`、`'HS384'`、`'HS512'`）；有 `use` 时 AES 要是 `'enc'`、HMAC 要是 `'sig'`；有 `key_ops` 时要包含 `keyUsages` 里的每一项，且不能重复；`ext` 是 `false` 时 `extractable` 不能是 `true`。

**`algorithm`**

密钥的算法：

- AES：`'AES-GCM'`、`'AES-CBC'`、`'AES-CTR'`、`'AES-KW'`，或者写成 `{ name }`
- HMAC：`{ name: 'HMAC', hash, length }`。`hash` 必填。`length` 可选，位：只用密钥的前 `length` 位，要是 8 的倍数，比密钥短的部分不能超过一个字节
- PBKDF2、HKDF：`'PBKDF2'`、`'HKDF'`

**`extractable`**

能不能导出，照 `Boolean()` 转换。PBKDF2 和 HKDF 的密钥必须是 `false`。

**`keyUsages`**

密钥的用途，不能是空的。每种密钥能有的用途和 [`generateKey()`](generatekey.md#参数) 相同，PBKDF2 和 HKDF 能有 `'deriveBits'`、`'deriveKey'`。

### 返回值

`Promise`，完成时得到 [`CryptoKey`](../crypto-key.md)。`keyData` 的字节被复制了一份，之后改原来的数组不影响密钥。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`DataError`**

- AES 密钥不是 16、24、32 字节：`an AES key is 128, 192 or 256 bits long, not 160`
- HMAC 密钥是空的：`the HMAC key is empty`
- HMAC 的 `length` 是 0、比密钥长，或者比密钥短了一个字节以上：`the length 168 is longer than the key (160 bits)`
- JWK 的 `kty` 不是 `'oct'`：`the JWK's kty must be "oct" for a secret key`
- JWK 没有 `k`：`the JWK has no k`；`k` 不是 base64url：`the JWK's k is not base64url`
- JWK 的 `alg`、`use`、`key_ops`、`ext` 和参数对不上，例如：`the JWK's alg is "A256GCM", expected "A128GCM"`

**`SyntaxError`**

- 用途不是这种密钥能有的：`an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- `keyUsages` 是空数组：`keyUsages cannot be empty for a secret key`
- PBKDF2、HKDF 的 `extractable` 是 `true`：`a PBKDF2 key cannot be extractable`

**`NotSupportedError`**

- 格式是 `'spki'` 或 `'pkcs8'`：`an AES-GCM key can only be imported as raw or jwk`
- PBKDF2、HKDF 用 `'jwk'`：`a PBKDF2 key can only be imported as raw`
- HMAC 的 `length` 不是 8 的倍数：`an HMAC key length must be a multiple of 8 bits, not 156`
- 算法不认识：`the algorithm "RSA-OAEP" is not supported for importKey`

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
| 格式 `'spki'`、`'pkcs8'` | 有 | `NotSupportedError` |
| HMAC 的 `length` 不是 8 的倍数 | 可以 | `NotSupportedError` |
| 算法 RSA、EC、Ed25519、X25519 | 有 | `NotSupportedError` |

## 参见

- [`exportKey()`](exportkey.md)
- [`generateKey()`](generatekey.md)
- [`unwrapKey()`](unwrapkey.md)：导入一个加密过的密钥
