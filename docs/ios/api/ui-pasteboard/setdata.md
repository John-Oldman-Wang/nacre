---
type: reference
native: "-[UIPasteboard setData:forPasteboardType:]"
---

# `UIPasteboard`：`setData()` 方法

**`setData()`** 方法用一种类型放一段二进制数据，替换剪贴板里原有的全部内容。

## 语法

```
setData(data, { forPasteboardType })
```

### 参数

**`data`**

[`Blob`](../blob.md)。放进去的是它的字节，`Blob` 自己的 `type` 不起作用。

**`options.forPasteboardType`**

类型标识符，字符串，必填，说明这段字节是什么格式，比如 `'public.png'`。不是字符串时按 `String()` 转换。

### 返回值

无（`undefined`）。

### 异常

写错时剪贴板不变。

**`TypeError`**

- `data` 不是 `Blob`：`setData needs a Blob, got an object`。`ArrayBuffer` 和 `Uint8Array` 先包成 `new Blob([bytes])`。
- 没有传 `forPasteboardType`：`setData: options.forPasteboardType is required`。

## 说明

- 放完之后剪贴板里只有一条，这一条只有这一种表示。
- 系统不检查字节和类型对不对得上。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.setData(new Blob([Uint8Array.of(9, 8, 7)]), { forPasteboardType: 'com.example.bin' });
const data = scratch.dataForPasteboardType('com.example.bin');
if (data !== null) {
  console.log(data.size);
}
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `3`。

## 对应的 iOS API

`-[UIPasteboard setData:forPasteboardType:]`。ObjC 里是 `NSData`，这里是 `Blob`。

## 参见

- [`dataForPasteboardType()`](dataforpasteboardtype.md)：读回来
