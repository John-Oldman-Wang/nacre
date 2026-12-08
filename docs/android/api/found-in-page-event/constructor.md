---
type: reference
---

# `FoundInPageEvent()` 构造函数

**`FoundInPageEvent()`** 构造函数创建一个 [`FoundInPageEvent`](../found-in-page-event.md)。

## 语法

```
new FoundInPageEvent(type, { requestId })
new FoundInPageEvent(type, { requestId, activeMatchOrdinal, matches, finalUpdate, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'found-in-page'`。

**`options.requestId`**

必须给，对应 [`requestId`](requestid.md)。按 `Number()` 转换，再向零取整。

**`options.activeMatchOrdinal`**、**`options.matches`**

可选，对应 [`activeMatchOrdinal`](activematchordinal.md)、[`matches`](matches.md)。按 `Number()` 转换，再向零取整。不给是 `0`。

**`options.finalUpdate`**

可选，对应 [`finalUpdate`](finalupdate.md)。布尔值，按真假值转换。不给是 `false`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `FoundInPageEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'FoundInPageEvent': 1 argument required, but only 0 present.`
- 没传 options，或者 `requestId` 没给：`Failed to construct 'FoundInPageEvent': required member requestId is undefined.`
- `requestId`、`activeMatchOrdinal` 或 `matches` 不是有限的数：比如 `FoundInPageEvent: init.matches must be a finite number, got "x"`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new FoundInPageEvent('found-in-page', { requestId: 1, activeMatchOrdinal: 2, matches: 3, finalUpdate: true });
console.log(event.requestId, event.activeMatchOrdinal, event.matches, event.finalUpdate);
const partial = new FoundInPageEvent('found-in-page', { requestId: 1 });
console.log(partial.activeMatchOrdinal, partial.matches, partial.finalUpdate);
```

**结果**：控制台输出 `1 2 3 true`，然后输出 `0 0 false`。

```js
const web = new WebView();
web.webContents.addEventListener('found-in-page', (e) => {
  console.log('收到:', e.activeMatchOrdinal + ' / ' + e.matches);
});
web.webContents.dispatchEvent(new FoundInPageEvent('found-in-page', { requestId: 1, activeMatchOrdinal: 1, matches: 4, finalUpdate: true }));
```

**结果**：控制台输出 `收到: 1 / 4`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

```js
try {
  new FoundInPageEvent('found-in-page', /** @type {any} */ ({ matches: 3 }));
} catch (err) {
  console.log(err.name);
}
```

**结果**：控制台输出 `TypeError`：没给 `requestId`。

## 对应的 Android API

没有对应的系统 API。运行时在 `WebView.FindListener.onFindResultReceived()` 里建这个事件对象。

## 参见

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`found-in-page`](../web-contents/found-in-page-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
