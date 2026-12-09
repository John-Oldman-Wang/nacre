---
type: reference
native: window unhandledrejection event
---

# `Application`：`unhandledrejection` 事件

**`unhandledrejection`** 事件在一个 `Promise` 被拒绝、却没有挂处理函数时派发。它由运行时自己派发，不来自系统。

## 语法

```
application.addEventListener('unhandledrejection', (event) => { })
```

## 事件对象

[`PromiseRejectionEvent`](../promise-rejection-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`promise`](../promise-rejection-event/promise.md) | `Promise` | 被拒绝的那个 `Promise` |
| [`reason`](../promise-rejection-event/reason.md) | `unknown` | 拒绝的原因 |

`target` 是 `application`。`cancelable` 是 `true`：调 `preventDefault()` 的效果是运行时不再输出默认的错误日志。

## 什么时候派发

- `Promise` 被拒绝，到运行时检查时还没有挂处理函数（`.catch()`、`.then()` 的第二个参数、`await`），就派发。拒绝的同时就挂上了处理函数的不派发。
- `async` 函数里抛出、调用的地方没有 `await` 也没有 `.catch()` 的异常走这里。
- 上报之后又挂上了处理函数，运行时再派发一次 [`rejectionhandled`](rejectionhandled-event.md)。
- 没有监听器调 `preventDefault()` 时，运行时输出一条错误级别的日志，开头是 `Uncaught (in promise)`，后面是拒绝的原因。

## 示例

```js
application.addEventListener('unhandledrejection', (e) => {
  console.log('没处理的拒绝', String(e.reason));
  e.preventDefault();
});

Promise.reject(new Error('没人接的拒绝'));
```

**结果**

- 控制台输出 `没处理的拒绝 Error: 没人接的拒绝`。
- 因为调了 `preventDefault()`，运行时不再输出默认的错误日志。

## 对应的 Android API

没有对应的系统 API。对应浏览器的 `window` 上的 `unhandledrejection` 事件。

## 参见

- [统一处理错误](../../guides/handle-errors.md)
- [`PromiseRejectionEvent`](../promise-rejection-event.md)
- [`rejectionhandled`](rejectionhandled-event.md)：上报之后又被处理了
- [`error`](error-event.md)：没被捕获的异常
