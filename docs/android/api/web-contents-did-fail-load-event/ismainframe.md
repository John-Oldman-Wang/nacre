---
type: reference
native: "android.webkit.WebResourceRequest#isForMainFrame"
---

# `WebContentsDidFailLoadEvent`：`isMainFrame` 属性

**`isMainFrame`** 属性说明失败的是不是整张网页的主文档。

## 值

布尔值。运行时派发的事件上总是 `true`：图片、脚本这类子资源和 `<iframe>` 加载失败不派发 `did-fail-load`。

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时没给，是 `true`。

## 示例

```js
const event = new WebContentsDidFailLoadEvent('did-fail-load', { errorCode: -2 });
console.log(event.isMainFrame);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`WebResourceRequest.isForMainFrame()`。

## 参见

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`did-fail-load`](../web-contents/did-fail-load-event.md)
