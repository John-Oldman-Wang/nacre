---
type: reference
native: "android.webkit.WebViewClient#onPageStarted"
---

# `WebContents`：`did-start-loading` 事件

**`did-start-loading`** 事件在网页开始加载时派发。

## 语法

```
contents.addEventListener('did-start-loading', (event) => {})
```

## 事件对象

[`Event`](../../../api/event.md)，除 `type`、`target` 以外不带字段。不能取消。

## 什么时候派发

- App 调 [`loadURL()`](loadurl.md)、[`loadFile()`](loadfile.md)、[`reload()`](reload.md)、后退、前进之后，系统开始加载时。
- 用户在网页里点链接、网页的脚本跳转，开始加载新的文档时。
- 加载失败时也派发，接着是 [`did-fail-load`](did-fail-load-event.md) 和 [`did-stop-loading`](did-stop-loading-event.md)。

一次加载只派发一次，和 [`did-stop-loading`](did-stop-loading-event.md) 成对。只改了 `#` 后面的部分时不派发。从这个事件起 [`isLoading()`](isloading.md) 是 `true`。

## 示例

```js
/** @param {WebContents} contents @param {View} spinner */
function trackLoading(contents, spinner) {
  contents.addEventListener('did-start-loading', () => { spinner.visibility = 'visible'; });
  contents.addEventListener('did-stop-loading', () => { spinner.visibility = 'gone'; });
}
```

**效果**：网页加载期间 `spinner` 显示，加载完、失败或者被停掉之后隐藏。

## 对应的 Android API

`WebViewClient.onPageStarted()`，一次加载的第一次。事件名照 Electron 的 `did-start-loading`。

## 参见

- [`did-stop-loading`](did-stop-loading-event.md)
- [知道加载到哪一步了](../../guides/web-pages.md#知道加载到哪一步了)
