---
type: reference
web: Blob.slice()
---

# `Blob`：`slice()` 方法

**`slice()`** 方法取 `Blob` 里的一段字节，得到一个新的 `Blob`。原来的 `Blob` 不变。

## 语法

```
slice()
slice(start)
slice(start, end)
slice(start, end, contentType)
```

### 参数

**`start`** <small>可选</small>

从第几个字节开始，从 0 数，包括这个字节。不传或传 `undefined` 时是 0。

- 负数从末尾往前数：`-2` 是倒数第 2 个字节。
- 超出范围的截到边上：大于 [`size`](size.md) 时得到空的 `Blob`；负得超过 `size` 时从 0 开始。

**`end`** <small>可选</small>

到第几个字节为止，不包括这个字节。不传或传 `undefined` 时是 [`size`](size.md)。负数和超出范围的处理和 `start` 一样。`start` 在 `end` 之后时得到空的 `Blob`。

`start` 和 `end` 先用 `Number()` 转成数，再取整：

| 传的值 | 当成 |
| --- | --- |
| 小数 | 最近的整数；正好在两个整数中间时取偶数：`1.5` 和 `2.5` 都是 `2`，`-1.5` 是 `-2` |
| `NaN`、转不成数的字符串（`'abc'`）、`{}` | `0` |
| `null` | `0` |
| `true`、`false` | `1`、`0` |
| `Infinity`、`-Infinity` | 截到末尾、截到开头 |

**`contentType`** <small>可选</small>

新 `Blob` 的 [`type`](type.md)。先用 `String()` 转成字符串，再全部转成小写：`'Text/HTML'` 得到 `'text/html'`。

- 字符串里有可打印的 ASCII 字符（空格到 `~`，U+0020 到 U+007E）以外的字符时，`type` 是空串 `''`。换行、`é`、汉字都算。
- 不传或传 `undefined` 时，`type` 是空串。**它不沿用原来那个 `Blob` 的 `type`**，要保留就自己传进去：`blob.slice(0, 10, blob.type)`。
- 传 `null` 得到 `'null'`。

### 返回值

一个新的 [`Blob`](../blob.md)，内容是原来那个 `Blob` 第 `start` 到 `end - 1` 个字节。

- 每次调用都得到一个新的 `Blob`。
- 得到的是普通的 `Blob`：在 `Blob` 的子类的实例上调用，得到的也不是那个子类的实例。
- 切出来的 `Blob` 和别的 `Blob` 一样：可以读（[`arrayBuffer()`](arraybuffer.md)、[`text()`](text.md)、[`stream()`](stream.md)），可以再切，可以交给 [`fetch()`](../fetch.md) 当请求体。
- 切是按字节切的。切在一个多字节字符的中间时，[`text()`](text.md) 把不完整的部分解成替换字符 U+FFFD。

### 异常

**`TypeError`**

- `start`、`end` 是 `Symbol` 或 `BigInt`。
- `contentType` 是 `Symbol`。
- 用 `call()` 等方式在不是 `Blob` 的对象上调用。

**`RangeError`**

内存放不下切出来的内容：`message` 以 `out of memory` 开头。

## 示例

### 取一段文字

```js
async function main() {
  const blob = new Blob(['abcdef'], { type: 'text/plain' });
  console.log(await blob.slice(1, 3).text());
  console.log(await blob.slice(-2).text());
  console.log(blob.slice(4, 2).size);
  console.log(JSON.stringify(blob.slice().type));
}
main();
```

**结果**

- 输出 `bc`：第 1 到第 2 个字节。
- 输出 `ef`：最后 2 个字节。
- 输出 `0`：开头在结尾之后，得到空的 `Blob`。
- 输出 `""`：不传 `contentType` 时 `type` 是空串。

### 分段上传

```js
async function upload(blob) {
  const chunkSize = 1024 * 1024;
  for (let offset = 0; offset < blob.size; offset += chunkSize) {
    const chunk = blob.slice(offset, offset + chunkSize, 'application/octet-stream');
    await fetch('https://example.com/upload?offset=' + offset, { method: 'PUT', body: chunk });
  }
}
```

**效果**：把 `blob` 按 1 MB 一段发出去，一次一个请求。最后一段不足 1 MB 时，`offset + chunkSize` 超出 `size`，截到末尾。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`stream()`](stream.md)
- [`fetch()`](../fetch.md)：把 `Blob` 当请求体发送
