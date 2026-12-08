---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `FoundInPageEvent`：`finalUpdate` 属性

**`finalUpdate`** 属性说明这一次查找数完了没有。

## 值

布尔值。

- 只读。给它赋值抛 `TypeError`。
- `true`：数完了，[`matches`](matches.md) 是最后的数。一次请求的最后一个 `found-in-page` 是 `true`。
- `false`：系统先报的数，还没数完，后面还会再来一个 `found-in-page`。
- 用 [`new`](constructor.md) 创建时没给，是 `false`。

## 示例

```js
/** @param {WebContents} contents */
function logFinal(contents) {
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate) console.log('一共', e.matches, '处');
  });
}
```

**效果**：每一次查找只输出一行，是数完之后的数。

## 对应的 Android API

`WebView.FindListener.onFindResultReceived()` 的第三个参数 `isDoneCounting`。名字照 Electron 的 `finalUpdate`。

## 参见

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`found-in-page`](../web-contents/found-in-page-event.md)
