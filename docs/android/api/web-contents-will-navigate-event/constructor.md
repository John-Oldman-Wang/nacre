---
type: reference
---

# `WebContentsWillNavigateEvent()` 构造函数

**`WebContentsWillNavigateEvent()`** 构造函数创建一个 [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)。

## 语法

```
new WebContentsWillNavigateEvent(type)
new WebContentsWillNavigateEvent(type, { url, isMainFrame, hasGesture, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'will-navigate'`。

**`options.url`**

可选，对应 [`url`](url.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.isMainFrame`**

可选，对应 [`isMainFrame`](ismainframe.md)。布尔值，按真假值转换。不给是 `true`。

**`options.hasGesture`**

可选，对应 [`hasGesture`](hasgesture.md)。布尔值，按真假值转换。不给是 `false`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。运行时派发的 `will-navigate` 是 `true`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsWillNavigateEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsWillNavigateEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsWillNavigateEvent('will-navigate', { url: 'https://example.com/', cancelable: true });
console.log(event.url, event.hasGesture, event.cancelable);
console.log(new WebContentsWillNavigateEvent('will-navigate').isMainFrame);
```

**结果**：控制台输出 `https://example.com/ false true`，然后输出 `true`。

```js
const web = new WebView();
web.webContents.addEventListener('will-navigate', (e) => {
  console.log('收到:', e.url);
  e.preventDefault();
});
const result = web.webContents.dispatchEvent(new WebContentsWillNavigateEvent('will-navigate', { url: 'https://other.site/', cancelable: true }));
console.log(result);
```

**结果**：控制台输出 `收到: https://other.site/`，然后输出 `false`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。`dispatchEvent()` 返回 `false`，因为监听器调了 `preventDefault()`。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebViewClient.shouldOverrideUrlLoading()` 里建这个事件对象，字段来自它收到的 `WebResourceRequest`。

## 参见

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
