---
type: reference
web: Blob.text()
---

# `Blob`：`text()` 方法

**`text()`** 方法把 `Blob` 的内容按 UTF-8 解码成字符串。

## 语法

```
text()
```

### 参数

无。

### 返回值

`Promise`，完成时得到字符串。可以调用任意多次。解码在后台进行，解码大文本时不会卡住界面。

内容不是合法的 UTF-8 时不报错：不合法的字节换成替换字符 U+FFFD（`'\uFFFD'`），内容末尾不完整的多字节字符换成一个 U+FFFD。开头的 BOM（U+FEFF）被去掉。

### 异常

返回的 `Promise` 在这种情况下被拒绝：

**`RangeError`**

内存放不下：`message` 以 `out of memory` 开头。解出来的文字长过 JS 字符串的上限（约 5.4 亿个字符）时是 `the text from the native side is too long for a JavaScript string`。

## 示例

```js
async function main() {
  const blob = new Blob(['前缀-', '后缀'], { type: 'text/plain' });
  console.log(await blob.text());
}
main();
```

**结果**：输出 `前缀-后缀`。

## 和 Web 的差别

和 Web 相同。

## 参见

- [`arrayBuffer()`](arraybuffer.md)
