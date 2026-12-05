---
type: reference
native: "android.view.View#setOnLongClickListener"
---

# `View`：`longclick` 事件

**`longclick`** 事件在用户长按视图时派发：手指按在视图上不动，超过 [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)。

## 语法

```
view.addEventListener('longclick', (event) => { })
```

## 事件对象

普通的 `Event`，除了 `type` 和 `target` 不带别的字段，没有手指的位置。`target` 是被长按的那个视图。

不能取消：`cancelable` 是 `false`，`preventDefault()` 没有效果。

要知道手指的位置，监听 [`touchstart`](touchstart-event.md)。

## 什么时候派发

- 用户长按视图时，手指还按着就派发，不等松手。一次长按只派发一次。
- 派发过 `longclick` 之后松手，不派发 [`click`](click-event.md)。
- 监听器执行时手指还按着：读 [`isPressed`](ispressed.md) 得到 `true`。
- 视图上有 `longclick` 监听器，就能被长按：[`isLongClickable`](islongclickable.md) 写了 `false` 也一样。
- 代码调 [`performLongClick()`](performlongclick.md) 时派发一次。
- 系统认出长按之后，运行时在下一轮派发，不在系统处理触摸的那一刻派发。

视图要在页面上才收得到。视图自由时就能加监听器，放进页面之后开始收到；拿下来再放回去，监听器还在。

## 示例

```js
const message = new TextView();
message.text = '一条消息';
message.addEventListener('click', () => console.log('打开'));
message.addEventListener('longclick', () => console.log('显示菜单'));
```

**效果**：`message` 放进页面后，点一下输出 `打开`；按住不放，过一会儿输出 `显示菜单`，松手后不再输出 `打开`。在 Pixel 6（Android 17）上，长按的时限是 400 毫秒。

## 对应的 Android API

`View.setOnLongClickListener(View.OnLongClickListener)`。Java 的监听器要返回 `true` 表示处理了；这里有监听器就算处理了，所以松手后没有 `click`。加监听器不改读出来的 `isLongClickable`。

## 参见

- [`click` 事件](click-event.md)
- [`performLongClick()`](performlongclick.md)
- [`GestureDetector`：`longpress` 事件](../gesture-detector/longpress-event.md)：在识别器里认长按
- [响应触摸和手势](../../guides/touch.md#点击和长按)
