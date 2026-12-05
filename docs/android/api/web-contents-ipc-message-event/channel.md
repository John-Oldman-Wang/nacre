---
type: reference
native: "androidx.webkit.WebMessageCompat#getData"
---

# `WebContentsIpcMessageEvent`：`channel` 属性

**`channel`** 属性是网页发消息时用的频道名。

## 值

字符串，网页的预加载脚本调 `ipcRenderer.send(channel, ...args)` 时的第一个参数。

- 只读。给它赋值抛 `TypeError`。
- 来自网页，属于不可信的输入：网页里的任何脚本都能发消息，频道名可以是任何字符串。按频道名分别处理，不认识的不理。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function route(contents) {
  contents.addEventListener('ipc-message', (e) => {
    switch (e.channel) {
      case 'close-page':
        console.log('网页要求关闭');
        break;
      case 'track':
        console.log('网页上报', JSON.stringify(e.args));
        break;
      default:
        console.warn('不认识的频道', e.channel);
    }
  });
}
```

**效果**：网页发来的消息按频道名分开处理；不认识的频道只打一条警告。

## 对应的 Android API

没有直接对应的成员。网页发来的消息从 AndroidX `webkit` 的 `WebMessageListener.onPostMessage()` 进来，`WebMessageCompat.getData()` 是一段文字，运行时从里面拆出频道名。

## 参见

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`args`](args.md)
- [在 App 这一侧检查每一条消息](../../guides/web-page-messaging.md#在-app-这一侧检查每一条消息)
