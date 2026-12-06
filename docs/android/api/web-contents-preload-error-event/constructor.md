---
type: reference
---

# `WebContentsPreloadErrorEvent()` 构造函数

**`WebContentsPreloadErrorEvent()`** 构造函数创建一个 [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)。

## 语法

```
new WebContentsPreloadErrorEvent(type, { error })
new WebContentsPreloadErrorEvent(type, { preloadPath, error, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'preload-error'`。

**`options.preloadPath`**

可选，对应 [`preloadPath`](preloadpath.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.error`**

必填，对应 [`error`](error.md)。一个 `Error`，原样保存，不转换。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsPreloadErrorEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsPreloadErrorEvent': 1 argument required, but only 0 present.`
- 没传 options、`options` 是 `null` 或缺少 `options.error`：`Failed to construct 'WebContentsPreloadErrorEvent': init.error is required`。
- `options.error` 不是 `Error`：比如传 `'boom'`，抛 `WebContentsPreloadErrorEvent: init.error must be an Error, got "boom"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsPreloadErrorEvent('preload-error', { preloadPath: 'web/preload.js', error: new Error('坏了') });
console.log(event.preloadPath, event.error.message);
```

**结果**：控制台输出 `web/preload.js 坏了`。

```js
const web = new WebView();
web.webContents.addEventListener('preload-error', (e) => {
  console.log('收到:', e.preloadPath);
});
const result = web.webContents.dispatchEvent(new WebContentsPreloadErrorEvent('preload-error', { preloadPath: 'web/preload.js', error: new Error('坏了') }));
console.log(result);
```

**结果**：控制台输出 `收到: web/preload.js`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

## 对应的 Android API

没有对应的系统 API。预加载脚本在网页里抛的异常由运行时接住、交回 App，运行时建这个事件对象。

## 参见

- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
- [`preload-error`](../web-contents/preload-error-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
