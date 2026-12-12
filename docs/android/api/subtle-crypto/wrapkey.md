---
type: reference
web: SubtleCrypto.wrapKey()
---

# `SubtleCrypto`：`wrapKey()` 方法

**`wrapKey()`** 方法导出一个密钥，再用另一个密钥把它加密，一步完成。加密后的密钥可以放心地存起来或传出去，要用时用 [`unwrapKey()`](unwrapkey.md) 解开。

## 语法

```
wrapKey(format, key, wrappingKey, wrapAlgorithm)
```

### 参数

**`format`**

先把 `key` 导出成什么格式：`'raw'`、`'spki'`、`'pkcs8'` 或 `'jwk'`，和 [`exportKey()`](exportkey.md) 相同。

**`key`**

要包装的密钥，`extractable` 要是 `true`。

**`wrappingKey`**

用来加密的密钥，用途里要有 `'wrapKey'`，算法和 `wrapAlgorithm` 相同（RSA-OAEP 需要公钥）。

**`wrapAlgorithm`**

加密算法：

- **AES-KW**：`'AES-KW'`。专门用来加密密钥，结果比原来多 8 字节。只能包 `'raw'` 格式、至少 16 字节、长度是 8 的倍数的密钥（AES 密钥都满足）
- **AES-GCM**、**AES-CBC**、**AES-CTR**：参数和 [`encrypt()`](encrypt.md#参数) 相同。任何格式都可以，`'jwk'` 格式包的是 JWK 的 JSON 文字（UTF-8）
- **RSA-OAEP**：`{ name: 'RSA-OAEP', label }` 或 `'RSA-OAEP'`。导出后的字节长度不能超过密钥能加密的上限（与 [`encrypt()`](encrypt.md#参数) 相同）

### 返回值

`Promise`，完成时得到加密后的密钥，一个 `ArrayBuffer`。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`InvalidAccessError`**

- `key` 不可导出：`the key is not extractable`
- `wrappingKey` 的用途里没有 `'wrapKey'`：`the key's usages do not include "wrapKey"`
- `wrappingKey` 的算法和 `wrapAlgorithm` 不同：`the key is an AES-GCM key and cannot be used with AES-KW`

**`OperationError`**

- AES-KW 要包的字节少于 16 或者不是 8 的倍数：`AES-KW wraps at least 16 bytes, in multiples of 8; the key is 20 bytes`
- 其余和 [`encrypt()`](encrypt.md#异常) 相同

**`NotSupportedError`**、**`TypeError`**

和 [`exportKey()`](exportkey.md#异常)、[`encrypt()`](encrypt.md#异常) 相同。

## 示例

```js
async function main() {
  const kek = await crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const wrapped = await crypto.subtle.wrapKey('raw', key, kek, 'AES-KW');
  console.log(wrapped.byteLength);
}
main();
```

**结果**：输出 `40`：32 字节的密钥包装后多 8 字节。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`unwrapKey()`](unwrapkey.md)
- [`exportKey()`](exportkey.md)
