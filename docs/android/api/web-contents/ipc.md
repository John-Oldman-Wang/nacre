---
type: reference
native: "androidx.webkit.WebViewCompat#addWebMessageListener"
---

# `WebContents`：`ipc` 属性

**`ipc`** 只读属性用来应答网页的预加载脚本用 `ipcRenderer.invoke()` 发来的请求。它有 `handle()` 和 `removeHandler()` 两个方法。

## 值

一个对象，有下面两个方法。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读是同一个对象。视图自由时也能登记处理函数，放进页面之后开始收到请求。
- 只管请求和应答。网页用 `ipcRenderer.send()` 发来的单向消息不经过它，在 [`ipc-message`](ipc-message-event.md) 事件里收。

## `ipc.handle()`

给一个频道登记处理函数。网页那边 `ipcRenderer.invoke(channel, ...args)` 时调用它，它的返回值交回网页。

### 语法

```
ipc.handle(channel, listener)
```

### 参数

**`channel`**

频道名，字符串，按 `String()` 转换。

**`listener`**

处理函数，收到 `(event, ...args)`：

- `event.sender`：发来请求的那张网页，就是这个 `WebContents`。
- `...args`：网页那边 `invoke()` 时 `channel` 后面的参数，按 JSON 传过来，规则见[值怎么传](../web-contents.md#值怎么传)。参数来自网页，属于不可信的输入。

处理函数可以是异步的。网页那边的 `Promise` 按它的结果定：

| 处理函数 | 网页那边 |
| --- | --- |
| 返回一个值，或者返回的 `Promise` 兑现成一个值 | 兑现成这个值（按 JSON 传） |
| 什么都不返回 | 兑现成 `undefined` |
| 抛了异常，或者返回的 `Promise` 被拒绝 | 以 `Error` 拒绝，`message` 是 `Error invoking remote method 'ask': Error: 故意的`：频道名，加上这边错误转成字符串的样子 |
| 返回值里有函数 | 以 `Error` 拒绝，`message` 是 `Error invoking remote method 'ask': TypeError: ipc.handle: functions cannot be sent` |

网页 `invoke()` 了一个没登记的频道时，网页那边以 `Error` 拒绝：`Error invoking remote method 'nobody': Error: No handler registered for 'nobody'`。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

`listener` 不是函数：`handle: the listener must be a function, got 5`，最后是传进来的值。

**`Error`**

这个频道已经有处理函数了：`Attempted to register a second handler for 'ask'`。要换处理函数，先调 `removeHandler()`。

## `ipc.removeHandler()`

去掉一个频道的处理函数。之后网页再 `invoke()` 这个频道，按没登记处理。

### 语法

```
ipc.removeHandler(channel)
```

### 参数

**`channel`**

频道名，字符串，按 `String()` 转换。

### 返回值

无（`undefined`）。

### 异常

无。这个频道没有处理函数时什么都不做。

## 示例

App 这边：

```js
/** @param {WebContents} contents */
function serveUser(contents) {
  contents.ipc.handle('get-user', async (event, id) => {
    if (typeof id !== 'number') throw new Error('bad id');
    return { id, name: 'Alice' };
  });
}
```

预加载脚本里：

```javascript
contextBridge.exposeInMainWorld('app', {
  getUser: (id) => ipcRenderer.invoke('get-user', id),
});
```

网页里：

```javascript
const user = await app.getUser(7);
```

**效果**

- 网页里的 `user` 是 `{ id: 7, name: 'Alice' }`。
- 网页传了不是数的 `id` 时，网页那边的 `Promise` 被拒绝，`message` 是 `Error invoking remote method 'get-user': Error: bad id`。

## 对应的 Android API

AndroidX `webkit` 的 `WebViewCompat.addWebMessageListener()`：网页发来的请求从 `WebMessageListener.onPostMessage()` 进来，应答用 `JavaScriptReplyProxy.postMessage()` 发回去。JS 里只登记处理函数，请求和应答的配对由运行时做。写法照 Electron 的 `contents.ipc.handle()`。

## 参见

- [预加载脚本](../web-view.md#预加载脚本)：网页那头的 `ipcRenderer.invoke()`
- [让网页向 App 要一个结果](../../guides/web-page-messaging.md#让网页向-app-要一个结果)
- [`ipc-message`](ipc-message-event.md)：网页发来的单向消息
