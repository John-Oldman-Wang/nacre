---
type: reference
---

# `WebContentsPageTitleUpdatedEvent()` 构造函数

**`WebContentsPageTitleUpdatedEvent()`** 构造函数创建一个 [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)。

## 语法

```
new WebContentsPageTitleUpdatedEvent(type)
new WebContentsPageTitleUpdatedEvent(type, { title, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'page-title-updated'`。

**`options.title`**

可选，对应 [`title`](title.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsPageTitleUpdatedEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsPageTitleUpdatedEvent': 1 argument required, but only 0 present.`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsPageTitleUpdatedEvent('page-title-updated', { title: '首页' });
console.log(event.title, event.cancelable);
```

**结果**：控制台输出 `首页 false`。

```js
const web = new WebView();
web.webContents.addEventListener('page-title-updated', (e) => {
  console.log('收到:', e.title);
});
const result = web.webContents.dispatchEvent(new WebContentsPageTitleUpdatedEvent('page-title-updated', { title: '首页' }));
console.log(result);
```

**结果**：控制台输出 `收到: 首页`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebChromeClient.onReceivedTitle()` 里建这个事件对象。

## 参见

- [`WebContentsPageTitleUpdatedEvent`](../web-contents-page-title-updated-event.md)
- [`page-title-updated`](../web-contents/page-title-updated-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
