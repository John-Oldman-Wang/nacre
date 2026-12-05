---
type: reference
---

# `WebContentsPreloadErrorEvent`

**`WebContentsPreloadErrorEvent`** 表示网页的预加载脚本执行时抛了异常。

[`WebContents`](web-contents.md) 的 [`preload-error`](web-contents/preload-error-event.md) 事件是它。

**继承关系**：[`Event`](../../api/event.md) → `WebContentsPreloadErrorEvent`

## 构造函数

[`WebContentsPreloadErrorEvent()`](web-contents-preload-error-event/constructor.md)

创建一个 `WebContentsPreloadErrorEvent`。运行时派发 `preload-error` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](../../api/event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`preloadPath`](web-contents-preload-error-event/preloadpath.md) <small>只读</small> | 预加载脚本的路径 |
| [`error`](web-contents-preload-error-event/error.md) <small>只读</small> | 抛出的错误 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](../../api/event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`WebContents`](web-contents.md) | [`preload-error`](web-contents/preload-error-event.md) |

不能取消。

## 示例

```js
/** @param {WebContents} contents */
function logPreloadErrors(contents) {
  contents.addEventListener('preload-error', (e) => {
    console.log(e instanceof WebContentsPreloadErrorEvent, e.preloadPath, e.error.message);
  });
}
```

**效果**：预加载脚本 `web/preload.js` 里有 `throw new Error("坏了")` 时，网页每次加载，控制台输出 `true web/preload.js Error: 坏了`。

## 对应的 Android API

没有对应的 Java 类。预加载脚本在网页里执行，运行时在网页里接住它抛的异常，交回 App。

## 参见

- [`preload-error`](web-contents/preload-error-event.md)：什么时候派发
- [预加载脚本](web-view.md#预加载脚本)
