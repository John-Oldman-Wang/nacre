---
type: reference
native: "android.widget.Toast$Callback#onToastShown"
---

# `Toast`：`show` 事件

**`show`** 事件在提示出现在屏幕上时派发。

## 语法

```
toast.addEventListener('show', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是这条提示，不带别的数据。

不能取消：`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

- 调了 [`show()`](show.md)，提示排到了、出现在屏幕上。运行时在下一轮派发，不在系统显示它的那一刻派发。
- 每显示一次派发一次。提示收起之后再 `show()`，再派发一次。
- 正在排队或者正在显示时再调 `show()`，不再派发。
- 排队时被 [`cancel()`](cancel.md) 拿出队列的、系统不收的提示，不派发。
- 派发过 `show` 的提示，收起时一定派发 [`close`](close-event.md)。

## 示例

```js
const synced = new Toast({ text: '已同步' });
synced.addEventListener('show', (event) => {
  console.log('出现了', event.target === synced);
});
synced.show();
```

**结果**：提示出现在屏幕上时，控制台输出 `出现了 true`。

## 对应的 Android API

`Toast.Callback.onToastShown()`，用 `Toast.addCallback()` 登记。JS 里用 `addEventListener('show', …)`。

## 参见

- [`close`](close-event.md) 事件：提示收起了
- [`show()`](show.md)
