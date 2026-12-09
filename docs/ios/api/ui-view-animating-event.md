---
type: reference
native: UIViewAnimatingEvent
status: partial
---

# `UIViewAnimatingEvent`

**`UIViewAnimatingEvent`** 表示一次动画结束了，[`position`](ui-view-animating-event/position.md) 说明它停在哪里：终点、起点，还是中途。

[`UIViewPropertyAnimator`](ui-view-property-animator.md) 的 [`finish`](ui-view-property-animator/finish-event.md) 事件是它。

**继承关系**：[`Event`](event.md) → `UIViewAnimatingEvent`

## 构造函数

[`UIViewAnimatingEvent()`](ui-view-animating-event/constructor.md)

创建一个 `UIViewAnimatingEvent`。运行时派发 `finish` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`position`](ui-view-animating-event/position.md) <small>只读</small> | 动画停在哪里：`'end'`、`'start'` 或 `'current'` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`UIViewPropertyAnimator`](ui-view-property-animator.md) | [`finish`](ui-view-property-animator/finish-event.md) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

## 示例

```js
const box = new UIView();
const animator = new UIViewPropertyAnimator(0.3, {
  animations() { box.alpha = 0; },
});
animator.addEventListener('finish', (e) => {
  console.log(e instanceof UIViewAnimatingEvent, e.position);
});
animator.startAnimation();
```

**效果**：0.3 秒后控制台输出 `true end`。

## 对应的 iOS API

ObjC 的完成回调（`addCompletion:` 的 block）收到一个 `UIViewAnimatingPosition`。这里是事件对象上的 `position`。

| ObjC | JS |
| --- | --- |
| `UIViewAnimatingPositionEnd` | `'end'` |
| `UIViewAnimatingPositionStart` | `'start'` |
| `UIViewAnimatingPositionCurrent` | `'current'` |

## 参见

- [`UIViewPropertyAnimator`](ui-view-property-animator.md)：派发这个事件的对象
