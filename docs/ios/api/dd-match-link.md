---
type: reference
native: DDMatchLink
---

# `DDMatchLink`

**`DDMatchLink`** 表示文字里认出来的一个链接。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'link'`，结果的 `link` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchLink`

## 构造函数

不能用 `new` 创建。`new DDMatchLink()` 抛 `TypeError: Illegal constructor: DDMatchLink is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`URL`](dd-match-link/url.md) <small>只读</small> | 链接的完整网址，比如 `'https://example.com/x'` |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x today.';
scratch.detectValuesForPatterns(['link']).then((found) => {
  const match = found.link === undefined ? undefined : found.link[0];
  console.log(match === undefined ? '没认出来' : match.URL);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `https://example.com/x`。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchLink.URL` | `match.URL` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
