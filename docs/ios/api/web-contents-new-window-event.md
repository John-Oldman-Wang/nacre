---
type: reference
native: WebContentsNewWindowEvent
---

# `WebContentsNewWindowEvent`

**`WebContentsNewWindowEvent`** 表示网页请求打开一个新窗口（例如 `window.open()` 或 `target="_blank"`）。

[`WebContents`](web-contents.md) 的 [`new-window`](web-contents/new-window-event.md) 事件是它。系统不会自己新建窗口，原页面留在原地，由 App 拿到 `url` 决定怎么处理。

**继承关系**：[`Event`](event.md) → `WebContentsNewWindowEvent`

## 构造函数

[`WebContentsNewWindowEvent()`](web-contents-new-window-event/constructor.md)

创建一个 `WebContentsNewWindowEvent`。运行时派发 [`new-window`](web-contents/new-window-event.md) 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`url`](web-contents-new-window-event/url.md) <small>只读</small> | 请求打开的地址 |
| [`isMainFrame`](web-contents-new-window-event/ismainframe.md) <small>只读</small> | 发起请求的是不是主框架 |
| [`navigationType`](web-contents-new-window-event/navigationtype.md) <small>只读</small> | 这次请求是怎么引起的 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`new-window`](web-contents/new-window-event.md) |

不能取消：`cancelable` 是 `false`。系统总是让原页面留在原地。

## 示例

```js
const contents = new WebView().webContents;
contents.addEventListener('new-window', (e) => {
  console.log(e instanceof WebContentsNewWindowEvent, e.navigationType, e.url);
  if (e.url.startsWith('https://')) {
    contents.loadURL(e.url);
  }
});
```

**效果**：网页每次请求打开新窗口，输出 `true`、引起的方式和地址；`https://` 开头的地址改成在当前 `WebView` 里加载。

## 对应的 iOS API

没有对应的系统 API。事件名遵循常见 WebView API 的命名，来自 `WKUIDelegate` 的 `webView:createWebViewWithConfiguration:forNavigationAction:windowFeatures:`。

## 参见

- [`new-window`](web-contents/new-window-event.md)：什么时候派发
- [`WebContents`](web-contents.md)
