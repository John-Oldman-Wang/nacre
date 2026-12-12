---
type: reference
web: SubtleCrypto.decrypt()
---

# `SubtleCrypto`：`decrypt()` 方法

**`decrypt()`** 方法解密 [`encrypt()`](encrypt.md) 得到的密文。

## 语法

```
decrypt(algorithm, key, data)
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

标签字节。解密时必须和加密时相同；不给等于空。

解密时 `algorithm` 的每一项都要和加密时相同：同一个 IV 或计数器，同一份附加数据或标签。

**`key`**

加密时用的那个密钥（或者字节相同的另一个 [`CryptoKey`](../crypto-key.md)），RSA-OAEP 则用对应私钥：算法要和 `algorithm.name` 相同，用途里要有 `'decrypt'`。

**`data`**

密文：`ArrayBuffer`、类型数组或 `DataView`。AES-GCM 的密文带着最后 16 字节的校验值。字节在调用的那一刻复制。

### 返回值

`Promise`，完成时得到原文，一个 `ArrayBuffer`。AES-CBC 补齐用的字节已经去掉。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`OperationError`**

- AES-GCM：密文、IV、附加数据有任何一处和加密时不同，或者密钥不对：`the operation failed`。不会得到一段错误的原文
- RSA-OAEP：密文、`label` 或私钥不对，或者密文长度不等于模长：`the operation failed`
- AES-GCM：密文短于 16 字节：`the AES-GCM ciphertext is shorter than its tag`
- AES-CBC：密文的长度是 0 或不是 16 的整数倍：`AES-CBC ciphertext is a whole number of 16-byte blocks`
- AES-CBC：解出来的补齐字节不对，通常是密钥或 IV 不对：`the AES-CBC padding is not valid`
- 参数的取值不对，和 [`encrypt()`](encrypt.md#异常) 相同

AES-CBC 和 AES-CTR 不校验数据有没有被改过：密钥或密文不对时，AES-CTR 照样得到一段字节，AES-CBC 多数时候因为补齐不对而失败，但不保证。要发现篡改，用 AES-GCM，或者另外用 [`sign()`](sign.md) 签名。

**`TypeError`**、**`InvalidAccessError`**、**`NotSupportedError`**

和 [`encrypt()`](encrypt.md#异常) 相同，用途要的是 `'decrypt'`：`the key's usages do not include "decrypt"`；RSA-OAEP 用了公钥时也是 `InvalidAccessError`：`RSA-OAEP decrypt requires a private key`。

## 示例

### 加密再解密

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-CBC', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(16));
  const sealed = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, new TextEncoder().encode('hello'));
  const opened = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, sealed);
  console.log(sealed.byteLength, new TextDecoder().decode(opened));
}
main();
```

**结果**：输出 `16 hello`。5 字节的原文补齐成 16 字节。

### 发现被改过的密文

```js
async function main() {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode('pay 10')));
  sealed[0] ^= 1;
  try {
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed);
  } catch (err) {
    console.log(/** @type {DOMException} */ (err).name);
  }
}
main();
```

**结果**：输出 `OperationError`。

## 和 Web 的差别

和 [`encrypt()`](encrypt.md#和-web-的差别) 相同。

## 参见

- [`encrypt()`](encrypt.md)
