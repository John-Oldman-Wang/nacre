---
type: reference
web: SubtleCrypto.deriveKey()
---

# `SubtleCrypto`：`deriveKey()` 方法

**`deriveKey()`** 方法用 PBKDF2、HKDF、ECDH 或 X25519，从一个密钥推出一个新的 AES 或 HMAC 密钥。最常见的用法是从用户的密码或协商出的共享秘密推出加密数据的密钥。

## 语法

```
deriveKey(algorithm, baseKey, derivedKeyAlgorithm, extractable, keyUsages)
```

### 参数

**`algorithm`**

推导算法和它的参数，一个对象：

- **PBKDF2**：`{ name: 'PBKDF2', hash, salt, iterations }`
- **HKDF**：`{ name: 'HKDF', hash, salt, info }`
- **ECDH**：`{ name: 'ECDH', public }`
- **X25519**：`{ name: 'X25519', public }`

**`algorithm.hash`**（PBKDF2、HKDF）

摘要算法：`'SHA-1'`、`'SHA-256'`、`'SHA-384'`、`'SHA-512'`。

**`algorithm.salt`**（PBKDF2、HKDF）

盐，字节，可以是空的。PBKDF2 用随机的盐（16 字节以上，用 `crypto.getRandomValues()` 生成），和推导结果一起保存：同一个密码、不同的盐，推出来的不同。

**`algorithm.iterations`**（PBKDF2）

重复计算的次数，至少 1。次数越多，推导越慢，别人用猜密码的办法破解也越慢。用 SHA-256 时常用 60 万次。

**`algorithm.info`**（HKDF）

用途说明，字节，可以是空的。同一个密钥、不同的 `info`，推出互不相关的密钥：比如 `'encryption'` 和 `'signing'` 各推一个。

**`algorithm.public`**（ECDH、X25519）

对方的同曲线 `ECDH` 公钥 [`CryptoKey`](../crypto-key.md)，或者 `X25519` 公钥。

**`baseKey`**

推导的起点：PBKDF2、HKDF 密钥，或者 `ECDH` / `X25519` 私钥，算法要和 `algorithm.name` 相同，用途里要有 `'deriveKey'`。

**`derivedKeyAlgorithm`**

要推出的密钥：

- AES：`{ name: 'AES-GCM', length }`，`name` 也可以是 `'AES-CBC'`、`'AES-CTR'`、`'AES-KW'`，`length` 是 128、192 或 256
- HMAC：`{ name: 'HMAC', hash, length }`，`length` 可选，不给时是摘要算法的块长（SHA-256 是 512 位）

**`extractable`**

新密钥能不能导出，照 `Boolean()` 转换。

**`keyUsages`**

新密钥的用途，规则和 [`generateKey()`](generatekey.md#参数) 相同。

### 返回值

`Promise`，完成时得到新的 [`CryptoKey`](../crypto-key.md)。同样的输入总是推出同样的密钥。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`OperationError`**

- `derivedKeyAlgorithm` 是 PBKDF2 或 HKDF：`a PBKDF2 key has no length of its own, so deriveKey cannot make one; use deriveBits and importKey`
- AES 的 `length` 不是 128、192、256：`an AES key is 128, 192 or 256 bits long, not 100`
- 推导参数的取值不对，和 [`deriveBits()`](derivebits.md#异常) 相同

**`InvalidAccessError`**

密钥的用途里没有 `'deriveKey'`：`the key's usages do not include "deriveKey"`。只有 `'deriveBits'` 的密钥不能用来 `deriveKey()`。

**`SyntaxError`**、**`NotSupportedError`**、**`TypeError`**

新密钥的用途、算法写错时，和 [`generateKey()`](generatekey.md#异常) 相同；推导参数写错时，和 [`deriveBits()`](derivebits.md#异常) 相同。HMAC 的 `length` 是 0：`TypeError: an HMAC key cannot be 0 bits long`。

## 示例

从密码推出一个 AES-GCM 密钥。盐是随机的，要和加密的数据一起保存，下次用同一个密码和盐推出同一个密钥。

```js
async function main() {
  const encoder = new TextEncoder();
  const password = await crypto.subtle.importKey('raw', encoder.encode('correct horse battery staple'), 'PBKDF2', false, ['deriveKey']);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    password,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  console.log(JSON.stringify(key.algorithm));
}
main();
```

**结果**：输出 `{"name":"AES-GCM","length":256}`。推导要一段时间，期间界面照常响应。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`deriveBits()`](derivebits.md)
- [`importKey()`](importkey.md)：导入密码
- [`encrypt()`](encrypt.md)
