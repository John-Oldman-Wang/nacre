---
type: reference
web: SubtleCrypto.digest()
---

# `SubtleCrypto`：`digest()` 方法

**`digest()`** 方法算一段数据的摘要：一串固定长度的字节，数据改动一个字节，摘要就完全不同。

## 语法

```
digest(algorithm, data)
```

### 参数

**`algorithm`**

摘要算法：`'SHA-1'`、`'SHA-256'`、`'SHA-384'`、`'SHA-512'`，或者写成 `{ name: 'SHA-256' }`。名字不区分大小写。SHA-1 已经不能防止有人故意造出摘要相同的两段数据，只在对接老系统时用。

**`data`**

要算摘要的数据：`ArrayBuffer`、类型数组或 `DataView`，可以是空的。字节在调用的那一刻复制，之后改原来的数组不影响结果。

### 返回值

`Promise`，完成时得到一个 `ArrayBuffer`：SHA-1 是 20 字节，SHA-256 是 32 字节，SHA-384 是 48 字节，SHA-512 是 64 字节。

### 异常

返回的 `Promise` 在这些情况下被拒绝，方法本身不会同步抛异常：

**`NotSupportedError`**

算法不是上面四种，例如 `'SHA-224'`、`'MD5'`：`the algorithm "SHA-224" is not supported for digest`。

**`TypeError`**

- `data` 不是字节，例如字符串或普通数组：`data must be an ArrayBuffer, a typed array or a DataView`
- `algorithm` 是对象但没有 `name`：`the algorithm needs a name`
- 少了参数：`SubtleCrypto.digest: 2 arguments required, but only 1 present`

## 示例

### 算一段文字的 SHA-256

```js
async function main() {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc'));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  console.log(hex);
}
main();
```

**结果**：输出 `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`。

### 摘要的长度

```js
async function main() {
  const empty = new Uint8Array(0);
  for (const name of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) {
    const hash = await crypto.subtle.digest(name, empty);
    console.log(name, hash.byteLength);
  }
}
main();
```

**结果**：依次输出 `SHA-1 20`、`SHA-256 32`、`SHA-384 48`、`SHA-512 64`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`sign()`](sign.md)：要防止别人伪造时，用带密钥的 HMAC，不用摘要
- [`TextEncoder`](../text-encoder.md)：把文字转成字节
