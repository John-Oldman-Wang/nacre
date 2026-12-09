---
type: reference
native: "android.widget.Toast$Callback#onToastHidden"
---

# `Toast`：`close` 事件

**`close`** 事件在提示从屏幕上收起时派发：显示的时间到了，或者调了 [`cancel()`](cancel.md)。

## 语法

```
toast.addEventListener('close', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是这条提示，不带别的数据，分不出是时间到了还是被 `cancel()` 收起的。

不能取消：`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

- 提示显示了 [`duration`](duration.md) 那么久，系统把它收起。
- 提示正在显示时调了 `cancel()`。
- 运行时在下一轮派发，不在系统收起它的那一刻派发。
- 只有派发过 [`show`](show-event.md) 的提示才派发 `close`，一次 `show` 对应一次 `close`。排队时被 `cancel()` 拿出队列的、系统不收的提示，两个事件都不派发。
- 收到 `close` 之后可以再调 [`show()`](show.md)。

## 示例

```js
const first = new Toast({ text: '第一步完成' });
first.addEventListener('close', () => {
  new Toast({ text: '开始第二步' }).show();
});
first.show();
```

**效果**：「第一步完成」显示约 2 秒，收起之后显示「开始第二步」。

## 对应的 Android API

`Toast.Callback.onToastHidden()`，用 `Toast.addCallback()` 登记。JS 里用 `addEventListener('close', …)`。

## 参见

- [`show`](show-event.md) 事件：提示出现了
- [`cancel()`](cancel.md)
