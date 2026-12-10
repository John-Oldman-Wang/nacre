---
type: reference
native: "-[UIPasteboard valueForPasteboardType:]"
---

# `UIPasteboard`：`valueForPasteboardType()` 方法

**`valueForPasteboardType()`** 方法取出第一条内容里某种类型的值。

## 语法

```
valueForPasteboardType(type)
```

### 参数

**`type`**

类型标识符，字符串。不是字符串时按 `String()` 转换。

### 返回值

这种表示的值，见[值怎么对应](../ui-pasteboard.md#值怎么对应)：字符串、数、布尔、`Date`、`Blob`、数组、普通对象、`URL` 对象、`UIImage`、`UIColor` 或 `NSAttributedString`。第一条里没有这种类型时是 `null`。

### 异常

无。

## 说明

- 只看第一条。别的条目用 [`valuesForPasteboardType()`](valuesforpasteboardtype.md)。
- 内容来自别的 App 时会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [{ 'public.utf8-plain-text': 'three' }];
console.log(scratch.valueForPasteboardType('public.utf8-plain-text'));
console.log(scratch.valueForPasteboardType('com.example.none'));
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：先输出 `three`，再输出 `null`。

## 对应的 iOS API

`-[UIPasteboard valueForPasteboardType:]`。

## 参见

- [`setValue()`](setvalue.md)
- [`dataForPasteboardType()`](dataforpasteboardtype.md)：取原始字节
