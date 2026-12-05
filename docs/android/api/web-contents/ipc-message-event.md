---
type: reference
native: "androidx.webkit.WebViewCompat.WebMessageListener#onPostMessage"
---

# `WebContents`：`ipc-message` 事件

**`ipc-message`** 事件在网页的预加载脚本调了 `ipcRenderer.send(channel, ...args)` 时派发。

## 语法

```
contents.addEventListener('ipc-message', (event) => {})
```

## 事件对象

[`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)，除 `type`、`target` 以外带两个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`channel`](../web-contents-ipc-message-event/channel.md) | 字符串 | 频道名 |
| [`args`](../web-contents-ipc-message-event/args.md) | 数组 | 频道名后面的参数，按 JSON 传过来 |

不能取消。

## 什么时候派发

- 只有建 `WebView` 时配了[预加载脚本](../web-view.md#预加载脚本)，网页里才有 `ipcRenderer`，才会派发这个事件。
- 网页发一次派发一次，发了几次派发几次。
- 只收主文档发来的。`<iframe>` 里发来的消息被丢掉。

网页里的任何脚本都能发这种消息，不只是预加载脚本。频道名和参数都是不可信的输入，用之前检查。

## 示例

```js
/** @param {WebContents} contents */
function onShare(contents) {
  contents.addEventListener('ipc-message', (e) => {
    if (!contents.getURL().startsWith('https://my.app/')) return;
    if (e.channel !== 'share') return;
    const id = e.args[0];
    if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) return;
    console.log('网页要分享', id);
  });
}
```

预加载脚本里：

```javascript
contextBridge.exposeInMainWorld('app', {
  share: (id) => ipcRenderer.send('share', id),
});
```

**效果**：网页在 `https://my.app/` 下、调 `app.share(42)` 时，App 的控制台输出 `网页要分享 42`。别的站点发来的、参数不是正整数的消息被忽略。

## 对应的 Android API

AndroidX `webkit` 的 `WebViewCompat.WebMessageListener.onPostMessage()`，只收 `isMainFrame` 是 `true` 的。事件名照 Electron 的 `ipc-message`。

## 参见

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`send()`](send.md)：反方向，App 发给网页
- [在 App 这一侧检查每一条消息](../../guides/web-page-messaging.md#在-app-这一侧检查每一条消息)
