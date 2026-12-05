---
type: reference
native: "android.webkit.WebResourceRequest#isForMainFrame"
---

# `WebContentsWillNavigateEvent`：`isMainFrame` 属性

**`isMainFrame`** 属性说明这次跳转是不是整张网页的跳转。

## 值

布尔值。运行时派发的事件上总是 `true`：`<iframe>` 里的跳转不派发 `will-navigate`。

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时没给，是 `true`。

## 示例

```js
const event = new WebContentsWillNavigateEvent('will-navigate', { url: 'https://example.com/' });
console.log(event.isMainFrame);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`WebResourceRequest.isForMainFrame()`。

## 参见

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
