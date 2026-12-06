---
type: reference
---

# `WebSocket`：`ping()` 方法

**`ping()`** 方法返回一个 Promise，这个 Promise 总是以 `NotSupportedError` 被拒绝。它不发出任何东西，不影响连接。

要确认连接还通，和服务器约定一条心跳消息：定时发一条，服务器收到就回一条。写法见[检查连接是否还通](../../guides/websocket.md#检查连接是否还通)。

## 语法

```
ping()
```

### 参数

无。

### 返回值

Promise，总是被拒绝。拒绝的是一个 [`DOMException`](../dom-exception.md)，`name` 是 `'NotSupportedError'`（真机实测），`message` 是 `ping: not supported on Android (OkHttp has no manual ping)`。

### 异常

不直接抛异常。

## 示例

```js
const ws = new WebSocket('wss://echo.websocket.org');
ws.addEventListener('open', () => {
  ws.ping().catch((err) => console.log(err.name));
});
```

**结果**：连上后输出 `NotSupportedError`。

## 和 Web 的差别

Web 没有这个方法。

## 参见

- [检查连接是否还通](../../guides/websocket.md#检查连接是否还通)：用心跳消息检查连接
- [保持一条长期使用的连接](../../guides/websocket.md#保持一条长期使用的连接)
