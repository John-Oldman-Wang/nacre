---
type: reference
native: "android.content.ClipData#getDescription"
---

# `ClipData`：`description` 属性

**`description`** 只读属性是这份内容的说明：一个 [`ClipDescription`](../clip-description.md)，有标签、MIME 类型、什么时候放上剪贴板的这些信息。

## 值

一个 [`ClipDescription`](../clip-description.md)。

- 可读：是。同一个 `ClipData` 每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 用 [`new ClipData()`](constructor.md) 建的：标签和 `isSensitive` 是构造时给的，MIME 类型按项算出来，`timestamp` 和 `isStyledText` 是 `null`。
- 从 [`primaryClip`](../clipboard-manager/primaryclip.md) 读到的：是系统给的说明，`timestamp` 是放上剪贴板的时刻。

## 示例

```js
const clip = new ClipData({ label: '链接', items: [{ uri: 'https://example.com/a?b=1' }] });
console.log(clip.description.label, clip.description.mimeTypes.join(','), clip.description.timestamp);
```

**结果**：控制台输出 `链接 text/uri-list null`。

## 对应的 Android API

`ClipData.getDescription()`。

## 参见

- [`ClipDescription`](../clip-description.md)
- [`items`](items.md)
