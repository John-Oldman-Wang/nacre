---
type: reference
---

# `FoundInPageEvent`：`requestId` 属性

**`requestId`** 属性说明这是哪一次查找的结果：它和那一次 [`findInPage()`](../web-contents/findinpage.md) 的返回值相同。

## 值

数，整数。

- 只读。给它赋值抛 `TypeError`。
- 同一个 `webContents` 上，第一次 `findInPage()` 的编号是 1，之后每调一次加 1。
- 用 [`new`](constructor.md) 创建时必须给。

## 示例

```js
/** @param {WebContents} contents @param {string} word */
function findOnce(contents, word) {
  const id = contents.findInPage(word);
  contents.addEventListener('found-in-page', (e) => {
    if (e.requestId === id && e.finalUpdate) console.log(word, '找到', e.matches, '处');
  });
}
```

**效果**：只输出这一次查找数完的结果，之前别的查找送来的结果不输出。

## 对应的 Android API

没有对应的 Java API：`WebView.FindListener` 不带请求编号。名字照 Electron 的 `requestId`。

## 参见

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`findInPage()`](../web-contents/findinpage.md)
