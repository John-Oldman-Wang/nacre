---
type: reference
---

# `WebContentsDidNavigateEvent`

**`WebContentsDidNavigateEvent`** 表示网页换成了一个新的文档。

[`WebContents`](web-contents.md) 的 [`did-navigate`](web-contents/did-navigate-event.md) 事件是它。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsDidNavigateEvent`

## 构造函数

[`WebContentsDidNavigateEvent()`](web-contents-did-navigate-event/constructor.md)

创建一个 `WebContentsDidNavigateEvent`。运行时派发 `did-navigate` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`url`](web-contents-did-navigate-event/url.md) <small>只读</small> | 新的地址 |
| [`httpResponseCode`](web-contents-did-navigate-event/httpresponsecode.md) <small>只读</small> | 服务器回了 400 或以上时是状态码，其余是 `null` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`did-navigate`](web-contents/did-navigate-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logPages(contents) {
  contents.addEventListener('did-navigate', (e) => {
    console.log(e instanceof WebContentsDidNavigateEvent, e.url, e.httpResponseCode);
  });
}
```

**效果**：网页每换一个文档，控制台输出 `true`、新的地址和状态码。正常加载的网页状态码是 `null`。

## 对应的 Android API

没有对应的 Java 类。`url` 来自 `WebViewClient.onPageStarted()`，`httpResponseCode` 来自主文档的 `WebViewClient.onReceivedHttpError()` 的 `WebResourceResponse.getStatusCode()`。

## 参见

- [`did-navigate`](web-contents/did-navigate-event.md)：什么时候派发
- [`WebContents`](web-contents.md)
