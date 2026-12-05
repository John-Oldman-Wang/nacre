---
type: reference
native: "androidx.webkit.WebViewCompat#addDocumentStartJavaScript"
---

# `WebContents`：`preload-error` 事件

**`preload-error`** 事件在预加载脚本执行时抛了异常时派发。

## 语法

```
contents.addEventListener('preload-error', (event) => {})
```

## 事件对象

[`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)，除 `type`、`target` 以外带两个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`preloadPath`](../web-contents-preload-error-event/preloadpath.md) | 字符串 | 建 `WebView` 时 `webPreferences.preload` 写的路径 |
| [`error`](../web-contents-preload-error-event/error.md) | `Error` | 抛出的错误 |

不能取消。

## 什么时候派发

预加载脚本在每张网页开始加载时执行，执行到一半抛了异常时派发，每张网页一次。

- 抛之前的语句已经执行了。
- 网页照常加载。
- 预加载脚本的文件读不到、有语法错，不派发这个事件：`new WebView()` 当场就抛了，见 [`WebView()`](../web-view/constructor.md#异常)。

## 示例

```js
/** @param {WebContents} contents */
function reportPreload(contents) {
  contents.addEventListener('preload-error', (e) => {
    console.error('预加载脚本出错', e.preloadPath, e.error.message);
  });
}
```

**效果**：预加载脚本里有 `throw new Error("坏了")` 时，网页每次加载，App 的控制台输出一次 `预加载脚本出错`、路径和 `Error: 坏了`。

## 对应的 Android API

Java 没有对应的回调：预加载脚本由 AndroidX `webkit` 的 `WebViewCompat.addDocumentStartJavaScript()` 注入，运行时在网页里接住它抛的异常，再交回 App。事件名照 Electron 的 `preload-error`。

## 参见

- [预加载脚本](../web-view.md#预加载脚本)
- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
