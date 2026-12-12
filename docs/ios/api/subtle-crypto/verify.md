---
type: reference
web: SubtleCrypto.verify()
---

# `SubtleCrypto`：`verify()` 方法

**`verify()`** 方法核对一个签名（HMAC、RSASSA-PKCS1-v1_5、RSA-PSS、ECDSA 或 Ed25519）和一段数据是否对得上。

## 语法

```
verify(algorithm, key, signature, data)
```

### 参数

**`algorithm`**

签名算法和它的参数，写法与 [`sign()`](sign.md#参数) 相同：`'HMAC'`、`'RSASSA-PKCS1-v1_5'`、`{ name: 'RSA-PSS', saltLength }`、`{ name: 'ECDSA', hash }` 或 `'Ed25519'`。

**`key`**

对应的验证密钥：算签名时用的 HMAC 密钥（或字节相同的另一个），或者 RSA / ECDSA / Ed25519 公钥，用途里要有 `'verify'`。

**`signature`**

要核对的签名：`ArrayBuffer`、类型数组或 `DataView`。

**`data`**

签名对应的数据。

`signature` 和 `data` 的字节都在调用的那一刻复制，之后改原来的数组不影响结果。

### 返回值

`Promise`，完成时得到布尔值：签名和数据对得上是 `true`，否则是 `false`。签名不对不算出错，不会拒绝。长度不同的签名（比如截短了的）得到 `false`。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`InvalidAccessError`**

- 密钥算法不对，或者用了非对称私钥而不是公钥：`the key is an AES-GCM key and cannot be used with HMAC`、`a public key is required to verify`、`ECDSA verify requires a public key`、`Ed25519 verify requires a public key`
- 密钥的用途里没有 `'verify'`：`the key's usages do not include "verify"`

**`NotSupportedError`**

算法不支持，例如 `'Ed448'`：`the algorithm "Ed448" is not supported for verify`。

**`TypeError`**

- `signature` 或 `data` 不是字节：`signature must be an ArrayBuffer, a typed array or a DataView`
- 少了参数：`SubtleCrypto.verify: 4 arguments required, but only 3 present`

## 示例

```js
async function main() {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  const data = encoder.encode('amount=10');
  const signature = await crypto.subtle.sign('HMAC', key, data);
  console.log(await crypto.subtle.verify('HMAC', key, signature, data));
  console.log(await crypto.subtle.verify('HMAC', key, signature, encoder.encode('amount=99')));
}
main();
```

**结果**：依次输出 `true`、`false`。

## 和 Web 的差别

和 [`sign()`](sign.md#和-web-的差别) 相同。

## 参见

- [`sign()`](sign.md)
