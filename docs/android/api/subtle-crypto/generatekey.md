---
type: reference
web: SubtleCrypto.generateKey()
---

# `SubtleCrypto`：`generateKey()` 方法

**`generateKey()`** 方法生成一个随机的 AES 或 HMAC 密钥。密钥的字节来自系统的随机数来源，和 [`crypto.getRandomValues()`](../crypto/getrandomvalues.md) 是同一个。

## 语法

```
generateKey(algorithm, extractable, keyUsages)
```

### 参数

**`algorithm`**

要生成的密钥，一个对象：

- AES：`{ name: 'AES-GCM', length }`，`name` 也可以是 `'AES-CBC'`、`'AES-CTR'`、`'AES-KW'`。`length` 是密钥的长度，位，只能是 128、192 或 256
- HMAC：`{ name: 'HMAC', hash, length }`。`hash` 是摘要算法，`'SHA-1'`、`'SHA-256'`、`'SHA-384'`、`'SHA-512'` 之一。`length` 可选，位，要是 8 的倍数；不给时是摘要算法的块长：SHA-1 和 SHA-256 是 512，SHA-384 和 SHA-512 是 1024

**`extractable`**

能不能用 [`exportKey()`](exportkey.md) 和 [`wrapKey()`](wrapkey.md) 拿到密钥的字节。照 `Boolean()` 转换。不需要导出时给 `false`。

**`keyUsages`**

密钥能用来做什么，字符串数组，不能是空的。每种密钥能有的用途：

| 密钥 | 可以有的用途 |
| --- | --- |
| AES-GCM、AES-CBC、AES-CTR | `'encrypt'`、`'decrypt'`、`'wrapKey'`、`'unwrapKey'` |
| AES-KW | `'wrapKey'`、`'unwrapKey'` |
| HMAC | `'sign'`、`'verify'` |
| PBKDF2、HKDF | `'deriveBits'`、`'deriveKey'` |

重复的用途只算一次。

### 返回值

`Promise`，完成时得到一个新的 [`CryptoKey`](../crypto-key.md)。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`SyntaxError`**

- 用途不是这种密钥能有的：`an AES-GCM key cannot be used for "sign"; allowed: encrypt, decrypt, wrapKey, unwrapKey`
- `keyUsages` 是空数组：`keyUsages cannot be empty for a secret key`

用途在长度之前检查：用途和长度都不对时，得到的是 `SyntaxError`。

**`OperationError`**

- AES 的 `length` 不是 128、192、256：`an AES key is 128, 192 or 256 bits long, not 100`
- HMAC 的 `length` 是 0：`an HMAC key cannot be 0 bits long`

**`NotSupportedError`**

- HMAC 的 `length` 不是 8 的倍数：`an HMAC key length must be a multiple of 8 bits, not 260`
- 算法不能生成密钥，例如 `'PBKDF2'`、`'SHA-256'`：`the algorithm "PBKDF2" is not supported for generateKey`
- `hash` 不是那四种：`the algorithm "SHA-224" is not supported for digest`

**`TypeError`**

- AES 没给 `length`，或者 HMAC 没给 `hash`：`AES-GCM: the "length" member is required`
- `length` 不是 0 到 65535（AES）或 0 到 4294967295（HMAC）的数：`AES-GCM: "length" must be between 0 and 65535, got 65536`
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
| 算法 RSA-OAEP、RSA-PSS、RSASSA-PKCS1-v1_5、ECDSA、ECDH、Ed25519、X25519 | 有 | `NotSupportedError` |

## 参见

- [`importKey()`](importkey.md)：用已有的字节做密钥
- [`exportKey()`](exportkey.md)
- [`CryptoKey`](../crypto-key.md)
