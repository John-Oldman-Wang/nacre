---
type: reference
web: SubtleCrypto
---

# `SubtleCrypto`

**`SubtleCrypto`** 表示加密运算的入口：算摘要、加密和解密、签名和验证、从密码或密钥推出新的密钥，以及生成、导入、导出、包装密钥。它唯一的实例是 [`crypto.subtle`](crypto/subtle.md)。

每个方法都返回 `Promise`。运算在后台进行，不会卡住界面：用 PBKDF2 推导 60 万次时，同时运行的定时器照常触发。

参与运算的密钥是 [`CryptoKey`](crypto-key.md) 对象，由 [`generateKey()`](subtle-crypto/generatekey.md)、[`importKey()`](subtle-crypto/importkey.md)、[`deriveKey()`](subtle-crypto/derivekey.md)、[`unwrapKey()`](subtle-crypto/unwrapkey.md) 得到。要加密的数据、密钥的字节，都是 `ArrayBuffer`、类型数组或 `DataView`；文字先用 [`TextEncoder`](text-encoder.md) 转成字节。

**继承关系**：`SubtleCrypto`

## 构造函数

不能用 `new` 创建：`new SubtleCrypto()` 抛 `TypeError: Illegal constructor`。唯一的实例是 `crypto.subtle`。

## 实例方法

算摘要：

| 方法 | 说明 |
| --- | --- |
| [`digest()`](subtle-crypto/digest.md) | 算一段数据的 SHA-1、SHA-256、SHA-384 或 SHA-512 摘要 |

加密和解密：

| 方法 | 说明 |
| --- | --- |
| [`encrypt()`](subtle-crypto/encrypt.md) | 用 AES-GCM、AES-CBC、AES-CTR 或 RSA-OAEP 加密 |
| [`decrypt()`](subtle-crypto/decrypt.md) | 解密 `encrypt()` 的结果 |

签名和验证：

| 方法 | 说明 |
| --- | --- |
| [`sign()`](subtle-crypto/sign.md) | 用 HMAC、RSASSA-PKCS1-v1_5、RSA-PSS、ECDSA 或 Ed25519 给一段数据算签名 |
| [`verify()`](subtle-crypto/verify.md) | 核对签名和数据是否对得上 |

密钥：

| 方法 | 说明 |
| --- | --- |
| [`generateKey()`](subtle-crypto/generatekey.md) | 生成一个随机密钥（AES、HMAC）或密钥对（RSA、EC、Ed25519、X25519） |
| [`importKey()`](subtle-crypto/importkey.md) | 把字节或 JWK 对象变成 `CryptoKey` |
| [`exportKey()`](subtle-crypto/exportkey.md) | 把 `CryptoKey` 导出成字节或 JWK 对象 |
| [`deriveBits()`](subtle-crypto/derivebits.md) | 用 PBKDF2、HKDF、ECDH 或 X25519 从一个密钥推出一串字节 |
| [`deriveKey()`](subtle-crypto/derivekey.md) | 用 PBKDF2、HKDF、ECDH 或 X25519 从一个密钥推出一个新的 AES 或 HMAC 密钥 |
| [`wrapKey()`](subtle-crypto/wrapkey.md) | 导出一个密钥，再用另一个密钥把它加密 |
| [`unwrapKey()`](subtle-crypto/unwrapkey.md) | 解密 `wrapKey()` 的结果，再导入成 `CryptoKey` |

## 算法

算法写成字符串（`'SHA-256'`），或者写成带 `name` 的对象（`{ name: 'AES-GCM', iv }`），对象里带这个算法要的参数。名字不区分大小写，`'aes-gcm'` 和 `'AES-GCM'` 一样。

| 算法 | 做什么 | 用在哪些方法 |
| --- | --- | --- |
| `SHA-1`、`SHA-256`、`SHA-384`、`SHA-512` | 摘要 | `digest()`；也是 HMAC、PBKDF2、HKDF、RSA、ECDSA 的 `hash` 参数 |
| `AES-GCM` | 加密并防篡改：数据被改过，解密就失败 | `encrypt()`、`decrypt()`、`wrapKey()`、`unwrapKey()` |
| `AES-CBC` | 加密 | 同上 |
| `AES-CTR` | 加密，密文和原文一样长 | 同上 |
| `AES-KW` | 加密另一个密钥 | `wrapKey()`、`unwrapKey()` |
| `HMAC` | 对称签名 | `sign()`、`verify()` |
| `RSASSA-PKCS1-v1_5` | RSA PKCS#1 v1.5 非对称签名 | `generateKey()`、`importKey()`、`exportKey()`、`wrapKey()`、`unwrapKey()`、`sign()`、`verify()` |
| `RSA-PSS` | RSA-PSS 非对称签名 | 同上 |
| `RSA-OAEP` | RSA-OAEP 非对称加密与密钥包装 | `generateKey()`、`importKey()`、`exportKey()`、`encrypt()`、`decrypt()`、`wrapKey()`、`unwrapKey()` |
| `ECDSA` | 椭圆曲线非对称签名（P-256、P-384、P-521） | `generateKey()`、`importKey()`、`exportKey()`、`wrapKey()`、`unwrapKey()`、`sign()`、`verify()` |
| `ECDH` | 椭圆曲线密钥协商（P-256、P-384、P-521） | `generateKey()`、`importKey()`、`exportKey()`、`wrapKey()`、`unwrapKey()`、`deriveBits()`、`deriveKey()` |
| `Ed25519` | Edwards 曲线非对称签名 | `generateKey()`、`importKey()`、`exportKey()`、`wrapKey()`、`unwrapKey()`、`sign()`、`verify()` |
| `X25519` | Curve25519 密钥协商 | `generateKey()`、`importKey()`、`exportKey()`、`wrapKey()`、`unwrapKey()`、`deriveBits()`、`deriveKey()` |
| `PBKDF2` | 从密码推出密钥，故意算得慢，用来存密码和从密码生成密钥 | `deriveBits()`、`deriveKey()` |
| `HKDF` | 从一个随机的密钥推出几个不同用途的密钥 | `deriveBits()`、`deriveKey()` |

