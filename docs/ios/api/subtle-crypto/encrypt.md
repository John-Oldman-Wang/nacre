---
type: reference
web: SubtleCrypto.encrypt()
---

# `SubtleCrypto`：`encrypt()` 方法

**`encrypt()`** 方法用 AES 或 RSA-OAEP 密钥加密一段数据。

## 语法

```
encrypt(algorithm, key, data)
```

### 参数

**`algorithm`**

算法和它的参数，一个对象。四种算法：

- **AES-GCM**：`{ name: 'AES-GCM', iv, additionalData, tagLength }`
- **AES-CBC**：`{ name: 'AES-CBC', iv }`
- **AES-CTR**：`{ name: 'AES-CTR', counter, length }`
- **RSA-OAEP**：`{ name: 'RSA-OAEP', label }`（也可只传 `{ name: 'RSA-OAEP' }` 或 `'RSA-OAEP'`）

**`algorithm.iv`**（AES-GCM、AES-CBC）

初始向量（IV），字节。同一个密钥加密每一段数据都要用不同的 IV，用 `crypto.getRandomValues()` 生成；IV 不用保密，和密文一起保存，解密时要用同一个。AES-GCM 的 IV 至少 12 字节，推荐正好 12 字节；AES-CBC 的 IV 正好 16 字节。

**`algorithm.additionalData`**（AES-GCM，可选）

附加数据，字节。它不被加密，但参与校验：解密时给的附加数据和加密时不一样，解密就失败。用来把密文和它的上下文（比如记录的编号）绑在一起。不给等于空。

**`algorithm.tagLength`**（AES-GCM，可选）

校验值的长度，位。只能是 128，不给也是 128。

**`algorithm.counter`**（AES-CTR）

计数器的初始值，正好 16 字节。和 IV 一样，同一个密钥下每段数据要用不重叠的计数器。

**`algorithm.length`**（AES-CTR）

计数器块里有多少位用来计数（低位那一端），1 到 128。其余的位固定不变。数据的块数（每块 16 字节）超过 2 的 `length` 次方时，计数器会重复，被拒绝。

**`algorithm.label`**（RSA-OAEP，可选）

标签字节（`ArrayBuffer`、类型数组或 `DataView`）。它不被加密但参与完整性校验，解密时必须给出相同标签；不给等于空。

**`key`**

加密用的 [`CryptoKey`](../crypto-key.md)：算法要和 `algorithm.name` 相同，用途里要有 `'encrypt'`；RSA-OAEP 需要公钥。

**`data`**

要加密的数据：`ArrayBuffer`、类型数组或 `DataView`，可以是空的。字节在调用的那一刻复制。

### 返回值

`Promise`，完成时得到密文，一个 `ArrayBuffer`：

- AES-GCM：原文的长度加 16 字节，最后 16 字节是校验值。
- AES-CBC：原文按 PKCS#7 补齐到 16 字节的整数倍，至少补 1 字节，最多补 16 字节。
- AES-CTR：和原文一样长。
- RSA-OAEP：等于 RSA 模长的字节数（2048 位密钥是 256 字节）；原文长度上限为 `k - 2 * hLen - 2` 字节（例如 2048 位 SHA-256 最多加密 190 字节）。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`TypeError`**

- 少了必需的参数，例如没给 `iv`：`AES-GCM: the "iv" member is required`
- `iv`、`counter` 或 `data` 不是字节：`AES-GCM: "iv" must be an ArrayBuffer, a typed array or a DataView`
- `tagLength`、`length` 不是 0 到 255 的数：`AES-CTR: "length" must be between 0 and 255, got 256`
- `key` 不是 `CryptoKey`：`key must be a CryptoKey`

**`InvalidAccessError`**

- 密钥的算法和 `algorithm.name` 不同：`the key is an AES-CBC key and cannot be used with AES-GCM`
- 密钥的用途里没有 `'encrypt'`：`the key's usages do not include "encrypt"`
- RSA-OAEP 用了私钥而不是公钥：`RSA-OAEP encrypt requires a public key`

**`OperationError`**

- AES-CBC 的 IV 不是 16 字节：`an AES-CBC IV is 16 bytes, not 15`
- AES-CTR 的计数器不是 16 字节：`an AES-CTR counter is 16 bytes, not 15`
- AES-CTR 的 `length` 是 0 或大于 128：`the AES-CTR length must be between 1 and 128`
- AES-CTR 的数据太长，计数器会重复：`the data is too long for a 1-bit counter: the counter would repeat`
- AES-GCM 的 `tagLength` 不是 32、64、96、104、112、120、128 之一：`tagLength must be one of 32, 64, 96, 104, 112, 120, 128`
- RSA-OAEP 原文太长：`the data is too long for RSA-OAEP with this key and hash`

**`NotSupportedError`**

- AES-GCM 的 IV 短于 12 字节：`an AES-GCM IV must be at least 12 bytes`
- AES-GCM 的 `tagLength` 是 128 以外的合法值：`only 128-bit AES-GCM tags are supported`
- 算法不支持：`the algorithm "AES-KW" is not supported for encrypt`

## 示例

### 用 AES-GCM 加密一句话

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode('hello');
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  console.log(data.byteLength, sealed.byteLength);
}
main();
```

**结果**：输出 `5 21`。密文比原文多 16 字节的校验值。每次运行密文都不同，因为密钥和 IV 都是随机的。

### 用附加数据绑定上下文

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 128 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const params = { name: 'AES-GCM', iv, additionalData: encoder.encode('record-42') };
  const sealed = await crypto.subtle.encrypt(params, key, encoder.encode('secret'));
  try {
    await crypto.subtle.decrypt({ ...params, additionalData: encoder.encode('record-43') }, key, sealed);
  } catch (err) {
    console.log(/** @type {DOMException} */ (err).name);
  }
}
main();
```

**结果**：输出 `OperationError`。附加数据对不上，解密失败。

## 和 Web 的差别

| 情况 | 浏览器 | 这里 |
| --- | --- | --- |
| AES-GCM 的 `iv` 短于 12 字节 | 可以 | `NotSupportedError` |
| AES-GCM 的 `tagLength` 不是 128 | 可以 | `NotSupportedError` |

## 参见

- [`decrypt()`](decrypt.md)
- [`generateKey()`](generatekey.md)、[`importKey()`](importkey.md)：得到加密用的密钥
- [`getRandomValues()`](../crypto/getrandomvalues.md)：生成 IV
