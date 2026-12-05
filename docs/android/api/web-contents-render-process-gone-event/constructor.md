---
type: reference
---

# `WebContentsRenderProcessGoneEvent()` 构造函数

**`WebContentsRenderProcessGoneEvent()`** 构造函数创建一个 [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)。

## 语法

```
new WebContentsRenderProcessGoneEvent(type)
new WebContentsRenderProcessGoneEvent(type, { reason, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'render-process-gone'`。

**`options.reason`**

可选，对应 [`reason`](reason.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `'crashed'`。运行时不检查它是不是 `'crashed'` 或 `'killed'`；类型定义只允许这两个。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsRenderProcessGoneEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsRenderProcessGoneEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsRenderProcessGoneEvent('render-process-gone', { reason: 'killed' });
console.log(event.reason);
console.log(new WebContentsRenderProcessGoneEvent('render-process-gone').reason);
```

**结果**：控制台输出 `killed`，然后输出 `crashed`。

```js
const web = new WebView();
web.webContents.addEventListener('render-process-gone', (e) => {
  console.log('收到:', e.reason);
});
const result = web.webContents.dispatchEvent(new WebContentsRenderProcessGoneEvent('render-process-gone', { reason: 'killed' }));
console.log(result);
```

**结果**：控制台输出 `收到: killed`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。自己派发的这个事件不会让网页不能用：`isCrashed()` 还是 `false`。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebViewClient.onRenderProcessGone()` 里建这个事件对象，字段来自它收到的 `RenderProcessGoneDetail`。

## 参见

- [`WebContentsRenderProcessGoneEvent`](../web-contents-render-process-gone-event.md)
- [`render-process-gone`](../web-contents/render-process-gone-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
