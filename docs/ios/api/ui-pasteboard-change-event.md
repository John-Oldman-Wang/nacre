---
type: reference
native: UIPasteboardChangedNotification
---

# `UIPasteboardChangeEvent`

**`UIPasteboardChangeEvent`** 表示剪贴板的内容变了：这次变化加进来哪些类型、去掉哪些类型。

[`UIPasteboard`](ui-pasteboard.md) 的 [`change`](ui-pasteboard/change-event.md) 事件是它。

**继承关系**：[`Event`](event.md) → `UIPasteboardChangeEvent`

## 构造函数

[`UIPasteboardChangeEvent()`](ui-pasteboard-change-event/constructor.md)

创建一个 `UIPasteboardChangeEvent`。运行时派发 `change` 事件时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`typesAdded`](ui-pasteboard-change-event/typesadded.md) <small>只读</small> | 这次变化加进来的类型标识符 |
| [`typesRemoved`](ui-pasteboard-change-event/typesremoved.md) <small>只读</small> | 这次变化去掉的类型标识符 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`UIPasteboard`](ui-pasteboard.md) | [`change`](ui-pasteboard/change-event.md) |

不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.addEventListener('change', (e) => {
  console.log(e instanceof UIPasteboardChangeEvent, e.typesAdded);
});
scratch.string = 'watched';
```

**效果**：稍后输出 `true` 和加进来的类型，里面有 `public.utf8-plain-text`。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `UIPasteboardChangedNotification` | `change` 事件 |
| `userInfo[UIPasteboardChangedTypesAddedKey]` | `event.typesAdded` |
| `userInfo[UIPasteboardChangedTypesRemovedKey]` | `event.typesRemoved` |

## 参见

- [`change`](ui-pasteboard/change-event.md)：什么时候派发
- [条目和类型](ui-pasteboard.md#条目和类型)：类型标识符是什么
