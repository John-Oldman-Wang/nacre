---
type: reference
native: "android.content.ClipDescription#getTimestamp"
---

# `ClipDescription`：`timestamp` 属性

**`timestamp`** 只读属性是这份内容被放上剪贴板的时刻。

## 值

一个数，单位毫秒，从 1970 年 1 月 1 日（UTC）算起，和 `Date.now()` 同一种时间；或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 用 [`new ClipData()`](../clip-data/constructor.md) 建的，还没放上过剪贴板，是 `null`。
- 从剪贴板读到的：是放上剪贴板的时刻，`new Date(timestamp)` 就是那个时间。和放上去时 `Date.now()` 的差在 5 秒以内。

## 示例

### 复制超过一分钟的内容不自动填

```js
const d = application.clipboardManager.primaryClipDescription;
const fresh = d !== null && d.timestamp !== null && Date.now() - d.timestamp < 60 * 1000;
console.log(fresh ? '一分钟内复制的' : '没有或太旧');
```

**结果**：剪贴板上的内容是一分钟内放上去的时输出 `一分钟内复制的`，否则输出 `没有或太旧`。

## 对应的 Android API

`ClipDescription.getTimestamp()`。Java 在没放上过剪贴板时给 0，这里是 `null`。

## 参见

- [`ClipboardManager.primaryClipDescription`](../clipboard-manager/primaryclipdescription.md)
