---
type: reference
web: Blob.stream()
---

# `Blob`：`stream()` 方法

**`stream()`** 方法返回一个流，用来一块一块地读 `Blob` 的内容。

## 语法

```
stream()
```

### 参数

无。

### 返回值

[`ReadableStream`](../readable-stream.md)，每一块是一个 `Uint8Array`。

- 每次调用得到一个新的流，各读各的。可以调用任意多次。
- 整个内容作为一块给出，读完这一块，下一次读到结束。空的 `Blob` 一块都没有，第一次读就是结束。
- 每一块是内容的一份拷贝。改写它不影响这个 `Blob`。
- 读完或者 [`cancel()`](../readable-stream/cancel.md) 之后，`Blob` 本身照常能读。

### 异常

**`TypeError`**

用 `call()` 等方式在不是 `Blob` 的对象上调用。

读的时候出错，流进入出错状态，读取器的 `read()` 被拒绝：

**`RangeError`**

内存放不下：`message` 以 `out of memory` 开头。

## 示例

```js
async function main() {
  const blob = new Blob(['前缀-', '后缀']);
  const decoder = new TextDecoder();
  let text = '';
  for await (const chunk of blob.stream()) {
    text += decoder.decode(chunk, { stream: true });
  }
  text += decoder.decode();
  console.log(text);
}
main();
```

**结果**：输出 `前缀-后缀`。

## 和 Web 的差别

规范没有规定每块多大。浏览器把内容分成多块给出（Chrome 每块 64 KB），这里整个内容是一块。

## 参见

- [`ReadableStream`](../readable-stream.md)
- [`slice()`](slice.md)：先切出一段再读
- [`arrayBuffer()`](arraybuffer.md)
