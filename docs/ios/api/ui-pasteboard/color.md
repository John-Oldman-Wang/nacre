---
type: reference
native: UIPasteboard.color
---

# `UIPasteboard`：`color` 属性

**`color`** 属性是剪贴板里的第一个颜色。读它取出内容，写它替换内容。

## 值

读出来是颜色字符串或 `null`；写的时候收颜色字符串、[`UIColor`](../ui-color.md) 或 `null`。颜色字符串的写法见 [`UIColor`](../ui-color.md)。

- 可读，可写。
- 读：第一个颜色。剪贴板里没有颜色时是 `null`。写进去的字符串原样读回，比如写 `'#336699'` 读到 `'#336699'`；写的是 `UIColor`，或者颜色是别的 App 放的，读到的是运行时给这个颜色的字符串写法，和读视图的 `backgroundColor` 时一样，比如 `UIColor.redColor` 读到 `'red'`。
- 写一个颜色：替换剪贴板里原有的全部内容，放成一条。
- 写 `null` 或 `undefined`：清空剪贴板。

> **注意**：内容来自别的 App 时，读 `color` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。

### 写错时

写的不是合法的颜色时不抛异常，控制台打一条警告，剪贴板不变：`[Nacre] color: "not-a-color" is not a valid color, ignored`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.color = '#336699';
console.log(scratch.color, scratch.hasColors);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `#336699 true`。

## 对应的 iOS API

`UIPasteboard.color`。ObjC 里是 `UIColor`，这里读写都是颜色字符串，写的时候也收 `UIColor`。

## 参见

- [`colors`](colors.md)：全部的颜色
- [`UIColor`](../ui-color.md)：颜色字符串的写法
