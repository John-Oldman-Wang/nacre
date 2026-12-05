---
type: reference
native: android.webkit.WebResourceError
---

# `WebContentsDidFailLoadEvent`

**`WebContentsDidFailLoadEvent`** 表示网页的主文档加载失败。

[`WebContents`](web-contents.md) 的 [`did-fail-load`](web-contents/did-fail-load-event.md) 事件是它。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsDidFailLoadEvent`

## 构造函数

[`WebContentsDidFailLoadEvent()`](web-contents-did-fail-load-event/constructor.md)

创建一个 `WebContentsDidFailLoadEvent`。运行时派发 `did-fail-load` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`errorCode`](web-contents-did-fail-load-event/errorcode.md) <small>只读</small> | 系统的错误码 |
| [`errorDescription`](web-contents-did-fail-load-event/errordescription.md) <small>只读</small> | 系统给的说明 |
| [`validatedURL`](web-contents-did-fail-load-event/validatedurl.md) <small>只读</small> | 加载失败的那个地址 |
| [`isMainFrame`](web-contents-did-fail-load-event/ismainframe.md) <small>只读</small> | 总是 `true` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`did-fail-load`](web-contents/did-fail-load-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logFailures(contents) {
  contents.addEventListener('did-fail-load', (e) => {
    console.log('加载失败', e.errorCode, e.validatedURL, e.errorDescription);
  });
}
```

**效果**：加载 `https://no-such-host.invalid/` 时，控制台输出 `加载失败 -2 https://no-such-host.invalid/` 和系统给的说明。

## 对应的 Android API

`WebViewClient.onReceivedError(WebView, WebResourceRequest, WebResourceError)`：`errorCode` 是 `WebResourceError.getErrorCode()`，`errorDescription` 是 `getDescription()`，`validatedURL` 是 `WebResourceRequest.getUrl()`。

## 参见

- [`did-fail-load`](web-contents/did-fail-load-event.md)：什么时候派发
- [`loadURL()`](web-contents/loadurl.md)：加载失败时 `Promise` 怎么拒绝
