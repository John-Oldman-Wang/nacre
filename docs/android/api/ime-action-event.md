---
type: reference
native: android.widget.TextView.OnEditorActionListener
---

# `ImeActionEvent`

**`ImeActionEvent`** 表示用户按了键盘上的动作键，或者硬件键盘的回车键。

[`EditText`](edit-text.md) 的 [`imeaction`](edit-text/imeaction-event.md) 事件是它。它说明系统报的是哪个动作；监听器调 `preventDefault()`，系统不做这个键默认的动作（换行、把焦点移到下一个视图、收起键盘）。

**继承关系**：[`Event`](../../api/event.md) → `ImeActionEvent`

## 构造函数

[`ImeActionEvent()`](ime-action-event/constructor.md)

创建一个 `ImeActionEvent`。运行时派发 `imeaction` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type`、`target` 和 `cancelable`。

| 属性 | 说明 |
| --- | --- |
| [`action`](ime-action-event/action.md) <small>只读</small> | 系统报的动作 |

这个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它，要直接读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`EditText`](edit-text.md) | [`imeaction`](edit-text/imeaction-event.md) |

运行时派发的 `imeaction` 可以取消：`cancelable` 是 `true`。监听器是当场执行的，系统等监听器全部执行完，再决定做不做默认的动作。

## 示例

```js
const field = new EditText();
field.isMultiline = false;
field.imeAction = 'next';
field.addEventListener('imeaction', () => {
  console.log('按了动作键');
});
const event = new ImeActionEvent('imeaction', { action: 'next', cancelable: true });
console.log(field.dispatchEvent(event), event.action);
```

**结果**：控制台先输出 `按了动作键`，再输出 `true next`。自己派发的事件只执行监听器，焦点不会移动。

## 对应的 Android API

`TextView.OnEditorActionListener` 的 `onEditorAction(v, actionId, event)`。`actionId` 是 `action`；回调返回 `true` 对应调 `preventDefault()`。

## 参见

- [`imeaction`](edit-text/imeaction-event.md)：派发这个事件的地方
- [`imeAction`](edit-text/imeaction.md)：输入框的动作键
