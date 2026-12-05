---
type: reference
native: android.webkit.ConsoleMessage
---

# `WebContentsConsoleMessageEvent`

**`WebContentsConsoleMessageEvent`** 表示网页往控制台输出了一条消息，或者网页里有异常没被捕获。

[`WebContents`](web-contents.md) 的 [`console-message`](web-contents/console-message-event.md) 事件是它。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsConsoleMessageEvent`

## 构造函数

[`WebContentsConsoleMessageEvent()`](web-contents-console-message-event/constructor.md)

创建一个 `WebContentsConsoleMessageEvent`。运行时派发 `console-message` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`level`](web-contents-console-message-event/level.md) <small>只读</small> | 级别：`'info'`、`'warning'`、`'error'`、`'debug'` |
| [`message`](web-contents-console-message-event/message.md) <small>只读</small> | 输出的内容 |
| [`lineNumber`](web-contents-console-message-event/linenumber.md) <small>只读</small> | 在哪一行调的 |
| [`sourceId`](web-contents-console-message-event/sourceid.md) <small>只读</small> | 在哪个脚本文件或网页里调的 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`console-message`](web-contents/console-message-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logPageConsole(contents) {
  contents.addEventListener('console-message', (e) => {
    console.log('[网页 ' + e.level + ']', e.message);
  });
}
```

**效果**：网页里执行 `console.warn("w")` 时，App 的控制台输出 `[网页 warning] w`。

## 对应的 Android API

`android.webkit.ConsoleMessage`，`WebChromeClient.onConsoleMessage()` 收到的那个：`level` 来自 `messageLevel()`，`message` 是 `message()`，`lineNumber` 是 `lineNumber()`，`sourceId` 是 `sourceId()`。

## 参见

- [`console-message`](web-contents/console-message-event.md)：什么时候派发
