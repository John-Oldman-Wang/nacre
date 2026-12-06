---
type: reference
native: "-[WKWebView evaluateJavaScript:completionHandler:]"
---

# `WebContents`：`send()` 方法

**`send()`** 方法给网页的预加载脚本发一条消息。预加载脚本用 [`ipcRenderer.on()`](../ipc-renderer/on.md) 收。

## 语法

```
send(channel, ...args)
```

### 参数

**`channel`**

频道名，字符串。不是字符串的按 `String()` 转。

**`args`**

任意个参数。每一个只能是 `null`、字符串、有限的数、布尔、数组和普通对象，可以嵌套。对象里值是 `undefined` 的属性当作没有；参数或数组的元素是 `undefined` 时，网页收到 `null`。

### 返回值

无（`undefined`）。网页收没收到不告诉 App。

### 异常

**`TypeError`**

网页已经销毁：`Object has been destroyed`。

**[`DOMException`](../dom-exception.md)，`name` 是 `'DataCloneError'`**

参数里有不能发的值：函数、Symbol、BigInt、`NaN`、`Infinity`、`Date` 和 `Map` 这类不是普通对象的对象、带 `toJSON` 方法的对象（这个方法是一个函数成员）、自己引用自己的结构、含有不成对代理项的字符串。报错里写明是第几个参数的哪个位置：

- `send: argument 1: function cannot be sent; only null, strings, finite numbers, booleans, arrays and plain objects of those`
- `send: argument 2: only plain objects can be sent, got Date`

## 说明

网页还没加载、或者没配预加载脚本、或者预加载脚本没有监听这个频道时，消息没人收，直接丢掉，不报错。所以要在 [`did-finish-load`](did-finish-load-event.md) 之后再发。

## 示例

App 这边：

```js
const web = new WebView({ webPreferences: { preload: 'JS/web/preload.js' } });
web.webContents.addEventListener('did-finish-load', () => {
  web.webContents.send('theme', 'dark');
});
web.webContents.loadURL('https://my.app/');
```

预加载脚本 `JS/web/preload.js` 里：

```javascript
ipcRenderer.on('theme', (event, name) => {
  document.documentElement.dataset.theme = name;
});
```

**效果**：网页加载完后，`<html>` 上多了 `data-theme="dark"`。

## 和 Electron 的差别

和 Electron 的 `contents.send(channel, ...args)` 相同。Electron 按结构化克隆发，能发 `Date`、`Map`、`Set` 和二进制；这里只能发上面那几种纯数据，这些值当场抛 `DataCloneError`。

对应的 iOS 原生写法是用 `evaluateJavaScript:` 调网页里的一个函数，由运行时代做。

## 参见

- [`ipcRenderer.on()`](../ipc-renderer/on.md)：预加载脚本这一头怎么收
- [App 主动通知网页](../../guides/web-page-messaging.md#app-主动通知网页)
