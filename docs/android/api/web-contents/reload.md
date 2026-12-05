---
type: reference
native: "android.webkit.WebView#reload"
---

# `WebContents`：`reload()` 方法

**`reload()`** 方法重新加载当前的地址。

## 语法

```
reload()
```

### 参数

无。

### 返回值

无（`undefined`）。重新加载派发一轮加载事件：`did-start-loading`、`did-navigate`、`did-finish-load`、`did-stop-loading`，不派发 [`will-navigate`](will-navigate-event.md)。要知道什么时候加载完，听 [`did-stop-loading`](did-stop-loading-event.md)。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'reload': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'reload' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'reload' on 'WebContents': the web page's process is gone; create a new WebView`。

## 说明

重新加载得到的是一张新加载的网页。网页里原来的状态（填到一半的表单、脚本里的变量）不会留下。网页存在 `localStorage`、cookie 里的数据还在。

网页的进程没了之后不能用 `reload()` 恢复，要新建一个 `WebView`，见[网页的进程没了](../web-contents.md#网页的进程没了)。

## 示例

```js
/** @param {WebContents} contents */
function refreshEveryMinute(contents) {
  setInterval(() => {
    if (!contents.isDestroyed() && contents.getURL() !== '') contents.reload();
  }, 60000);
}
```

**效果**：网页放进页面、加载过之后，每 60 秒重新加载一次。网页销毁之后不再调用，不会抛。视图从页面上拿下来期间 `getURL()` 是空串，也不调用。

## 对应的 Android API

`WebView.reload()`。写法照 Electron 的 `contents.reload()`。

## 参见

- [`loadURL()`](loadurl.md)
- [`navigationHistory`](navigationhistory.md)：后退和前进
