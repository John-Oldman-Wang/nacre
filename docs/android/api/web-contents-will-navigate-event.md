---
type: reference
native: android.webkit.WebResourceRequest
---

# `WebContentsWillNavigateEvent`

**`WebContentsWillNavigateEvent`** 表示网页自己发起了一次跳转，在跳转开始之前。

[`WebContents`](web-contents.md) 的 [`will-navigate`](web-contents/will-navigate-event.md) 事件是它。监听器调 `preventDefault()`，网页就留在原地。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsWillNavigateEvent`

## 构造函数

[`WebContentsWillNavigateEvent()`](web-contents-will-navigate-event/constructor.md)

创建一个 `WebContentsWillNavigateEvent`。运行时派发 `will-navigate` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type`、`target` 和 `defaultPrevented`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`url`](web-contents-will-navigate-event/url.md) <small>只读</small> | 要去的地址 |
| [`hasGesture`](web-contents-will-navigate-event/hasgesture.md) <small>只读</small> | 是不是用户点了一下引起的 |
| [`isMainFrame`](web-contents-will-navigate-event/ismainframe.md) <small>只读</small> | 总是 `true` |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`will-navigate`](web-contents/will-navigate-event.md) |

可以取消：运行时派发的这个事件 `cancelable` 是 `true`。放不放行在监听器返回的那一刻就定了，`await` 之后再调 `preventDefault()` 没有效果。

## 示例

```js
/** @param {WebContents} contents */
function logNavigations(contents) {
  contents.addEventListener('will-navigate', (e) => {
    console.log(e instanceof WebContentsWillNavigateEvent, e.hasGesture, e.url);
    if (e.url.startsWith('tel:')) e.preventDefault();
  });
}
```

**效果**：网页每次自己发起跳转，控制台输出 `true`、是不是用户点的、要去的地址。`tel:` 链接被拦下。

## 对应的 Android API

`WebViewClient.shouldOverrideUrlLoading(WebView, WebResourceRequest)` 的 `WebResourceRequest`：`url` 是 `getUrl()`，`hasGesture` 是 `hasGesture()`，`isMainFrame` 是 `isForMainFrame()`。返回 `true` 对应 `e.preventDefault()`。

## 参见

- [`will-navigate`](web-contents/will-navigate-event.md)：什么时候派发
- [`WebContents`](web-contents.md)
