---
type: reference
web: SubtleCrypto.unwrapKey()
---

# `SubtleCrypto`：`unwrapKey()` 方法

**`unwrapKey()`** 方法解密 [`wrapKey()`](wrapkey.md) 得到的密钥，再导入成 [`CryptoKey`](../crypto-key.md)，一步完成。

## 语法

```
unwrapKey(format, wrappedKey, unwrappingKey, unwrapAlgorithm, unwrappedKeyAlgorithm, extractable, keyUsages)
```

### 参数

**`format`**

包装时用的格式：`'raw'`、`'spki'`、`'pkcs8'` 或 `'jwk'`。

**`wrappedKey`**

`wrapKey()` 的结果：`ArrayBuffer`、类型数组或 `DataView`。

**`unwrappingKey`**

用来解密的密钥，用途里要有 `'unwrapKey'`，算法和 `unwrapAlgorithm` 相同（RSA-OAEP 需要私钥）。

**`unwrapAlgorithm`**

包装时用的算法和参数，和 [`wrapKey()`](wrapkey.md#参数) 的 `wrapAlgorithm` 相同：

- **AES-KW**：`'AES-KW'`。专门用来加密密钥，结果比原来多 8 字节。只能包 `'raw'` 格式、至少 16 字节、长度是 8 的倍数的密钥（AES 密钥都满足）
- **AES-GCM**、**AES-CBC**、**AES-CTR**：参数和 [`encrypt()`](encrypt.md#参数) 相同。任何格式都可以，`'jwk'` 格式包的是 JWK 的 JSON 文字（UTF-8）
- **RSA-OAEP**：`{ name: 'RSA-OAEP', label }` 或 `'RSA-OAEP'`。`label` 必须和包装时相同

**`unwrappedKeyAlgorithm`**、**`extractable`**、**`keyUsages`**

解开之后的密钥怎么导入，和 [`importKey()`](importkey.md#参数) 的后三个参数相同。

### 返回值

`Promise`，完成时得到解开的 [`CryptoKey`](../crypto-key.md)。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`OperationError`**

- 密文被改过，或者 `unwrappingKey` 不对：AES-KW 和 AES-GCM 是 `the operation failed`
- AES-KW 的 `wrappedKey` 少于 24 字节或者不是 8 的倍数：`the data is not something AES-KW wrapped`
- 其余和 [`decrypt()`](decrypt.md#异常) 相同

**`DataError`**

- `'jwk'` 格式解出来的不是 JSON：`the unwrapped key is not JSON`
- 解出来的是 JSON，但不是对象，比如一个数：`the unwrapped key is not a JSON object`
- 解出来的对象或数组没有 `kty`：`the unwrapped JWK has no kty`
- 解出来的密钥导入时出错，和 [`importKey()`](importkey.md#异常) 相同

**`InvalidAccessError`**

- `unwrappingKey` 的用途里没有 `'unwrapKey'`：`the key's usages do not include "unwrapKey"`
- `unwrappingKey` 的算法和 `unwrapAlgorithm` 不同：`the key is an AES-GCM key and cannot be used with AES-KW`

**`SyntaxError`**、**`NotSupportedError`**、**`TypeError`**

和 [`importKey()`](importkey.md#异常)、[`decrypt()`](decrypt.md#异常) 相同。少了参数：`SubtleCrypto.unwrapKey: 7 arguments required, but only 6 present`。

## 示例

```js
async function main() {
  const kek = await crypto.subtle.generateKey({ name: 'AES-KW', length: 256 }, false, ['wrapKey', 'unwrapKey']);
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const wrapped = await crypto.subtle.wrapKey('raw', key, kek, 'AES-KW');

  const again = await crypto.subtle.unwrapKey('raw', wrapped, kek, 'AES-KW', 'AES-GCM', false, ['decrypt']);
  console.log(JSON.stringify(again.algorithm), again.extractable, again.usages.join(','));
}
main();
```

**结果**：输出 `{"name":"AES-GCM","length":256} false decrypt`。解开的密钥用 `key` 加密的数据能用它解密。

## 和 Web 的差别

和 [`wrapKey()`](wrapkey.md#和-web-的差别) 相同。

## 参见

- [`wrapKey()`](wrapkey.md)
- [`importKey()`](importkey.md)
