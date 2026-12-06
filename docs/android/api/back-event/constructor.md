---
type: reference
---

# `BackEvent()` 构造函数

**`BackEvent()`** 构造函数创建一个 [`BackEvent`](../back-event.md)。

页面派发的 `backstart`、`backprogress` 由运行时创建。自己创建一个，用来在测试里用 `dispatchEvent()` 模拟返回手势。

## 语法

```
new BackEvent(type)
new BackEvent(type, { progress, touchX, touchY, swipeEdge, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。页面派发的是 `'backstart'`、`'backprogress'`。

**`options.progress`**

可选，对应 [`progress`](progress.md)。按 `Number()` 转成数，`'0.5'` 得到 `0.5`。不给是 `0`。

**`options.touchX`**、**`options.touchY`**

可选，对应 [`touchX`](touchx.md)、[`touchY`](touchy.md)，单位 dp。一个数或者 `null`，数按 `Number()` 转换。不给是 `null`。

**`options.swipeEdge`**

可选，对应 [`swipeEdge`](swipeedge.md)：`'left'`、`'right'` 或 `'none'`，按 `String()` 转成字符串。不给是 `'none'`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `BackEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'BackEvent': 1 argument required, but only 0 present.`
- `progress` 转换后不是有限的数：比如传 `'abc'`，抛 `BackEvent: init.progress must be a finite number, got "abc"`。
- `touchX`、`touchY` 不是 `null`，转换后也不是有限的数：比如 `touchX` 传 `'abc'`，抛 `BackEvent: init.touchX must be a finite number, got "abc"`。
- `swipeEdge` 不是 `'left'`、`'right'` 或 `'none'`：比如 `BackEvent: init.swipeEdge has no value "top"; expected one of: left / right / none`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new BackEvent('backprogress', { progress: 0.5, touchX: 10, touchY: 20, swipeEdge: 'right' });
console.log(event.progress, event.touchX, event.touchY, event.swipeEdge, event.cancelable);

const empty = new BackEvent('backstart');
console.log(empty.progress, empty.touchX, empty.touchY, empty.swipeEdge);
```

**结果**：控制台依次输出 `0.5 10 20 right false` 和 `0 null null none`。

## 对应的 Android API

没有对应的系统 API。系统调 `OnBackPressedCallback.handleOnBackStarted`、`handleOnBackProgressed` 时，运行时创建这个事件对象。

## 参见

- [`BackEvent`](../back-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
