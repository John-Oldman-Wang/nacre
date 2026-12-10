---
type: reference
native: DDMatch.matchedString
---

# `DDMatch`：`matchedString` 属性

**`matchedString`** 属性是认出来的那段原文。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 是文字里被认出来的那一段，原样照抄，比如在 `'Visit https://example.com/x today.'` 里认出的链接，`matchedString` 是 `'https://example.com/x'`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x today.';
scratch.detectValuesForPatterns(['link']).then((found) => {
  const match = found.link === undefined ? undefined : found.link[0];
  console.log(match === undefined ? '没认出来' : match.matchedString);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `https://example.com/x`。

## 对应的 iOS API

`DDMatch.matchedString`。

## 参见

- [`DDMatch`](../dd-match.md)
