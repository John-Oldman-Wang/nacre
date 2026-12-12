---
type: reference
web: SubtleCrypto.generateKey()
---

# `SubtleCrypto`：`generateKey()` 方法

**`generateKey()`** 方法生成一个随机密钥（AES、HMAC）或非对称密钥对（RSA、EC、Ed25519、X25519）。密钥的字节来自系统的随机数来源，和 [`crypto.getRandomValues()`](../crypto/getrandomvalues.md) 是同一个。

## 语法

```
generateKey(algorithm, extractable, keyUsages)
```

### 参数

**`algorithm`**

要生成的密钥，一个对象：

- AES：`{ name: 'AES-GCM', length }`，`name` 也可以是 `'AES-CBC'`、`'AES-CTR'`、`'AES-KW'`。`length` 是密钥的长度，位，只能是 128、192 或 256
- HMAC：`{ name: 'HMAC', hash, length }`。`hash` 是摘要算法，`'SHA-1'`、`'SHA-256'`、`'SHA-384'`、`'SHA-512'` 之一。`length` 可选，位，要是 8 的倍数；不给时是摘要算法的块长：SHA-1 和 SHA-256 是 512，SHA-384 和 SHA-512 是 1024
- RSA：`{ name, modulusLength, publicExponent, hash }`，`name` 是 `'RSASSA-PKCS1-v1_5'`、`'RSA-PSS'` 或 `'RSA-OAEP'`。`modulusLength` 是模长（位，至少 512，常用 2048）；`publicExponent` 是 `Uint8Array`，只支持 `new Uint8Array([1, 0, 1])`（65537）；`hash` 是上述四种摘要算法之一
- EC：`{ name, namedCurve }`，`name` 是 `'ECDSA'` 或 `'ECDH'`。`namedCurve` 是 `'P-256'`、`'P-384'` 或 `'P-521'`
- Ed25519、X25519：`'Ed25519'` / `'X25519'`，或者 `{ name: 'Ed25519' }` / `{ name: 'X25519' }`

**`extractable`**

能不能用 [`exportKey()`](exportkey.md) 和 [`wrapKey()`](wrapkey.md) 拿到密钥的字节。照 `Boolean()` 转换。不需要导出时给 `false`。对非对称密钥对，这个参数只控制 `privateKey`；`publicKey` 的 `extractable` 总是 `true`。

**`keyUsages`**

密钥能用来做什么，字符串数组。对称密钥和密钥对里的私钥不能为空；公钥可以没有任何用途（比如 `ECDH` 的 `publicKey.usages` 总是 `[]`）。每种密钥能有的用途：

| 密钥 | 可以有的用途 |
| --- | --- |
| AES-GCM、AES-CBC、AES-CTR | `'encrypt'`、`'decrypt'`、`'wrapKey'`、`'unwrapKey'` |
| AES-KW | `'wrapKey'`、`'unwrapKey'` |
| HMAC | `'sign'`、`'verify'` |
| RSASSA-PKCS1-v1_5、RSA-PSS | 私钥：`'sign'`；公钥：`'verify'` |
| RSA-OAEP | 私钥：`'decrypt'`、`'unwrapKey'`；公钥：`'encrypt'`、`'wrapKey'` |
| ECDSA | 私钥：`'sign'`；公钥：`'verify'` |
| ECDH | 私钥：`'deriveBits'`、`'deriveKey'`；公钥：无（总是 `[]`） |
| Ed25519 | 私钥：`'sign'`；公钥：`'verify'` |
| X25519 | 私钥：`'deriveBits'`、`'deriveKey'`；公钥：无（总是 `[]`） |
| PBKDF2、HKDF | `'deriveBits'`、`'deriveKey'` |

生成密钥对时，传入的 `keyUsages` 会按公钥和私钥各自允许的集合拆分开；例如传入 `['sign', 'verify']`，生成出的私钥得到 `['sign']`，公钥得到 `['verify']`。重复的用途只算一次。

### 返回值

`Promise`，生成对称密钥时完成得到一个 [`CryptoKey`](../crypto-key.md)；生成 RSA、EC、Ed25519 或 X25519 密钥对时得到 `{ publicKey, privateKey }`。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`SyntaxError`**

- 用途不是这种密钥能有的：`an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- 对称密钥的 `keyUsages` 是空数组：`keyUsages cannot be empty for a secret key`
- 密钥对分给私钥的用途是空的，例如生成 ECDSA 密钥对时只传了 `['verify']`：`private key usages cannot be empty for ECDSA`

用途在长度之前检查：用途和长度都不对时，得到的是 `SyntaxError`。

**`OperationError`**

- AES 的 `length` 不是 128、192、256：`an AES key is 128, 192 or 256 bits long, not 100`
- HMAC 的 `length` 是 0：`an HMAC key cannot be 0 bits long`
- RSA 的 `modulusLength` 小于 256：`modulusLength must be at least 256 bits`

**`NotSupportedError`**

- HMAC 的 `length` 不是 8 的倍数：`an HMAC key length must be a multiple of 8 bits, not 260`
- RSA 的 `modulusLength` 在 256 到 511 之间：`modulusLength under 512 bits is not supported`
- RSA 的 `publicExponent` 不是 65537（`[1, 0, 1]`）：`only publicExponent 65537 ([1, 0, 1]) is supported for generateKey`
- EC 的 `namedCurve` 不是那三种：`the namedCurve "secp256k1" is not supported`
- 算法不能生成密钥，例如 `'PBKDF2'`、`'SHA-256'`：`the algorithm "PBKDF2" is not supported for generateKey`
- `hash` 不是那四种：`the algorithm "SHA-224" is not supported for digest`

**`TypeError`**

- 少了必填成员（如 AES 没给 `length`，RSA 没给 `modulusLength`/`publicExponent`/`hash`，EC 没给 `namedCurve`）：`AES-GCM: the "length" member is required`
- RSA 的 `publicExponent` 不是 `Uint8Array`：`RSA-PSS: "publicExponent" must be a Uint8Array`；或者是空数组或全 0：`publicExponent must not be zero`
- `length` 或 `modulusLength` 超出范围：`AES-GCM: "length" must be between 0 and 65535, got 65536`
- `keyUsages` 不是数组：`keyUsages must be an array`
- 用途不是这八个名字之一：`"foo" is not a key usage; expected one of: encrypt, decrypt, sign, verify, deriveKey, deriveBits, wrapKey, unwrapKey`

## 示例

### 生成一个 AES-GCM 密钥

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  console.log(key.type, key.extractable, JSON.stringify(key.algorithm), key.usages.join(','));
}
main();
```

**结果**：输出 `secret false {"name":"AES-GCM","length":256} encrypt,decrypt`。

### HMAC 密钥的默认长度

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', key);
  console.log(raw.byteLength);
}
main();
```

**结果**：输出 `64`：SHA-256 的块长是 512 位。

## 和 Web 的差别

| 情况 | 浏览器 | 这里 |
| --- | --- | --- |
| HMAC 的 `length` 不是 8 的倍数 | 可以 | `NotSupportedError` |
| RSA 的 `publicExponent` 不是 `[1, 0, 1]`（65537） | 可以 | `NotSupportedError` |
| RSA 的 `modulusLength` 小于 512 | 可以 | 256 至 511 报 `NotSupportedError`，小于 256 报 `OperationError` |

## 参见

- [`importKey()`](importkey.md)：用已有的字节做密钥
- [`exportKey()`](exportkey.md)
- [`CryptoKey`](../crypto-key.md)
