---
type: reference
native: "android.webkit.WebView.FindListener#onFindResultReceived"
---

# `FoundInPageEvent`：`matches` 属性

**`matches`** 属性是网页里找到了几处。

## 值

数，整数，`0` 或者更大。

- 只读。给它赋值抛 `TypeError`。
- 查找不分大小写：找 `'apple'` 时 `apple` 和 `Apple` 都算。
- [`finalUpdate`](finalupdate.md) 是 `false` 时，这可能是还没数完的数；`finalUpdate` 是 `true` 时是最后的数。
- 没找到时是 `0`。
- 用 [`new`](constructor.md) 创建时没给，是 `0`。

## 示例

```js
/** @param {WebContents} contents */
function reportMissing(contents) {
  contents.addEventListener('found-in-page', (e) => {
    if (e.finalUpdate && e.matches === 0) console.log('网页里没有这段文字');
  });
}
```

**效果**：找一段网页里没有的文字时，控制台输出 `网页里没有这段文字`。

## 对应的 Android API

`WebView.FindListener.onFindResultReceived()` 的第二个参数 `numberOfMatches`。名字照 Electron 的 `matches`。

## 参见

- [`FoundInPageEvent`](../found-in-page-event.md)
- [`activeMatchOrdinal`](activematchordinal.md)
