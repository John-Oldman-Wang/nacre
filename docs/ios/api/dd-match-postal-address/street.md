---
type: reference
native: DDMatchPostalAddress.street
---

# `DDMatchPostalAddress`：`street` 属性

**`street`** 属性是街道和门牌号。

## 值

字符串或 `null`。

- 只读。给它赋值抛 `TypeError`。
- 街道和门牌号。文字里没有这一段时是 `null`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? '没认出来' : match.street);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `street` 的值。

## 对应的 iOS API

`DDMatchPostalAddress.street`。

## 参见

- [`DDMatchPostalAddress`](../dd-match-postal-address.md)
