---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `FoundInPageEvent`：`activeMatchOrdinal` 属性

**`activeMatchOrdinal`** 属性是当前处在找到的地方里排第几，从 1 数。

## 值

数，整数。

- 只读。给它赋值抛 `TypeError`。
- 找到了时从 `1` 到 [`matches`](matches.md)。重新查找时是新的当前处；用 `findNext: true` 移动之后是移到的那一处。
- 没找到时是 `0`。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
/** @param {WebContents} contents */
function logPosition(contents) {
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate && e.matches > 0) console.log('第', e.activeMatchOrdinal, '处，共', e.matches, '处');
  });
}
```

**效果**：网页里有 3 处 `apple`，调 `findInPage('apple')` 时输出 `第 1 处，共 3 处`；再调 `findInPage('apple', { findNext: true })` 时输出 `第 2 处，共 3 处`。

## 对应的 Android API

`WebView.FindListener.onFindResultReceived()` 的第一个参数 `activeMatchOrdinal`。Java 从 0 数，这里从 1 数；没找到时两边都是 0。

## 参见

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`matches`](matches.md)
