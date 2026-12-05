---
type: reference
---

# `WebContentsDidFailLoadEvent()` 构造函数

**`WebContentsDidFailLoadEvent()`** 构造函数创建一个 [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)。

## 语法

```
new WebContentsDidFailLoadEvent(type)
new WebContentsDidFailLoadEvent(type, { errorCode, errorDescription, validatedURL, isMainFrame, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'did-fail-load'`。

**`options.errorCode`**

可选，对应 [`errorCode`](errorcode.md)。整数，按 `Number()` 转换后向零取整。不给是 `0`。

**`options.errorDescription`**

可选，对应 [`errorDescription`](errordescription.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.validatedURL`**

可选，对应 [`validatedURL`](validatedurl.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.isMainFrame`**

可选，对应 [`isMainFrame`](ismainframe.md)。布尔值，按真假值转换。不给是 `true`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsDidFailLoadEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsDidFailLoadEvent': 1 argument required, but only 0 present.`
- `errorCode` 转换后不是有限数：`WebContentsDidFailLoadEvent: init.errorCode must be a finite number, got "abc"`，最后是传进来的值。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsDidFailLoadEvent('did-fail-load', { errorCode: -2.7, validatedURL: 'https://example.com/' });
console.log(event.errorCode, event.validatedURL, event.isMainFrame);
```

**结果**：控制台输出 `-2 https://example.com/ true`。

```js
const web = new WebView();
web.webContents.addEventListener('did-fail-load', (e) => {
  console.log('收到:', e.errorCode);
});
const result = web.webContents.dispatchEvent(new WebContentsDidFailLoadEvent('did-fail-load', { errorCode: -2 }));
console.log(result);
```

**结果**：控制台输出 `收到: -2`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebViewClient.onReceivedError()` 里建这个事件对象，字段来自它收到的 `WebResourceRequest` 和 `WebResourceError`。

## 参见

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
