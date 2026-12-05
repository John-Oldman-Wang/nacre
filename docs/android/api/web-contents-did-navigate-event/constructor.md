---
type: reference
---

# `WebContentsDidNavigateEvent()` 构造函数

**`WebContentsDidNavigateEvent()`** 构造函数创建一个 [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)。

## 语法

```
new WebContentsDidNavigateEvent(type)
new WebContentsDidNavigateEvent(type, { url, httpResponseCode, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'did-navigate'`。

**`options.url`**

可选，对应 [`url`](url.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.httpResponseCode`**

可选，对应 [`httpResponseCode`](httpresponsecode.md)。数或者 `null`，原样保存，不转换。不给是 `null`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsDidNavigateEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsDidNavigateEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsDidNavigateEvent('did-navigate', { url: 'https://example.com/missing', httpResponseCode: 404 });
console.log(event.url, event.httpResponseCode);
console.log(new WebContentsDidNavigateEvent('did-navigate').httpResponseCode);
```

**结果**：控制台输出 `https://example.com/missing 404`，然后输出 `null`。

```js
const web = new WebView();
web.webContents.addEventListener('did-navigate', (e) => {
  console.log('收到:', e.url);
});
const result = web.webContents.dispatchEvent(new WebContentsDidNavigateEvent('did-navigate', { url: 'https://example.com/' }));
console.log(result);
```

**结果**：控制台输出 `收到: https://example.com/`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebViewClient.onPageStarted()` 里建这个事件对象。

## 参见

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`did-navigate`](../web-contents/did-navigate-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
