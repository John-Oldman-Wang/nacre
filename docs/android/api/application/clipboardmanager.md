---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`：`clipboardManager` 属性

**`clipboardManager`** 只读属性是 App 的 [`ClipboardManager`](../clipboard-manager.md)：读写系统剪贴板，剪贴板变了时的事件。

## 值

一个 `ClipboardManager`。

- 可读：是。每次读到的是同一个对象，`application.clipboardManager === application.clipboardManager` 是 `true`。
- 可写：否。
- 在 `main.js` 的最外层就能读，不用等页面。

## 示例

```js
const cm = application.clipboardManager;
console.log(cm instanceof ClipboardManager, cm === application.clipboardManager);
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

`Context.getSystemService(ClipboardManager.class)`。

## 参见

- [`ClipboardManager`](../clipboard-manager.md)
