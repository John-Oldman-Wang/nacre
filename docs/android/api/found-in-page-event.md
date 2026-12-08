---
type: reference
---

# `FoundInPageEvent`

**`FoundInPageEvent`** 表示一次网页内查找的结果：找到几处、当前是第几处、数完了没有。

[`WebContents`](web-contents.md) 的 [`found-in-page`](web-contents/found-in-page-event.md) 事件是它。查找用 [`findInPage()`](web-contents/findinpage.md) 发起。

**继承关系**：[`Event`](event.md) → `FoundInPageEvent`

## 构造函数

[`FoundInPageEvent()`](found-in-page-event/constructor.md)

创建一个 `FoundInPageEvent`，`requestId` 必须给。运行时派发 `found-in-page` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`requestId`](found-in-page-event/requestid.md) <small>只读</small> | 这是哪一次 `findInPage()` 的结果 |
| [`activeMatchOrdinal`](found-in-page-event/activematchordinal.md) <small>只读</small> | 当前处是第几处，从 1 数；没找到是 `0` |
| [`matches`](found-in-page-event/matches.md) <small>只读</small> | 找到几处 |
| [`finalUpdate`](found-in-page-event/finalupdate.md) <small>只读</small> | 数完了没有 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`found-in-page`](web-contents/found-in-page-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logFind(contents) {
  contents.addEventListener('found-in-page', (e) => {
    console.log(e instanceof FoundInPageEvent, e.requestId, e.activeMatchOrdinal, e.matches, e.finalUpdate);
  });
  contents.findInPage('apple');
}
```

**效果**：对一张写着 `apple banana Apple cherry apple` 的网页调 `logFind()`，控制台最后一行是 `true`、请求的编号、`1 3 true`。数完之前可能还先输出几行 `finalUpdate` 是 `false` 的。

## 对应的 Android API

没有对应的 Java 类。`activeMatchOrdinal`、`matches`、`finalUpdate` 来自 `WebView.FindListener.onFindResultReceived()` 的三个参数；`requestId` 是运行时加的，Java 没有。

## 参见

- [`found-in-page`](web-contents/found-in-page-event.md)：什么时候派发
- [`findInPage()`](web-contents/findinpage.md)
- [`WebContents`](web-contents.md)
