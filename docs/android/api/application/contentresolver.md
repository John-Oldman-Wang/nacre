---
type: reference
native: "android.content.Context#getContentResolver"
---

# `Application`：`contentResolver` 属性

**`contentResolver`** 只读属性是 App 的 [`ContentResolver`](../content-resolver.md)：按 `content://` 这类地址读内容，比如键盘发来的图片。

## 值

一个 `ContentResolver`。

- 可读：是。每次读到的是同一个对象，`application.contentResolver === application.contentResolver` 是 `true`。
- 可写：否。
- 所有 Android 版本上都有。在 `main.js` 的最外层就能读，不用等页面。

## 示例

```js
const resolver = application.contentResolver;
console.log(resolver instanceof ContentResolver, resolver === application.contentResolver);
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

`Context.getContentResolver()`。

## 参见

- [`ContentResolver`](../content-resolver.md)
