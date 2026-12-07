---
type: reference
native: android.content.ClipDescription
status: partial
---

# `ClipDescription`

**`ClipDescription`** 表示剪贴板上一份内容的说明：标签、MIME 类型、什么时候放上剪贴板的、是不是敏感内容、是不是从别的设备同步过来的。它不含内容本身。

它是一个值：冻结的，不能改。它有两个来处：每个 [`ClipData`](clip-data.md) 的 [`description`](clip-data/description.md)；剪贴板的 [`primaryClipDescription`](clipboard-manager/primaryclipdescription.md)，后者不取剪贴板上的内容。

MIME 类型是标明数据格式的字符串，比如 `'text/plain'`（纯文字）、`'text/html'`（HTML）。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new ClipDescription()` 抛：

```
TypeError: Illegal constructor: ClipDescription is built with a ClipData
```

用 [`new ClipData()`](clip-data/constructor.md) 建 `ClipData` 时，它的说明跟着建好。

## 实例属性

全部只读，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`label`](clip-description/label.md) <small>只读</small> | 给用户看的标签 |
| [`mimeTypes`](clip-description/mimetypes.md) <small>只读</small> | 内容的 MIME 类型 |
| [`timestamp`](clip-description/timestamp.md) <small>只读</small> | 放上剪贴板的时刻，1970 年起的毫秒 |
| [`isStyledText`](clip-description/isstyledtext.md) <small>只读</small> | 第一项是不是带样式的文字 |
| [`isSensitive`](clip-description/issensitive.md) <small>只读</small> | 是不是标成了敏感内容 |
| [`isRemoteDevice`](clip-description/isremotedevice.md) <small>只读</small> | 是不是在别的设备上复制、同步过来的 |

## 示例

### 看剪贴板上是什么，不取内容

从空白 App 开始，看剪贴板上有没有东西、是什么时候复制的。

```js
const d = application.clipboardManager.primaryClipDescription;
if (d === null) {
  console.log('剪贴板是空的');
} else {
  const time = d.timestamp === null ? '不知道' : new Date(d.timestamp).toISOString();
  console.log(d.mimeTypes.join(', '), time);
}
```

**效果**：剪贴板是空的时输出 `剪贴板是空的`；有内容时输出它的 MIME 类型和复制的时间，比如 `text/plain 2026-12-07T08:30:00.000Z`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `description.getLabel()` | `description.label` |
| `description.getMimeTypeCount()`、`getMimeType(i)` | `description.mimeTypes` |
| `description.hasMimeType('text/plain')` | `description.mimeTypes.includes('text/plain')` |
| `description.getTimestamp()` | `description.timestamp` |
| `description.isStyledText()` | `description.isStyledText` |
| `description.getExtras()` 里的 `EXTRA_IS_SENSITIVE` | `description.isSensitive` |
| `description.getExtras()` 里的 `EXTRA_IS_REMOTE_DEVICE` | `description.isRemoteDevice` |

## 参见

- [`ClipData`](clip-data.md)：说明属于它
- [`ClipboardManager`](clipboard-manager.md)：`primaryClipDescription` 读剪贴板上的说明
