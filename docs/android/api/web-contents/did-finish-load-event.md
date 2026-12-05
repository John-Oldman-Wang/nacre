---
type: reference
native: "android.webkit.WebViewClient#onPageFinished"
---

# `WebContents`：`did-finish-load` 事件

**`did-finish-load`** 事件在网页加载完时派发。

## 语法

```
contents.addEventListener('did-finish-load', (event) => {})
```

## 事件对象

[`Event`](../../../api/event.md)，除 `type`、`target` 以外不带字段。不能取消。

## 什么时候派发

网页的主文档加载完时，在 [`did-stop-loading`](did-stop-loading-event.md) 之前。加载失败、被 [`stop()`](stop.md) 停掉时不派发。只改了 `#` 后面的部分时不派发。

一次成功的加载，四个事件的顺序是 `did-start-loading` → `did-navigate` → `did-finish-load` → `did-stop-loading`。`loadURL()` 返回的 `Promise` 兑现时，这几个事件都已经派发过了。

标题可能在这个事件之后才到，要标题就监听 [`page-title-updated`](page-title-updated-event.md)。

## 示例

```js
/** @param {WebContents} contents */
function greetPage(contents) {
  contents.addEventListener('did-finish-load', () => {
    contents.send('hello', 'from app');
  });
}
```

**效果**：网页每次加载完，App 给它的预加载脚本发一条 `hello` 消息。没配预加载脚本时消息被丢掉，不报错。

## 对应的 Android API

`WebViewClient.onPageFinished()`，没被停掉的那一次。事件名照 Electron 的 `did-finish-load`。

## 参见

- [`did-fail-load`](did-fail-load-event.md)
- [`loadURL()`](loadurl.md)
