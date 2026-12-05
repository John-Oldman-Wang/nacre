---
type: reference
native: "androidx.webkit.WebMessageCompat#getData"
---

# `WebContentsIpcMessageEvent`：`args` 属性

**`args`** 属性是网页发消息时跟在频道名后面的参数。

## 值

数组。

- 只读：不能给 `args` 赋值，赋值抛 `TypeError`。数组本身没有冻结。
- 网页那边 `ipcRenderer.send('say', 'hi', { at: 1 })` 时，它是 `['hi', { at: 1 }]`。没带参数时是空数组。
- 参数按 JSON 从网页传过来，规则见[值怎么传](../web-contents.md#值怎么传)。
- 来自网页，属于不可信的输入。个数和类型都要先检查再用。
- 用 [`new`](constructor.md) 创建时没给，是空数组。

## 示例

```js
/** @param {WebContents} contents */
function onTrack(contents) {
  contents.addEventListener('ipc-message', (e) => {
    if (e.channel !== 'track') return;
    const [name, value] = e.args;
    if (typeof name !== 'string' || typeof value !== 'number') return;
    console.log('上报', name, value);
  });
}
```

**效果**：网页那边 `ipcRenderer.send('track', 'scroll', 3)` 时，控制台输出 `上报 scroll 3`。参数的类型不对时什么都不做。

## 对应的 Android API

没有直接对应的成员。`WebMessageCompat.getData()` 是一段文字，运行时把它按 JSON 解析，拆出参数。

## 参见

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`channel`](channel.md)
- [`send()`](../web-contents/send.md)：App 发给网页
