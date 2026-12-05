---
type: reference
native: androidx.webkit.WebMessageCompat
---

# `WebContentsIpcMessageEvent`

**`WebContentsIpcMessageEvent`** 表示网页的预加载脚本用 `ipcRenderer.send()` 发来的一条消息。

[`WebContents`](web-contents.md) 的 [`ipc-message`](web-contents/ipc-message-event.md) 事件是它。网页里的任何脚本都能发这种消息，频道名和参数都当作不可信的输入。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsIpcMessageEvent`

## 构造函数

[`WebContentsIpcMessageEvent()`](web-contents-ipc-message-event/constructor.md)

创建一个 `WebContentsIpcMessageEvent`。运行时派发 `ipc-message` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`channel`](web-contents-ipc-message-event/channel.md) <small>只读</small> | 频道名 |
| [`args`](web-contents-ipc-message-event/args.md) <small>只读</small> | 频道名后面的参数 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`ipc-message`](web-contents/ipc-message-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logMessages(contents) {
  contents.addEventListener('ipc-message', (e) => {
    console.log(e.channel, JSON.stringify(e.args));
  });
}
```

**效果**：预加载脚本里执行 `ipcRenderer.send('say', 'hi', { at: 1 })` 时，App 的控制台输出 `say ["hi",{"at":1}]`。

## 对应的 Android API

AndroidX `webkit` 的 `WebMessageCompat`：网页发来的消息从 `WebViewCompat.WebMessageListener.onPostMessage()` 进来，`getData()` 是一段文字。运行时把它拆成频道名和参数。

## 参见

- [`ipc-message`](web-contents/ipc-message-event.md)：什么时候派发
- [让网页和 App 互发消息](../guides/web-page-messaging.md)
