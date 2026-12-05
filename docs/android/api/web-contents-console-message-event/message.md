---
type: reference
native: "android.webkit.ConsoleMessage#message"
---

# `WebContentsConsoleMessageEvent`：`message` 属性

**`message`** 属性是网页输出的内容。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 网页里传了几个参数时，用空格连起来：`console.log("你好", 1)` 得到 `'你好 1'`。
- 没被捕获的异常，是系统对它的说明，里面带着异常的 `message`。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function forward(contents) {
  contents.addEventListener('console-message', (e) => {
    console.log('[网页]', e.message);
  });
}
```

**效果**：网页里执行 `console.log("你好", 1)` 时，App 的控制台输出 `[网页] 你好 1`。

## 对应的 Android API

`ConsoleMessage.message()`，`null` 变成 `''`。

## 参见

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`console-message`](../web-contents/console-message-event.md)
