---
type: reference
native: "android.webkit.ConsoleMessage#lineNumber"
---

# `WebContentsConsoleMessageEvent`：`lineNumber` 属性

**`lineNumber`** 属性是网页在哪一行调的 `console`，或者异常在哪一行抛出。

## 值

整数，行号。

- 只读。给它赋值抛 `TypeError`。
- 和 [`sourceId`](sourceid.md) 一起看：它是那个文件里的行号。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
/** @param {WebContents} contents */
function logWhere(contents) {
  contents.addEventListener('console-message', (e) => {
    if (e.level === 'error') console.error(e.message, '@', e.sourceId + ':' + e.lineNumber);
  });
}
```

**效果**：网页报错时，控制台输出错误的说明和它在哪个文件的哪一行。

## 对应的 Android API

`ConsoleMessage.lineNumber()`。

## 参见

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`sourceId`](sourceid.md)
