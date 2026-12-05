---
type: reference
---

# `WebContentsPageTitleUpdatedEvent`

**`WebContentsPageTitleUpdatedEvent`** 表示网页的标题变了。

[`WebContents`](web-contents.md) 的 [`page-title-updated`](web-contents/page-title-updated-event.md) 事件是它。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsPageTitleUpdatedEvent`

## 构造函数

[`WebContentsPageTitleUpdatedEvent()`](web-contents-page-title-updated-event/constructor.md)

创建一个 `WebContentsPageTitleUpdatedEvent`。运行时派发 `page-title-updated` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。

| 属性 | 说明 |
| --- | --- |
| [`title`](web-contents-page-title-updated-event/title.md) <small>只读</small> | 新的标题 |

这个属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`page-title-updated`](web-contents/page-title-updated-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logTitles(contents) {
  contents.addEventListener('page-title-updated', (e) => {
    console.log(e instanceof WebContentsPageTitleUpdatedEvent, e.title);
  });
}
```

**效果**：网页的标题每变一次，控制台输出 `true` 和新的标题。

## 对应的 Android API

没有对应的 Java 类。`title` 来自 `WebChromeClient.onReceivedTitle(WebView, String)` 的第二个参数，`null` 变成 `''`。

## 参见

- [`page-title-updated`](web-contents/page-title-updated-event.md)：什么时候派发
- [`getTitle()`](web-contents/gettitle.md)
