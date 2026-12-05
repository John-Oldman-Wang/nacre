---
type: reference
---

# `WebContentsConsoleMessageEvent()` 构造函数

**`WebContentsConsoleMessageEvent()`** 构造函数创建一个 [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)。

## 语法

```
new WebContentsConsoleMessageEvent(type)
new WebContentsConsoleMessageEvent(type, { level, message, lineNumber, sourceId, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'console-message'`。

**`options.level`**

可选，对应 [`level`](level.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `'info'`。运行时不检查它是不是那四个级别之一；类型定义只允许 `'info'`、`'warning'`、`'error'`、`'debug'`。

**`options.message`**

可选，对应 [`message`](message.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.lineNumber`**

可选，对应 [`lineNumber`](linenumber.md)。整数，按 `Number()` 转换后向零取整。不给是 `0`。

**`options.sourceId`**

可选，对应 [`sourceId`](sourceid.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsConsoleMessageEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsConsoleMessageEvent': 1 argument required, but only 0 present.`
- `lineNumber` 转换后不是有限数：`WebContentsConsoleMessageEvent: init.lineNumber must be a finite number, got "abc"`，最后是传进来的值。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsConsoleMessageEvent('console-message', { level: 'warning', message: 'w', lineNumber: 3 });
console.log(event.level, event.message, event.lineNumber, event.sourceId === '');
console.log(new WebContentsConsoleMessageEvent('console-message').level);
```

**结果**：控制台输出 `warning w 3 true`，然后输出 `info`。

```js
const web = new WebView();
web.webContents.addEventListener('console-message', (e) => {
  console.log('收到:', e.message);
});
const result = web.webContents.dispatchEvent(new WebContentsConsoleMessageEvent('console-message', { level: 'error', message: '出错了' }));
console.log(result);
```

**结果**：控制台输出 `收到: 出错了`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebChromeClient.onConsoleMessage()` 里建这个事件对象，字段来自它收到的 `ConsoleMessage`。

## 参见

- [`WebContentsConsoleMessageEvent`](../web-contents-console-message-event.md)
- [`console-message`](../web-contents/console-message-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
