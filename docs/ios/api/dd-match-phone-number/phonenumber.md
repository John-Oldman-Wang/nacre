---
type: reference
native: DDMatchPhoneNumber.phoneNumber
---

# `DDMatchPhoneNumber`：`phoneNumber` 属性

**`phoneNumber`** 属性是电话号码，按文字里的写法。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 电话号码，按文字里的写法。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Call +1 408 555 0100.';
scratch.detectValuesForPatterns(['phoneNumber']).then((found) => {
  const match = found.phoneNumber === undefined ? undefined : found.phoneNumber[0];
  console.log(match === undefined ? '没认出来' : match.phoneNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `phoneNumber` 的值。

## 对应的 iOS API

`DDMatchPhoneNumber.phoneNumber`。

## 参见

- [`DDMatchPhoneNumber`](../dd-match-phone-number.md)
