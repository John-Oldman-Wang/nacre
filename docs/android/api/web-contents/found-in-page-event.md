---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `WebContents`：`found-in-page` 事件

**`found-in-page`** 事件送来 [`findInPage()`](findinpage.md) 的查找结果：找到几处、当前是第几处。

## 语法

```
contents.addEventListener('found-in-page', (event) => {})
```

## 事件对象

[`FoundInPageEvent`](../found-in-page-event.md)，除 `type`、`target` 以外带四个字段：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`requestId`](../found-in-page-event/requestid.md) | 数 | 这是哪一次 `findInPage()` 的结果，和它的返回值相同 |
| [`activeMatchOrdinal`](../found-in-page-event/activematchordinal.md) | 数 | 当前处是第几处，从 1 数；没找到是 `0` |
| [`matches`](../found-in-page-event/matches.md) | 数 | 找到几处 |
| [`finalUpdate`](../found-in-page-event/finalupdate.md) | 布尔值 | 数完了没有。`true` 时 `matches` 是最后的数 |

不能取消。

## 什么时候派发

- 每调一次 `findInPage()`，系统数出找到几处之后派发。在下一轮派发：`findInPage()` 返回时还没有。
- 一次请求可能派发不止一次：系统可能先报一个还没数完的数，这时 `finalUpdate` 是 `false`；最后一次的 `finalUpdate` 是 `true`。
- 找不到时也派发，`matches` 和 `activeMatchOrdinal` 都是 `0`。
- 用 `findNext: true` 移到下一处、上一处时也派发，`activeMatchOrdinal` 是移到的那一处。

视图自由时就能加监听器。

## 示例

```js
/** @param {WebContents} contents @param {TextView} counter */
function showCount(contents, counter) {
  contents.addEventListener('found-in-page', (e) => {
    if (!e.finalUpdate) return;
    counter.text = e.matches === 0 ? '没有找到' : e.activeMatchOrdinal + ' / ' + e.matches;
  });
}
```

**效果**：每次查找或者移到下一处之后，`counter` 显示「第几处 / 共几处」，比如 `2 / 3`；找不到时显示 `没有找到`。

## 对应的 Android API

`WebView.FindListener.onFindResultReceived(activeMatchOrdinal, numberOfMatches, isDoneCounting)`，用 `WebView.setFindListener()` 设。Java 的 `activeMatchOrdinal` 从 0 数，这里从 1 数；Java 没有请求编号。事件名照 Electron 的 `found-in-page`。

## 参见

- [`findInPage()`](findinpage.md)
- [`FoundInPageEvent`](../found-in-page-event.md)