不知道选哪个加密算法时，用 AES-GCM：它同时保证数据不被看到和不被改动。

## 密钥的格式

`importKey()`、`exportKey()`、`wrapKey()`、`unwrapKey()` 的第一个参数：

| 格式 | 是什么 |
| --- | --- |
| `'raw'` | 密钥本身的字节（对称密钥、未压缩的 EC 公钥，以及 Ed25519 / X25519 公钥） |
| `'spki'` | DER 编码的 `SubjectPublicKeyInfo` 公钥（RSA、EC、Ed25519、X25519） |
| `'pkcs8'` | DER 编码的 `PrivateKeyInfo` 私钥（RSA、EC、Ed25519、X25519） |
| `'jwk'` | JSON Web Key（JWK）：一个普通对象，支持对称密钥（`kty: 'oct'`）、RSA（`'RSA'`）、EC（`'EC'`）和 OKP（`'OKP'`），例如 `{ kty: 'oct', k: '…', alg: 'A256GCM', ext: true, key_ops: ['encrypt', 'decrypt'] }` |

## 出错时得到什么

方法不会同步抛异常，出错时返回的 `Promise` 被拒绝。参数类型不对（少了参数、该是字节的地方给了字符串）是 `TypeError`；其余的是 [`DOMException`](dom-exception.md)，看 `name`：

| `name` | 什么时候 |
| --- | --- |
| `NotSupportedError` | 算法或格式不支持：算法名不认识、这个方法不能用这个算法 |
| `SyntaxError` | 用途不对：AES 的密钥要 `sign`、用途是空数组 |
| `InvalidAccessError` | 密钥不能这么用：用途里没有这个操作、算法对不上、导出不可导出的密钥 |
| `DataError` | 导入的密钥数据不对：长度不对、JWK 的字段对不上 |
| `OperationError` | 运算失败：解密时数据被改过或密钥不对，参数的取值不对（IV 长度、推导的长度） |

## 示例

下面的代码算 `'abc'` 的 SHA-256 摘要，再用一个新生成的 AES-GCM 密钥加密、解密一句话。它不需要界面，直接写在 `main.js` 顶层就能运行。

```js
async function main() {
  const subtle = crypto.subtle;
  const encoder = new TextEncoder();

  // 1. 摘要：结果是 32 字节，写成 64 个十六进制字符
  const hash = await subtle.digest('SHA-256', encoder.encode('abc'));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  console.log(hex);

  // 2. 生成密钥，用 12 字节的随机 IV 加密
  const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode('你好'));
  console.log(sealed.byteLength);

  // 3. 用同一个密钥和 IV 解密
  const opened = await subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
  console.log(new TextDecoder().decode(opened));
}
main();
```

**结果**：依次输出 `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`、`22`（6 字节的原文加 16 字节的校验）、`你好`。

## 和 Web 的差别

方法、参数、结果的格式和报错的名字与浏览器里的相同。下面列出不同的地方。

| 情况 | 浏览器 | 这里 |
| --- | --- | --- |
| RSA 生成密钥时 `publicExponent` 不是 `[1, 0, 1]`（65537） | 可以 | `NotSupportedError`（可导入其它 `publicExponent` 的公钥或私钥） |
| RSA 生成密钥时 `modulusLength` 小于 512 | 可以 | 256 至 511 报 `NotSupportedError`，小于 256 报 `OperationError` |
| AES-GCM 的 `iv` 短于 12 字节 | 可以 | `NotSupportedError` |
| AES-GCM 的 `tagLength` 不是 128 | 可以 | `NotSupportedError` |
| HMAC 密钥的 `length` 不是 8 的倍数 | 可以 | `NotSupportedError` |

## 参见

- [`CryptoKey`](crypto-key.md)：参与运算的密钥
- [`crypto`](crypto.md)：随机数，生成 IV 和盐用它
- [`TextEncoder`](text-encoder.md)、[`TextDecoder`](text-decoder.md)：文字和字节互转
- [`DOMException`](dom-exception.md)：出错时的错误对象
