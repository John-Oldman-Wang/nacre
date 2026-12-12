---
type: reference
web: SubtleCrypto.deriveBits()
---

# `SubtleCrypto`：`deriveBits()` 方法

**`deriveBits()`** 方法用 PBKDF2、HKDF、ECDH 或 X25519，从一个密钥推出一串字节。同样的输入总是推出同样的字节。

要直接得到一个能用来加密或签名的密钥，用 [`deriveKey()`](derivekey.md)。

## 语法

```
deriveBits(algorithm, baseKey, length)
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

对方的公钥：一个与 `baseKey` 相同曲线（`P-256`、`P-384` 或 `P-521`）的 `ECDH` 公钥 [`CryptoKey`](../crypto-key.md)，或者一个 `X25519` 公钥。

**`baseKey`**

推导的起点：PBKDF2 或 HKDF 密钥，或者 `ECDH` / `X25519` 私钥，算法要和 `algorithm.name` 相同，用途里要有 `'deriveBits'`。

**`length`**

要推出多少位：对 PBKDF2、HKDF 必填且是 8 的倍数（0 得到空的结果；HKDF 最多是摘要长度的 255 倍，SHA-256 是 65280 位）；对 ECDH 和 X25519 可以省略或传 `null`（返回完整共享秘密，P-256 和 X25519 是 256 位、P-384 是 384 位、P-521 是 528 位），也可指定不超过完整共享秘密长度的位数。

### 返回值

`Promise`，完成时得到 `length / 8` 字节的 `ArrayBuffer`。推导在后台进行，PBKDF2 次数很多时也不会卡住界面。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`OperationError`**

- `length` 不是 8 的倍数（PBKDF2、HKDF）：`the length must be a multiple of 8 bits, not 12`
- `length` 是 `null` 或者没给（PBKDF2、HKDF）：`the length must be a multiple of 8 bits, and it cannot be null`
- PBKDF2 的 `iterations` 是 0：`PBKDF2 needs at least 1 iteration`
- HKDF 的 `length` 超过上限：`HKDF with SHA-256 derives at most 65280 bits`
- ECDH 或 X25519 的 `length` 超过共享秘密的长度：`ECDH shared secret is shorter than 512 bits`、`X25519 shared secret is shorter than 512 bits`
- X25519 密钥协商得出全零共享秘密（低阶对方公钥）：`the operation failed`

**`InvalidAccessError`**

- 密钥的算法和 `algorithm.name` 不同：`the key is a PBKDF2 key and cannot be used with HKDF`
- 密钥的用途里没有 `'deriveBits'`：`the key's usages do not include "deriveBits"`
- ECDH 或 X25519 的 `baseKey` 不是私钥，或者 `public` 不是匹配的公钥：`ECDH requires a private baseKey`、`ECDH public must be a public ECDH key on the same curve`、`X25519 requires a private baseKey`、`X25519 public must be a public X25519 key`

**`NotSupportedError`**

- 算法不是 PBKDF2、HKDF、ECDH、X25519，例如 `'X448'`：`the algorithm "X448" is not supported for deriveBits`
- `hash` 不是那四种：`the algorithm "SHA-224" is not supported for digest`

**`TypeError`**

- 少了 `salt`、`iterations`、`info`、`hash`：`PBKDF2: the "salt" member is required`
- `iterations` 或 `length` 是负数，或者不是数：`length must be between 0 and 4294967295, got -8`

## 示例

```js
async function main() {
  const encoder = new TextEncoder();
  const password = await crypto.subtle.importKey('raw', encoder.encode('password'), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-1', salt: encoder.encode('salt'), iterations: 2 }, password, 160);
  console.log(Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join(''));
}
main();
```

**结果**：输出 `ea6c014dc72d6f8ccd1ed92ace1d41f0d8de8957`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`deriveKey()`](derivekey.md)
- [`importKey()`](importkey.md)：导入密码或密钥材料
