---
type: reference
native: "android.webkit.WebChromeClient#onConsoleMessage"
---

# `WebContents`：`console-message` 事件

**`console-message`** 事件在网页调了 `console` 的方法，或者网页里有异常没被捕获时派发。

## 语法

```
contents.addEventListener('console-message', (event) => {})
```

## 事件对象

[`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)，除 `type`、`target` 以外带四个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`level`](../web-contents-console-message-event/level.md) | 字符串 | `'info'`、`'warning'`、`'error'`、`'debug'` |
| [`message`](../web-contents-console-message-event/message.md) | 字符串 | 输出的内容，几个参数用空格连起来 |
| [`lineNumber`](../web-contents-console-message-event/linenumber.md) | 数 | 在哪一行调的 |
| [`sourceId`](../web-contents-console-message-event/sourceid.md) | 字符串 | 在哪个脚本文件或网页里调的 |

不能取消。

## 什么时候派发

| 网页里 | `level` |
| --- | --- |
| `console.log()` | `'info'` |
| `console.warn()` | `'warning'` |
| `console.error()` | `'error'` |
| `console.debug()` | `'info'`（在 Pixel 6，Android 17 上） |
| 有异常没被捕获 | `'error'`，`message` 里带着异常的说明 |

网页的 `console` 输出不会自己出现在 App 的日志里，要看就监听这个事件。

## 示例

```js
/** @param {WebContents} contents */
function forwardConsole(contents) {
  contents.addEventListener('console-message', (e) => {
    if (e.level === 'error') console.error('[网页]', e.message, e.sourceId + ':' + e.lineNumber);
    else console.log('[网页]', e.message);
  });
}
```

**效果**：网页里执行 `console.log("你好", 1)` 时，App 的控制台输出 `[网页] 你好 1`。网页里的错误连同文件和行号一起输出成错误。

## 对应的 Android API

`WebChromeClient.onConsoleMessage(ConsoleMessage)`，运行时返回 `true`，所以系统不再把它打到日志里。事件名照 Electron 的 `console-message`。

## 参见

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
