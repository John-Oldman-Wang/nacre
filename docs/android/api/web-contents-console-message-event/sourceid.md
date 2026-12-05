---
type: reference
native: "android.webkit.ConsoleMessage#sourceId"
---

# `WebContentsConsoleMessageEvent`：`sourceId` 属性

**`sourceId`** 属性是网页在哪个脚本文件或者哪张网页里调的 `console`。

## 值

字符串，一般是脚本文件或网页的地址。

- 只读。给它赋值抛 `TypeError`。
- 系统给不出来时是 `''`。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function ignoreThirdParty(contents) {
  contents.addEventListener('console-message', (e) => {
    if (e.sourceId.startsWith('https://my.app/')) console.log('[网页]', e.message);
  });
}
```

**效果**：只把 `https://my.app/` 下面的脚本输出的消息转到 App 的控制台，别的来源的不管。

## 对应的 Android API

`ConsoleMessage.sourceId()`，`null` 变成 `''`。

## 参见

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`lineNumber`](linenumber.md)
