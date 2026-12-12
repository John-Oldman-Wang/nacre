---
type: reference
native: DDMatchFlightNumber.airline
---

# `DDMatchFlightNumber`：`airline` 属性

**`airline`** 属性是航空公司。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 航空公司。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Flight UA 123.';
scratch.detectValuesForPatterns(['flightNumber']).then((found) => {
  const match = found.flightNumber === undefined ? undefined : found.flightNumber[0];
  console.log(match === undefined ? '没认出来' : match.airline);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `airline` 的值。

## 对应的 iOS API

`DDMatchFlightNumber.airline`。

## 参见

- [`DDMatchFlightNumber`](../dd-match-flight-number.md)
