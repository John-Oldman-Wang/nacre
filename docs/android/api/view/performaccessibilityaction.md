---
type: reference
native: "android.view.View#performAccessibilityAction"
---

# `View`：`performAccessibilityAction()` 方法

**`performAccessibilityAction()`** 方法用代码在视图上做一个读屏（TalkBack）的标准操作，和用读屏的用户做了一样：先派发 [`accessibilityaction`](accessibilityaction-event.md) 事件，没有监听器取消，再由系统做这个操作默认的那一步。和网页上的 `element.click()` 一个意思：用代码做一次用户会做的事，监听器照样收到事件。

## 语法

```
performAccessibilityAction(action)
```

### 参数

**`action`**

标准操作的名字，字符串，[`accessibilityActions`](accessibilityactions.md#值) 那张表里的名字之一，比如 `'click'`、`'accessibilityFocus'`。先按字符串转换（`String()`）。

自定义操作不能这样做：`{ custom: 'delete' }` 转成字符串后不是表里的名字，抛 `TypeError`。

### 返回值

布尔值：这个操作有没有被做掉。

- 监听器调了 `preventDefault()`：返回 `true`，系统不做默认的那一步。
- 没有取消：系统做默认的那一步，做成了返回 `true`，这个视图做不了返回 `false`。

几个常用的操作默认做什么：

| 操作 | 默认的那一步 |
| --- | --- |
| `'click'` | 能点的视图上派发 [`click`](click-event.md)，返回 `true`；不能点的返回 `false` |
| `'longClick'` | 能长按的视图上派发 [`longclick`](longclick-event.md)，返回 `true`；不能的返回 `false`。**未在真机验证** |
| `'accessibilityFocus'` | 读屏开着时把读屏的焦点移到这个视图，返回 `true`；读屏没开时返回 `false` |
| `'clearAccessibilityFocus'` | 读屏的焦点在这个视图上时拿掉，返回 `true` |

别的操作照视图在 Android 上本来的行为；视图本来不做的，返回 `false`。

### 异常

**`TypeError`**

- 没传参数：`Failed to execute 'performAccessibilityAction' on 'View': 1 argument required, but only 0 present.`
- 名字不认识，列出这一版系统上全部可用的名字：`performAccessibilityAction has no value "clik"; expected one of: accessibilityFocus / clearAccessibilityFocus / …`

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'performAccessibilityAction': the view is not attached to an activity`。名字不认识时先抛上面那个 `TypeError`。

## 说明

- `accessibilityaction` 在调用的当场派发：`performAccessibilityAction()` 返回之前，监听器已经执行完。监听器里改了 [`accessibilityChecked`](accessibilitychecked.md) 这类状态，调用返回后就是新的值。
- `click`、`longclick` 不在当场派发：调用返回、当前的代码执行完之后，监听器才执行。和 [`performClick()`](performclick.md) 一样。
- 不管视图做不做得了，事件都会派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const send = new TextView();
  send.text = '发送';
  send.addEventListener('accessibilityaction', (ev) => console.log('操作', ev.action));
  send.addEventListener('click', () => console.log('点了'));
  e.activity.contentView = send;
  console.log(send.performAccessibilityAction('click'));
});
```

**结果**：控制台依次输出 `操作 click`、`true`、`点了`。

## 对应的 Android API

`View.performAccessibilityAction(int action, Bundle arguments)`。`AccessibilityNodeInfo.ACTION_CLICK` 写成 `'click'`，其余同理。要带参数（`arguments`）的操作不在表里。

## 参见

- [`accessibilityaction`](accessibilityaction-event.md)
- [`accessibilityActions`](accessibilityactions.md)：读屏在视图上提供哪些操作
- [`performClick()`](performclick.md)：只派发 `click`
